import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { appIdOfSite, CARD, cardX, formatMemory, liveLine, memoryOf, memoryUse, stripWidth } from "../src/lib/switcher.js";

describe("the switcher's list", () => {
  it("says an app is asleep before anything else", () => {
    assert.deepEqual(liveLine({ name: "Music", asleep: true, playing: "Eroica", unread: 3 }), { kind: "asleep", text: "", count: 0 });
  });

  it("names the song an app plays, then the Browser's page and tabs, then what is new", () => {
    assert.equal(liveLine({ name: "Music", playing: "Eroica", unread: 2 }).kind, "playing");
    assert.deepEqual(liveLine({ name: "Browser", browser: { host: "en.wikipedia.org", tabs: 4 }, unread: 1 }), { kind: "tabs", text: "en.wikipedia.org", count: 4 });
    assert.deepEqual(liveLine({ name: "Messages", unread: 2.7, notice: "Ana" }), { kind: "new", text: "", count: 2 });
  });

  it("falls back to the latest notice, then the window's own title, never the name again", () => {
    assert.deepEqual(liveLine({ name: "Files", notice: " Copying 3 files ", title: "Downloads" }), { kind: "text", text: "Copying 3 files", count: 0 });
    assert.deepEqual(liveLine({ name: "Files", title: "Downloads" }), { kind: "text", text: "Downloads", count: 0 });
    assert.equal(liveLine({ name: "Files", title: "Files" }).kind, "none");
    assert.equal(liveLine({ name: "Browser", browser: { host: "", tabs: 0 } }).kind, "none");
  });

  it("lays the strip's cards out from the margin, one card and a gap apart", () => {
    assert.equal(cardX(0, 16), 16);
    assert.equal(cardX(2, 16), 16 + 2 * (CARD.width + CARD.gap));
    assert.equal(stripWidth(0, 16), 0);
    assert.equal(stripWidth(3, 16), 32 + 3 * CARD.width + 2 * CARD.gap);
  });

  it("reads the memory in use from what is available, and nothing from a machine with no total", () => {
    assert.deepEqual(memoryUse({ availableMiB: 4096, totalMiB: 5734 }), { used: "1.6", total: "5.6", share: (5734 - 4096) / 5734 });
    assert.equal(memoryUse({ availableMiB: 100, totalMiB: 0 }), null);
  });

  it("writes an app's memory in megabytes, then in gigabytes", () => {
    assert.equal(formatMemory(212 * 1024 * 1024), "212 MB");
    assert.equal(formatMemory(1.25 * 1024 * 1024 * 1024), "1.3 GB");
    assert.equal(formatMemory(0), "");
    assert.equal(formatMemory(null), "");
  });

  it("finds an app's id in its site's origin, the phone's or the demo's", () => {
    assert.equal(appIdOfSite("http://notes.apps.localhost:8471"), "notes");
    assert.equal(appIdOfSite("https://my-notes.apps.localhost"), "my-notes");
    assert.equal(appIdOfSite("/apps/files/"), "files");
    assert.equal(appIdOfSite("https://en.wikipedia.org"), "");
  });

  it("gives an app its site's memory, and the Browser everything else", () => {
    const reading = {
      at: 1,
      apps: [{ site: "http://notes.apps.localhost:8471", pids: [1], pss: 212 * 1024 * 1024 }],
      shell: 0,
      other: 410 * 1024 * 1024,
    };
    assert.equal(memoryOf(reading, "notes"), 212 * 1024 * 1024);
    assert.equal(memoryOf(reading, "browser"), 410 * 1024 * 1024);
    assert.equal(memoryOf(reading, "files"), null);
    assert.equal(memoryOf(null, "notes"), null);
  });
});
