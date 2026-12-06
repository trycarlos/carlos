import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { adapterScripts } from "../src/lib/frame.js";

describe("an installed app's adapter", () => {
  it("is empty without an adapter", () => {
    assert.deepEqual(adapterScripts("https://web.whatsapp.com/", null), []);
  });

  it("becomes content scripts on the entry's origin, with its runAt", () => {
    const scripts = adapterScripts("https://web.whatsapp.com/", { css: "body{}", js: "boot()", runAt: "document-start" });
    assert.deepEqual(scripts, [
      { name: "carlos-app-adapter-css", css: { code: "body{}" }, urlPatterns: ["https://web.whatsapp.com/*"], runAt: "document-start" },
      { name: "carlos-app-adapter-js", js: { code: "boot()" }, urlPatterns: ["https://web.whatsapp.com/*"], runAt: "document-start" },
    ]);
  });

  it("keeps only the parts that have code, at document-idle by default", () => {
    const scripts = adapterScripts("https://example.com/app", { css: "", js: "go()", runAt: "document-idle" });
    assert.deepEqual(scripts, [
      { name: "carlos-app-adapter-js", js: { code: "go()" }, urlPatterns: ["https://example.com/*"], runAt: "document-idle" },
    ]);
  });

  it("is empty when the entry is not a URL", () => {
    assert.deepEqual(adapterScripts("not a url", { css: "x", js: "y", runAt: "document-idle" }), []);
  });
});

import vm from "node:vm";
import { accessLine, accessScript, answerCode, handlePermission } from "../src/lib/frame.js";

/**
 * Run the access content script with stand-ins and dispatch one `carlos-access` event.
 * @param {string} token
 * @param {unknown} detail
 * @returns {string[]}
 */
const runAccess = (token, detail) => {
  /** @type {string[]} */
  const lines = [];
  /** @type {Record<string, (event: { detail?: unknown }) => void>} */
  const listeners = {};
  const context = {
    addEventListener: (/** @type {string} */ name, /** @type {(event: { detail?: unknown }) => void} */ fn) => {
      listeners[name] = fn;
    },
    console: { log: (/** @type {string} */ line) => lines.push(line) },
    location: { origin: "https://app.example" },
    JSON,
  };
  vm.runInNewContext(accessScript(token), context);
  const listener = listeners["carlos-access"];
  if (listener !== undefined) listener({ detail });
  return lines;
};

/**
 * @param {string} token
 * @param {Record<string, unknown>} access
 * @param {string} [origin]
 * @returns {string}
 */
const accessMessage = (token, access, origin = "https://app.example") => token + JSON.stringify({ access, origin });

/**
 * @param {Record<string, unknown>} request
 * @param {Record<string, unknown>} [more]
 * @returns {Event}
 */
const permissionEvent = (request, more = {}) => /** @type {Event} */ (/** @type {unknown} */ ({ permission: "media", request, ...more }));

describe("the access content script", () => {
  it("logs a frame's ask with its token, the parsed detail and the real origin", () => {
    const detail = JSON.stringify({ id: "ask-1", want: ["camera", "microphone"] });
    const lines = runAccess("tok", detail);
    assert.deepEqual(lines, ["tok" + JSON.stringify({ access: { id: "ask-1", want: ["camera", "microphone"] }, origin: "https://app.example" })]);
  });

  it("ignores a detail that is not a string, too long, or not JSON", () => {
    assert.deepEqual(runAccess("tok", { id: "ask-1", want: ["camera"] }), []);
    assert.deepEqual(runAccess("tok", "x".repeat(2001)), []);
    assert.deepEqual(runAccess("tok", "not json"), []);
  });
});

describe("an access console line", () => {
  it("reads an ask", () => {
    assert.deepEqual(accessLine("tok", accessMessage("tok", { id: "a", want: ["camera", "location"] })), {
      origin: "https://app.example",
      ask: { id: "a", want: ["camera", "location"] },
    });
  });

  it("reads a stopped use", () => {
    assert.deepEqual(accessLine("tok", accessMessage("tok", { id: "b", stopped: "location" })), {
      origin: "https://app.example",
      stopped: { id: "b", permission: "location" },
    });
  });

  it("is null for another frame's token", () => {
    assert.equal(accessLine("other", accessMessage("tok", { id: "a", want: ["camera"] })), null);
  });

  it("is null for malformed JSON, shapes, ids and lengths", () => {
    assert.equal(accessLine("tok", "tok{"), null);
    assert.equal(accessLine("tok", accessMessage("tok", { want: ["camera"] })), null);
    assert.equal(accessLine("tok", accessMessage("tok", { id: "a", want: [] })), null);
    assert.equal(accessLine("tok", accessMessage("tok", { id: "a", want: ["camera", "camera"] })), null);
    assert.equal(accessLine("tok", accessMessage("tok", { id: "x".repeat(65), want: ["camera"] })), null);
    assert.equal(accessLine("tok", accessMessage("tok", { id: "a", want: ["camera"], note: "x".repeat(2001) })), null);
    assert.equal(accessLine("tok", accessMessage("tok", { id: "a", stopped: "clipboard-read" })), null);
  });

  it("is null for a permission the protocol does not know", () => {
    assert.equal(accessLine("tok", accessMessage("tok", { id: "a", want: ["microphone", "geolocation"] })), null);
    assert.equal(accessLine("tok", accessMessage("tok", { id: "a", want: ["camera"], stopped: "location" })), null);
  });
});

describe("the answer code", () => {
  /**
   * @param {string} code
   * @returns {Record<string, unknown>}
   */
  const answerOf = (code) => {
    /** @type {Array<{ detail: string }>} */
    const events = [];
    const context = {
      window: { dispatchEvent: (/** @type {{ detail: string }} */ event) => events.push(event) },
      CustomEvent: class {
        /** @param {string} type @param {{ detail: string }} init */
        constructor(type, init) {
          this.type = type;
          this.detail = init.detail;
        }
      },
      JSON,
    };
    vm.runInNewContext(code, context);
    return JSON.parse(events[0].detail);
  };

  it("dispatches carlos-access-answer with the id and the answer as JSON text", () => {
    assert.deepEqual(answerOf(answerCode("a", true)), { id: "a", allowed: true });
    assert.deepEqual(answerOf(answerCode("b", false)), { id: "b", allowed: false });
  });
});

describe("a frame's permission request", () => {
  it("allows a download", () => {
    /** @type {string[]} */
    const calls = [];
    /** @type {Record<string, () => void>} */
    const request = { allow: () => calls.push("allow"), deny: () => calls.push("deny") };
    handlePermission(/** @type {Event} */ (/** @type {unknown} */ ({ permission: "download", request })), () => undefined);
    assert.deepEqual(calls, ["allow"]);
  });

  it("allows media only while allowMedia says so", () => {
    /** @type {string[]} */
    const allowed = [];
    const request = { allow: () => allowed.push("allow"), deny: () => allowed.push("deny") };
    handlePermission(permissionEvent(request), () => undefined, () => true);
    assert.deepEqual(allowed, ["allow"]);
    /** @type {string[]} */
    const denied = [];
    const second = { allow: () => denied.push("allow"), deny: () => denied.push("deny") };
    handlePermission(permissionEvent(second), () => undefined, () => false);
    assert.deepEqual(denied, ["deny"]);
  });

  it("denies every other permission", () => {
    /** @type {string[]} */
    const calls = [];
    const request = { allow: () => calls.push("allow"), deny: () => calls.push("deny") };
    handlePermission(permissionEvent(request, { permission: "geolocation" }), () => undefined, () => true);
    assert.deepEqual(calls, ["deny"]);
  });
});
