/**
 * @file The Messages app's pure pieces, kept outside the views and the controller so they can be
 * tested under node: a conversation's time label, the avatar letter and colour, the provider's
 * mark, naming a conversation from People, the bubbles grouped by who sent them, the draft, and
 * the route a conversation's id makes.
 */

/** @typedef {{ id: string, number: string, name: string, last: string, at: number, unread: number, provider: string, handle: string, person: string, draft: string }} ConversationEntry */
/** @typedef {{ id: string, number: string, text: string, at: number, mine: boolean, state: string, read: boolean, provider: string }} MessageEntry */
/** @typedef {{ id: string, name: string }} PersonLike */
/** @typedef {{ id: string, name?: string, person?: string, handles?: unknown }} RecordLike */
/** @typedef {{ id: string, name: string, tels: string[] }} PickedPerson */

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const COLOURS = ["#00aba9", "#0050ef", "#d80073", "#f0a30a", "#6a00ff", "#a20025", "#008a00", "#4d5b70", "#c8553d"];

/** @param {number} value */
const pad = (value) => String(value).padStart(2, "0");

/**
 * A conversation's time as the list shows it: the clock today, "Yesterday", the weekday within a
 * week, else the day and month.
 * @param {number} at
 * @param {number} [now]
 * @returns {string}
 */
export const formatTime = (at, now = Date.now()) => {
  const then = new Date(at);
  if (Number.isNaN(then.getTime())) return "";
  const current = new Date(now);
  const today = new Date(current.getFullYear(), current.getMonth(), current.getDate()).getTime();
  const day = new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime();
  if (day === today) return pad(then.getHours()) + ":" + pad(then.getMinutes());
  if (day === today - 86400000) return "Yesterday";
  if (day < today && today - day < 7 * 86400000) return WEEKDAYS[then.getDay()] ?? "";
  return (MONTHS[then.getMonth()] ?? "") + " " + String(then.getDate());
};

/**
 * The letter an avatar shows: the first letter of a name, or the first digit of a number.
 * @param {string} value
 * @returns {string}
 */
export const avatarChar = (value) => {
  const text = String(value).trim();
  if (text.length === 0) return "?";
  if (/[a-z]/i.test(text.charAt(0))) return text.charAt(0).toUpperCase();
  const digits = text.replace(/[^0-9]/g, "");
  return digits.length > 0 ? digits[0] : "?";
};

/**
 * The avatar's colour, from the number or name it shows.
 * @param {string} value
 * @returns {string}
 */
export const avatarColour = (value) => {
  let sum = 0;
  for (const char of String(value)) sum += char.codePointAt(0) || 0;
  return COLOURS[sum % COLOURS.length] ?? COLOURS[0];
};

/** @param {string} value @returns {string} */
export const digitsOf = (value) => String(value).replace(/[^0-9]/g, "");

/**
 * A number written for reading: a +55 number as the country, the area and the subscriber
 * (`+55 11 99999-0003`), anything else grouped in threes; text that is not a number is left as it is.
 * @param {string} value
 * @returns {string}
 */
export const formatNumber = (value) => {
  const text = String(value ?? "").trim();
  if (text.length === 0 || !/^[+()\d\s-]+$/.test(text)) return text;
  const digits = digitsOf(text);
  if (digits.length === 0) return text;
  if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
    const country = digits.slice(0, 2);
    const area = digits.slice(2, 4);
    const rest = digits.slice(4);
    const split = rest.length === 9 ? 5 : 4;
    return "+" + country + " " + area + " " + rest.slice(0, split) + "-" + rest.slice(split);
  }
  const sign = text.startsWith("+") ? "+" : "";
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
};

/**
 * The kind of a provider, for its mark: "whatsapp", "sms", or "other".
 * @param {string} provider
 * @returns {"whatsapp" | "sms" | "other"}
 */
export const providerKind = (provider) => {
  const value = String(provider || "sms").toLowerCase();
  if (value.includes("whatsapp")) return "whatsapp";
  if (value === "sms" || value.endsWith(":sms")) return "sms";
  return "other";
};

/**
 * A provider's mark as the list writes it: SMS, WhatsApp, or the app's own name.
 * @param {string} provider
 * @returns {string}
 */
