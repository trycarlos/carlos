import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { nameAnswers, nameOf } from "../host/fetch.ts";

describe("the backend's fetch", () => {
  it("looks up names only, not addresses", () => {
    assert.equal(nameOf("https://example.com/a?b"), "example.com");
    for (const url of ["http://192.168.1.2:8765/v2/turn", "http://[::1]:80/", "http://localhost:8931/", "not a url"]) assert.equal(nameOf(url), "", url);
  });

  it("asks nothing for an address", async () => {
    let asked = 0;
    await nameAnswers("http://10.0.0.2/", async () => { asked += 1; });
    assert.equal(asked, 0);
  });

  it("goes on when a name server answers, also that it has no such name or no IPv4 address", async () => {
    await nameAnswers("https://example.com/", async () => ["192.0.2.1"]);
    await nameAnswers("https://example.com/", () => Promise.reject(new Error("queryA ENOTFOUND example.com")));
    await nameAnswers("https://example.com/", () => Promise.reject(new Error("queryA ENODATA example.com")));
  });

  it("fails as a connection that was never made when no server answers", async () => {
    await assert.rejects(nameAnswers("https://example.com/", () => Promise.reject(new Error("queryA ETIMEOUT example.com"))), /ENOTFOUND/);
    await assert.rejects(nameAnswers("https://example.com/", () => new Promise(() => undefined), 20), /ENOTFOUND/);
  });

  it("is the only one the backend uses", () => {
    const folder = join(import.meta.dirname, "..", "src");
    const plain = readdirSync(folder)
      .filter((file) => file.endsWith(".ts"))
      .filter((file) => /await fetch\((url|target)|globalThis\.fetch/.test(readFileSync(join(folder, file), "utf8")));
    assert.deepEqual(plain, []);
  });
});
