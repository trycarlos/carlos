import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { useSystemFrame } from "../engine/chromium/profile.ts";

describe("the system frame", () => {
  it("turns Chromium's own title bar off in a new profile", () => {
    const dir = mkdtempSync(join(tmpdir(), "carlos-frame-"));
    useSystemFrame(dir);
    const prefs = JSON.parse(readFileSync(join(dir, "Default", "Preferences"), "utf8"));
    assert.equal(prefs.browser.custom_chrome_frame, false);
  });

  it("keeps everything else an existing profile holds", () => {
    const dir = mkdtempSync(join(tmpdir(), "carlos-frame-"));
    mkdirSync(join(dir, "Default"));
    writeFileSync(join(dir, "Default", "Preferences"), JSON.stringify({ browser: { window_placement: { x: 1 } }, profile: { name: "p" } }));
    useSystemFrame(dir);
    const prefs = JSON.parse(readFileSync(join(dir, "Default", "Preferences"), "utf8"));
    assert.equal(prefs.browser.custom_chrome_frame, false);
    assert.deepEqual(prefs.browser.window_placement, { x: 1 });
    assert.equal(prefs.profile.name, "p");
  });
});
