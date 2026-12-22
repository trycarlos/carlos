import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseAccessDetail, parseFramePermission } from "../src/access.ts";

describe("frame permissions", () => {
  it("accepts only a bare http(s) origin, a known permission and granted or denied", () => {
    assert.deepEqual(parseFramePermission("https://web.whatsapp.com", "location", "granted"), {
      origin: "https://web.whatsapp.com",
      name: "location",
      setting: "granted",
    });
    assert.deepEqual(parseFramePermission("http://127.0.0.1:8080", "clipboard-read", "denied"), {
      origin: "http://127.0.0.1:8080",
      name: "clipboard-read",
      setting: "denied",
    });
    assert.deepEqual(parseFramePermission("https://x.com", "notifications", "granted"), {
      origin: "https://x.com",
      name: "notifications",
      setting: "granted",
    });
    assert.equal(parseFramePermission("https://x.com/", "location", "granted"), null);
    assert.equal(parseFramePermission("https://x.com/path", "location", "granted"), null);
    assert.equal(parseFramePermission("https://x.com ", "location", "granted"), null);
    assert.equal(parseFramePermission("ftp://x.com", "location", "granted"), null);
    assert.equal(parseFramePermission("https://x.com", "camera", "granted"), null);
    assert.equal(parseFramePermission("https://x.com", "location", "prompt"), null);
    assert.equal(parseFramePermission(1, "location", "granted"), null);
  });

  it("parses an ask or a stop report, and nothing else", () => {
    assert.deepEqual(parseAccessDetail('{"id":"a","want":["camera","microphone"]}'), { id: "a", want: ["camera", "microphone"] });
    assert.deepEqual(parseAccessDetail('{"id":"b","stopped":"location"}'), { id: "b", stopped: "location" });
    assert.equal(parseAccessDetail("not json"), null);
    assert.equal(parseAccessDetail("null"), null);
    assert.equal(parseAccessDetail('{"id":"","want":["camera"]}'), null);
    assert.equal(parseAccessDetail('{"id":"' + "x".repeat(65) + '","want":["camera"]}'), null);
    assert.equal(parseAccessDetail('{"id":"a","want":[]}'), null);
    assert.equal(parseAccessDetail('{"id":"a","want":["camera","camera"]}'), null);
    assert.equal(parseAccessDetail('{"id":"a","want":["notifications"]}'), null);
    assert.equal(parseAccessDetail('{"id":"a","want":["camera"],"stopped":"camera"}'), null);
    assert.equal(parseAccessDetail('{"id":"a","stopped":"clipboard-read"}'), null);
    assert.equal(parseAccessDetail('{"id":"a"}'), null);
  });
});
