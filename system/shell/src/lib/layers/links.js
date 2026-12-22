/**
 * @file The script that stops a page's `tel:`, `sms:` and `mailto:` links and tells the shell, so
 * the system's own sheet asks before anything leaves the page. It runs in the isolated world with
 * the frame's token, so a page cannot speak for another frame.
 */

/**
 * @param {string} token
 * @returns {string}
 */
export const linkScript = (token) => `(() => {
  const token = ${JSON.stringify(token)};
  const wanted = /^(tel|sms|mailto):/i;
  addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest("a[href]");
    if (!anchor) return;
    const href = anchor.href || anchor.getAttribute("href") || "";
    if (!wanted.test(href)) return;
    event.preventDefault();
    event.stopPropagation();
    console.log(token + JSON.stringify({ link: href, origin: location.origin }));
  }, true);
})();`;

/** @type {import("./index.js").Layer} */
export const links = {
  name: "links",
  descriptorName: "carlos-links",
  world: "isolated",
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: true,
  kinds: ["tab", "private"],
  replaces: [],
  wraps: [],
  listens: ["click"],
  answers: "console line",
  urlPatterns: () => ["http://*/*", "https://*/*"],
  source: ({ token }) => linkScript(token ?? ""),
};
