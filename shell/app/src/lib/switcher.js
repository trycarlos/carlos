/**
 * @file What the switcher's list says about an open app, from what the shell already knows of it:
 * asleep, the song it plays, the Browser's page and tabs, how many new things wait, its latest
 * notice, or the title its window carries. Nothing the shell can't back: an app with none of these
 * shows its name alone. And the strip of windows' geometry: each window shrunk to a card.
 */

/**
 * @typedef {{
 *   name: string,
 *   asleep?: boolean,
 *   playing?: string | null,
 *   browser?: { host: string, tabs: number } | null,
 *   unread?: number,
 *   notice?: string | null,
 *   title?: string | null,
 * }} AppState
 * @typedef {{ kind: "asleep" | "playing" | "tabs" | "new" | "text" | "none", text: string, count: number }} LiveLine
 */

/**
 * The one line a row shows under the app's name, in the order that matters most to the person.
 * @param {AppState} app
 * @returns {LiveLine}
 */
export const liveLine = (app) => {
  if (app.asleep === true) return { kind: "asleep", text: "", count: 0 };
  if (typeof app.playing === "string" && app.playing.length > 0) return { kind: "playing", text: app.playing, count: 0 };
  if (app.browser != null && app.browser.tabs > 0) return { kind: "tabs", text: app.browser.host, count: app.browser.tabs };
  const unread = Math.floor(app.unread ?? 0);
  if (unread > 0) return { kind: "new", text: "", count: unread };
  if (typeof app.notice === "string" && app.notice.trim().length > 0) return { kind: "text", text: app.notice.trim(), count: 0 };
  const title = typeof app.title === "string" ? app.title.trim() : "";
  if (title.length > 0 && title !== app.name) return { kind: "text", text: title, count: 0 };
  return { kind: "none", text: "", count: 0 };
};

/** The strip's cards: their width, the picture's height under which the window is cut, the gap. */
export const CARD = Object.freeze({ width: 124, height: 176, label: 26, gap: 8 });

/**
 * Where the card at `index` sits in the strip, before the strip scrolls.
 * @param {number} index
 * @param {number} margin the page's side margin
 * @returns {number}
 */
export const cardX = (index, margin) => margin + index * (CARD.width + CARD.gap);

/**
 * How wide the strip's content is for `count` cards.
 * @param {number} count
 * @param {number} margin
 * @returns {number}
 */
export const stripWidth = (count, margin) => (count === 0 ? 0 : 2 * margin + count * CARD.width + (count - 1) * CARD.gap);

/**
 * Memory in use and the machine's whole, in gigabytes with one decimal, from the backend's MiB.
 * @param {{ availableMiB: number, totalMiB: number }} memory
 * @returns {{ used: string, total: string, share: number } | null}
 */
export const memoryUse = (memory) => {
  if (!(memory.totalMiB > 0) || !(memory.availableMiB >= 0)) return null;
  const usedMiB = Math.max(0, memory.totalMiB - memory.availableMiB);
  const gb = (/** @type {number} */ mib) => (Math.round((mib / 1024) * 10) / 10).toFixed(1);
  return { used: gb(usedMiB), total: gb(memory.totalMiB), share: Math.min(1, usedMiB / memory.totalMiB) };
};

/**
 * An app's memory, in megabytes with no decimal, or gigabytes with one when it is a gigabyte or
 * more; "" when there is nothing to show.
 * @param {number | null} bytes
 * @returns {string}
 */
export const formatMemory = (bytes) => {
  if (bytes === null || !(bytes > 0)) return "";
  const mib = bytes / (1024 * 1024);
  if (mib >= 1024) return (Math.round((mib / 1024) * 10) / 10).toFixed(1) + " GB";
  return Math.round(mib) + " MB";
};

/**
 * The app id a site serves: `<id>.apps.localhost` for an installed app, or `/apps/<id>/` in the
 * demo's tab.
 * @param {string} site
 * @returns {string}
 */
export const appIdOfSite = (site) => {
  try {
    const url = new URL(site, "http://localhost/");
    const suffix = ".apps.localhost";
    if (url.hostname.endsWith(suffix)) return url.hostname.slice(0, -suffix.length);
    const match = /^\/apps\/([^/]+)\//.exec(url.pathname);
    return match?.[1] ?? "";
  } catch {
    return "";
  }
};

/**
 * What an app holds in memory, in bytes: its site's processes, or the Browser's tabs and everything
 * else; null when the backend cannot say.
 * @param {import("../../../contract.ts").ProcessMemoryReading | null} reading
 * @param {string} id
 * @returns {number | null}
 */
export const memoryOf = (reading, id) => {
  if (reading === null) return null;
  if (id === "browser") return reading.other;
  const found = reading.apps.find((entry) => appIdOfSite(entry.site) === id);
  return found === undefined ? null : found.pss;
};
