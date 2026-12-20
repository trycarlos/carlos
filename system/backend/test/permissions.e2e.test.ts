/**
 * @file The permission broker end to end, with every real part: the shell page in the IWA, the
 * backend's access shim in a controlled frame, the page's frame relay, the broker and its prompt,
 * the status bar's sign, and Chromium's own media permission request. A local Light bundle asks for
 * the microphone; the person allows it, the same ask is kept, Settings takes it back (the frame is
 * reloaded and refused), and an app that does not declare the microphone is refused outright.
 *
 * A `site` record refuses an http entry (Store's appOf wants https for a site), so the probe is
 * installed as the smallest legitimate local app: a Light bundle (`kind: "light"`) served by the
 * test's own node:http server on 127.0.0.1 and copied by the Store onto its loopback app origin.
 *
 * Run: cd /home/alanleal/Projects/lightos/shell && node --test test/permissions.e2e.test.ts
 */
import "./desktop-isolation.ts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import { ChromiumApp } from "../src/app.ts";
import { carlosActions } from "../src/actions.ts";
import type { Keepers } from "../src/actions.ts";
import { setLightApps } from "../src/iwa.ts";
import { CATALOGUE_URL, Store, storeService } from "../src/store.ts";
import type { FetchBytes, FetchText } from "../src/store.ts";
import { ServiceHost } from "../host/host.ts";
import { pageDir } from "../tools/page.ts";
import { serveModelsOn } from "./served-models.ts";
import { filesJsonOf, recordWithFilesHash, signedCatalogue, type SignedCatalogue } from "./signed-catalogue.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const launcher = "/tmp/chromium-launch-permissions";
const chromium = "/usr/bin/chromium";

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await delay(100);
  }
  return false;
};

/** The probe page: on load it asks for the microphone and writes the result into document.title. */
const probeHtml = `<!doctype html>
<html><head><meta charset="utf-8"><title>mic probe</title></head>
<body><p>mic probe</p>
<script>
window.__ask = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    window.__micStream = stream;
    document.title = "mic live";
  } catch (error) {
    document.title = "mic " + (error && error.name ? error.name : "error");
  }
};
window.__ask();
</script>
</body></html>
`;

interface Probe {
  port: number;
  origin: string;
  filesJson: string;
  close: () => Promise<void>;
}

/** The probe site on 127.0.0.1: the two bundles' files, which the Store fetches and installs. */
const serveProbe = (): Promise<Probe> =>
  new Promise((resolve, reject) => {
    const filesJson = filesJsonOf("1.0.0", [{ path: "index.html", body: probeHtml }]);
    const pages = new Map<string, string>([
      ["/mic-probe/bundle/index.html", probeHtml],
      ["/mic-probe/bundle/files.json", filesJson],
      ["/mic-undeclared/bundle/index.html", probeHtml],
      ["/mic-undeclared/bundle/files.json", filesJson],
    ]);
    const server = createServer((request, response) => {
      const path = decodeURIComponent((request.url ?? "/").split("?")[0] ?? "/");
      const body = pages.get(path);
      if (body === undefined) {
        response.writeHead(404, { "content-type": "text/plain" });
        response.end("not found");
        return;
      }
      response.writeHead(200, {
        "content-type": path.endsWith(".json") ? "application/json" : "text/html; charset=utf-8",
        "cache-control": "no-store",
      });
      response.end(body);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as AddressInfo).port;
      resolve({
        port,
        origin: "http://127.0.0.1:" + String(port),
        filesJson,
        close: () => new Promise<void>((done) => server.close(() => done())),
      });
    });
  });

/** A catalogue record for a Light bundle with the probe page. */
const recordOf = (id: string, name: string, uses: string[]): Record<string, unknown> => ({
  id,
  kind: "light",
  name,
  description: "The permissions end-to-end probe",
  icon: { name: "", url: "", file: "", text: "M", ink: false },
  color: "#224466",
  categories: [],
  layouts: ["phone", "desktop"],
  entry: "bundle/",
  window: null,
  adapter: null,
  uses,
  version: "1.0.0",
  source: "catalogue",
  tested: [],
});

interface TargetInfo {
  targetId: string;
  url: string;
  title: string;
}

const targets = async (app: ChromiumApp): Promise<TargetInfo[]> => {
  const cdp = app.cdp;
  if (cdp === null) return [];
  const listed = await cdp.send("Target.getTargets");
  const infos = Array.isArray(listed["targetInfos"]) ? (listed["targetInfos"] as unknown[]) : [];
  const out: TargetInfo[] = [];
  for (const entry of infos) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    if (typeof record["targetId"] !== "string" || typeof record["url"] !== "string") continue;
    out.push({
      targetId: record["targetId"],
      url: record["url"],
      title: typeof record["title"] === "string" ? record["title"] : "",
    });
  }
  return out;
};

