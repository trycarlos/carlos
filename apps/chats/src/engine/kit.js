/**
 * @file Reading WhatsApp Web's own rows: what every group of calls needs. Handed over as source
 * text: it uses nothing from outside itself.
 */

/** @param {any} WPP */
export const waKit = (WPP) => {
  /** @type {Record<string, string>} */
  const KINDS = { chat: "text", image: "image", video: "video", gif: "video", ptv: "video", ptt: "voice", audio: "audio", document: "document", sticker: "sticker", location: "location", vcard: "contact", multi_vcard: "contact", poll_creation: "poll", revoked: "text" };
  const NOTICES = new Set(["gp2", "e2e_notification", "notification", "protocol", "ciphertext", "call_log", "debug", "message_history_notice"]);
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
      seconds: kind === "voice" || kind === "audio" ? Number(m.duration) || 0 : undefined,
      levels: kind === "voice" && m.waveform?.length > 0 ? Array.from(m.waveform, Number) : undefined,
    };
  };

  /** A chat as the app keeps it; its last line is left out while WhatsApp has not loaded it. @param {any} c */
  const chatOf = (c) => {
    const last = c.msgs?.last?.();
    const row = last === undefined || last === null ? null : told(last);
    return {
      id: text(c.id),
      name: words(c.formattedTitle) || words(c.name),
      group: c.id?.server === "g.us",
      last: row === null ? undefined : row.text,
      lastKind: row === null ? undefined : row.revoked ? "deleted" : row.kind,
      lastAuthor: row === null ? undefined : row.author,
      lastMine: row === null ? undefined : row.mine,
      at: (c.t ?? 0) * 1000,
      unread: Math.max(0, c.unreadCount ?? 0),
      pinned: (c.pin ?? 0) > 0,
      muted: (c.mute?.expiration ?? 0) !== 0,
      archived: c.archive === true,
    };
  };

  /** A person with a name to show, "" when WhatsApp has none. @param {any} c */
  const personOf = (c) => ({
    id: text(c?.id),
    name: words(c?.name) || words(c?.verifiedName) || words(c?.pushname) || words(c?.formattedName),
    short: words(c?.shortName),
  });

  /** @param {Blob} file @returns {Promise<string>} */
  const base64 = async (file) => {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  };

  /** @param {string} id */
  const contact = (id) => WPP.whatsapp.ContactStore.get(id);

  return { text, words, told, chatOf, personOf, base64, contact };
};

/** @typedef {ReturnType<typeof waKit>} Kit */
/** @typedef {[max: number, ms: number][]} Limits so many calls in so many milliseconds, every one of them held */
/** @typedef {{ within: Limits, quiet?: Limits, each?: boolean }} Budget `quiet` for work nobody waits for (`{ quiet: true }` in the call); `each` when two calls alike are two calls */
/** @typedef {{ budgets: Record<string, Budget>, calls: (WPP: any, kit: Kit) => Record<string, (...args: any[]) => Promise<unknown>> }} Calls the calls about one thing (chats, messages, media, people), each with its budget */
