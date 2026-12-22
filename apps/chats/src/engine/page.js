/**
 * @file The wa-js engine: runs inside WhatsApp Web's own page, beside wa-js, and answers what
 * lib/engine.js asks as plain JSON. `waEngine` is handed over as source text, so it uses nothing
 * from outside itself. It only reads, except `send`, which sends one message the person wrote.
 */

import { door } from "./door.js";
import { guard } from "./guard.js";

/** What wa-js must be told before it is evaluated: no analytics, no outside link previews. */
export const WPP_CONFIG = { deviceName: false, disableGoogleAnalytics: true, googleAnalyticsId: null, linkPreviewApiServers: [], sendStatusToDevice: false, syncAllStatus: false };

/**
 * @param {any} WPP
 * @returns {Omit<import("../lib/engine.js").Engine, "ready"> & { ready: () => Promise<void> }}
 */
const waEngine = (WPP) => {
  /** @type {Record<string, string>} */
  const KINDS = { chat: "text", image: "image", video: "video", gif: "video", ptv: "video", ptt: "voice", audio: "audio", document: "document", sticker: "sticker", location: "location", vcard: "contact", multi_vcard: "contact", poll_creation: "poll", revoked: "text" };
  const NOTICES = new Set(["gp2", "e2e_notification", "notification", "protocol", "ciphertext", "call_log", "debug"]);
  /** @param {any} id @returns {string} */
  const text = (id) => id === null || id === undefined ? "" : String(id._serialized ?? id);
  /** @param {any} value @returns {string} */
  const words = (value) => typeof value === "string" ? value : "";
  /** @param {number} ack */
  const state = (ack) => ack < 0 ? "failed" : ack === 0 ? "sending" : ack === 1 ? "sent" : ack === 2 ? "delivered" : "read";

  /** A message as the app keeps it, or null for one it does not draw (a group's notices, keys). @param {any} m */
  const told = (m) => {
    if (m.id === undefined || NOTICES.has(m.type)) return null;
    const kind = KINDS[m.type] ?? "other";
    const mine = m.id.fromMe === true;
    const revoked = m.type === "revoked";
    return {
      id: text(m.id),
      chat: text(m.id.remote),
      at: m.t * 1000,
      mine,
      author: mine ? "" : text(m.author ?? m.id.participant ?? m.from),
      kind,
      text: revoked ? "" : kind === "text" || kind === "other" ? words(m.body) || words(m.caption) : words(m.caption) || (kind === "document" ? words(m.filename) : kind === "poll" ? words(m.pollName) : ""),
      state: mine ? state(m.ack ?? 1) : "",
      revoked,
      quote: words(m.quotedStanzaID),
      ratio: m.width > 0 && m.height > 0 ? Math.min(2, Math.max(0.4, m.height / m.width)) : undefined,
    };
  };

  /** @param {any} c */
  const chatOf = (c) => {
    const last = c.msgs?.last?.();
    const row = last === undefined || last === null ? null : told(last);
    return {
      id: text(c.id),
      name: words(c.formattedTitle) || words(c.name),
      group: c.id?.server === "g.us",
      last: row === null ? undefined : row.text,
      lastKind: row === null ? undefined : row.kind,
      at: (c.t ?? 0) * 1000,
      unread: Math.max(0, c.unreadCount ?? 0),
      pinned: (c.pin ?? 0) > 0,
      muted: (c.mute?.expiration ?? 0) !== 0,
      archived: c.archive === true,
    };
  };

  return {
    ready: async () => {
      while (WPP.isFullReady !== true || WPP.conn.isMainReady() !== true) await new Promise((next) => setTimeout(next, 200));
    },
    listen: (tell) => {
      /** @type {[string, (event: any) => void][]} */
      const handlers = [
        ["chat.new_message", (m) => {
          const row = told(m);
          if (row !== null) tell({ kind: "message", message: row });
        }],
        ["chat.msg_edited", (e) => tell({ kind: "edit", id: text(e.id), text: words(e.msg?.body) || words(e.msg?.caption) })],
        ["chat.msg_revoke", (e) => tell({ kind: "revoke", id: text(e.refId) })],
        ["chat.msg_ack_change", (e) => tell({ kind: "ack", ids: e.ids.map(text), ack: e.ack })],
        ["chat.new_reaction", (e) => tell({ kind: "reaction", id: text(e.msgId), author: text(e.sender), emoji: words(e.reactionText) })],
        ["chat.unread_count_changed", (e) => tell({ kind: "unread", chat: text(e.chat?.id), unread: Math.max(0, e.unreadCount ?? 0) })],
        ["chat.new_chat", (c) => tell({ kind: "chat", chat: chatOf(c) })],
        ["conn.logout", () => tell({ kind: "logout" })],
      ];
      for (const [name, run] of handlers) WPP.on(name, run);
      return () => {
        for (const [name, run] of handlers) WPP.off(name, run);
      };
    },
    chats: async () => (await WPP.chat.list({ ignoreGroupMetadata: true })).map(chatOf),
    contacts: async (ids) => ids.map((id) => {
      const c = WPP.whatsapp.ContactStore.get(id);
      return { id, name: words(c?.name) || words(c?.verifiedName) || words(c?.pushname) || words(c?.formattedName) };
    }).filter((c) => c.name.length > 0),
    preview: async (id) => {
      const file = await WPP.chat.downloadMedia(id);
      const image = await createImageBitmap(file, { resizeWidth: 480, resizeQuality: "medium" });
      const canvas = new OffscreenCanvas(image.width, image.height);
      canvas.getContext("2d")?.drawImage(image, 0, 0);
      image.close();
      const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/jpeg", quality: 0.7 })).arrayBuffer());
      let binary = "";
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return "data:image/jpeg;base64," + btoa(binary);
    },
    messages: async (chat, { count, before }) => {
      let from = before;
      for (;;) {
        const raw = await WPP.chat.getMessages(chat, from === undefined ? { count } : { count, id: from, direction: "before" });
        const more = raw.length >= count;
        const messages = raw.map(told).filter((/** @type {unknown} */ row) => row !== null);
        const next = text(raw[0]?.id);
        if (messages.length > 0 || !more || next === from) return { messages, more };
        from = next;
      }
    },
    newId: async (chat) => text(await WPP.chat.generateMessageID(chat)),
    send: async (chat, id, body) => {
      const sent = await WPP.chat.sendTextMessage(chat, body, { messageId: id, createChat: true, linkPreview: false });
      return { ack: sent.ack ?? 0 };
    },
    seen: async (chat) => {
      await WPP.chat.markIsRead(chat);
    },
  };
};

/**
 * The engine as WhatsApp Web's page runs it: an expression that takes `WPP` and answers the guarded
 * engine. The engine without its guard is not exported, so there is no way round the budgets.
 */
export const ENGINE_SOURCE = `((WPP, options) => (${guard.toString()})((${waEngine.toString()})(WPP), options))`;

/**
 * The whole script of the app's companion page (`page.js` in the bundle, made by
 * `scripts/page.js`): carlOS runs it before WhatsApp Web's own scripts, with `page`, the wire to the
 * app. wa-js starts once the document is there.
 * @param {string} wajs wa-js's own bundle
 * @returns {string}
 */
export const pageScript = (wajs) => `const start = () => {
  window.WPPConfig = ${JSON.stringify(WPP_CONFIG)};
  (() => {
${wajs}
  })();
  const engine = ${ENGINE_SOURCE}(window.WPP);
  void (${door.toString()})(page, window.WPP, engine);
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
else start();
`;
