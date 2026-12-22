import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runInNewContext } from "node:vm";
import { ACCESS_ANSWER_EVENT, ACCESS_EVENT, access, accessShim } from "../src/lib/layers/access.js";

/**
 * @param {number} ms
 * @returns {Promise<void>}
 */
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @param {() => boolean} check
 * @param {number} ms
 * @returns {Promise<boolean>}
 */
const waitFor = async (check, ms) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (check()) return true;
    await delay(5);
  }
  return false;
};

/** @typedef {{ id: string, want: string[] }} Ask */
/** @typedef {{ id: string, stopped: string }} Report */

class FakeTrack {
  /** @param {string} kind */
  constructor(kind) {
    this.kind = kind;
    this.label = "fake";
    this.readyState = "live";
    /** @type {Map<string, Array<() => void>>} */
    this.handlers = new Map();
  }

  /** @param {string} type @param {() => void} handler */
  addEventListener(type, handler) {
    const list = this.handlers.get(type) ?? [];
    list.push(handler);
    this.handlers.set(type, list);
  }

  removeEventListener() {}

  stop() {
    this.readyState = "ended";
    for (const handler of this.handlers.get("ended") ?? []) handler();
  }
}

class FakeStream {
  /** @param {FakeTrack[]} tracks */
  constructor(tracks) {
    this.tracks = tracks;
  }

  /** @returns {FakeTrack[]} */
  getTracks() {
    return this.tracks;
  }
}

/**
 * @typedef {{
 *   context: Record<string, unknown>,
 *   asks: Ask[],
 *   reports: Report[],
 *   mediaCalls: unknown[],
 *   geoCalls: string[],
 *   cleared: number[],
 *   clipboardCalls: string[],
 *   streams: FakeStream[],
 * }} World
 */

/**
 * @typedef {{
 *   respond?: (ask: Ask, answer: (allowed: boolean) => void) => void,
 *   timeoutMs?: number,
 * }} WorldOptions
 */

/**
 * @param {WorldOptions} options
 * @returns {World}
 */
const makeWorld = (options) => {
  /** @type {Ask[]} */
  const asks = [];
  /** @type {Report[]} */
  const reports = [];
  /** @type {unknown[]} */
  const mediaCalls = [];
  /** @type {string[]} */
  const geoCalls = [];
  /** @type {number[]} */
  const cleared = [];
  /** @type {string[]} */
  const clipboardCalls = [];
  /** @type {FakeStream[]} */
  const streams = [];
  /** @type {Map<string, Array<(event: { type: string, detail?: string }) => void>>} */
  const listeners = new Map();
  let serial = 0;
  let watchSerial = 0;
  const respond = options.respond ?? ((_ask, answer) => answer(false));

  const mediaDevices = {
    /** @param {{ audio?: boolean, video?: boolean }} constraints */
    getUserMedia: (constraints) => {
      mediaCalls.push(constraints);
      /** @type {FakeTrack[]} */
      const tracks = [];
      if (constraints && constraints.audio) tracks.push(new FakeTrack("audio"));
      if (constraints && constraints.video) tracks.push(new FakeTrack("video"));
      const stream = new FakeStream(tracks);
      streams.push(stream);
      return Promise.resolve(stream);
    },
  };
  const geolocation = {
    /** @param {(position: unknown) => void} success */
    getCurrentPosition: (success) => {
      geoCalls.push("get");
      setTimeout(() => success({ coords: { latitude: 1.25, longitude: 2.5, accuracy: 5 } }), 0);
    },
    /** @param {(position: unknown) => void} success */
    watchPosition: (success) => {
      const id = ++watchSerial;
      geoCalls.push("watch:" + String(id));
      setTimeout(() => success({ coords: { latitude: 1.25, longitude: 2.5, accuracy: 5 } }), 0);
      return id;
    },
    /** @param {number} id */
    clearWatch: (id) => {
      cleared.push(id);
    },
  };
  const clipboard = {
    readText: () => {
      clipboardCalls.push("readText");
      return Promise.resolve("clipboard text");
    },
    read: () => {
      clipboardCalls.push("read");
      return Promise.resolve([{ types: ["text/plain"] }]);
    },
    writeText: () => {
      clipboardCalls.push("writeText");
      return Promise.resolve();
    },
  };

  /** @type {Record<string, unknown>} */
  const context = {};
  context["window"] = context;
  context["crypto"] = { randomUUID: () => "id-" + String(++serial) };
  context["console"] = console;
  context["setTimeout"] = setTimeout;
  context["clearTimeout"] = clearTimeout;
  context["DOMException"] = class extends Error {
    /** @param {string} message @param {string} name */
    constructor(message, name) {
      super(message);
      this.name = name;
    }
  };
  context["CustomEvent"] = class {
    /** @param {string} type @param {{ detail?: string }} [init] */
    constructor(type, init) {
      this.type = type;
      this.detail = init?.detail;
    }
  };
  context["addEventListener"] = (/** @type {string} */ type, /** @type {(event: { type: string, detail?: string }) => void} */ handler) => {
    const list = listeners.get(type) ?? [];
    list.push(handler);
    listeners.set(type, list);
  };
  context["removeEventListener"] = (/** @type {string} */ type, /** @type {(event: { type: string, detail?: string }) => void} */ handler) => {
    listeners.set(type, (listeners.get(type) ?? []).filter((entry) => entry !== handler));
  };
  context["dispatchEvent"] = (/** @type {{ type: string, detail?: string }} */ event) => {
    if (event.type === ACCESS_EVENT && typeof event.detail === "string") {
      /** @type {Record<string, unknown> | null} */
      let detail = null;
      try {
        detail = JSON.parse(event.detail);
      } catch {
        detail = null;
      }
      if (detail !== null && Array.isArray(detail["want"])) {
        const ask = { id: String(detail["id"]), want: (/** @type {unknown[]} */ (detail["want"])).map(String) };
        asks.push(ask);
        respond(ask, (allowed) => {
          (/** @type {(event: unknown) => boolean} */ (context["dispatchEvent"]))(new (/** @type {new (type: string, init: { detail: string }) => { type: string, detail: string }} */ (context["CustomEvent"]))(ACCESS_ANSWER_EVENT, {
            detail: JSON.stringify({ id: ask.id, allowed }),
          }));
        });
      } else if (detail !== null && typeof detail["stopped"] === "string") {
        reports.push({ id: String(detail["id"]), stopped: detail["stopped"] });
      }
    }
    for (const handler of (listeners.get(event.type) ?? []).slice()) {
      try {
        handler(event);
      } catch {
        // A failing listener does not stop the event, as in the browser.
      }
    }
    return true;
  };
  context["navigator"] = {
    mediaDevices,
    geolocation,
    clipboard,
    getUserMedia: () => {
      throw new Error("the shim should route the legacy call through getUserMedia");
    },
  };
  runInNewContext(accessShim(options.timeoutMs ?? 120000), context);
  return { context, asks, reports, mediaCalls, geoCalls, cleared, clipboardCalls, streams };
};

