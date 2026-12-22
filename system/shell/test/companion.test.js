import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { noticeRoute, pageOf, reaches } from "../src/lib/companion.js";
import { MAX_PAGE_MESSAGE, MAX_ROUTE, argumentError, readPageSend } from "../src/lib/host-api.js";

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

  it("opens a notification's tag at the place the record names", () => {
    const routing = record({ page: { ...page, opens: "/chat/{tag}" } });
    assert.equal(noticeRoute(routing, "a/b c"), "/chat/a%2Fb%20c");
    assert.equal(noticeRoute(routing, "x$&y"), "/chat/x%24%26y");
    assert.equal(noticeRoute(routing, ""), undefined);
    assert.equal(noticeRoute(record({}), "abc"), undefined);
    assert.equal(noticeRoute(record({ page: { ...page, opens: undefined } }), "abc"), undefined);
    assert.equal(noticeRoute(routing, "a".repeat(MAX_ROUTE)), undefined);
    assert.equal(noticeRoute(record({ page: { ...page, opens: "/chat/" + "{tag}" } }), "a".repeat(MAX_ROUTE - 6)), "/chat/" + "a".repeat(MAX_ROUTE - 6));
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