export const providerLabel = (provider) => {
  const value = String(provider || "sms").toLowerCase();
  if (value === "sms" || value.endsWith(":sms")) return "SMS";
  if (value.includes("whatsapp")) return "WhatsApp";
  if (value.includes("telegram")) return "Telegram";
  if (value.includes("signal")) return "Signal";
  const tail = value.startsWith("app:") ? value.slice(4) : value;
  return tail.length > 0 ? tail.charAt(0).toUpperCase() + tail.slice(1) : "SMS";
};

/**
 * @param {PersonLike[]} persons
 * @param {RecordLike[]} records
 * @returns {Map<string, string>}
 */
export const peopleIndex = (persons, records) => {
  /** @type {Map<string, string>} */
  const index = new Map();
  /** @type {Map<string, string>} */
  const names = new Map();
  for (const person of persons) {
    if (typeof person.id !== "string" || typeof person.name !== "string" || person.name.length === 0) continue;
    names.set(person.id, person.name);
    index.set("#id:" + person.id, person.name);
  }
  for (const record of records) {
    const owner = typeof record.person === "string" ? names.get(record.person) : undefined;
    const name = owner ?? (typeof record.name === "string" ? record.name : "");
    if (name.length === 0 || !Array.isArray(record.handles)) continue;
    for (const handle of record.handles) {
      if (handle === null || typeof handle !== "object") continue;
      const value = typeof (/** @type {{ value?: unknown }} */ (handle).value) === "string" ? /** @type {{ value: string }} */ (handle).value : "";
      if (value.length === 0) continue;
      index.set(value, name);
      const digits = digitsOf(value);
      if (digits.length >= 8) {
        index.set("#8:" + digits.slice(-8), name);
        index.set("#d:" + digits, name);
      }
    }
  }
  return index;
};

/**
 * A conversation's name: the person People links its handle to, else the conversation's own name,
 * else its number.
 * @param {ConversationEntry} conversation
 * @param {Map<string, string>} index
 * @returns {string}
 */
export const nameFor = (conversation, index) => {
  const handle = conversation.handle ?? "";
  const digits = digitsOf(handle.length > 0 ? handle : conversation.number);
  const found =
    index.get(handle) ??
    (conversation.person.length > 0 ? index.get("#id:" + conversation.person) : undefined) ??
    (digits.length >= 8 ? index.get("#8:" + digits.slice(-8)) : undefined) ??
    (digits.length > 0 ? index.get("#d:" + digits) : undefined);
  if (found !== undefined) return found;
  if (conversation.name.length > 0) return conversation.name;
  return conversation.number.length > 0 ? conversation.number : conversation.id;
};

/**
 * @typedef {{ mine: boolean, messages: MessageEntry[], at: number }} MessageGroup
 */

/**
 * The messages oldest first, gathered into one group per speaker so a run shares one time under it.
 * @param {MessageEntry[]} messages
 * @returns {MessageGroup[]}
 */
export const groupMessages = (messages) => {
  /** @type {MessageGroup[]} */
  const groups = [];
  for (const message of messages) {
    const last = groups[groups.length - 1];
    if (last === undefined || last.mine !== message.mine) groups.push({ mine: message.mine, messages: [message], at: message.at });
    else {
      last.messages.push(message);
      last.at = message.at;
    }
  }
  return groups;
};

/**
 * The text a conversation kept as its draft.
 * @param {ConversationEntry | null | undefined} conversation
 * @returns {string}
 */
export const draftOf = (conversation) => (conversation !== null && conversation !== undefined && typeof conversation.draft === "string" ? conversation.draft : "");

/**
 * The conversation id a typed or picked handle makes: the number itself for a phone number, else
 * the handle as it came.
 * @param {string} handle
 * @returns {string}
 */
export const conversationIdForHandle = (handle) => {
  const text = String(handle).trim();
  return text.startsWith("tel:") ? text.slice(4) : text;
};

/**
 * Where a conversation opens.
 * @param {string} id
 * @returns {string}
 */
export const conversationRoute = (id) => "/c/" + encodeURIComponent(id);

/**
 * The conversation id a `/c/:id` route carries, decoded; the text as it is when it is not
 * well-formed.
 * @param {string} param
 * @returns {string}
 */
export const idFromParam = (param) => {
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
};
