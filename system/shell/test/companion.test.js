import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pageOf, reaches } from "../src/lib/companion.js";
import { MAX_PAGE_MESSAGE, argumentError, readPageSend } from "../src/lib/host-api.js";

const page = { entry: "https://web.example.com/", script: "page.js", hosts: ["*.example.com"] };
/** @param {Record<string, unknown>} changes */
const record = (changes) => /** @type {any} */ ({ id: "chats", kind: "light", uses: ["page"], granted: ["page"], page, ...changes });

describe("a companion page", () => {
  it("is a Light app's that names one and holds the permission", () => {
    assert.equal(pageOf(record({})), page);
    assert.equal(pageOf(record({ granted: [] })), null);
    assert.equal(pageOf(record({ kind: "site" })), null);
    assert.equal(pageOf(record({ page: undefined })), null);
    assert.equal(pageOf(record({ page: { ...page, hosts: [] } })), null);
  });

  it("reaches the hosts named and nothing that only looks like them", () => {
    const hosts = ["web.example.com", "*.example.net"];
    for (const host of ["web.example.com", "WEB.example.com", "a.example.net", "a.b.example.net"]) assert.equal(reaches(host, hosts), true, host);
    for (const host of ["example.com", "x.web.example.com", "example.net", ".example.net", "badexample.net", "a.example.net.evil.org", ""]) assert.equal(reaches(host, hosts), false, host);
  });

  it("takes one value of JSON, not too long", () => {
    assert.deepEqual(readPageSend([{ a: 1 }]), { value: "{\"a\":1}" });
    assert.deepEqual(readPageSend([null]), { value: "null" });
    assert.equal(argumentError("page.send", []), "page.send takes one value");
    assert.equal(argumentError("page.send", [undefined]), "page.send takes one value");
    assert.match(String(argumentError("page.send", ["x".repeat(MAX_PAGE_MESSAGE)])), /at most/);
    assert.equal(argumentError("page.open", []), null);
    assert.match(String(argumentError("page.open", [1])), /no arguments/);
  });
});
