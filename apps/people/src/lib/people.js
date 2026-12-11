/**
 * @file People's pure parts, kept outside the views and the controller so they can be tested under
 * node: a person's letter and its groups, the search, the contacts a person's records hold, the
 * payload an edit saves, the routes the hub and a person make, and the vCard a share carries.
 */

/** @typedef {{ kind: string, value: string, label?: string }} Handle */
/** @typedef {{ value: string, label?: string }} Contact */
/** @typedef {{ id: string, name: string, sortName: string, picture: string, favorite: boolean, birthday: string, notes: string, me: boolean, createdAt: number, updatedAt: number }} Person */
/** @typedef {{ id: string, source: string, sourceId: string, person: string, name: string, handles: Handle[], emails: Contact[], picture: string, birthday: string, notes: string, etag: string, updatedAt: number }} RecordRow */
/** @typedef {{ id: string, person: string, record: string, kind: string }} LinkRow */
/** @typedef {{ name: string, tels: Contact[], emails: Contact[], birthday: string, notes: string }} PersonCard */
/** @typedef {{ handles: Handle[], emails: Contact[] }} Contacts */

/** The letters the jump list draws. */
export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

/**
 * The letter a person files under: the first letter of the sort name (else the name), uppercased,
 * or `#` when it is no letter.
 * @param {Person} person
 * @returns {string}
 */
export const letterOf = (person) => {
  const name = (person.sortName || person.name || "").trim();
  const first = name.charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
};

/**
 * The people by their sort name, else their name, without changing the argument.
 * @param {Person[]} people
 * @returns {Person[]}
 */
export const sortPeople = (people) => [...people].sort((left, right) => (left.sortName || left.name).localeCompare(right.sortName || right.name));

/**
 * @typedef {{ letter: string, people: Person[] }} PersonGroup
 */

/**
 * The people gathered into their letters, the letters in order and `#` last.
 * @param {Person[]} people
 * @returns {PersonGroup[]}
 */
export const groupByLetter = (people) => {
  /** @type {Map<string, Person[]>} */
  const groups = new Map();
  for (const person of sortPeople(people)) {
    const letter = letterOf(person);
    const group = groups.get(letter);
    if (group === undefined) groups.set(letter, [person]);
    else group.push(person);
  }
  return [...groups.entries()]
    .map(([letter, list]) => ({ letter, people: list }))
    .sort((left, right) => (left.letter === "#" ? 1 : right.letter === "#" ? -1 : left.letter.localeCompare(right.letter)));
};

/**
 * The person marked as the phone's own, or null.
 * @param {Person[]} people
 * @returns {Person | null}
 */
export const meOf = (people) => people.find((person) => person.me) ?? null;

/**
 * The records linked to `id`.
 * @param {string} id
 * @param {RecordRow[]} records
 * @returns {RecordRow[]}
 */
export const recordsOf = (id, records) => records.filter((record) => record.person === id);

/**
 * Every way to reach the person `id`: the telephone handles and mail addresses of every record
 * linked to it, in the order the records came.
 * @param {string} id
 * @param {RecordRow[]} records
 * @returns {Contacts}
 */
export const contactsOf = (id, records) => {
  /** @type {Handle[]} */
  const handles = [];
  /** @type {Contact[]} */
  const emails = [];
  for (const record of recordsOf(id, records)) {
    for (const handle of record.handles ?? []) if (handle.kind === "tel") handles.push(handle);
    for (const email of record.emails ?? []) emails.push(email);
  }
  return { handles, emails };
};

/**
 * A telephone handle's number, without the `tel:` scheme.
 * @param {string} value
 * @returns {string}
 */
export const numberIn = (value) => value.replace(/^tel:/i, "").trim();

/**
 * A number written the way a person reads it: `+55 21 5550-0164`, a national number as
 * `21 5550-0164`, and anything else grouped in threes from the right.
 * @param {string} value
 * @returns {string}
 */
export const formatNumber = (value) => {
  const raw = String(value ?? "").trim();
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.length === 0) return raw;
  const plus = raw.startsWith("+");
  if (plus && digits.startsWith("55")) {
    const national = digits.slice(2);
    if (national.length === 10) return "+55 " + national.slice(0, 2) + " " + national.slice(2, 6) + "-" + national.slice(6);
    if (national.length === 11) return "+55 " + national.slice(0, 2) + " " + national.slice(2, 7) + "-" + national.slice(7);
  }
  if (!plus && digits.length === 10) return digits.slice(0, 2) + " " + digits.slice(2, 6) + "-" + digits.slice(6);
  if (!plus && digits.length === 11) return digits.slice(0, 2) + " " + digits.slice(2, 7) + "-" + digits.slice(7);
  if (digits.length <= 7) return raw;
  const groups = [];
  let rest = digits;
  while (rest.length > 3) {
    groups.unshift(rest.slice(-3));
    rest = rest.slice(0, -3);
  }
  groups.unshift(rest);
  return (plus ? "+" : "") + groups.join(" ");
};

/**
 * The one line under a name: its first number, else its first mail address, else "".
 * @param {string} id
 * @param {RecordRow[]} records
 * @returns {string}
 */