const frameTarget = async (app: ChromiumApp, origin: string): Promise<TargetInfo | null> => {
  const found = (await targets(app)).filter((one) => one.url.startsWith(origin));
  return found.at(-1) ?? null;
};

const attachTarget = async (app: ChromiumApp, targetId: string): Promise<string | null> => {
  const cdp = app.cdp;
  if (cdp === null) return null;
  try {
    const attached = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    return typeof attached["sessionId"] === "string" ? attached["sessionId"] : null;
  } catch {
    return null;
  }
};

/** Run an expression in a frame's main world (`executeScript` is its own world). */
const mainEval = async (cdp: NonNullable<ChromiumApp["cdp"]>, session: string, expression: string): Promise<unknown> => {
  const answer = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, session);
  const result = answer["result"];
  if (typeof result === "object" && result !== null && !Array.isArray(result)) return (result as Record<string, unknown>)["value"];
  return undefined;
};

interface Started {
  app: ChromiumApp;
  store: Store;
  served: { dispose: () => Promise<void> };
  catalogue: SignedCatalogue;
}

interface StartOptions {
  root: string;
  port: number;
  records: Record<string, unknown>[];
  logs: string[];
}

const startApp = async (options: StartOptions): Promise<Started> => {
  const state = join(options.root, "state");
  const app = new ChromiumApp({
    web: pageDir(),
    light: join(here, "..", "light", "packages", "light"),
    launcher,
    chromium,
    userDataDir: join(options.root, "profile"),
    flags: ["--headless=new", "--no-proxy-server", "--use-fake-device-for-media-stream"],
    iwa: true,
  });
  app.onLog = (level, text) => options.logs.push(level + " " + text);
  app.handle("systemInfo", () => Promise.resolve({ hostname: "permissions", uptime: 0, kernel: "test" }));
  // Even a device without a PIN waits for the backend to confirm the unlock.
  app.handle("unlock", () => Promise.resolve({ ok: true, wait: 0 }));

  const origin = "http://127.0.0.1:" + String(options.port);
  const catalogue = signedCatalogue({ base: origin + "/", apps: options.records, defaults: [] });
  const fetchText: FetchText = async (url, limit) => {
    if (url === CATALOGUE_URL) return catalogue.text;
    if (url === CATALOGUE_URL + ".sig") return catalogue.signature;
    const response = await fetch(url);
    if (!response.ok) throw new Error("HTTP " + String(response.status) + " for " + url);
    const body = await response.text();
    if (body.length > limit) throw new Error("the answer is larger than " + String(limit) + " bytes");
    return body;
  };
  const fetchBytes: FetchBytes = async (url, limit) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("HTTP " + String(response.status) + " for " + url);
    const body = Buffer.from(await response.arrayBuffer());
    if (body.length > limit) throw new Error("the answer is larger than " + String(limit) + " bytes");
    return body;
  };

  const store = new Store({
    dir: state,
    cache: join(options.root, "catalogue.json"),
    fetchText,
    fetchBytes,
    publicKey: catalogue.publicKey,
    emitInstalled: (apps) => app.emit("installed", apps),
  });
  new ServiceHost([storeService(store)]).register(app);
  // The page's changes go through its actions (`apps.update`), which the real backend serves
  // beside the models; without them the broker's kept answer would never reach the Store.
  const actions = carlosActions({ store } as unknown as Keepers);
  const served = await serveModelsOn(app, actions);
  await served.store.add("setting", { id: "device", onboarded: true, booted: true });
  await store.open();
  setLightApps({ dir: state, installed: (id) => store.isLightApp(id) });

  let ready: () => void = () => undefined;
  const connected = new Promise<void>((resolve) => { ready = resolve; });
  app.onConnect = () => ready();
  app.start();
  await connected;
  return { app, store, served, catalogue };
};

const portOf = async (app: ChromiumApp): Promise<number> => {
  for (let i = 0; i < 300; i += 1) {
    const server = app.iwaServer;
    if (server !== null && server.port > 0) return server.port;
    await delay(50);
  }
  return 0;
};

const stopApp = async (started: Started | null): Promise<void> => {
  setLightApps(null);
  if (started === null) return;
  started.app.quit();
  await delay(1000);
  const child = started.app.child;
  if (child !== null && child.exitCode === null) child.kill("SIGKILL");
  await started.served.dispose();
  started.catalogue.dispose();
};

