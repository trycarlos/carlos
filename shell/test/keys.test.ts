import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { keyLines, shortcutNames } from "../src/keys.ts";

describe("the session's key file", () => {
  it("reads an empty file as the volume key", () => {
    assert.deepEqual(keyLines(""), [{ kind: "volume" }]);
    assert.deepEqual(keyLines("\n \n"), [{ kind: "volume" }]);
  });

  it("reads the session's own keys", () => {
    assert.deepEqual(keyLines("volume\n"), [{ kind: "volume" }]);
    assert.deepEqual(keyLines("screen-off\n"), [{ kind: "screen-off" }]);
    assert.deepEqual(keyLines("screenshot-prepare\n"), [{ kind: "screenshot-prepare" }]);
    assert.deepEqual(keyLines("screenshot /home/me/Pictures/Screenshot 2026-01-02 03-04-05.png\n"), [
      { kind: "screenshot", path: "/home/me/Pictures/Screenshot 2026-01-02 03-04-05.png" },
    ]);
  });

  it("reads several lines together, keeping their order", () => {
    assert.deepEqual(keyLines("shortcut start\nvolume\nshortcut lock\n"), [
      { kind: "shortcut", name: "start" },
      { kind: "volume" },
      { kind: "shortcut", name: "lock" },
    ]);
  });

  it("drops a shortcut the shell does not know", () => {
    assert.deepEqual(keyLines("shortcut teleport\nshortcut quick\n"), [{ kind: "shortcut", name: "quick" }]);
  });

  it("knows every shortcut the sway bindings name", () => {
    for (const name of ["switch-next", "switch-prev", "start", "show-desktop", "snap-left", "snap-right", "maximize", "restore", "close-window", "lock", "quick", "notifications", "files", "workspace-prev", "workspace-next", "toggle-tiling", "arrange-grid"]) {
      assert.ok(shortcutNames.includes(name), name);
    }
    for (let n = 1; n <= 4; n += 1) assert.ok(shortcutNames.includes("workspace-" + n), "workspace-" + n);
    for (let n = 1; n <= 4; n += 1) assert.ok(shortcutNames.includes("move-to-" + n), "move-to-" + n);
    assert.equal(shortcutNames.includes("launch-1"), false, "the app launchers are gone");
  });
});
