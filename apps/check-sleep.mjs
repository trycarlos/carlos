#!/usr/bin/env node
/**
 * @file Proves that an app comes back as it was after carlOS puts it to sleep: it serves the built
 * bundle, opens it in headless Chromium through the host API's stand-in, leaves it mid-task, closes
 * its frame, starts it again at the same address in a new one (a fresh sessionStorage, the same
 * localStorage), and compares the screen, the controls, the focus and the scroll. One line per
 * difference; exit 1 if any, 0 if the same. Plain Node and Chromium's DevTools protocol, no package.
 *
 * Usage: node apps/check-sleep.mjs <bundle folder> [--steps file]
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";

const CHROMIUM = "/usr/bin/chromium";
const QUIET_MS = 500;
const SETTLE_CAP_MS = 10000;
const SNAPSHOT = `(() => {
  const describe = (el) => {
    const tag = el.tagName.toLowerCase();
    const id = el.getAttribute("id");
    if (id) return "#" + id;
    const name = el.getAttribute("name");
    if (name) return tag + "[name=" + name + "]";
    const aria = el.getAttribute("aria-label");
    if (aria) return tag + "[aria-label=" + aria + "]";
    const cls = typeof el.className === "string" ? el.className.trim().split(/\\s+/).filter(Boolean) : [];
    return tag + (cls.length ? "." + cls.join(".") : "");
  };
  const pathOf = (el) => {
    const parts = [];
    let node = el;
    while (node && node.nodeType === 1) {
      const parent = node.parentElement;
      if (parent) {
        const index = Array.prototype.indexOf.call(parent.children, node);
        parts.unshift(node.tagName.toLowerCase() + ":" + index);
        node = parent;
      } else {
        const root = node.getRootNode ? node.getRootNode() : null;
        if (root && root.host) {
          parts.unshift(node.tagName.toLowerCase() + "@shadow");
          node = root.host;
        } else {
          parts.unshift(node.tagName.toLowerCase());
          break;
        }
      }
    }
    return parts.join("/");
  };
  const visit = (fn) => {
    const seen = new Set();
    const walk = (root) => {
      if (seen.has(root)) return;
      seen.add(root);
      let elements = [];
      try { elements = Array.prototype.slice.call(root.querySelectorAll("*")); } catch {}
      for (const el of elements) {
        fn(el);
        if (el.shadowRoot) walk(el.shadowRoot);
      }
    };
    walk(document);
  };
  const shown = (el) => {
    if (el.hidden) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") return false;
    if (cs.clip && cs.clip !== "auto") return false;
    if (cs.clipPath && cs.clipPath !== "none") return false;
    return true;
  };
  const parts = [];
  const text = (node) => {
    if (node.nodeType === 3) {
      const value = (node.nodeValue || "").replace(/\\s+/g, " ").trim();
      if (value) parts.push(value);
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node;
    const tag = el.tagName.toLowerCase();
    if (tag === "script" || tag === "style" || tag === "template" || tag === "noscript") return;
    if (!shown(el)) return;
    if (tag === "input" || tag === "textarea" || tag === "select") return;
    if (el.shadowRoot) {
      for (const child of el.shadowRoot.childNodes) text(child);
      return;
    }
    for (const child of el.childNodes) text(child);
  };
  if (document.body) text(document.body);
  const inputs = [];
  visit((el) => {
    const tag = el.tagName.toLowerCase();
    if (tag !== "input" && tag !== "textarea") return;
    inputs.push({ element: describe(el) + " " + pathOf(el), value: el.value });
  });
  let active = document.activeElement;
  while (active && active.shadowRoot && active.shadowRoot.activeElement) active = active.shadowRoot.activeElement;
  const focused = { tag: active ? active.tagName.toLowerCase() : null, id: null, name: null };
  let node = active;
  while (node && node.nodeType === 1) {
    const id = node.getAttribute("id");
    if (id) { focused.id = id; break; }
    const name = node.getAttribute("name");
    if (name) { focused.name = name; break; }
    const root = node.getRootNode ? node.getRootNode() : null;
    node = node.parentElement || (root && root.host ? root.host : null);
  }
  const scroll = [];
  visit((el) => {
    if (el.scrollTop > 0) scroll.push({ element: describe(el) + " " + pathOf(el), top: el.scrollTop });
  });
  return { url: location.pathname + location.search, text: parts.join(" "), inputs: inputs, focus: focused, scroll: scroll };
})()`;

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
  out.write("usage: node apps/check-sleep.mjs <bundle folder> [--steps file]\n");
  process.exitCode = code;
};

const short = (value) => {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  const one = text.replace(/\s+/g, " ");
  return JSON.stringify(one.length > 160 ? one.slice(0, 157) + "..." : one);
};

const compare = (before, after) => {
  const differences = [];
  if (before.url !== after.url) differences.push(`url: ${short(before.url)} -> ${short(after.url)}`);
  if (before.text !== after.text) differences.push(`text: ${short(before.text)} -> ${short(after.text)}`);
  const inputs = Math.max(before.inputs.length, after.inputs.length);
  for (let index = 0; index < inputs; index += 1) {
    const old = before.inputs[index];
    const now = after.inputs[index];
    if (old === undefined) differences.push(`input ${now.element}: (none) -> ${short(now.value)}`);
    else if (now === undefined) differences.push(`input ${old.element}: ${short(old.value)} -> (none)`);
    else if (old.value !== now.value) differences.push(`input ${old.element}: ${short(old.value)} -> ${short(now.value)}`);
  }
  if (JSON.stringify(before.focus) !== JSON.stringify(after.focus)) differences.push(`focus: ${JSON.stringify(before.focus)} -> ${JSON.stringify(after.focus)}`);
  const oldScroll = new Map(before.scroll.map((entry) => [entry.element, entry.top]));
  const newScroll = new Map(after.scroll.map((entry) => [entry.element, entry.top]));
  for (const entry of before.scroll) {
    const top = newScroll.get(entry.element);
    if (top === undefined) differences.push(`scroll ${entry.element}: ${entry.top} -> (none)`);
    else if (top !== entry.top) differences.push(`scroll ${entry.element}: ${entry.top} -> ${top}`);
  }
  for (const entry of after.scroll) {
    if (!oldScroll.has(entry.element)) differences.push(`scroll ${entry.element}: (none) -> ${entry.top}`);
  }
  return differences;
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

const installHelpers = async (cdp, sessionId) => {
  await evaluate(cdp, sessionId, `(() => {
    window.__sleepQuery = (selector) => {
      const matches = [];
      const seen = new Set();
      const walk = (root) => {
        if (seen.has(root)) return;
        seen.add(root);
        let found = [];
        try { found = Array.prototype.slice.call(root.querySelectorAll(selector)); } catch { return; }
        matches.push(...found);
        let elements = [];
        try { elements = Array.prototype.slice.call(root.querySelectorAll("*")); } catch {}
        for (const el of elements) if (el.shadowRoot) walk(el.shadowRoot);
      };
      walk(document);
      return matches[0] ?? null;
    };
    window.__sleepEditable = (el) => {
      if (!el) return null;
      const tag = el.tagName ? el.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || el.isContentEditable) return el;
      const inner = el.querySelector("input, textarea, [contenteditable]");
      if (inner) return inner;
      if (el.shadowRoot) {
        const shadow = el.shadowRoot.querySelector("input, textarea, [contenteditable]");
        if (shadow) return shadow;
      }
      return el;
    };
    if (window.__sleepMutations === undefined) {
      window.__sleepMutations = 0;
      new MutationObserver(() => { window.__sleepMutations += 1; }).observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
    }
    return true;
  })()`);
};

const settle = async (cdp, sessionId) => {
  const started = Date.now();
  await installHelpers(cdp, sessionId);
  let last = await evaluate(cdp, sessionId, "window.__sleepMutations");
  let quiet = Date.now();
  while (Date.now() - started < SETTLE_CAP_MS) {
    await delay(100);
    const count = await evaluate(cdp, sessionId, "window.__sleepMutations");
    if (count !== last) {
      last = count;
      quiet = Date.now();
    } else if (Date.now() - quiet >= QUIET_MS) {
      return;
    }
  }
};

const runStep = async (cdp, sessionId, step) => {
  if (step === null || typeof step !== "object") throw new Error(`a step is not an object: ${JSON.stringify(step)}`);
  if (typeof step.click === "string") {
    const clicked = await evaluate(cdp, sessionId, `(() => {
      const el = window.__sleepQuery(${JSON.stringify(step.click)});
      if (!el) return false;
      el.click();
      return true;
    })()`);
    if (!clicked) throw new Error(`click: no element matches ${step.click}`);
    return;
  }
  if (Array.isArray(step.type) && step.type.length === 2) {
    const [selector, value] = step.type.map(String);
    const typed = await evaluate(cdp, sessionId, `(() => {
      const el = window.__sleepEditable(window.__sleepQuery(${JSON.stringify(selector)}));
      if (!el) return false;
      el.focus();
      if (el.isContentEditable) el.textContent = ${JSON.stringify(value)};
      else el.value = ${JSON.stringify(value)};
      el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: ${JSON.stringify(value)} }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    })()`);
    if (!typed) throw new Error(`type: no editable element matches ${selector}`);
    return;
  }
  if (Array.isArray(step.scroll) && step.scroll.length === 2) {
    const selector = String(step.scroll[0]);
    const top = Number(step.scroll[1]) || 0;
    const scrolled = await evaluate(cdp, sessionId, `(() => {
      const el = window.__sleepQuery(${JSON.stringify(selector)});
      if (!el) return false;
      el.scrollTop = ${top};
      el.dispatchEvent(new Event("scroll", { bubbles: true }));
      return true;
    })()`);
    if (!scrolled) throw new Error(`scroll: no element matches ${selector}`);
    return;
  }
  throw new Error(`unknown step: ${JSON.stringify(step)}`);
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
    "--window-size=900,700",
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

const openApp = async (cdp, url, resumed, steps) => {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  const collector = { errors: [] };
  collectors.set(sessionId, collector);
  try {
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `window.__carlosDev = ${JSON.stringify({ window: "w1", resumed })};`,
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
      }, SETTLE_CAP_MS);
    });
    await cdp.send("Page.navigate", { url }, sessionId);
    await loaded;
    await settle(cdp, sessionId);
    for (const step of steps ?? []) {
      await runStep(cdp, sessionId, step);
      await settle(cdp, sessionId);
    }
    const snapshot = await evaluate(cdp, sessionId, SNAPSHOT);
    return { snapshot, errors: collector.errors };
  } finally {
    collectors.delete(sessionId);
    await cdp.send("Target.closeTarget", { targetId }).catch(() => {});
  }
};

const main = async () => {
  const argv = process.argv.slice(2);
  let folder = null;
  let stepsFile = null;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--steps") {
      stepsFile = argv[index + 1];
      index += 1;
      if (stepsFile === undefined) {
        usage(1);
        return 1;
      }
    } else if (arg === "--help" || arg === "-h") {
      usage(0);
      return 0;
    } else if (arg.startsWith("-")) {
      usage(1);
      return 1;
    } else if (folder === null) {
      folder = arg;
    } else {
      usage(1);
      return 1;
    }
  }
  if (folder === null) {
    usage(1);
    return 1;
  }
  const root = path.resolve(folder);
  const steps = stepsFile === null ? null : JSON.parse(await readFile(path.resolve(stepsFile), "utf8"));
  if (steps !== null && !Array.isArray(steps)) throw new Error("--steps must hold an array of steps");

  let server = null;
  let child = null;
  let cdp = null;
  let profile = null;
  try {
    const staticServer = await startServer(root);
    server = staticServer.server;
    const origin = `http://127.0.0.1:${staticServer.port}/`;
    profile = await mkdtemp(path.join(tmpdir(), "carlos-sleep-"));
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

    const before = await openApp(cdp, origin, false, steps);
    const again = new URL(before.snapshot.url, origin).href;
    const after = await openApp(cdp, again, true, null);

    const errors = [...before.errors, ...after.errors];
    const differences = compare(before.snapshot, after.snapshot);
    for (const error of errors) process.stdout.write(`${error}\n`);
    for (const difference of differences) process.stdout.write(`${difference}\n`);
    return errors.length > 0 || differences.length > 0 ? 1 : 0;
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
  process.stderr.write(`check-sleep: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
