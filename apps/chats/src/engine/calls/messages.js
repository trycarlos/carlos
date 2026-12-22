/** @file Messages: a chat's, a page at a time, and sending one the person wrote (`send`, which the guard counts by itself). Runs in WhatsApp Web's page. */

/** @type {import("../kit.js").Calls} */
export const messages = {
  budgets: {
    messages: { within: [[8, 5000], [40, 60_000]], quiet: [[1, 2000], [20, 60_000]] },
    newId: { within: [[5, 5000], [20, 60_000]], each: true },
  },
  calls: (WPP, kit) => ({
    messages: async (chat, { count, before }) => {
      let from = before;
      for (;;) {
        const raw = await WPP.chat.getMessages(chat, from === undefined ? { count } : { count, id: from, direction: "before" });
        const more = raw.length >= count;
        const rows = raw.map(kit.told).filter((/** @type {unknown} */ row) => row !== null);
        const next = kit.text(raw[0]?.id);
        if (rows.length > 0 || !more || next === from) return { messages: rows, more };
        from = next;
      }
    },
    newId: async (chat) => kit.text(await WPP.chat.generateMessageID(chat)),
    send: async (chat, id, body) => {
      const sent = await WPP.chat.sendTextMessage(chat, body, { messageId: id, createChat: true, linkPreview: false });
      return { ack: sent.ack ?? 0 };
    },
  }),
};
