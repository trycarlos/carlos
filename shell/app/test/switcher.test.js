import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CARD, cardX, liveLine, memoryUse, stripWidth } from "../src/lib/switcher.js";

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
});
