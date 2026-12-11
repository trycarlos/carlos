/**
 * @file vCards in and out: the cards of a vCard 2.1, 3.0 or 4.0 file as a source keeps them (name,
 * numbers, emails, photo, birthday, notes and UID), and a card written back as vCard 4.0. Folded
 * lines, QUOTED-PRINTABLE in its charset, escaped text and group prefixes (`item1.TEL`) are read;
 * photos are kept inline as data URLs. A file larger than 5 MB, or past 5,000 cards, is not read.
 */

/** A card as a source gives it, before the system links it to a person. */
export interface CardInput {
  uid: string;
  name: string;
  tels: { value: string; label: string }[];
  emails: { value: string; label: string }[];
  photo: string;
  birthday: string;
  notes: string;
}

/** The largest file read, and the most cards kept. */
const MAX_TEXT = 5 * 1024 * 1024;
const MAX_CARDS = 5000;

const utf8 = new TextEncoder();

/** A text's size in octets, which is how vCards count a line and a limit. */
const octets = (value: string): number => utf8.encode(value).length;

interface Property {
  name: string;
  params: string[];
  value: string;
}

interface Draft {
  uid: string;
  fn: string;
  n: string;
  tels: { value: string; label: string }[];
  emails: { value: string; label: string }[];
  photo: string;
  birthday: string;
  notes: string;
}

/** QUOTED-PRINTABLE's `=XX` bytes read back as text in the property's charset. */
const decodeQuotedPrintable = (value: string, charset: string): string => {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const character = value.charAt(i);
    if (character === "=") {
      const next = value.charAt(i + 1);
      if (next === "\n") {
        i += 1;
        continue;
      }
      if (next === "\r" && value.charAt(i + 2) === "\n") {
        i += 2;
        continue;
      }
      const hex = value.slice(i + 1, i + 3);
      if (/^[0-9a-fA-F]{2}$/.test(hex)) {
        bytes.push(parseInt(hex, 16));
        i += 2;
        continue;
      }
    }
    for (const byte of utf8.encode(character)) bytes.push(byte);
  }
  const lower = charset.toLowerCase();
  if (lower.includes("8859-1") || lower.includes("latin1")) return Buffer.from(bytes).toString("latin1");
  return Buffer.from(bytes).toString("utf8");
};

