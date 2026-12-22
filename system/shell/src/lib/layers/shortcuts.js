/**
 * @file The frame's isolated world watches the page's keys the shell cannot see and logs them with
 * the tab's token; the shell performs the shortcut.
 */

/**
 * @param {string} token
 * @returns {string}
 */
export const shortcutScript = (token) => `(() => {
  const token = ${JSON.stringify(token)};
  const isShortcut = (event) => {
    if (event.ctrlKey && !event.altKey && !event.metaKey) {
      const key = event.key.toLowerCase();
      if (key === "l" || key === "t" || key === "w" || key === "r" || key === "tab") return true;
      if (key === "n" && event.shiftKey) return true;
      if (key === "+" || key === "=" || key === "-" || key === "0") return true;
      if (/^[1-9]$/.test(key)) return true;
    }
    if (event.altKey && !event.ctrlKey && !event.metaKey) {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") return true;
    }
    return event.key === "F5" || event.key === "Power";
  };
  addEventListener("keydown", (event) => {
    if (!isShortcut(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    console.log(token + JSON.stringify({ key: event.key, code: event.code, ctrlKey: event.ctrlKey, shiftKey: event.shiftKey, altKey: event.altKey, metaKey: event.metaKey }));
  }, true);
})();`;

/** @type {import("./index.js").Layer} */
export const shortcuts = {
  name: "shortcuts",
  descriptorName: "carlos-shortcuts",
  world: "isolated",
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: true,
  kinds: ["tab", "private"],
  replaces: [],
  wraps: [],
  listens: ["keydown"],
  answers: "console line with the token",
  urlPatterns: () => ["http://*/*", "https://*/*"],
  source: ({ token }) => shortcutScript(token ?? ""),
};
