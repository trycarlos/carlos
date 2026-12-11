/**
 * @file Phone's pure pieces, kept outside the views and the controller so they can be tested under
 * node: the keypad's number format and a name's T9 digits, number matching, the people a record
 * holds, the recents grouped by person, the people the keypad matches, favourites first, a call's
 * time and duration, and the route that opens a person in People.
 */

/** @typedef {{ id: string, provider: string, handle: string, person: string, number: string, name: string, direction: string, missed: boolean, at: number, seconds: number }} CallEntry */
/** @typedef {{ kind: string, value: string, label: string }} Handle */
/** @typedef {{ id: string, person: string, name: string, handles?: unknown[] }} RecordEntry */
/** @typedef {{ id: string, name: string, sortName?: string, favorite: boolean, picture?: string }} PersonEntry */
/** @typedef {{ person: PersonEntry, number: string, kind: string }} PersonMatch */
/** @typedef {{ key: string, ids: string[], entries: CallEntry[], person: PersonEntry | null, name: string, number: string, kind: string, provider: string, direction: string, missed: boolean, at: number, count: number }} CallGroup */

const AVATAR_COLOURS = ["cobalt", "violet", "amber", "crimson", "emerald", "mauve", "orange", "magenta", "steel"];
const LETTER_DIGITS = { ABC: "2", DEF: "3", GHI: "4", JKL: "5", MNO: "6", PQRS: "7", TUV: "8", WXYZ: "9" };

/**
 * Only the digits of a written number.
 * @param {unknown} value
 * @returns {string}
 */
export const digitsOf = (value) => String(value ?? "").replace(/[^0-9]/g, "");

/**
 * A stable colour variable for a name.
 * @param {string} name
 * @returns {string}
 */
export const avatarColour = (name) => {
  let sum = 0;
  for (const char of String(name)) sum += char.codePointAt(0) || 0;
  return "var(--color-" + AVATAR_COLOURS[sum % AVATAR_COLOURS.length] + ")";
};

/**
 * A name's first letter, or "?".
 * @param {string} name
 * @returns {string}
 */
export const initialOf = (name) => {
  const letter = String(name).trim().charAt(0);
  return letter.length > 0 ? letter.toUpperCase() : "?";
};

/**
 * The number as the keypad shows it: 21 5550-01.
 * @param {string} value
 * @returns {string}
 */