/**
 * @param {World} world
 * @returns {{ getUserMedia: (constraints: { audio?: boolean, video?: boolean }) => Promise<FakeStream> }}
 */
const mediaOf = (world) =>
  /** @type {{ mediaDevices: { getUserMedia: (constraints: { audio?: boolean, video?: boolean }) => Promise<FakeStream> } }} */ (world.context["navigator"]).mediaDevices;

/**
 * @param {World} world
 * @returns {{
 *   getCurrentPosition: (success: (position: unknown) => void, failure?: (error: Record<string, unknown>) => void, options?: unknown) => void,
 *   watchPosition: (success: (position: unknown) => void, failure?: (error: unknown) => void) => number,
 *   clearWatch: (id: number) => void,
 * }}
 */
const geoOf = (world) =>
  /** @type {{ geolocation: { getCurrentPosition: (success: (position: unknown) => void, failure?: (error: Record<string, unknown>) => void, options?: unknown) => void, watchPosition: (success: (position: unknown) => void, failure?: (error: unknown) => void) => number, clearWatch: (id: number) => void } }} */ (world.context["navigator"]).geolocation;

/**
 * @param {World} world
 * @returns {{ readText: () => Promise<string>, read: () => Promise<unknown[]>, writeText: () => Promise<void> }}
 */
const clipboardOf = (world) =>
  /** @type {{ clipboard: { readText: () => Promise<string>, read: () => Promise<unknown[]>, writeText: () => Promise<void> } }} */ (world.context["navigator"]).clipboard;

