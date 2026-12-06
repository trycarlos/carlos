import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { attachFrameBlocking } from "../src/attach/frame-blocking.js";
import { isBlockedHost } from "../src/lib/browser.js";

class Interceptor {
  constructor() {
    /** @type {Array<(event: unknown) => void>} */
    this.listeners = [];
  }

  /** @param {string} name @param {(event: unknown) => void} fn */
  addEventListener(name, fn) {
    if (name === "beforerequest") this.listeners.push(fn);
  }

  /** @param {Record<string, unknown>} request */
  fire(request) {
    const event = {
      request,
      prevented: false,
      preventDefault() {
        this.prevented = true;
      },
    };
    for (const fn of this.listeners) fn(event);
    return event;
  }
}

const fakeFrame = () => {
  const interceptor = new Interceptor();
  const frame = {
    /** @type {unknown} */
    options: null,
    request: {
      /** @param {unknown} options */
      createWebRequestInterceptor: (options) => {
        frame.options = options;
        return interceptor;
      },
    },
  };
  return { frame, interceptor };
};

const blocked = new Set(["example.com", "doubleclick.net"]);

describe("an installed site's frame blocking", () => {
  it("cancels a blocked host once per session and reports only the host", () => {
    const { frame, interceptor } = fakeFrame();
    /** @type {string[]} */
    const told = [];
    const attached = attachFrameBlocking(/** @type {never} */ (frame), (host) => isBlockedHost(host, blocked), (host) => told.push(host));
    assert.equal(attached, true);
    assert.deepEqual(frame.options, { urlPatterns: ["http://*/*", "https://*/*"], blocking: true });

    const first = interceptor.fire({ url: "https://ads.example.com/pixel?x=1", type: "script" });
    assert.equal(first.prevented, true, "the request is cancelled");
    assert.deepEqual(told, ["ads.example.com"], "a parent domain on the list matches");

    interceptor.fire({ url: "https://ads.example.com/another", type: "image" });
    assert.deepEqual(told, ["ads.example.com"], "the same host is reported once");
  });

  it("never blocks the frame's own document and leaves other hosts alone", () => {
    const { frame, interceptor } = fakeFrame();
    /** @type {string[]} */
    const told = [];
    attachFrameBlocking(/** @type {never} */ (frame), (host) => isBlockedHost(host, blocked), (host) => told.push(host));

    assert.equal(interceptor.fire({ url: "https://example.com/", type: "main-frame" }).prevented, false);
    assert.equal(interceptor.fire({ url: "https://example.org/app.js", type: "script" }).prevented, false);
    assert.deepEqual(told, []);
  });

  it("does nothing where the frame has no request interceptor", () => {
    assert.equal(attachFrameBlocking(/** @type {never} */ ({}), () => true, () => undefined), false);
  });
});
