/**
 * @file The Messages hub on Start, as arithmetic: SMS and every pinned site's unread count and newest
 * notice, summed and ordered as the design draws them (SMS, WhatsApp, Instagram, then the other
 * sites), the newest message and up to three senders, newest first.
 */

import { t } from "@lightstart/i18n";

/**
 * @typedef {{ number: string, name?: string, last: string, at: number, unread: number }} SmsConversation
 * @typedef {{ unread: number, title: string, text: string, at: number }} SiteState
 * @typedef {{ app: string, from: string, text: string, at: number, id?: string }} HubMessage
 * @typedef {{ total: number, latest: HubMessage | null, apps: { id: string, count: number }[], senders: string[] }} HubSummary
 */

/** @param {string} id */
const rank = (id) => (id === "messages" ? 0 : id === "whatsapp" ? 1 : id === "instagram" ? 2 : 3);

/**
 * @param {ReadonlyArray<SmsConversation>} conversations
 * @param {ReadonlyMap<string, SiteState>} sites by the hub's id for the site (an app id or its name in lower case)
 * @returns {HubSummary}
 */
export const summarize = (conversations, sites) => {
  const smsUnread = conversations.reduce((sum, conversation) => sum + Math.max(0, Math.floor(conversation.unread)), 0);
  /** @type {SmsConversation | null} */
  let newestSms = null;
  for (const conversation of conversations) if (newestSms === null || conversation.at > newestSms.at) newestSms = conversation;
  /** @type {{ id: string, count: number }[]} */
  const apps = [];
  if (smsUnread > 0) apps.push({ id: "messages", count: smsUnread });
  for (const [id, state] of sites) if (state.unread > 0) apps.push({ id, count: Math.floor(state.unread) });
  apps.sort((a, b) => rank(a.id) - rank(b.id));
  /** @type {HubMessage[]} */
  const candidates = [];
  if (newestSms !== null) candidates.push({ app: "messages", from: (newestSms.name ?? "").length > 0 ? String(newestSms.name) : newestSms.number, text: newestSms.last, at: newestSms.at, id: newestSms.number });
  for (const [id, state] of sites)
    if (state.at > 0 && (state.title.length > 0 || state.text.length > 0)) candidates.push({ app: id, from: state.title, text: state.text, at: state.at });
  candidates.sort((a, b) => b.at - a.at);
  /** @type {string[]} */
  const senders = [];
  for (const candidate of candidates) {
    if (candidate.from.length > 0 && !senders.includes(candidate.from)) senders.push(candidate.from);
    if (senders.length === 3) break;
  }
  return { total: apps.reduce((sum, app) => sum + app.count, 0), latest: candidates[0] ?? null, apps, senders };
};

/**
 * A dictionary word, or the English it ships with when the page has no dictionary yet.
 * @param {string} key
 * @param {string} english
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
const word = (key, english, params = {}) => {
  const text = t(key, params);
  return text === key ? english : text;
};

/**
 * How long ago, as the hub writes it: now, 5 min, 3 h, yesterday, 4 d.
 * @param {number} at
 * @param {number} now
 * @returns {string}
 */
export const ago = (at, now) => {
  if (!Number.isFinite(at)) return "";
  const minutes = Math.floor(Math.max(0, now - at) / 60000);
  if (minutes < 1) return word("home.hub.ago.now", "now");
  if (minutes < 60) return word("home.hub.ago.minutes", minutes + " min", { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return word("home.hub.ago.hours", hours + " h", { count: hours });
  if (hours < 48) return word("home.hub.ago.yesterday", "yesterday");
  return word("home.hub.ago.days", Math.floor(hours / 24) + " d", { count: Math.floor(hours / 24) });
};
