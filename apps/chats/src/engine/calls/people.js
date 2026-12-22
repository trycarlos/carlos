/** @file People: the names of some, and everyone saved. Both are read from what the page holds, with no request. Runs in WhatsApp Web's page. */

/** @type {import("../kit.js").Calls} */
export const people = {
  budgets: {
    contacts: { within: [[10, 5000], [40, 60_000]] },
    people: { within: [[2, 5000], [10, 60_000]] },
  },
  calls: (WPP, kit) => ({
    contacts: async (ids) => ids.map((/** @type {string} */ id) => ({ ...kit.personOf(kit.contact(id)), id })).filter((/** @type {{ name: string }} */ one) => one.name.length > 0),
    people: async () => {
      const saved = await WPP.contact.list({ onlyMyContacts: true });
      const twice = new Set(saved.map((/** @type {any} */ c) => kit.text(c.phoneNumber)));
      return saved
        .filter((/** @type {any} */ c) => c.isWAContact !== false && !twice.has(kit.text(c.id)))
        .map((/** @type {any} */ c) => ({ ...kit.personOf(c), number: String((c.phoneNumber ?? c.id)?.user ?? "") }))
        .filter((/** @type {{ name: string }} */ one) => one.name.length > 0);
    },
  }),
};