export const formatDial = (value) => {
  const clean = String(value).replace(/[^0-9*#+]/g, "");
  if (!/^[0-9]+$/.test(clean)) return clean;
  if (clean.length <= 2) return clean;
  if (clean.length <= 6) return clean.slice(0, 2) + " " + clean.slice(2);
  return clean.slice(0, 2) + " " + clean.slice(2, 6) + "-" + clean.slice(6);
};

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
 * A name as the keypad's letters would type it (T9), for matching while dialing.
 * @param {string} name
 * @returns {string}
 */
export const nameDigits = (name) => {
  let out = "";
  for (const char of String(name).toUpperCase())
    for (const [letters, digit] of Object.entries(LETTER_DIGITS))
      if (letters.includes(char)) {
        out += digit;
        break;
      }
  return out;
};

/**
 * Whether two spellings are the same number: the same digits, or the same last eight of eight or
 * more.
 * @param {string} left
 * @param {string} right
 * @returns {boolean}
 */
export const numberMatch = (left, right) => {
  const a = digitsOf(left);
  const b = digitsOf(right);
  if (a.length === 0 || b.length === 0) return false;
  if (a === b) return true;
  return a.length >= 8 && b.length >= 8 && a.slice(-8) === b.slice(-8);
};

/**
 * A record's telephone handles.
 * @param {RecordEntry} record
 * @returns {Handle[]}
 */
export const handlesOf = (record) => {
  const list = Array.isArray(record.handles) ? record.handles : [];
  /** @type {Handle[]} */
  const handles = [];
  for (const entry of list) {
    if (typeof entry !== "object" || entry === null) continue;
    const value = Reflect.get(entry, "value");
    if (typeof value !== "string" || value.trim().length === 0) continue;
    const kind = Reflect.get(entry, "kind");
    const label = Reflect.get(entry, "label");
    handles.push({
      kind: typeof kind === "string" && kind.length > 0 ? kind : "tel",
      value: value.trim(),
      label: typeof label === "string" ? label.trim() : "",
    });
  }
  return handles;
};

/**
 * The record handle that matches `number`, with its record; null when none does.
 * @param {RecordEntry[]} records
 * @param {string} number
 * @returns {{ record: RecordEntry, handle: Handle } | null}
 */
export const recordForNumber = (records, number) => {
  for (const record of records)
    for (const handle of handlesOf(record))
      if (numberMatch(handle.value, number)) return { record, handle };
  return null;
};

/**
 * The person a call is from or to: the call's own person id, else the record that holds its number.
 * @param {CallEntry} call
 * @param {PersonEntry[]} people
 * @param {RecordEntry[]} records
 * @returns {PersonEntry | null}
 */
export const personForCall = (call, people, records) => {
  if (call.person.length > 0) {
    const found = people.find((person) => person.id === call.person);
    if (found !== undefined) return found;
  }
  const match = recordForNumber(records, call.number.length > 0 ? call.number : call.handle);
  if (match === null) return null;
  return people.find((person) => person.id === match.record.person) ?? null;
};

/**
 * The number a call can be placed to: its number, else the digits in its tel: handle.
 * @param {CallEntry} call
 * @returns {string}
 */
export const callNumber = (call) => {
  if (call.number.trim().length > 0) return call.number.trim();
  if (call.handle.startsWith("tel:")) return call.handle.slice(4);
  return call.handle;
};

/**
 * The kind of number a call used: the handle's label or kind, else "mobile".
 * @param {CallEntry} call
 * @param {RecordEntry[]} records
 * @returns {string}
 */
export const callKind = (call, records) => {
  const match = recordForNumber(records, call.number.length > 0 ? call.number : call.handle);
  if (match === null) return "mobile";
  return match.handle.label.length > 0 ? match.handle.label : match.handle.kind;
};

/**
 * The recents as the list draws them: consecutive calls to or from one person (or one unknown
 * number) become one row with a count; the provider and direction are the latest call's.
 * @param {CallEntry[]} calls
 * @param {PersonEntry[]} people
 * @param {RecordEntry[]} records
 * @returns {CallGroup[]}
 */
export const groupRecents = (calls, people, records) => {
  /** @type {CallGroup[]} */
  const groups = [];
  for (const call of calls) {
    const person = personForCall(call, people, records);
    const number = callNumber(call);
    const key = person !== null ? "p:" + person.id : "n:" + (digitsOf(number).slice(-8) || number || call.handle);
    const last = groups[groups.length - 1];
    if (last !== undefined && last.key === key) {
      last.ids.push(call.id);
      last.entries.push(call);
      last.count += 1;
      last.provider = call.provider;
      last.direction = call.direction;
      last.missed = call.missed;
      last.at = call.at;
      continue;
    }
    groups.push({
      key,
      ids: [call.id],
      entries: [call],
      person,
      name: person !== null ? person.name : call.name.trim().length > 0 ? call.name.trim() : number,
      number,
      kind: callKind(call, records),
      provider: call.provider,
      direction: call.direction,
      missed: call.missed,
      at: call.at,
      count: 1,
    });
  }
  return groups;
};

/**
 * Every person with a telephone number, favourites first, then by sort name.
 * @param {PersonEntry[]} people
 * @param {RecordEntry[]} records
 * @returns {PersonMatch[]}
 */
export const peopleWithNumbers = (people, records) => {
  /** @type {PersonMatch[]} */
  const matches = [];
  for (const person of people) {
    const handle = records
      .filter((record) => record.person === person.id)
      .flatMap((record) => handlesOf(record))[0];
    if (handle === undefined) continue;
    matches.push({ person, number: handle.value, kind: handle.label.length > 0 ? handle.label : handle.kind });
  }
  return matches.sort((left, right) => {
    const favourite = Number(right.person.favorite) - Number(left.person.favorite);
    if (favourite !== 0) return favourite;
    return sortNameOf(left.person).localeCompare(sortNameOf(right.person));
  });
};

/**
 * @param {PersonEntry} person
 * @returns {string}
 */
const sortNameOf = (person) => (person.sortName !== undefined && person.sortName.length > 0 ? person.sortName : person.name).toLocaleLowerCase();

/**
 * The people the keypad matches by number or by the start of their name's T9 digits.
 * @param {PersonEntry[]} people
 * @param {RecordEntry[]} records
 * @param {string} keypadText
 * @returns {PersonMatch[]}
 */
export const matchingPeople = (people, records, keypadText) => {
  const typed = digitsOf(keypadText);
  if (typed.length === 0) return [];
  /** @type {PersonMatch[]} */
  const found = [];
  for (const person of people) {
    const handles = records.filter((record) => record.person === person.id).flatMap((record) => handlesOf(record));
    if (handles.length === 0) continue;
    const byNumber = handles.some((handle) => digitsOf(handle.value).includes(typed));
    const byName = nameDigits(person.name).startsWith(typed);
    if (!byNumber && !byName) continue;
    const handle = handles[0];
    found.push({ person, number: handle.value, kind: handle.label.length > 0 ? handle.label : handle.kind });
  }
  return found.sort((left, right) => sortNameOf(left.person).localeCompare(sortNameOf(right.person)));
};

/**
 * A call's time as the recents write it: today's time, "Yesterday", a weekday, or a date.
 * @param {number} at
 * @param {number} [now]
 * @param {string} [yesterday]
 * @returns {string}
 */
export const recentsTime = (at, now = Date.now(), yesterday = "Yesterday") => {
  const then = new Date(at);
  const today = new Date(now);
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const startThen = new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime();
  const offset = Math.round((startToday - startThen) / 86400000);
  if (offset === 0) return timeOf(at);
  if (offset === 1) return yesterday;
  if (offset > 1 && offset < 7) return then.toLocaleDateString(undefined, { weekday: "short" });
  return then.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

/**
 * A time as `HH:MM`.
 * @param {number} at
 * @returns {string}
 */
export const timeOf = (at) => {
  const then = new Date(at);
  if (Number.isNaN(then.getTime())) return "";
  return String(then.getHours()).padStart(2, "0") + ":" + String(then.getMinutes()).padStart(2, "0");
};

/**
 * A call's duration: mm:ss, or h:mm:ss after an hour; "" for a call that never connected.
 * @param {number} seconds
 * @returns {string}
 */
export const durationText = (seconds) => {
  if (!(seconds > 0)) return "";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  if (hours > 0) return String(hours) + ":" + String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
  return String(minutes).padStart(2, "0") + ":" + String(rest).padStart(2, "0");
};

/**
 * Where People opens one person, as the route `apps.open` carries.
 * @param {string} id
 * @returns {string}
 */
export const personRoute = (id) => "/person/" + encodeURIComponent(id);
