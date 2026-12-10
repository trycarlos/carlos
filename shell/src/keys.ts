// The keys the session's scripts hand the backend in $XDG_RUNTIME_DIR/carlos-key. A line is either
// one of the session's own keys (volume, a screenshot, the screen fading), or "shortcut NAME" from
// sway's desktop bindings, which the shell handles as a keyboard shortcut even while an app has
// focus. The file is parsed whole, so several keys written quickly arrive together.

export type KeyEvent =
  | { kind: "volume" }
  | { kind: "screen-off" }
  | { kind: "screenshot-prepare" }
  | { kind: "screenshot"; path: string }
  | { kind: "shortcut"; name: string };

// What the sway bindings in phone/session.sh name; a line with another name is dropped, so an older
// session's script cannot ask the page for a shortcut it does not know.
export const shortcutNames: readonly string[] = [
  "switch-next",
  "switch-prev",
  "start",
  "show-desktop",
  "snap-left",
  "snap-right",
  "maximize",
  "restore",
  "close-window",
  "lock",
  "quick",
  "notifications",
  "files",
  "workspace-1",
  "workspace-2",
  "workspace-3",
  "workspace-4",
  "move-to-1",
  "move-to-2",
  "move-to-3",
  "move-to-4",
  "workspace-prev",
  "workspace-next",
  "toggle-tiling",
  "arrange-grid",
];

export const keyLines = (text: string): KeyEvent[] => {
  // No file, or an empty one, is the volume key: that is how the oldest scripts wrote it.
  if (text.trim() === "") return [{ kind: "volume" }];
  const events: KeyEvent[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line === "") continue;
    if (line.startsWith("shortcut ")) {
      const name = line.slice("shortcut ".length).trim();
      if (shortcutNames.includes(name)) events.push({ kind: "shortcut", name });
    }
    else if (line === "volume") events.push({ kind: "volume" });
    else if (line === "screen-off") events.push({ kind: "screen-off" });
    else if (line === "screenshot-prepare") events.push({ kind: "screenshot-prepare" });
    else if (line.startsWith("screenshot ")) {
      const path = line.slice("screenshot ".length).trim();
      if (path !== "") events.push({ kind: "screenshot", path });
    }
  }
  return events;
};
