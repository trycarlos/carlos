/**
 * @file The lines for the notifications that wait: one for each app, the newest first. The home, being
 * behind the lock, has what the newest says and how many more there are; the lock says how many, and
 * who the newest is from when the person lets it name people, never what it says. Messages has a line
 * of its own (`lock-lines.js`), and a notice that answers what the person had just done waits for
 * nobody.
 */

/** @import { Notice } from "../controllers/notifications.js" */

import { t } from "@lightstart/i18n";

const APPS = 3;

/** @typedef {{ app: string, appName: string, label: string, text: string, notice?: boolean }} NoticeLine a live line of the home or the lock */

/**
 * @param {readonly Notice[]} notices the newest first
 * @param {(app: string) => boolean} opens whether carlOS can open that app
 * @param {(newest: Notice, count: number) => string} say
 * @returns {NoticeLine[]}
 */
const linesOf = (notices, opens, say) => {
  /** @type {Map<string, Notice[]>} */
  const byApp = new Map();
  for (const notice of notices) {
    if (notice.answer || notice.app === "messages" || !opens(notice.app)) continue;
    const held = byApp.get(notice.app);
    if (held === undefined) byApp.set(notice.app, [notice]);
    else held.push(notice);
  }
  return [...byApp].slice(0, APPS).map(([app, held]) => {
    const newest = held[0];
    const name = newest.appName.length > 0 ? newest.appName : app;
    return { app, appName: name, label: name, text: say(newest, held.length) };
  });
};

/**
 * @param {number} count
 * @returns {string}
 */
const fresh = (count) => {
  const text = t("lock.lines.new", { count });
  return text === "lock.lines.new" ? String(count) + " new" : text;
};

/**
 * @param {readonly Notice[]} notices the newest first
 * @param {(app: string) => boolean} opens whether carlOS can open that app
 * @returns {NoticeLine[]}
 */
export const noticeLines = (notices, opens) => linesOf(notices, opens, (newest, count) => {
  const said = [newest.title, newest.text].filter((part) => part.length > 0).join(": ");
  return count > 1 ? said + " · +" + String(count - 1) : said;
}).map((line) => ({ ...line, notice: true }));

/**
 * @param {readonly Notice[]} notices the newest first
 * @param {(app: string) => boolean} opens whether carlOS can open that app
 * @param {boolean} named whether the lock may name people
 * @returns {NoticeLine[]}
 */
export const lockNoticeLines = (notices, opens, named) => linesOf(notices, opens, (newest, count) =>
  (named && newest.title.length > 0 ? newest.title + " · " + fresh(count) : fresh(count)));