/** Whether a property's parameters name QUOTED-PRINTABLE, with or without `ENCODING=`. */
const isQuotedPrintable = (params: string[]): boolean =>
  params.some((param) => {
    const upper = param.toUpperCase().replace(/"/g, "");
    return upper === "QUOTED-PRINTABLE" || upper === "ENCODING=QUOTED-PRINTABLE";
  });

/** The property's CHARSET, or "" for the text files use. */
const charsetOf = (params: string[]): string => {
  for (const param of params) {
    const equals = param.indexOf("=");
    if (equals < 0) continue;
    if (param.slice(0, equals).toUpperCase() === "CHARSET") return param.slice(equals + 1).replace(/^"|"$/g, "");
  }
  return "";
};

/** The property's value, decoded for QUOTED-PRINTABLE and its charset. */
const decode = (property: Property): string => {
  const value = property.value;
  if (isQuotedPrintable(property.params)) return decodeQuotedPrintable(value, charsetOf(property.params));
  return value;
};

/** The TYPE values of a property, bare tokens too (vCard 2.1's `TEL;CELL`). */
const typesOf = (params: string[]): string[] => {
  const types: string[] = [];
  for (const param of params) {
    const equals = param.indexOf("=");
    if (equals < 0) {
      const token = param.replace(/"/g, "").toUpperCase();
      if (token === "QUOTED-PRINTABLE" || token === "BASE64" || token === "B") continue;
      types.push(token);
      continue;
    }
    if (param.slice(0, equals).toUpperCase() !== "TYPE") continue;
    const raw = param.slice(equals + 1).replace(/^"|"$/g, "");
    for (const part of raw.split(",")) {
      const token = part.trim().toUpperCase();
      if (token.length > 0) types.push(token);
    }
  }
  return types;
};

/** A human label from a property's types: what a number or an address is used for. */
const labelFrom = (types: string[]): string => {
  for (const type of types) {
    const lower = type.toLowerCase();
    if (lower === "cell" || lower === "mobile" || lower === "iphone") return "mobile";
    if (lower === "home" || lower === "faxhome") return "home";
    if (lower === "work" || lower === "faxwork") return "work";
    if (lower === "fax") return "fax";
    if (lower === "main") return "main";
    if (lower === "pager") return "pager";
  }
  return "other";
};

/** vCard's escapes: `\\`, `\,`, `\;` and `\n`. */
const unescape = (value: string): string =>
  value.replace(/\\([\\,;nN])/g, (_match: string, letter: string) => (letter === "n" || letter === "N" ? "\n" : letter));

/** A structured value split on `separator`, leaving its escapes whole. */
const splitEscaped = (value: string, separator: string): string[] => {
  const parts: string[] = [];
  let current = "";
  for (let i = 0; i < value.length; i += 1) {
    const character = value.charAt(i);
    if (character === "\\" && i + 1 < value.length) {
      current += character + value.charAt(i + 1);
      i += 1;
      continue;
    }
    if (character === separator) {
      parts.push(current);
      current = "";
      continue;
    }
    current += character;
  }
  parts.push(current);
  return parts;
};

/** The display name of a vCard's N property: given and family, in that order. */
const nameFromN = (value: string): string => {
  const parts = splitEscaped(value, ";").map(unescape);
  const family = (parts[0] ?? "").trim();
  const given = (parts[1] ?? "").trim();
  return [given, family].filter((part) => part.length > 0).join(" ");
};

/** Whether a photo is base64 in the card rather than a URI. */
const isBase64 = (params: string[]): boolean =>
  params.some((param) => {
    const upper = param.toUpperCase().replace(/"/g, "");
    return upper === "BASE64" || upper === "ENCODING=B" || upper === "ENCODING=BASE64";
  });

/** A photo type's media type, JPEG when none says. */
const mimeOf = (types: string[]): string => {
  for (const type of types) {
    const lower = type.toLowerCase();
    if (lower.includes("/")) return lower;
    if (lower === "jpeg" || lower === "jpg") return "image/jpeg";
    if (lower === "png") return "image/png";
    if (lower === "gif") return "image/gif";
    if (lower === "webp") return "image/webp";
    if (lower === "bmp") return "image/bmp";
  }
  return "image/jpeg";
};

/** A card's photo as a data URL: one it already carries, or base64 with its type; a web address alone is not fetched. */
const photoOf = (property: Property): string => {
  const value = decode(property).trim();
  if (value.length === 0) return "";
  if (/^data:/i.test(value)) return value;
  const types = typesOf(property.params);
  const looksBase64 = /^[A-Za-z0-9+/=\s]+$/.test(value) && value.replace(/\s+/g, "").length >= 64;
  if (!isBase64(property.params) && !looksBase64) return "";
  const data = value.replace(/\s+/g, "");
  return "data:" + mimeOf(types) + ";base64," + data;
};

/** A line's property, its group prefix (`item1.TEL`) dropped and its head read. */
const propertyOf = (line: string): Property | null => {
  const colon = line.indexOf(":");
  if (colon < 0) return null;
  const pieces = line.slice(0, colon).split(";");
  let name = (pieces[0] ?? "").trim();
  const dot = name.lastIndexOf(".");
  if (dot >= 0) name = name.slice(dot + 1);
  name = name.toUpperCase();
  if (name.length === 0) return null;
  const params = pieces
    .slice(1)
    .map((piece) => piece.trim())
    .filter((piece) => piece.length > 0);
  return { name, params, value: line.slice(colon + 1) };
};

/** Whether a line's head says its value is QUOTED-PRINTABLE (so a trailing `=` is a soft break). */
const isQuotedHead = (line: string): boolean => {
  const colon = line.indexOf(":");
  return colon >= 0 && line.slice(0, colon).toUpperCase().includes("QUOTED-PRINTABLE");
};

/** Whether a line begins a property (`TEL;…:`, `BDAY:`) rather than continuing a soft-broken value. */
const beginsProperty = (line: string): boolean => /^(BEGIN|END):VCARD$/i.test(line.trim()) || /^[A-Za-z0-9._-]+[;:]/.test(line.trim());

/** A file's logical lines: folded ones unfolded, and QUOTED-PRINTABLE soft breaks joined. */
const linesOf = (text: string): string[] => {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n[ \t]/g, "");
  const physical = normalized.split("\n");
  const lines: string[] = [];
  for (let i = 0; i < physical.length; i += 1) {
    let line = physical[i] ?? "";
    while (line.endsWith("=") && i + 1 < physical.length && (isQuotedHead(line) || !beginsProperty(physical[i + 1] ?? ""))) {
      line = line.slice(0, -1) + (physical[i + 1] ?? "");
      i += 1;
    }
    lines.push(line);
  }
  return lines;
};

const emptyDraft = (): Draft => ({ uid: "", fn: "", n: "", tels: [], emails: [], photo: "", birthday: "", notes: "" });

/** A draft's fields as the card the source keeps. */
const cardOf = (draft: Draft): CardInput => ({
  uid: draft.uid,
  name: (draft.fn.trim() || nameFromN(draft.n)).trim(),
  tels: draft.tels,
  emails: draft.emails,
  photo: draft.photo,
  birthday: draft.birthday,
  notes: draft.notes,
});

/** The cards of a vCard 2.1, 3.0 or 4.0 file. */
export const parseVCards = (text: string): CardInput[] => {
  if (octets(text) > MAX_TEXT) return [];
  const cards: CardInput[] = [];
  let draft: Draft | null = null;
  for (const rawLine of linesOf(text)) {
    const trimmed = rawLine.trim();
    if (/^BEGIN:VCARD$/i.test(trimmed)) {
      draft = emptyDraft();
      continue;
    }
    if (/^END:VCARD$/i.test(trimmed)) {
      if (draft !== null) cards.push(cardOf(draft));
      draft = null;
      if (cards.length >= MAX_CARDS) break;
      continue;
    }
    if (draft === null || trimmed.length === 0) continue;
    const property = propertyOf(rawLine);
    if (property === null) continue;
    if (property.name === "FN") {
      if (draft.fn.trim().length === 0) draft.fn = unescape(decode(property)).trim();
    } else if (property.name === "N") {
      if (draft.n.trim().length === 0) draft.n = decode(property);
    } else if (property.name === "TEL") {
      let value = unescape(decode(property)).trim();
      if (/^tel:/i.test(value)) value = value.slice(4).trim();
      if (value.length === 0) continue;
      draft.tels.push({ value, label: labelFrom(typesOf(property.params)) });
    } else if (property.name === "EMAIL") {
      let value = unescape(decode(property)).trim();
      if (/^mailto:/i.test(value)) value = value.slice(7).trim();
      if (value.length === 0) continue;
      draft.emails.push({ value, label: labelFrom(typesOf(property.params)) });
    } else if (property.name === "PHOTO") {
      if (draft.photo.length === 0) draft.photo = photoOf(property);
    } else if (property.name === "BDAY") {
      if (draft.birthday.length === 0) draft.birthday = unescape(decode(property)).trim();
    } else if (property.name === "NOTE") {
      if (draft.notes.length === 0) draft.notes = unescape(decode(property)).trim();
    } else if (property.name === "UID") {
      if (draft.uid.length === 0) draft.uid = unescape(decode(property)).trim();
    }
  }
  return cards;
};

/** vCard's text escapes, the other way: `\`, a comma, a semicolon and a newline. */
const escapeText = (value: string): string =>
  value.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

/** A TYPE parameter for a label, or "" when the label is none. */
const typeOf = (label: string): string => {
  const token = label.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return token.length === 0 || token === "OTHER" ? "" : ";TYPE=" + token;
};

/** A line folded at 75 octets, continuations starting with a space. */
const fold = (line: string): string => {
  if (octets(line) <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const character of line) {
    const length = octets(character);
    if (size + length > 75) {
      parts.push(current);
      current = " " + character;
      size = 1 + length;
    } else {
      current += character;
      size += length;
    }
  }
  parts.push(current);
  return parts.join("\r\n");
};

/** A card as vCard 4.0, its lines folded at 75 octets and its photo left as the data URL it is. */
export const writeVCard = (card: CardInput): string => {
  const lines: string[] = ["BEGIN:VCARD", "VERSION:4.0"];
  if (card.uid.length > 0) lines.push("UID:" + escapeText(card.uid));
  lines.push("FN:" + escapeText(card.name));
  for (const tel of card.tels) lines.push("TEL" + typeOf(tel.label) + ":" + escapeText(tel.value));
  for (const email of card.emails) lines.push("EMAIL" + typeOf(email.label) + ":" + escapeText(email.value));
  if (card.photo.length > 0) lines.push("PHOTO:" + card.photo);
  if (card.birthday.length > 0) lines.push("BDAY:" + escapeText(card.birthday));
  if (card.notes.length > 0) lines.push("NOTE:" + escapeText(card.notes));
  lines.push("END:VCARD");
  return lines.map(fold).join("\r\n") + "\r\n";
};
