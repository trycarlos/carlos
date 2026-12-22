import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

/** The DevTools domains: no file outside engine/chromium/ names one of their methods or events. */
const DOMAINS = [
  "Target", "Page", "Runtime", "Network", "Browser", "Storage", "Input", "Emulation",
  "SystemInfo", "Tracing", "WebMCP", "DOM", "Performance", "LayerTree", "Animation", "Log",
  "Fetch", "Security", "ServiceWorker",
];

/** Every file under a folder, relative to the backend root. */
const walk = (folder: string): string[] => {
  const found: string[] = [];
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const path = folder + "/" + entry.name;
    if (entry.isDirectory()) found.push(...walk(path));
    else if (entry.isFile()) found.push(path);
  }
  return found;
};

/** The files the boundary covers: the backend's own sources, outside the engine and the tools. */
const checkedFiles = (): string[] => ["backend.ts", "contract.ts", "services.ts", ...walk("src"), ...walk("host")];

/**
 * The imports from engine/chromium/ that stay, each for a reason: app.ts makes the default engine,
 * and keeps the compatibility getter that still answers a Cdp for tests and tools.
 */
const ALLOWED_IMPORTS: Record<string, string> = {
  "src/app.ts -> engine/chromium/engine.ts":
    "ChromiumApp makes the default Chromium engine",
  "src/app.ts -> engine/chromium/cdp.ts":
    "the compatibility cdp getter still answers a Cdp for tests and tools",
};

/** Each import or export specifier in a file. */
const specifiersOf = (text: string): string[] => {
  const found: string[] = [];
  const pattern = /(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g;
  for (const match of text.matchAll(pattern)) {
    const specifier = match[1];
    if (specifier !== undefined) found.push(specifier);
  }
  return found;
};

describe("the engine boundary", () => {
  it("keeps every DevTools method and event string inside engine/chromium/", () => {
    const domains = DOMAINS.join("|");
    const quoted = new RegExp("([\"'`])((?:" + domains + ")\\.[A-Za-z][A-Za-z0-9]*)\\1");
    const offenders: string[] = [];
    for (const file of checkedFiles()) {
      const lines = readFileSync(join(root, file), "utf8").split("\n");
      for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index] ?? "";
        const match = quoted.exec(line);
        if (match !== null) offenders.push(file + ":" + String(index + 1) + ": " + match[0]);
      }
    }
    assert.deepEqual(offenders, [], "files outside engine/chromium/ speak the DevTools protocol");
  });

  it("keeps imports from engine/chromium/ to the default engine and the compatibility Cdp getter", () => {
    const offenders: string[] = [];
    for (const file of checkedFiles()) {
      const text = readFileSync(join(root, file), "utf8");
      for (const specifier of specifiersOf(text)) {
        if (!specifier.startsWith(".")) continue;
        const target = relative(root, resolve(root, dirname(file), specifier)).split("\\").join("/");
        if (!target.startsWith("engine/chromium/")) continue;
        const key = file + " -> " + target;
        if (ALLOWED_IMPORTS[key] === undefined) offenders.push(key);
      }
    }
    assert.deepEqual(offenders, [], "files outside the allowed two import Chromium's own implementation");
  });
});
