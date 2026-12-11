/**
 * @file Carlos's `Environment` over the shell's data: its actions, contacts, installed apps, the
 * window manager and the device's readings. The pieces are supplied as getters, so the pure
 * matching and the environment itself are tested without a page, and the controller can build them
 * from the live controllers when it runs.
 */
/** @import { Environment } from "@carlos/ai" */

/** A phone number with only its digits and an optional leading `+`. @param {unknown} value @returns {string} */
export const phoneDigits = (value) => {
  const text = String(value ?? "").trim();
  const digits = text.replace(/\D/g, "");
  return text.startsWith("+") && digits.length > 0 ? "+" + digits : digits;
};

/** The digits of a query, for matching a number by any of its parts. @param {unknown} value @returns {string} */
const queryDigits = (value) => String(value ?? "").replace(/\D/g, "");

/**
 * The contacts matching a name or a number, each with its first number in digits.
 * @param {readonly { name?: unknown, numbers?: unknown }[]} rows
 * @param {string} query
 * @returns {{ name: string, number: string }[]}
 */
export const contactMatches = (rows, query) => {
  const wanted = String(query ?? "").trim().toLowerCase();
  const wantedDigits = queryDigits(wanted);
  const found = [];
  for (const row of rows) {
    const name = typeof row.name === "string" ? row.name : "";
    const numbers = Array.isArray(row.numbers) ? row.numbers : [];
    const matches =
      wanted.length === 0 ||
      name.toLowerCase().split(/\s+/).some((word) => word.startsWith(wanted)) ||
      name.toLowerCase().startsWith(wanted) ||
      (wantedDigits.length > 0 && numbers.some((entry) => queryDigits(entry?.number).includes(wantedDigits)));
    if (!matches) continue;
    for (const entry of numbers) {
      const number = phoneDigits(entry?.number);
      if (number.length > 0) found.push({ name, number });
    }
  }
  return found;
};

/**
 * What the environment reads from the shell.
 * @typedef {{
 *   act(action: string, payload: unknown): Promise<unknown>,
 *   contacts(): readonly { name?: unknown, numbers?: unknown }[] | Promise<readonly { name?: unknown, numbers?: unknown }[]>,
 *   apps(): { id: string, name: string }[],
 *   openApp(id: string): Promise<unknown> | unknown,
 *   readings(): Record<string, unknown>,
 * }} Sources
 */

/**
 * Carlos's environment over the shell's sources.
 * @param {Sources} sources
 * @returns {Environment}
 */
export const createEnvironment = (sources) => ({
  act: (action, payload) => sources.act(action, payload),
  contacts: async (query) => contactMatches(await sources.contacts(), query),
  apps: async () => sources.apps(),
  openApp: async (id) => {
    await sources.openApp(id);
  },
  readings: async () => sources.readings(),
});
