import assert from "node:assert/strict";
import { describe, it } from "node:test";
import "../src/lib/seams.js";
import { pathOfUri } from "@carlos/studio/uri.js";

describe("Posts' addresses", () => {
  it("routes social addresses to the app's pages", () => {
    assert.equal(pathOfUri("social://posts"), "/social");
    assert.equal(pathOfUri("social://calendar"), "/social/calendar");
    assert.equal(pathOfUri("social://accounts"), "/social/accounts");
    assert.equal(pathOfUri("social://account/new"), "/social/account/new");
    assert.equal(pathOfUri("social://post/post_sunrise"), "/social/post/post_sunrise");
    assert.equal(pathOfUri("social://account/prof_maya"), "/social/account/prof_maya");
  });
});