export const summaryOf = (id, records) => {
  const contacts = contactsOf(id, records);
  const tel = contacts.handles[0];
  if (tel !== undefined) return tel.label ? tel.label + " · " + formatNumber(numberIn(tel.value)) : formatNumber(numberIn(tel.value));
  const email = contacts.emails[0];
  return email === undefined ? "" : email.value;
};

/**
 * Whether `person` matches `query`, by name or by any of its records' numbers and addresses.
 * @param {Person} person
 * @param {string} query
 * @param {RecordRow[]} records
 * @returns {boolean}
 */
export const matches = (person, query, records) => {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) return true;
  if (person.name.toLowerCase().includes(needle) || (person.sortName || "").toLowerCase().includes(needle)) return true;
  const digits = needle.replace(/[^0-9]/g, "");
  const contacts = contactsOf(person.id, records);
  return contacts.handles.some((handle) => {
    const number = numberIn(handle.value);
    return number.toLowerCase().includes(needle) || (digits.length > 0 && number.replace(/[^0-9]/g, "").includes(digits)) || (handle.label ?? "").toLowerCase().includes(needle);
  }) || contacts.emails.some((email) => email.value.toLowerCase().includes(needle) || (email.label ?? "").toLowerCase().includes(needle));
};

/**
 * The people a search leaves, keeping their order.
 * @param {Person[]} people
 * @param {string} query
 * @param {RecordRow[]} records
 * @returns {Person[]}
 */
export const searchPeople = (people, query, records) => people.filter((person) => matches(person, query, records));

/**
 * The people a pivot leaves: every one, or only the favourites.
 * @param {Person[]} people
 * @param {string} filter
 * @returns {Person[]}
 */
export const filterPeople = (people, filter) => (filter === "favourites" ? people.filter((person) => person.favorite) : people);

/**
 * Keep the contacts that hold something, trimmed, and drop the rest.
 * @param {Contact[]} contacts
 * @returns {Contact[]}
 */
const cleanContacts = (contacts) => contacts
  .map((contact) => ({ value: contact.value.trim(), label: (contact.label ?? "").trim() }))
  .filter((contact) => contact.value.length > 0);

/**
 * The card an edit saves: the name trimmed, the numbers and addresses that were filled, and the
 * birthday and notes as they came.
 * @param {{ name: string, tels: Contact[], emails: Contact[], birthday: string, notes: string }} form
 * @returns {PersonCard}
 */
export const buildPersonCard = (form) => ({
  name: form.name.trim(),
  tels: cleanContacts(form.tels),
  emails: cleanContacts(form.emails),
  birthday: form.birthday.trim(),
  notes: form.notes.trim(),
});

/**
 * Where a person opens.
 * @param {string} id
 * @returns {string}
 */
export const personRoute = (id) => "/person/" + encodeURIComponent(id);

/**
 * Where a person is edited.
 * @param {string} id
 * @returns {string}
 */
export const editRoute = (id) => "/person/" + encodeURIComponent(id) + "/edit";

/**
 * Where a person's sources are.
 * @param {string} id
 * @returns {string}
 */
export const sourcesRoute = (id) => "/person/" + encodeURIComponent(id) + "/sources";

/**
 * The file a share or an export writes.
 * @param {string} name
 * @returns {string}
 */
export const vcardName = (name) => {
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return (slug.length > 0 ? slug : "person") + ".vcf";
};

/**
 * The `source` a record came from, as a line: `phone`, `vcf`, `carddav:<account>` or `app:<id>`.
 * @param {string} source
 * @returns {string}
 */
export const sourceLabel = (source) => {
  if (source === "phone") return "Phone";
  if (source === "vcf") return ".vcf";
  if (source.startsWith("carddav:")) return "CardDAV · " + source.slice("carddav:".length);
  if (source.startsWith("app:")) return "App · " + source.slice("app:".length);
  return source.length > 0 ? source : "—";
};

/** @param {string} value @returns {string} */
const escapeVcard = (value) => value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

/**
 * One person as a vCard 3.0, from the person and the records linked to it.
 * @param {Person} person
 * @param {RecordRow[]} records
 * @returns {string}
 */
export const vcardOf = (person, records) => {
  const contacts = contactsOf(person.id, records);
  const lines = ["BEGIN:VCARD", "VERSION:3.0", "FN:" + escapeVcard(person.name), "N:" + escapeVcard(person.name) + ";;;;"];
  for (const handle of contacts.handles) lines.push("TEL" + (handle.label ? ";TYPE=" + escapeVcard(handle.label) : "") + ":" + escapeVcard(numberIn(handle.value)));
  for (const email of contacts.emails) lines.push("EMAIL" + (email.label ? ";TYPE=" + escapeVcard(email.label) : "") + ":" + escapeVcard(email.value));
  if (person.birthday) lines.push("BDAY:" + escapeVcard(person.birthday));
  if (person.notes) lines.push("NOTE:" + escapeVcard(person.notes));
  lines.push("END:VCARD");
  return lines.join("\r\n") + "\r\n";
};

/**
 * Download `text` as a file, in a page that has a document.
 * @param {string} name
 * @param {string} text
 */
export const downloadText = (name, text) => {
  if (typeof document === "undefined") return;
  const blob = new Blob([text], { type: "text/vcard;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.rel = "noopener";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