describe("the access layer", () => {
  it("builds the shim from its source", () => {
    assert.equal(access.source?.({}), accessShim());
  });

  it("refuses media when the shell refuses, before calling the real getUserMedia", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(false), 0) });
    await assert.rejects(mediaOf(world).getUserMedia({ audio: true }), (error) => /** @type {{ name: string }} */ (error).name === "NotAllowedError");
    assert.deepEqual(world.asks.map((ask) => ask.want), [["microphone"]]);
    assert.equal(world.mediaCalls.length, 0);
  });

  it("calls the real getUserMedia when allowed, and reports each kind once all its tracks ended", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(true), 0) });
    const stream = await mediaOf(world).getUserMedia({ audio: true, video: true });
    assert.deepEqual(world.asks.map((ask) => ask.want), [["camera", "microphone"]]);
    assert.equal(world.mediaCalls.length, 1);
    assert.deepEqual(stream.getTracks().map((track) => track.kind), ["audio", "video"]);
    for (const track of stream.getTracks()) track.stop();
    assert.deepEqual(world.reports.map((report) => report.stopped).sort(), ["camera", "microphone"]);
  });

  it("calls the original directly when no camera or microphone was asked for", async () => {
    const world = makeWorld({ respond: (_ask, answer) => answer(true) });
    const stream = await mediaOf(world).getUserMedia({});
    assert.equal(world.asks.length, 0);
    assert.equal(world.mediaCalls.length, 1);
    assert.equal(stream.getTracks().length, 0);
  });

  it("covers the legacy getUserMedia through the same ask", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(true), 0) });
    const legacy = /** @type {{ getUserMedia?: (constraints: { audio: boolean }, success: (stream: FakeStream) => void, failure: (error: unknown) => void) => void }} */ (world.context["navigator"]).getUserMedia;
    assert.equal(typeof legacy, "function");
    /** @type {{ stream: FakeStream | null }} */
    const got = { stream: null };
    await new Promise((resolve, reject) => {
      legacy?.({ audio: true }, (stream) => {
        got.stream = stream;
        resolve(undefined);
      }, reject);
    });
    assert.equal(world.asks.length, 1);
    assert.deepEqual(world.asks[0]?.want, ["microphone"]);
    assert.equal(got.stream?.getTracks()[0]?.kind, "audio");
  });

  it("answers a refused geolocation with Chromium's error shape and never calls the original", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(false), 0) });
    const answer = await new Promise((resolve) => {
      geoOf(world).getCurrentPosition(
        () => resolve({ ok: true }),
        (error) => resolve({ ok: false, code: error["code"], message: error["message"], permission: error["PERMISSION_DENIED"] }),
      );
    });
    assert.deepEqual(answer, { ok: false, code: 1, message: "User denied Geolocation", permission: 1 });
    assert.equal(world.geoCalls.length, 0);
    assert.equal(world.reports.length, 0);
  });

  it("reports a location use ended after a single position", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(true), 0) });
    const position = await new Promise((resolve) => {
      geoOf(world).getCurrentPosition((value) => resolve(/** @type {Record<string, unknown>} */ (value)));
    });
    const coords = /** @type {Record<string, unknown>} */ (/** @type {Record<string, unknown>} */ (position)["coords"]);
    assert.deepEqual(coords["latitude"], 1.25);
    assert.equal(world.geoCalls[0], "get");
    assert.deepEqual(world.reports.map((report) => report.stopped), ["location"]);
  });

  it("returns a watch id at once, maps it to the real one and reports when the last watch is cleared", async () => {
    const world = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(true), 0) });
    const geo = geoOf(world);
    const id = geo.watchPosition(() => undefined);
    assert.equal(typeof id, "number");
    assert.equal(await waitFor(() => world.geoCalls.includes("watch:1"), 100), true);
    assert.equal(world.reports.length, 0, "a live watch is not reported");
    geo.clearWatch(id);
    assert.deepEqual(world.cleared, [1]);
    assert.deepEqual(world.reports.map((report) => report.stopped), ["location"]);
  });

  it("refuses clipboard reads, but not writes", async () => {
    const refused = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(false), 0) });
    await assert.rejects(clipboardOf(refused).readText(), (error) => /** @type {{ name: string }} */ (error).name === "NotAllowedError");
    assert.equal(refused.clipboardCalls.length, 0);
    assert.deepEqual(refused.asks.map((ask) => ask.want), [["clipboard-read"]]);

    const allowed = makeWorld({ respond: (_ask, answer) => setTimeout(() => answer(true), 0) });
    assert.equal(await clipboardOf(allowed).readText(), "clipboard text");
    assert.deepEqual(await clipboardOf(allowed).read(), [{ types: ["text/plain"] }]);
    await clipboardOf(allowed).writeText();
    assert.deepEqual(allowed.asks.map((ask) => ask.want), [["clipboard-read"], ["clipboard-read"]]);
    assert.deepEqual(allowed.clipboardCalls, ["readText", "read", "writeText"]);
  });

  it("treats no answer within its timeout as a refusal", async () => {
    const world = makeWorld({ timeoutMs: 20, respond: () => undefined });
    const start = Date.now();
    await assert.rejects(mediaOf(world).getUserMedia({ audio: true }), (error) => /** @type {{ name: string }} */ (error).name === "NotAllowedError");
    assert.ok(Date.now() - start >= 15);
    assert.equal(world.mediaCalls.length, 0);
  });
});
