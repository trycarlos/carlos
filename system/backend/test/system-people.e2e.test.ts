/**
 * @file End to end: carlOS's system Light apps (People, Phone, Messages) opened from the shell on
 * their own origins, with the models served empty, must draw their header and their empty state.
 * Gallery opens the same way as the working comparison. The frame's exceptions are heard over CDP
 * (the shell's auto-attach enables Runtime before the frame's scripts run) and its DOM is read
 * through a session attached to the frame target, never by evaluating code in the shell's page.
 */
import "./desktop-isolation.ts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, describe, it } from "node:test";
import { ChromiumApp } from "../src/app.ts";
import { setLightApps } from "../src/loopback.ts";
import { Store, storeService } from "../src/store.ts";
import { ServiceHost } from "../host/host.ts";
import { pageDir } from "../tools/page.ts";
import { serveModelsOn } from "./served-models.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const web = pageDir();
const launcher = "/tmp/chromium-launch-system-people";
const apps = join(here, "..", "..", "..", "apps");

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await delay(50);
  }
  return false;
};

const withTimeout = <T>(promise: Promise<T>, ms: number, label: string): Promise<T> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label + " timed out")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });

interface TargetRecord {
  targetId: string;
  url: string;
  title: string;
}

const targets = async (app: ChromiumApp): Promise<TargetRecord[]> => {
  const cdp = app.cdp;
  if (cdp === null) return [];
  const listed = await cdp.send("Target.getTargets");
  const infos = Array.isArray(listed["targetInfos"]) ? (listed["targetInfos"] as unknown[]) : [];
  const out: TargetRecord[] = [];
  for (const entry of infos) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) continue;
    const record = entry as Record<string, unknown>;
    if (typeof record["targetId"] !== "string" || typeof record["url"] !== "string") continue;
    out.push({ targetId: record["targetId"], url: record["url"], title: typeof record["title"] === "string" ? record["title"] : "" });
  }
  return out;
};

const appTarget = async (app: ChromiumApp, origin: string): Promise<TargetRecord | null> => {
  const found = (await targets(app)).filter((one) => one.url.startsWith(origin));
  return found.at(-1) ?? null;
};

const attach = async (app: ChromiumApp, targetId: string): Promise<string | null> => {
  const cdp = app.cdp;
  if (cdp === null) return null;
  try {
    const attached = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    return typeof attached["sessionId"] === "string" ? attached["sessionId"] : null;
  } catch {
    return null;
  }
};

const evalOn = async (app: ChromiumApp, sessionId: string, expression: string): Promise<unknown> => {
  const cdp = app.cdp;
  if (cdp === null) return null;
  const result = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
  const value = result["result"];
  if (typeof value === "object" && value !== null && !Array.isArray(value)) return (value as Record<string, unknown>)["value"];
  return null;
};

/** A system package laid out as the phone's: `<id>/app.json`, `<id>/current`, `<id>/<version>/`. */
const systemFolder = (root: string, id: string): string => {
  const record = JSON.parse(readFileSync(join(apps, id, "app.json"), "utf8")) as Record<string, unknown>;
  const version = String(record["version"]);
  const folder = join(root, "system", id);
  mkdirSync(join(folder, version), { recursive: true });
  cpSync(join(apps, id, "bundle"), join(folder, version), { recursive: true });
  writeFileSync(join(folder, "current"), version + "\n");
  writeFileSync(join(folder, "app.json"), JSON.stringify(record));
  return join(root, "system");
};

