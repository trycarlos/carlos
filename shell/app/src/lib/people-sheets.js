/**
 * @file The people picker and the tel:/sms:/mailto: sheets as pure functions: the rows the picker
 * shows from a person and their records, the fields it hands back, the person a number names, and
 * the number and text a link carries.
 */
import { numberMatch } from "./phone.js";

/**
 * @typedef {{ value: string, label: string }} Reach
 * @typedef {{
 *   id: string,
 *   name: string,
 *   picture: string,
 *   tels: Reach[],
 *   emails: Reach[],
 * }} PersonEntry
 */

/** The fields a picker may hand back. */
export const PICK_FIELDS = Object.freeze(["name", "tels", "emails"]);

/**
 * A handle's value as a number: `tel:+55…` becomes `+55…`.
 * @param {unknown} value
 * @returns {string}
 */
export const numberOfHandle = (value) => {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.toLowerCase().startsWith("tel:")) return decodeURIComponent(text.slice(4)).trim();
  return text;
};

/**
 * The digits a tel: link names, or "" when the link is not a tel: link.
 * @param {string} href
 * @returns {string}
 */
export const parseTelLink = (href) => {
  const text = String(href).trim();
  if (!/^tel:/i.test(text)) return "";
  const rest = text.slice(4).split(/[?#]/)[0] ?? "";
  return decodeURIComponent(rest).trim();
};

/**
 * An sms: link's number and `body=`, or null when the link is not an sms: link.
 * @param {string} href
 * @returns {{ number: string, body: string } | null}
 */
export const parseSmsLink = (href) => {
  const text = String(href).trim();
  if (!/^sms:/i.test(text)) return null;
  const rest = text.slice(4).replace(/^\/\//, "");
  const cut = rest.indexOf("?");
  const number = decodeURIComponent((cut < 0 ? rest : rest.slice(0, cut)).split("/")[0] ?? "").trim();
  let body = "";
  if (cut >= 0) {
    try {
      body = new URLSearchParams(rest.slice(cut + 1)).get("body") ?? "";
    } catch {
      body = "";
    }
  }
  return { number, body };
};

/**
 * A mailto: link's address, or "" when the link is not a mailto: link.
 * @param {string} href
 * @returns {string}
 */
export const parseMailtoLink = (href) => {
  const text = String(href).trim();
  if (!/^mailto:/i.test(text)) return "";
  return decodeURIComponent(text.slice(7).split(/[?#]/)[0] ?? "").trim();
};

/**
 * The people the picker shows: each person and the reaches their records keep.
 * @param {readonly { id: string, name?: string, picture?: string }[]} persons
 * @param {readonly { person?: string, handles?: readonly unknown[], emails?: readonly unknown[] }[]} records
 * @returns {PersonEntry[]}
 */
export const buildPeople = (persons, records) => {
  /** @type {PersonEntry[]} */
  const people = [];
  for (const person of persons) {
    /** @type {Reach[]} */
    const tels = [];
    /** @type {Reach[]} */
    const emails = [];
    for (const card of records) {
      if (card.person !== person.id) continue;
      for (const raw of card.handles ?? []) {
        if (typeof raw !== "object" || raw === null) continue;
        const handle = /** @type {{ kind?: unknown, value?: unknown, label?: unknown }} */ (raw);
        if (handle.kind !== "tel" || typeof handle.value !== "string") continue;
        const value = numberOfHandle(handle.value);
        if (value.length === 0 || tels.some((entry) => entry.value === value)) continue;
        tels.push({ value, label: typeof handle.label === "string" && handle.label.length > 0 ? handle.label : "mobile" });
      }
      for (const raw of card.emails ?? []) {
        if (typeof raw !== "object" || raw === null) continue;
        const mail = /** @type {{ value?: unknown, label?: unknown }} */ (raw);
        if (typeof mail.value !== "string") continue;
        const value = mail.value.trim();
        if (value.length === 0 || emails.some((entry) => entry.value === value)) continue;
        emails.push({ value, label: typeof mail.label === "string" && mail.label.length > 0 ? mail.label : "email" });
      }
    }
    people.push({ id: person.id, name: person.name ?? "", picture: person.picture ?? "", tels, emails });
  }
  return people;
};

/**
 * The people whose name has `query`, or whose numbers do.
 * @param {readonly PersonEntry[]} people
 * @param {string} query
 * @returns {PersonEntry[]}
 */
export const filterPeople = (people, query) => {
  const text = String(query).trim().toLowerCase();
  if (text.length === 0) return [...people];
  return people.filter((person) =>
    person.name.toLowerCase().includes(text) || person.tels.some((entry) => entry.value.toLowerCase().includes(text) || numberMatch(entry.value, text)),
  );
};

/**
 * Only the fields asked for, and only the fields a picker may hand back.
 * @param {PersonEntry} person
 * @param {readonly string[]} fields
 * @returns {{ name?: string, tels?: string[], emails?: string[] }}
 */
export const pickFields = (person, fields) => {
  /** @type {{ name?: string, tels?: string[], emails?: string[] }} */
  const picked = {};
  if (fields.includes("name")) picked.name = person.name;
  if (fields.includes("tels")) picked.tels = person.tels.map((entry) => entry.value);
  if (fields.includes("emails")) picked.emails = person.emails.map((entry) => entry.value);
  return picked;
};

/**
 * The person a number names, or null.
 * @param {readonly PersonEntry[]} people
 * @param {string} number
 * @returns {PersonEntry | null}
 */
export const personForNumber = (people, number) => {
  const wanted = numberOfHandle(number);
  if (wanted.length === 0) return null;
  for (const person of people)
    for (const entry of person.tels) if (numberMatch(entry.value, wanted)) return person;
  return null;
};

/**
 * The person whose name is exactly `name` (case-insensitive), or null.
 * @param {readonly PersonEntry[]} people
 * @param {string} name
 * @returns {PersonEntry | null}
 */
export const personForName = (people, name) => {
  const wanted = String(name).trim().toLowerCase();
  if (wanted.length === 0) return null;
  return people.find((person) => person.name.trim().toLowerCase() === wanted) ?? null;
};

/**
 * A number from what a compose sheet's To field holds: a known person's first number, or the text
 * itself when it looks like a number.
 * @param {readonly PersonEntry[]} people
 * @param {string} to
 * @returns {string}
 */
export const numberForTo = (people, to) => {
  const text = String(to).trim();
  const person = personForName(people, text);
  if (person !== null) return person.tels[0]?.value ?? "";
  const named = personForNumber(people, text);
  if (named !== null) return named.tels[0]?.value ?? "";
  if (!/[0-9]/.test(text)) return "";
  return numberOfHandle(text);
};

/**
 * What a site's `tel:`/`sms:`/`mailto:` link should open.
 * @param {string} href
 * @returns {{ kind: "tel", number: string } | { kind: "sms", number: string, body: string } | { kind: "mailto", address: string } | null}
 */
export const parseSchemeLink = (href) => {
  const tel = parseTelLink(href);
  if (tel.length > 0) return { kind: "tel", number: tel };
  const sms = parseSmsLink(href);
  if (sms !== null) return { kind: "sms", number: sms.number, body: sms.body };
  const address = parseMailtoLink(href);
  if (address.length > 0) return { kind: "mailto", address };
  return null;
};
