#!/usr/bin/env node
/**
 * @file Proves that an app's built bundle lays itself out at the sizes carlOS opens it at: it serves
 * the bundle, opens it in headless Chromium at 360×780, 800×600 and 1280×800, and fails when the
 * document scrolls sideways or the page throws. One OK or FAIL line per size; exit 1 if any fails.
 * A phone-only app is checked at 360 only. Plain Node and Chromium's DevTools protocol, no package.
 *
 * Usage: node apps/check-sizes.mjs <bundle folder> [--phone-only]
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";

const CHROMIUM = "/usr/bin/chromium";
/** The sizes carlOS opens an app at: a phone, a small desktop window and a wide one. */
const SIZES = [
  { width: 360, height: 780 },
  { width: 800, height: 600 },
  { width: 1280, height: 800 },
];
const SETTLE_MS = 900;

const CONTENT_TYPES = {
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".map": "application/json; charset=utf-8",
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const usage = (code) => {
  const out = code === 0 ? process.stdout : process.stderr;
  out.write("usage: node apps/check-sizes.mjs <bundle folder> [--phone-only]\n");
  process.exitCode = code;
};

class Cdp {
  constructor(url) {
    this.url = url;
    this.next = 0;
    this.pending = new Map();
    this.handlers = new Map();
    this.socket = null;
  }

  async open() {
    this.socket = new WebSocket(this.url);
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("timed out connecting to Chromium")), 10000);
      this.socket.addEventListener("open", () => {
        clearTimeout(timeout);
        resolve();
      }, { once: true });
      this.socket.addEventListener("error", () => {
        clearTimeout(timeout);
        reject(new Error("could not connect to Chromium's debugging port"));
      }, { once: true });
    });
    this.socket.addEventListener("message", (event) => {
      let message;
      try {
        message = JSON.parse(String(event.data));
      } catch {
        return;
      }
      if (message.id !== undefined && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result ?? {});
        return;
      }
      if (message.method) {
        for (const fn of this.handlers.get(message.method) ?? []) fn(message.params ?? {}, message.sessionId);
      }
    });
  }

  send(method, params = {}, sessionId) {
    const id = (this.next += 1);
    const message = { id, method, params };
    if (sessionId !== undefined) message.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify(message));
    });
  }

  on(method, fn) {
    let set = this.handlers.get(method);
    if (set === undefined) {
      set = new Set();
      this.handlers.set(method, set);
    }
    set.add(fn);
    return () => set.delete(fn);
  }

  close() {
    try {
      this.socket?.close();
    } catch {}
  }
}

const collectors = new Map();

const evaluate = async (cdp, sessionId, expression) => {
  const answer = await cdp.send(
    "Runtime.evaluate",
    { expression, awaitPromise: true, returnByValue: true, userGesture: true },
    sessionId,
  );
  if (answer.exceptionDetails !== undefined) {
    const details = answer.exceptionDetails;
    throw new Error(details.exception?.description ?? details.text ?? "evaluation failed");
  }
  return answer.result?.value;
};

