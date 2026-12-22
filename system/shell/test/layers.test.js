/**
 * @file The layers registry's checks: every entry declares its shape, the kinds table names only
 * registry entries, every overload is listed in one place, and a page script's global overloads
 * live under src/lib/layers/ (or the backend-delivered scriptlets in src/lib/scriptlets.js).
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { FRAME_KINDS, layersFor } from "../src/lib/frame-kinds.js";
import { LAYERS, LAYER_LIST, backendLayers } from "../src/lib/layers/index.js";

const src = join(dirname(fileURLToPath(import.meta.url)), "..", "src");

/** @param {string} dir @returns {string[]} */
const filesIn = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? filesIn(path) : [path];
});

/** @param {string} path @returns {string} */
const relativeOf = (path) => relative(src, path).split(sep).join("/");

/** Page scripts whose one-off code runs in a page and sets its own marker there. @type {Map<string, string>} */
const ALLOWED = new Map([
  ["lib/browser-find.js", "the find-in-page one-off script writes its own window.__carlosFind in the page it runs in"],
  ["lib/reader.js", "the reader one-off script bundles Readability, which sets window.__carlosReadability in the page it runs in"],
]);

const GLOBAL_OVERLOAD = [
  /Object\.defineProperty\(\s*(?:navigator|window)\b/,
  /\bnavigator\.[A-Za-z_$][\w$]*\s*=(?!=)/,
  /\bwindow\.[A-Za-z_$][\w$]*\s*=(?!=)/,
  /\.prototype\.[A-Za-z_$][\w$]*\s*=(?!=)/,
];

const REQUIRED = ["name", "world", "runAt", "allFrames", "matchAboutBlank", "kinds", "replaces", "wraps", "listens", "answers"];

describe("the layers registry", () => {
  it("gives every layer its fields, a non-empty kind list and a unique name", () => {
    assert.equal(LAYER_LIST.length, Object.keys(LAYERS).length);
    /** @type {Set<string>} */
    const names = new Set();
    for (const [key, layer] of Object.entries(LAYERS)) {
      assert.equal(layer.name, key);
      assert.equal(names.has(layer.name), false, "duplicate layer name: " + layer.name);
      names.add(layer.name);
      for (const field of REQUIRED) assert.equal(field in layer, true, layer.name + " is missing " + field);
      assert.equal(["main", "isolated", "css"].includes(layer.world), true, layer.name + " has an unknown world");
      assert.equal(Array.isArray(layer.kinds) && layer.kinds.length > 0, true, layer.name + " has no kinds");
      for (const value of [layer.kinds, layer.replaces, layer.wraps, layer.listens]) {
        assert.equal(Array.isArray(value), true, layer.name + " has a non-array list");
      }
      assert.equal(typeof layer.answers, "string");
      if (layer.deliveredBy === "backend" && layer.name === "scriptlets") {
        assert.equal("source" in layer, false, layer.name + " is compiled by lib/filters.js and has no page source");
      } else {
        assert.equal(typeof layer.source, "function", layer.name + " has no source builder");
      }
    }
  });

  it("finds every layer the kinds table names and orders only its kind's layers", () => {
    assert.deepEqual(Object.keys(FRAME_KINDS).sort(), ["app", "companion", "component", "preview", "private", "site", "tab"]);
    for (const [kind, definition] of Object.entries(FRAME_KINDS)) {
      assert.equal(["blocklist", "own-origin", "own-hosts", null].includes(definition.interceptor), true, kind + " has an unknown interceptor");
      assert.equal(typeof definition.partition({ id: "one", component: "home", session: 0 }), "string");
      for (const name of definition.layers) assert.notEqual(LAYERS[name], undefined, kind + " names an unknown layer: " + name);
      const layers = layersFor(/** @type {import("../src/lib/frame-kinds.js").FrameKind} */ (kind), { uses: ["bluetooth"] });
      assert.deepEqual(layers.map((layer) => layer.name), [...definition.layers]);
      for (const layer of layers) assert.equal(layer.kinds.includes(kind), true, layer.name + " does not declare " + kind);
    }
  });

  it("lists every overload in one visible set", () => {
    const listing = LAYER_LIST.map((layer) => ({ name: layer.name, replaces: layer.replaces, wraps: layer.wraps }));
    assert.deepEqual(listing, [
      { name: "shortcuts", replaces: [], wraps: [] },
      { name: "links", replaces: [], wraps: [] },
      { name: "fields", replaces: [], wraps: [] },
      { name: "access-relay", replaces: [], wraps: [] },
      { name: "pull", replaces: [], wraps: [] },
      { name: "selection", replaces: [], wraps: [] },
      { name: "no-menu", replaces: [], wraps: [] },
      { name: "cosmetics", replaces: [], wraps: [] },
      { name: "adapter", replaces: [], wraps: [] },
      { name: "host-relay", replaces: [], wraps: [] },
      { name: "host-client", replaces: [], wraps: [] },
      { name: "web-bluetooth", replaces: ["navigator.bluetooth", "BluetoothUUID"], wraps: [] },
      { name: "notifications", replaces: ["window.Notification", "ServiceWorkerRegistration.prototype.showNotification"], wraps: ["navigator.permissions.query"] },
      {
        name: "access",
        replaces: [],
        wraps: [
          "navigator.mediaDevices.getUserMedia",
          "navigator.getUserMedia",
          "navigator.webkitGetUserMedia",
          "navigator.geolocation.getCurrentPosition",
          "navigator.geolocation.watchPosition",
          "navigator.clipboard.read",
          "navigator.clipboard.readText",
          "MediaStreamTrack.prototype.stop",
        ],
      },
      { name: "scriptlets", replaces: [], wraps: ["JSON.parse", "Response.prototype.json"] },
    ]);
  });

  it("answers the backend-delivered layers' code in registry order", () => {
    const built = backendLayers({ hosts: ["news.example"] });
    assert.deepEqual(built.map((layer) => layer.name), ["notifications", "access"]);
    assert.ok(built[0]?.code.includes('["news.example"]'));
    assert.equal(built[1]?.code, LAYERS["access"]?.source?.({}));
    assert.deepEqual(backendLayers({ hosts: [] }).map((layer) => layer.name), ["notifications", "access"]);
  });

  it("keeps global overloads under the layers (and the backend's scriptlets)", () => {
    /** @type {string[]} */
    const offenders = [];
    for (const path of filesIn(src)) {
      if (!path.endsWith(".js")) continue;
      const file = relativeOf(path);
      if (file.startsWith("lib/layers/") || file === "lib/scriptlets.js") continue;
      if (ALLOWED.has(file)) continue;
      const text = readFileSync(path, "utf8");
      for (const pattern of GLOBAL_OVERLOAD) {
        const match = pattern.exec(text);
        if (match !== null) offenders.push(file + ": " + match[0]);
      }
    }
    assert.deepEqual(offenders, []);
  });
});
