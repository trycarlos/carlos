import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import permissions from "../src/controllers/permissions.js";
import { attachFrameAccess } from "../src/attach/frame-access.js";

/** @import { FrameElement } from "../src/lib/frame.js" */

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/**
 * @param {() => boolean} done
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (done, timeout = 3000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** A controlled frame's element as the access helper sees it. */
class FakeFrame extends EventTarget {
  constructor() {
    super();
    /** @type {string[]} */
    this.codes = [];
    /** @type {number} */
    this.reloads = 0;
    /** @type {Array<{ id: string, allowed: boolean }>} */
    this.answers = [];
  }

  /** @param {{ code: string }} details */
  executeScript(details) {
    this.codes.push(details.code);
    /** @type {Array<{ detail: string }>} */
    const events = [];
    const AnswerEvent = class {
      /** @param {string} type @param {{ detail: string }} init */
      constructor(type, init) {
        this.type = type;
        this.detail = init.detail;
      }
    };
    new Function("window", "CustomEvent", details.code)({ dispatchEvent: (/** @type {{ detail: string }} */ event) => events.push(event) }, AnswerEvent);
    for (const event of events) this.answers.push(/** @type {{ id: string, allowed: boolean }} */ (JSON.parse(event.detail)));
    return Promise.resolve([]);
  }

  reload() {
    this.reloads += 1;
  }
}

/**
 * @param {FakeFrame} frame
 * @param {string} message
 */
const consoleLine = (frame, message) => {
  const event = new CustomEvent("consolemessage");
  Object.defineProperty(event, "message", { value: message });
  frame.dispatchEvent(event);
};

/**
 * @param {FakeFrame} frame
 * @param {string} token
 * @param {{ id: string, want: string[] }} ask
 * @param {string} origin
 */
const ask = (frame, token, ask, origin) => consoleLine(frame, token + JSON.stringify({ access: ask, origin }));

/**
 * @param {FakeFrame} frame
 * @param {string} token
 * @param {{ id: string, stopped: string }} stopped
 * @param {string} origin
 */
const stop = (frame, token, stopped, origin) => consoleLine(frame, token + JSON.stringify({ access: stopped, origin }));

/**
 * @param {FakeFrame} frame
 * @returns {{ allowed: boolean, denied: boolean }}
 */
const mediaRequest = (frame) => {
  const request = { allowed: false, denied: false };
  const event = new CustomEvent("permissionrequest");
  Object.defineProperty(event, "permission", { value: "media" });
  Object.defineProperty(event, "request", {
    value: {
      allow() {
        request.allowed = true;
      },
      deny() {
        request.denied = true;
      },
    },
  });
  frame.dispatchEvent(event);
  return request;
};

/**
 * @param {FakeFrame} frame
 * @param {string} token
 * @param {string} origin
 * @param {{ clock?: () => number }} [options]
 * @returns {{ teardown: () => void, calls: Array<[string, string, string]> }}
 */
const wire = (frame, token, origin, options = {}) => {
  /** @type {Array<[string, string, string]>} */
  const calls = [];
  const teardown = attachFrameAccess(/** @type {FrameElement} */ (/** @type {unknown} */ (frame)), {
    token,
    subject: { site: origin },
    appOrigin: origin,
    who: "example",
    front: true,
    log: () => undefined,
    setPermission: (one, permission, setting) => {
      calls.push([one, permission, setting]);
      return undefined;
    },
    clock: options.clock,
  });
  return { teardown, calls };
};

describe("a controlled frame's access", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    await lock.unlock();
    assert.equal(lock.locked.value, false);
  });

  after(async () => {
    await page?.stop();
  });

  it("answers an allowed ask and arms the media event for ten seconds", async () => {
    const origin = "https://media-frame.example";
    let now = 1000;
    const frame = new FakeFrame();
    const { teardown } = wire(frame, "media", origin, { clock: () => now });
    ask(frame, "media", { id: "c1", want: ["camera"] }, origin);
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("allow");
    await until(() => frame.answers.length > 0);
    assert.deepEqual(frame.answers[0], { id: "c1", allowed: true });
    assert.equal(mediaRequest(frame).allowed, true);
    now += 10001;
    assert.equal(mediaRequest(frame).denied, true);
    teardown();
  });

  it("answers a refused ask as not allowed", async () => {
    const origin = "https://refused-frame.example";
    const frame = new FakeFrame();
    const { teardown } = wire(frame, "refused", origin);
    ask(frame, "refused", { id: "c2", want: ["microphone"] }, origin);
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("refuse");
    await until(() => frame.answers.length > 0);
    assert.deepEqual(frame.answers[0], { id: "c2", allowed: false });
    teardown();
  });

  it("grants a once location, then denies it when the shim reports the use ended", async () => {
    const origin = "https://once-location.example";
    const frame = new FakeFrame();
    const { teardown, calls } = wire(frame, "once", origin);
    ask(frame, "once", { id: "c3", want: ["location"] }, origin);
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("once");
    await until(() => frame.answers.length > 0);
    assert.deepEqual(frame.answers[0], { id: "c3", allowed: true });
    assert.deepEqual(calls, [[origin, "location", "granted"]]);
    stop(frame, "once", { id: "c4", stopped: "location" }, origin);
    await until(() => calls.length > 1);
    assert.deepEqual(calls[1], [origin, "location", "denied"]);
    teardown();
  });

  it("turns a kept location off in Chromium when it is taken back, even out of use", async () => {
    const origin = "https://kept-location.example";
    const frame = new FakeFrame();
    const { teardown, calls } = wire(frame, "kept", origin);
    ask(frame, "kept", { id: "c6", want: ["location"] }, origin);
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("allow");
    await until(() => frame.answers.length > 0);
    assert.deepEqual(calls, [[origin, "location", "granted"]]);
    stop(frame, "kept", { id: "c7", stopped: "location" }, origin);
    await permissions.set("site:" + origin, "location", "refuse");
    await until(() => calls.some(([, permission, setting]) => permission === "location" && setting === "denied"));
    teardown();
  });

  it("tells the backend when a location use starts and stops", async () => {
    const origin = "https://gps-frame.example";
    const frame = new FakeFrame();
    /** @type {boolean[]} */
    const calls = [];
    const teardown = attachFrameAccess(/** @type {FrameElement} */ (/** @type {unknown} */ (frame)), {
      token: "gps",
      subject: { site: origin },
      appOrigin: origin,
      who: "example",
      front: true,
      log: () => undefined,
      setPermission: () => undefined,
      locationInUse: (on) => {
        calls.push(on);
      },
    });
    ask(frame, "gps", { id: "g1", want: ["location"] }, origin);
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("allow");
    await until(() => frame.answers.length > 0);
    assert.deepEqual(calls, [true], "the start is reported once");
    stop(frame, "gps", { id: "g2", stopped: "location" }, origin);
    await until(() => calls.length > 1);
    assert.deepEqual(calls, [true, false], "the stop is reported once");
    teardown();
    assert.deepEqual(calls, [true, false], "closing after the stop does not report again");
  });

  it("reloads the frame when a permission it uses is taken back", async () => {
    const origin = "https://taken-back.example";
    const frame = new FakeFrame();
    const { teardown } = wire(frame, "taken", origin);
    ask(frame, "taken", { id: "c5", want: ["camera"] }, origin);
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("allow");
    await until(() => frame.answers.length > 0);
    assert.deepEqual(frame.answers[0], { id: "c5", allowed: true });
    await permissions.set("site:" + origin, "camera", "refuse");
    await until(() => frame.reloads > 0);
    teardown();
  });
});
