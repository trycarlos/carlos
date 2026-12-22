import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { fallbackMetadata, mobileIdentity } from "../engine/hints.ts";

describe("fallbackMetadata", () => {
  it("names Chromium's version from the user agent and never the ControlledFrame brand", () => {
    const ua = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36";
    const metadata = fallbackMetadata(ua);
    const text = JSON.stringify(metadata);
    assert.equal(text.includes("ControlledFrame"), false);
    assert.deepEqual(metadata["brands"], [{ brand: "Chromium", version: "157" }, { brand: "Not_A Brand", version: "24" }]);
    assert.equal(metadata["platform"], "Linux");
    assert.equal(metadata["architecture"], "x86");
    assert.equal(fallbackMetadata(ua.replace("x86_64", "aarch64"))["architecture"], "arm");
  });
});

describe("mobileIdentity", () => {
  it("gives a phone Android Chrome's mobile user agent and client hints, with the browser's Chrome version", () => {
    const own = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.107 Safari/537.36";
    const identity = mobileIdentity(own);
    assert.equal(identity.userAgent, "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.107 Mobile Safari/537.36");
    const metadata = identity.metadata;
    assert.equal(JSON.stringify(metadata).includes("ControlledFrame"), false);
    assert.equal(metadata["platform"], "Android");
    assert.equal(metadata["mobile"], true);
    assert.equal(metadata["platformVersion"], "15.0.0");
    assert.deepEqual(metadata["brands"], [{ brand: "Chromium", version: "158" }, { brand: "Not_A Brand", version: "24" }]);
  });
});
