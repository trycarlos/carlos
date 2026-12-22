import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import { describe, it } from "node:test";
import {
  APP_PAGE_PAYLOAD_MAX,
  APP_PAGE_SCRIPT_MAX,
  APP_PAGE_TEXT_MAX,
  appPageJsonString,
  appPagePayload,
  appPageReceiveExpression,
  appPageScript,
  appPageSource,
  appPageTag,
  appPageText,
} from "../src/app-page.ts";

const ORIGIN = "https://example.com";

interface FakePage {
  window: Record<string, unknown>;
  location: { origin: string };
  calls: string[];
  context: Record<string, unknown>;
  run: (script: string) => unknown;
}

const fakePage = (script: string, options: { origin?: string; top?: boolean; deletable?: boolean } = {}): FakePage => {
  const calls: string[] = [];
  const window: Record<string, unknown> = {};
  window["top"] = options.top === false ? {} : window;
  const binding = (payload: string): void => {
    calls.push(payload);
  };
  if (options.deletable === false) {
    Object.defineProperty(window, "__carlosPage", { value: binding, writable: true, configurable: false });
  } else {
    window["__carlosPage"] = binding;
  }
  const location = { origin: options.origin ?? ORIGIN };
  const context: Record<string, unknown> = { window, location };
  runInNewContext(appPageSource(ORIGIN, script), context);
  return { window, location, calls, context, run: (next: string) => runInNewContext(next, context) };
};

describe("appPageSource", () => {
  it("runs the script in the top document on the origin, defines a hidden receive and takes the binding away", () => {
    const page = fakePage('page.send({ type: "hello", value: 7 });');
    assert.deepEqual(page.calls, ['{"type":"hello","value":7}']);
    assert.equal(page.window["__carlosPage"], undefined, "the binding was captured and deleted");
    assert.equal(typeof page.window["__carlosPageReceive"], "function");
    const descriptor = Object.getOwnPropertyDescriptor(page.window, "__carlosPageReceive");
    assert.equal(descriptor?.enumerable, false);
  });

  it("does nothing on another origin or in a frame that is not the top", () => {
    const wrong = fakePage('page.send("no");', { origin: "https://other.example" });
    assert.deepEqual(wrong.calls, []);
    assert.equal(wrong.window["__carlosPageReceive"], undefined);
    assert.equal(typeof wrong.window["__carlosPage"], "function", "the binding was left alone");

    const framed = fakePage('page.send("no");', { top: false });
    assert.deepEqual(framed.calls, []);
    assert.equal(framed.window["__carlosPageReceive"], undefined);
  });

  it("runs at most once per document", () => {
    const page = fakePage('window.__runs = (window.__runs || 0) + 1; page.send(window.__runs);');
    page.run(appPageSource(ORIGIN, 'window.__runs = (window.__runs || 0) + 1; page.send(window.__runs);'));
    assert.equal(page.window["__runs"], 1);
    assert.deepEqual(page.calls, ["1"]);
  });

  it("sends through the binding even when it cannot be deleted", () => {
    const page = fakePage('page.send("kept");', { deletable: false });
    assert.deepEqual(page.calls, ['"kept"']);
    assert.equal(typeof page.window["__carlosPage"], "function");
  });

  it("parses messages for onMessage, drops malformed ones, and keeps up to 100 before a listener", () => {
    const page = fakePage('page.onMessage(function (value) { page.send({ echo: value }); });');
    const receive = page.window["__carlosPageReceive"] as (raw: unknown) => void;
    receive('{"a":1}');
    receive("not json");
    receive(7);
    assert.deepEqual(page.calls, ['{"echo":{"a":1}}']);

    const queued = fakePage(
      Array.from({ length: 105 }, (_, index) => "window.__carlosPageReceive(" + JSON.stringify(String(index)) + ");").join("\n") +
        "\npage.onMessage(function (value) { page.send(value); });",
    );
    assert.equal(queued.calls.length, 100);
    assert.deepEqual(queued.calls.map((call) => JSON.parse(call) as string), Array.from({ length: 100 }, (_, index) => index));
  });

  it("sends an error the script throws as a failed message", () => {
    const page = fakePage('throw new Error("boom");');
    assert.deepEqual(page.calls.map((call) => JSON.parse(call) as unknown), [
      { type: "failed", reason: "Error: boom" },
    ]);
  });

  it("puts a newline before the closing brace so a trailing line comment cannot break it", () => {
    const page = fakePage('page.send("ok"); // comment with no newline');
    assert.deepEqual(page.calls, ['"ok"']);
  });
});

describe("companion page helpers", () => {
  it("accepts frame tags of letters, digits, underscores and hyphens up to 64 characters", () => {
    assert.equal(appPageTag("abc_DEF-123"), "abc_DEF-123");
    assert.equal(appPageTag(""), null);
    assert.equal(appPageTag("bad tag"), null);
    assert.equal(appPageTag("a".repeat(65)), null);
    assert.equal(appPageTag(7), null);
  });

  it("checks message and script sizes in UTF-8 bytes", () => {
    assert.ok(appPagePayload("a".repeat(APP_PAGE_PAYLOAD_MAX)) === "a".repeat(APP_PAGE_PAYLOAD_MAX));
    assert.equal(appPagePayload("a".repeat(APP_PAGE_PAYLOAD_MAX + 1)), null);
    assert.equal(appPagePayload("é".repeat(APP_PAGE_PAYLOAD_MAX / 2 + 1)), null);
    assert.equal(appPagePayload(5), null);
    assert.equal(appPageText("a".repeat(APP_PAGE_TEXT_MAX + 1)), null);
    assert.equal(appPageText("a".repeat(APP_PAGE_TEXT_MAX)), "a".repeat(APP_PAGE_TEXT_MAX));
    assert.equal(appPageScript("a".repeat(APP_PAGE_SCRIPT_MAX + 1)), null);
    assert.equal(appPageScript(5), null);
  });

  it("escapes a message for evaluate, including U+2028 and U+2029, and guards by typeof", () => {
    const text = 'line\u2028and\u2029"quoted"\\';
    const literal = appPageJsonString(text);
    assert.equal(literal.includes("\u2028"), false);
    assert.equal(literal.includes("\u2029"), false);
    assert.equal(JSON.parse(literal), text);

    const received: string[] = [];
    const result = runInNewContext(appPageReceiveExpression(text), {
      window: { __carlosPageReceive: (value: string) => received.push(value) },
    });
    assert.equal(result, true);
    assert.deepEqual(received, [text]);
    assert.equal(runInNewContext(appPageReceiveExpression("x"), { window: {} }), false);
  });
});
