import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isNotifyHost, originOf, parseSiteNotification, parseSiteNotificationJson, siteNotification } from "../src/notify.ts";

const allowed = ["web.whatsapp.com", "x.com"];

describe("site notifications", () => {
  it("parses only an object whose known fields are strings", () => {
    assert.deepEqual(parseSiteNotification({ title: "Mãe", body: "Chegou bem?", tag: "t1", icon: "/x" }), {
      title: "Mãe",
      body: "Chegou bem?",
      tag: "t1",
    });
    assert.deepEqual(parseSiteNotification({ title: "Only" }), { title: "Only", body: "", tag: "" });
    assert.equal(parseSiteNotification(null), null);
    assert.equal(parseSiteNotification([{ title: "no" }]), null);
    assert.equal(parseSiteNotification({ title: 3, body: ["no"] }), null);
    assert.equal(parseSiteNotificationJson("{not json"), null);
    assert.equal(parseSiteNotificationJson(12), null);
    assert.deepEqual(parseSiteNotificationJson('{"title":"ok","body":"yes"}'), { title: "ok", body: "yes", tag: "" });
  });

  it("clips the title, body and tag", () => {
    const note = parseSiteNotification({ title: "t".repeat(130), body: "b".repeat(310), tag: "g".repeat(110) });
    assert.ok(note !== null);
    assert.equal(note.title.length, 120);
    assert.equal(note.body.length, 300);
    assert.equal(note.tag.length, 100);
  });

  it("takes the origin from the frame's URL, and ignores a host the page did not name", () => {
    const event = siteNotification(allowed, "https://web.whatsapp.com/send?x=1", '{"title":"Mãe","body":"oi"}', 42);
    assert.deepEqual(event, { origin: "https://web.whatsapp.com", title: "Mãe", body: "oi", tag: "", at: 42 });
    assert.equal(siteNotification(allowed, "https://example.com/", '{"title":"Mãe"}', 42), null);
    assert.equal(siteNotification(allowed, "about:blank", '{"title":"Mãe"}', 42), null);
    assert.equal(siteNotification(allowed, "https://web.whatsapp.com/", "not json", 42), null);
    // The payload cannot change the origin: the frame's URL is what counts.
    const spoofed = siteNotification(allowed, "https://x.com/home", '{"title":"X","origin":"https://evil.example"}', 7);
    assert.equal(spoofed !== null ? spoofed.origin : "", "https://x.com");
    assert.equal(originOf("https://www.instagram.com/p/1"), "https://www.instagram.com");
    assert.equal(originOf("not a url"), "");
    assert.equal(isNotifyHost("X.COM", allowed), true);
  });
});