describe("system apps on carlOS", () => {
  before(() => {
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
  });

  after(() => {
    rmSync(launcher, { force: true });
  });

  const cases: Array<{ id: string; name: string; header: string; empty: string }> = [
    { id: "people", name: "People", header: "people-hub .pl-head", empty: "No people yet" },
    { id: "phone", name: "Phone", header: "phone-root .phone-head", empty: "No calls yet" },
    { id: "messages", name: "Messages", header: "messages-list .messages-head", empty: "No conversations yet" },
    { id: "gallery", name: "Gallery", header: "gallery-grid .photos-head", empty: "No photos yet" },
  ];

  for (const entry of cases) {
    it(entry.name + " draws its header with empty models", { timeout: 180000 }, async (t) => {
      const root = mkdtempSync(join(tmpdir(), "carlos-system-" + entry.id + "-"));
      const system = systemFolder(root, entry.id);
      const app = new ChromiumApp({
        web,
        light: join(here, "..", "light", "packages", "light"),
        launcher,
        chromium: "/usr/bin/chromium",
        userDataDir: join(root, "profile"),
        flags: ["--headless=new", "--no-proxy-server"],
        iwa: true,
      });
      const logs: string[] = [];
      app.onLog = (level, text) => logs.push(level + " " + text);
      app.handle("systemInfo", () => Promise.resolve({ hostname: "system-" + entry.id, uptime: 0, kernel: "test" }));
      const store = new Store({ dir: join(root, "state"), cache: join(root, "catalogue.json"), systemDir: system });
      new ServiceHost([storeService(store)]).register(app);
      const served = await serveModelsOn(app);
      await store.open();
      setLightApps({ dir: join(root, "state"), systemDir: system, installed: (id) => store.isLightApp(id) });
      let ready: () => void = () => undefined;
      const connected = new Promise<void>((resolve) => {
        ready = resolve;
      });
      app.onConnect = () => ready();
      app.start();
      const exceptions: string[] = [];
      try {
        await withTimeout(connected, 90000, "IWA page ready");
        const port = await withTimeout(
          new Promise<number>((resolve) => {
            const timer = setInterval(() => {
              const server = app.iwaServer;
              if (server !== null && server.port > 0) {
                clearInterval(timer);
                resolve(server.port);
              }
            }, 50);
          }),
          15000,
          "the loopback server",
        );
        store.port = port;
        const origin = "http://" + entry.id + ".apps.localhost:" + String(port) + "/";
        assert.equal(store.appOrigin(entry.id), origin, "the system package is served on its origin");

        const cdp = app.cdp;
        assert.ok(cdp !== null);
        // The shell's auto-attach enables Runtime on every controlled frame before its scripts run,
        // so a module that throws at load is heard here, not only after the frame is inspected.
        cdp.on("Runtime.exceptionThrown", (params) => {
          const details = params["exceptionDetails"];
          if (typeof details !== "object" || details === null || Array.isArray(details)) return;
          const record = details as Record<string, unknown>;
          const text = typeof record["text"] === "string" ? record["text"] : "an exception";
          const exception = record["exception"];
          const description = typeof exception === "object" && exception !== null && !Array.isArray(exception) ? Reflect.get(exception, "description") : undefined;
          const stack = typeof record["stackTrace"] === "object" && record["stackTrace"] !== null ? record["stackTrace"] : null;
          const frames = stack !== null && Array.isArray(Reflect.get(stack, "callFrames")) ? (Reflect.get(stack, "callFrames") as unknown[]) : [];
          const urls = frames.map((frame) => (typeof frame === "object" && frame !== null ? Reflect.get(frame, "url") : "")).filter((url) => typeof url === "string");
          const own = urls.some((url) => String(url).startsWith(origin)) || (typeof description === "string" && description.includes(origin));
          if (!own) return;
          exceptions.push(text + " " + (typeof description === "string" ? description : ""));
        });

        const hooks = await waitFor(async () => (await app.evaluate("typeof window.__shell === 'object'")) === true, 20000);
        assert.equal(hooks, true, "the automation hooks are up");
        // Open it as Start's row does, through the same apps controller the row calls.
        const opened = await waitFor(async () => {
          try {
            return (await app.evaluate("window.__shell.open(" + JSON.stringify(entry.id) + ")")) === true;
          } catch {
            return false;
          }
        }, 30000);
        assert.equal(opened, true, "the page opened " + entry.name);

        let target: TargetRecord | null = null;
        const framed = await waitFor(async () => {
          target = await appTarget(app, origin);
          return target !== null;
        }, 30000);
        assert.equal(framed, true, "the controlled frame is on " + origin);
        assert.ok(target !== null);
        const found = target as TargetRecord;
        t.diagnostic(entry.name + " target: " + found.url + " \"" + found.title + "\"");

        const session = await attach(app, found.targetId);
        assert.ok(session !== null, "the frame target attached");
        await cdp.send("Runtime.enable", {}, session);
        const drawn = await waitFor(async () => {
          const header = await evalOn(app, session, "!!document.querySelector(" + JSON.stringify(entry.header) + ")");
          const text = String(await evalOn(app, session, "document.body.innerText"));
          return header === true && text.includes(entry.empty);
        }, 20000);
        const body = String(await evalOn(app, session, "document.body.innerText")).slice(0, 300);
        t.diagnostic(entry.name + " body: " + body);
        t.diagnostic(entry.name + " exceptions: " + (exceptions.length > 0 ? exceptions.join(" | ") : "none"));
        t.diagnostic(entry.name + " page logs: " + (logs.length > 0 ? logs.join("; ") : "none"));
        assert.deepEqual(exceptions, [], entry.name + " raised no exception in its frame");
        assert.equal(drawn, true, entry.name + " drew its header (" + entry.header + ") and its empty state (" + entry.empty + ")");
      } finally {
        setLightApps(null);
        app.quit();
        await delay(1000);
        if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
        await served.dispose();
        rmSync(root, { recursive: true, force: true });
      }
    });
  }
});