describe("the permission broker end to end", () => {
  before(() => {
    if (!existsSync(chromium)) return;
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
  });

  after(() => {
    rmSync(launcher, { force: true });
  });

  it("asks, allows, keeps, takes back and refuses an undeclared app, all in real Chromium", { timeout: 180000, skip: !existsSync(chromium) ? "no /usr/bin/chromium" : false }, async (t) => {
    const root = mkdtempSync(join(tmpdir(), "carlos-permissions-"));
    const logs: string[] = [];
    const probe = await serveProbe();
    let started: Started | null = null;
    try {
      const records = [
        recordWithFilesHash(recordOf("mic-probe", "Mic Probe", ["microphone"]), probe.filesJson),
        recordWithFilesHash(recordOf("mic-undeclared", "Mic Undeclared", []), probe.filesJson),
      ];
      started = await startApp({ root, port: probe.port, records, logs });
      const { app, store } = started;
      const serverPort = await portOf(app);
      assert.ok(serverPort > 0, "the loopback server listens");
      store.port = serverPort;

      const installed = await store.installApp(records[0], { granted: [], refused: [], start: false, notifications: false });
      assert.equal(installed.some((one) => one.id === "mic-probe"), true, "the microphone probe is installed");
      const installedUndeclared = await store.installApp(records[1], { granted: [], refused: [], start: false, notifications: false });
      assert.equal(installedUndeclared.some((one) => one.id === "mic-undeclared"), true, "the undeclared app is installed");

      const origin = "http://mic-probe.apps.localhost:" + String(serverPort) + "/";
      const undeclaredOrigin = "http://mic-undeclared.apps.localhost:" + String(serverPort) + "/";
      assert.equal(store.appOrigin("mic-probe"), origin, "the Store serves the probe on its app origin");

      const ready = await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 30000);
      assert.equal(ready, true, "the page is up");
      const cdp = app.cdp;
      assert.ok(cdp !== null, "the DevTools connection is up");
      await app.evaluate("window.__shell.mode('phone')");
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 400, height: 860, deviceScaleFactor: 1, mobile: false }, app.sessionId ?? undefined);
      const compact = await waitFor(async () => (await app.evaluate("window.__shell.size() === 'compact'")) === true, 10000);
      assert.equal(compact, true, "the shell is at a phone's width");
      await app.evaluate("window.__shell.unlock()");
      const unlocked = await waitFor(async () => (await app.evaluate("document.body.classList.contains('locked')")) === false, 5000);
      assert.equal(unlocked, true, "the lock opened");
      await delay(500);

      /** Open an installed app from the compact search page, as a person would. */
      const openApp = async (name: string): Promise<boolean> => {
        await app.evaluate("window.__shell.home()");
        await delay(200);
        await app.evaluate("window.__shell.search()");
        const visible = await waitFor(async () => (await app.evaluate("document.querySelector('carlos-search .search-cell') !== null")) === true, 10000);
        if (!visible) return false;
        return waitFor(async () => (await app.evaluate(`(() => {
          const cells = [...document.querySelectorAll("carlos-search .search-cell")];
          const cell = cells.find((one) => [...one.querySelectorAll("span")].some((span) => (span.textContent || "").trim() === ${JSON.stringify(name)}));
          if (!cell) return false;
          cell.click();
          return true;
        })()`)) === true, 15000);
      };

      const promptState = async (): Promise<{ sheet: boolean; text: string }> => {
        const raw = await app.evaluate(`(() => {
          const prompt = document.querySelector("carlos-permission-prompt");
          const sheet = prompt === null ? null : prompt.querySelector("carlos-sheet");
          return { sheet: sheet !== null, text: prompt === null ? "" : (prompt.textContent || "").replace(/\\s+/g, " ").trim() };
        })()`);
        return raw as { sheet: boolean; text: string };
      };

      const titleOf = async (origin: string): Promise<string> => {
        const target = await frameTarget(app, origin);
        return target === null ? "" : target.title;
      };

      // (1) The installed app opens; the probe asks for the microphone; the broker asks the person.
      const opened = await openApp("Mic Probe");
      assert.equal(opened, true, "the microphone probe's window was opened");
      const prompted = await waitFor(async () => {
        const state = await promptState();
        return state.sheet && state.text.includes("Mic Probe");
      }, 30000);
      const firstPrompt = await promptState();
      t.diagnostic("step 1 prompt: " + JSON.stringify(firstPrompt));
      assert.equal(prompted, true, "the permission prompt is on screen, naming the app: " + firstPrompt.text);

      // The person chooses While using the app.
      await app.evaluate(`(() => {
        const button = document.querySelector('carlos-permission-prompt [data-choice="allow"]');
        if (button) button.click();
      })()`);
      const live = await waitFor(async () => (await titleOf(origin)) === "mic live", 30000);
      t.diagnostic("step 1 frame title: " + (await titleOf(origin)));
      assert.equal(live, true, "the allowed microphone stream is live (document.title is mic live)");

      const sign = await waitFor(async () => (await app.evaluate(`(() => {
        const dot = document.querySelector('carlos-status-bar [part~="carlos-status-bar-using"][aria-label="Microphone in use"]');
        return dot !== null && dot.classList.contains("microphone");
      })()`)) === true, 10000);
      t.diagnostic("step 1 status bar: " + JSON.stringify(await app.evaluate(`(() => {
        const dot = document.querySelector('carlos-status-bar [part~="carlos-status-bar-using"]');
        return dot === null ? null : { label: dot.getAttribute("aria-label"), classes: dot.className };
      })()`)));
      assert.equal(sign, true, "the status bar shows the microphone dot while it is in use");

      // (2) Asking again is kept: no prompt, and the stream comes back live.
      const target = await frameTarget(app, origin);
      assert.ok(target !== null, "the probe's frame has a target");
      const session = await attachTarget(app, target.targetId);
      assert.ok(session !== null, "the probe's frame target attached");
      await mainEval(cdp, session, 'document.title = "mic asking"; window.__ask()');
      const again = await waitFor(async () => (await titleOf(origin)) === "mic live", 10000);
      const secondPrompt = await promptState();
      t.diagnostic("step 2 frame title: " + (await titleOf(origin)) + " prompt: " + JSON.stringify(secondPrompt));
      assert.equal(again, true, "the kept microphone was allowed again without a prompt");
      assert.equal(secondPrompt.sheet, false, "no prompt appeared for a kept permission");

      // (3) Settings › Privacy › Permissions takes it back: the frame reloads and is refused.
      await app.evaluate("window.__settings.show('permissions')");
      const pageShown = await waitFor(async () => (await app.evaluate("document.querySelector('carlos-settings-permissions') !== null")) === true, 15000);
      assert.equal(pageShown, true, "Settings opened on Privacy › Permissions");
      const row = await waitFor(async () => (await app.evaluate(`document.querySelector('carlos-settings-permissions lc-setting-row[label="Mic Probe"]') !== null`)) === true, 10000);
      assert.equal(row, true, "the probe is listed under Microphone");
      await app.evaluate(`(() => {
        const row = document.querySelector('carlos-settings-permissions lc-setting-row[label="Mic Probe"]');
        if (row) row.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      })()`);
      const offer = await waitFor(async () => (await app.evaluate(`(() => {
        return [...document.querySelectorAll(".settings-sheet-option")].some((option) => (option.textContent || "").trim() === "Don't allow");
      })()`)) === true, 10000);
      assert.equal(offer, true, "the answer sheet offers Don't allow");
      await app.evaluate(`(() => {
        const option = [...document.querySelectorAll(".settings-sheet-option")].find((one) => (one.textContent || "").trim() === "Don't allow");
        if (option) option.click();
      })()`);
      const reloaded = await waitFor(async () => (await titleOf(origin)) === "mic NotAllowedError", 30000);
      const thirdPrompt = await promptState();
      t.diagnostic("step 3 frame title: " + (await titleOf(origin)) + " prompt: " + JSON.stringify(thirdPrompt));
      assert.equal(reloaded, true, "after taking the microphone back the frame reloaded and a new ask was refused");
      assert.equal(thirdPrompt.sheet, false, "a taken-back permission is refused with no prompt");

      // (4) An app whose record does not declare the microphone is refused, with no prompt.
      const undeclaredOpened = await openApp("Mic Undeclared");
      assert.equal(undeclaredOpened, true, "the undeclared app's window was opened");
      const undeclaredRefused = await waitFor(async () => (await titleOf(undeclaredOrigin)) === "mic NotAllowedError", 30000);
      const undeclaredPrompt = await promptState();
      t.diagnostic("step 4 frame title: " + (await titleOf(undeclaredOrigin)) + " prompt: " + JSON.stringify(undeclaredPrompt));
      assert.equal(undeclaredRefused, true, "an app that does not declare the microphone is refused with NotAllowedError");
      assert.equal(undeclaredPrompt.sheet, false, "an undeclared permission asks no prompt");
      t.diagnostic("page logs: " + (logs.length === 0 ? "none" : logs.slice(-10).join("; ")));
    } finally {
      await stopApp(started);
      await probe.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});
