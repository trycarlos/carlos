/** @file What happens in WhatsApp, told as the app's events. Runs in WhatsApp Web's page: it uses only what it is given. */

/**
 * @param {any} WPP
 * @param {import("./kit.js").Kit} kit
 * @returns {import("../lib/engine.js").Engine["listen"]}
 */
export const waEvents = (WPP, kit) => (tell) => {
  const { text, words } = kit;
  /** @type {[string, (event: any) => void][]} */
  const handlers = [
    ["chat.new_message", (m) => {
      const row = kit.told(m);
      if (row !== null) tell({ kind: "message", message: row });
    }],
    ["chat.msg_edited", (e) => tell({ kind: "edit", id: text(e.id), text: words(e.msg?.body) || words(e.msg?.caption) })],
    ["chat.msg_revoke", (e) => tell({ kind: "revoke", id: text(e.refId) })],
    ["chat.msg_ack_change", (e) => tell({ kind: "ack", ids: e.ids.map(text), ack: e.ack })],
    ["chat.new_reaction", (e) => tell({ kind: "reaction", id: text(e.msgId), author: text(e.sender), emoji: words(e.reactionText) })],
    ["chat.unread_count_changed", (e) => tell({ kind: "unread", chat: text(e.chat?.id), unread: Math.max(0, e.unreadCount ?? 0) })],
    ["chat.new_chat", (c) => tell({ kind: "chat", chat: kit.chatOf(c) })],
    ["conn.logout", () => tell({ kind: "logout" })],
  ];
  for (const [name, run] of handlers) WPP.on(name, run);
  return () => {
    for (const [name, run] of handlers) WPP.off(name, run);
  };
};
