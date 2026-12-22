/** @file The chats themselves: the list, one with a person, and marking one read. Runs in WhatsApp Web's page. */

/** @type {import("../kit.js").Calls} */
export const chats = {
  budgets: {
    chats: { within: [[2, 5000], [10, 60_000]] },
    find: { within: [[4, 5000], [20, 60_000], [100, 3_600_000]] },
    seen: { within: [[3, 5000], [20, 60_000]] },
  },
  calls: (WPP, kit) => ({
    chats: async () => (await WPP.chat.list({ ignoreGroupMetadata: true })).map(kit.chatOf),
    find: async (person) => kit.chatOf(await WPP.chat.find(person)),
    seen: async (chat) => {
      await WPP.chat.markIsRead(chat);
    },
  }),
};