const startServer = (root) => new Promise((resolve, reject) => {
  const server = createServer(async (request, response) => {
    try {
      const address = new URL(request.url ?? "/", "http://127.0.0.1");
      let relative = decodeURIComponent(address.pathname);
      if (relative.endsWith("/")) relative += "index.html";
      const target = path.resolve(root, `.${relative}`);
      if (target !== root && !target.startsWith(root + path.sep)) {
        response.writeHead(403);
        response.end();
        return;
      }
      let file = target;
      let status = 200;
      let found = false;
      try {
        const info = await stat(file);
        found = info.isFile();
      } catch {}
      if (!found) {
        if (path.basename(relative).includes(".")) {
          file = path.join(root, "404.html");
          status = 404;
        } else {
          file = path.join(root, "index.html");
        }
      }
      const body = await readFile(file);
      response.writeHead(status, {
        "Content-Type": CONTENT_TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      response.end(body);
    } catch {
      response.writeHead(500);
      response.end();
    }
  });
  server.on("error", reject);
  server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
});

const launchChromium = async (profile) => {
  const child = spawn(CHROMIUM, [
    "--headless=new",
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--window-size=1400,900",
    `--user-data-dir=${profile}`,
    "--remote-debugging-port=0",
    "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  let stderr = "";
  child.stderr?.on("data", (chunk) => {
    stderr += String(chunk);
  });
  const portFile = path.join(profile, "DevToolsActivePort");
  const started = Date.now();
  while (Date.now() - started < 15000) {
    if (child.exitCode !== null) throw new Error(`chromium exited early${stderr.trim() ? `: ${stderr.trim()}` : ""}`);
    if (existsSync(portFile)) {
      const lines = (await readFile(portFile, "utf8")).trim().split(/\r?\n/);
      if (lines.length >= 2) return { child, url: `ws://127.0.0.1:${lines[0]}${lines[1]}` };
    }
    await delay(50);
  }
  child.kill("SIGKILL");
  throw new Error(`chromium did not open a debugging port${stderr.trim() ? `: ${stderr.trim()}` : ""}`);
};

const measure = async (cdp, origin, size) => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const collector = { errors: [] };
  collectors.set(sessionId, collector);
  try {
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: size.width,
      height: size.height,
      deviceScaleFactor: 1,
      mobile: false,
    }, sessionId);
    const loaded = new Promise((resolve) => {
      const stop = cdp.on("Page.loadEventFired", (_params, id) => {
        if (id !== sessionId) return;
        stop();
        resolve();
      });
      setTimeout(() => {
        stop();
        resolve();
      }, 10000);
    });
    await cdp.send("Page.navigate", { url: origin }, sessionId);
    await loaded;
    await delay(SETTLE_MS);
    const measured = await evaluate(cdp, sessionId, `(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))()`);
    return { ...measured, errors: collector.errors };
  } finally {
    collectors.delete(sessionId);
    await cdp.send("Target.closeTarget", { targetId }).catch(() => {});
  }
};

const main = async () => {
  const argv = process.argv.slice(2);
  let folder = null;
  let phoneOnly = false;
  for (const arg of argv) {
    if (arg === "--phone-only") phoneOnly = true;
    else if (arg === "--help" || arg === "-h") {
      usage(0);
      return 0;
    } else if (arg.startsWith("-")) {
      usage(1);
      return 1;
    } else if (folder === null) folder = arg;
    else {
      usage(1);
      return 1;
    }
  }
  if (folder === null) {
    usage(1);
    return 1;
  }
  const root = path.resolve(folder);
  const sizes = phoneOnly ? SIZES.slice(0, 1) : SIZES;

  let server = null;
  let child = null;
  let cdp = null;
  let profile = null;
  let failed = false;
  try {
    const staticServer = await startServer(root);
    server = staticServer.server;
    const origin = `http://127.0.0.1:${staticServer.port}/`;
    profile = await mkdtemp(path.join(tmpdir(), "carlos-sizes-"));
    const launched = await launchChromium(profile);
    child = launched.child;
    cdp = new Cdp(launched.url);
    await cdp.open();
    cdp.on("Runtime.consoleAPICalled", (params, sessionId) => {
      const collector = collectors.get(sessionId);
      if (collector === undefined) return;
      if (params.type !== "error" && params.type !== "assert") return;
      const message = (params.args ?? []).map((arg) => arg.value !== undefined ? String(arg.value) : arg.description ?? arg.type).join(" ");
      collector.errors.push(`console.${params.type}: ${message}`);
    });
    cdp.on("Runtime.exceptionThrown", (params, sessionId) => {
      const collector = collectors.get(sessionId);
      if (collector === undefined) return;
      const details = params.exceptionDetails ?? {};
      collector.errors.push(`uncaught: ${details.exception?.description ?? details.text ?? "exception"}`);
    });

    for (const size of sizes) {
      const label = `${size.width}x${size.height}`;
      const measured = await measure(cdp, origin, size);
      const scrolls = measured.scrollWidth > measured.innerWidth + 1;
      const problems = [...measured.errors];
      if (scrolls) problems.unshift(`horizontal scroll (${measured.scrollWidth} > ${measured.innerWidth})`);
      if (problems.length === 0) {
        process.stdout.write(`OK   ${label}\n`);
      } else {
        failed = true;
        process.stdout.write(`FAIL ${label}: ${problems.join("; ")}\n`);
      }
    }
    return failed ? 1 : 0;
  } finally {
    cdp?.close();
    if (child !== null) {
      try {
        child.kill("SIGKILL");
      } catch {}
      const stopped = Date.now();
      while (child.exitCode === null && Date.now() - stopped < 5000) await delay(50);
    }
    if (profile !== null) await rm(profile, { recursive: true, force: true }).catch(() => {});
    server?.close();
  }
};

main().then((code) => {
  process.exitCode = code;
}).catch((error) => {
  process.stderr.write(`check-sizes: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
