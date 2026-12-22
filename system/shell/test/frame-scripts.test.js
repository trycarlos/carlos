/**
 * @file The content scripts each frame kind gets. The fixture records the descriptors the views
 * built before the layers registry (whose code was checked equal when the registry came in): the
 * registry and its adapter keep the same names, patterns and flags in the same order, each with
 * code. A layer's code is its own module's to test; the fixture keeps none of it.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { parseFilters } from "../src/lib/filters.js";
import { layersFor } from "../src/lib/frame-kinds.js";
import { addLayers } from "../src/attach/frame-layers.js";

/** @import { FrameHandle } from "../src/attach/frame-handle.js" */

const recorded = JSON.parse(readFileSync(new URL("./fixtures/frame-scripts.json", import.meta.url), "utf8"));
const { token, origin, componentOrigin, previewAddress, entry, adapter, filters, patterns } = recorded.context;
const parsed = parseFilters(filters);

/**
 * The descriptors a kind's layers become, collected through the frame handle's add-scripts path.
 * @param {"tab" | "private" | "site" | "app" | "component" | "preview"} kind
 * @param {Record<string, unknown>} context
 * @returns {unknown[]}
 */
const collect = (kind, context) => {
  /** @type {unknown[]} */
  const scripts = [];
  const handle = /** @type {FrameHandle} */ (/** @type {unknown} */ ({
    canAddScripts: () => true,
    addScripts: (/** @type {unknown[]} */ list) => {
      scripts.push(...list);
      return Promise.resolve();
    },
  }));
  addLayers(handle, layersFor(kind, /** @type {import("../src/lib/layers/index.js").LayerContext} */ (context)), /** @type {import("../src/lib/layers/index.js").LayerContext} */ (context));
  return scripts;
};

/** @returns {Record<string, unknown[]>} */
const build = () => {
  const tab = collect("tab", { token, filters: parsed });
  return {
    tab,
    private: collect("private", { token, filters: parsed }),
    site: collect("site", { token, filters: parsed, entry, adapter }),
    app: collect("app", { token, origin, uses: ["bluetooth"], urlPatterns: patterns }),
    component: collect("component", { token, origin: componentOrigin, uses: [] }),
    preview: collect("preview", { token, origin: previewAddress, uses: [] }),
  };
};

describe("the content scripts of each frame kind", () => {
  const actual = build();
  for (const kind of ["tab", "private", "site", "app", "component", "preview"]) {
    it(kind + " keeps its recorded descriptors", () => {
      const shapes = actual[kind].map((script) => {
        const descriptor = /** @type {Record<string, unknown>} */ (script);
        /** @type {Record<string, unknown>} */
        const shape = { ...descriptor };
        for (const key of ["js", "css"]) {
          const part = /** @type {{ code?: unknown } | undefined} */ (descriptor[key]);
          if (part === undefined) continue;
          assert.ok(typeof part.code === "string" && part.code.length > 0, kind + ": " + String(descriptor.name) + " has code");
          shape[key] = { code: "…" };
        }
        return shape;
      });
      assert.deepEqual(shapes, recorded.kinds[kind]);
    });
  }
});
