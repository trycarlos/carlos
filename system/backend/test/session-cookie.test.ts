/**
 * @file Session cookies (no Expires or Max-Age) survive a clean Chromium restart only with the
 * profile set to restore the last session, which carlOS writes as session.restore_on_startup = 1
 * in Default/Preferences. Headless Chromium cannot hold the shell's controlled frames here, so
 * these pages are ordinary pages in the same persistent profile.
 */
import "./desktop-isolation.ts";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { launchChromium } from "../engine/chromium/launch.ts";
import { useSystemFrame } from "../engine/chromium/profile.ts";

const chromium = "/usr/bin/chromium";
const launcher = "/tmp/carlos-session-cookie-launch";

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await delay(50);
  }
  return false;
};

const servePage = (): Promise<{ url: string; close: () => Promise<void> }> =>
  new Promise((resolve, reject) => {
    const server = createServer((_request, response) => {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      response.end("<!doctype html><title>session-cookie</title><p>probe</p>");
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const port = (server.address() as AddressInfo).port;
      resolve({
        url: "http://127.0.0.1:" + String(port) + "/one",
        close: () => new Promise<void>((done) => server.close(() => done())),
      });
    });
  });

const launchProfile = (profile: string) =>
  launchChromium({
    launcher,
    chromium,
    args: [
      "--remote-debugging-pipe",
      "--user-data-dir=" + profile,
      "--no-first-run",
      "--no-default-browser-check",
      "--headless=new",
      "--no-proxy-server",
      "--no-startup-window",
    ],
  });

const evaluateOnPage = async (profile: string, url: string, expression: string): Promise<unknown> => {
  const { cdp, child } = launchProfile(profile);
  try {
    const made = await cdp.send("Target.createTarget", { url, newWindow: true });
    const targetId = made["targetId"];
    if (typeof targetId !== "string") throw new Error("no page target");
    const attached = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    const sessionId = attached["sessionId"];
    if (typeof sessionId !== "string") throw new Error("no page session");
    await cdp.send("Runtime.enable", {}, sessionId);
    const loaded = await waitFor(async () => {
      try {
        const result = await cdp.send("Runtime.evaluate", { expression: "document.readyState === 'complete' && location.href === " + JSON.stringify(url), returnByValue: true }, sessionId);
        const inner = result["result"];
        return typeof inner === "object" && inner !== null && (inner as Record<string, unknown>)["value"] === true;
      } catch {
        return false;
      }
    }, 10000);
    assert.equal(loaded, true, "the probe page loaded");
    const result = await cdp.send("Runtime.evaluate", { expression, returnByValue: true }, sessionId);
    if (typeof result["exceptionDetails"] === "object" && result["exceptionDetails"] !== null) throw new Error(JSON.stringify(result["exceptionDetails"]));
    const inner = result["result"];
    return typeof inner === "object" && inner !== null ? (inner as Record<string, unknown>)["value"] : undefined;
  } finally {
    try {
      await cdp.send("Browser.close", {}, undefined, 3000);
    } catch {
      // The pipe may already be closed.
    }
    await Promise.race([new Promise<void>((resolve) => child.once("exit", () => resolve())), delay(5000)]);
    if (child.exitCode === null) child.kill("SIGTERM");
    await delay(300);
  }
};

describe("session cookies across a restart", () => {
  before(() => {
    if (!existsSync(chromium)) return;
    const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr);
  });

  after(() => {
    rmSync(launcher, { force: true });
  });

  it("keeps a session cookie when the profile restores the last session", { timeout: 120000, skip: !existsSync(chromium) ? "no /usr/bin/chromium" : false }, async () => {
    const profile = mkdtempSync(join(tmpdir(), "carlos-session-cookie-with-"));
    const page = await servePage();
    try {
      useSystemFrame(profile);
      const set = await evaluateOnPage(profile, page.url, 'document.cookie = "session=keep; path=/"; document.cookie');
      assert.equal(set, "session=keep");
      const read = await evaluateOnPage(profile, page.url, "document.cookie");
      assert.equal(read, "session=keep");
    } finally {
      await page.close();
      rmSync(profile, { recursive: true, force: true });
    }
  });

  it("drops the same session cookie without the restore preference", { timeout: 120000, skip: !existsSync(chromium) ? "no /usr/bin/chromium" : false }, async () => {
    const profile = mkdtempSync(join(tmpdir(), "carlos-session-cookie-without-"));
    const page = await servePage();
    try {
      const set = await evaluateOnPage(profile, page.url, 'document.cookie = "session=keep; path=/"; document.cookie');
      assert.equal(set, "session=keep");
      const read = await evaluateOnPage(profile, page.url, "document.cookie");
      assert.equal(read, "");
    } finally {
      await page.close();
      rmSync(profile, { recursive: true, force: true });
    }
  });
});
