/**
 * @file The SIM's phonebook, decoded: a classic ADN record (3GPP TS 51.011 / 31.102), the USIM
 * phonebook's PBR that names its ADN file, and the text carlos-root's `sim-phonebook` verb writes
 * (`token`, then `ADN` and `USIM` lines of hex, or one `error` line). ModemManager has no phonebook
 * API; qmicli reads the card over QMI, as root, and the backend only decodes what it prints.
 */

/** A name and a number from one ADN record. */
export interface SimContact {
  name: string;
  number: string;
}

/** One record of one phonebook, as the helper printed it. */
export interface SimPhonebookEntry {
  phonebook: string;
  record: number;
  bytes: number[];
}

/** The records the helper answered, or the reason it has none. */
export interface SimPhonebookAnswer {
  entries: SimPhonebookEntry[];
  error: string;
}

/** The GSM 7-bit default alphabet (3GPP TS 23.038), one character per byte. */
const GSM7: string[] = [
  "@", "£", "$", "¥", "è", "é", "ù", "ì", "ò", "Ç", "\n", "Ø", "ø", "\r", "Å", "å",
  "Δ", "_", "Φ", "Γ", "Λ", "Ω", "Π", "Ψ", "Σ", "Θ", "Ξ", "", "Æ", "æ", "ß", "É",
  " ", "!", "\"", "#", "¤", "%", "&", "'", "(", ")", "*", "+", ",", "-", ".", "/",
  "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", ":", ";", "<", "=", ">", "?",
  "¡", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O",
  "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "Ä", "Ö", "Ñ", "Ü", "§",
  "¿", "a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o",
  "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z", "ä", "ö", "ñ", "ü", "à",
];

/** The character after the 7-bit escape (0x1B) in the default alphabet's extension table. */
const gsmExtension = (byte: number): string => {
  switch (byte) {
    case 0x0a:
      return "\f";
    case 0x14:
      return "^";
    case 0x28:
      return "{";
    case 0x29:
      return "}";
    case 0x2f:
      return "\\";
    case 0x3c:
      return "[";
    case 0x3d:
      return "~";
    case 0x3e:
      return "]";
    case 0x40:
      return "|";
    case 0x65:
      return "€";
    default:
      return "";
  }
};

/** A GSM 7-bit default alphabet field, ended by 0xFF and padded with it. */
const decodeGsm7 = (bytes: number[]): string => {
  let text = "";
  let escaped = false;
  for (const byte of bytes) {
    if (byte === 0xff) break;
    if (escaped) {
      text += gsmExtension(byte);
      escaped = false;
      continue;
    }
    if (byte === 0x1b) {
      escaped = true;
      continue;
    }
    text += GSM7[byte] ?? "";
  }
  return text.trim();
};

/** UCS2, two bytes per character, big endian, ended by 0xFFFF or a 0x0000 pad. */
const decodeUcs2 = (bytes: number[]): string => {
  let text = "";
  for (let at = 0; at + 1 < bytes.length; at += 2) {
    const code = (bytes[at] ?? 0xff) * 256 + (bytes[at + 1] ?? 0xff);
    if (code === 0xffff || code === 0x0000) break;
    text += String.fromCharCode(code);
  }
  return text.trim();
};

/** The alpha identifier: GSM 7-bit by default, UCS2 behind 0x80, compressed UCS2 behind 0x81/0x82. */
const decodeAlpha = (bytes: number[]): string => {
  if (bytes.length === 0) return "";
  const coding = bytes[0] ?? 0xff;
  if (coding === 0x80) return decodeUcs2(bytes.slice(1));
  if (coding === 0x81 || coding === 0x82) {
    if (bytes.length < 3) return "";
    const base = (bytes[1] ?? 0) * 256 + (bytes[2] ?? 0);
    let text = "";
    for (let at = 3; at < bytes.length; at += 1) {
      const offset = bytes[at] ?? 0xff;
      if (offset === 0xff) break;
      text += String.fromCharCode(base + offset);
    }
    return text.trim();
  }
  return decodeGsm7(bytes);
};

/** One BCD digit, low nibble first; A–E are the dialling characters 3GPP gives them. */
const bcdDigit = (nibble: number): string => {
  if (nibble <= 9) return String(nibble);
  switch (nibble) {
    case 0x0a:
      return "*";
    case 0x0b:
      return "#";
    case 0x0c:
      return "a";
    case 0x0d:
      return "b";
    case 0x0e:
      return "c";
    default:
      return "";
  }
};

/** The number's BCD bytes, with a leading `+` when TON says it is international. */
const decodeNumber = (length: number, tonNpi: number, bytes: number[]): string => {
  if (length === 0 || length === 0xff) return "";
  const count = Math.min(Math.max(0, length - 1), bytes.length, 10);
  let digits = "";
  let ended = false;
  for (let at = 0; at < count && !ended; at += 1) {
    const byte = bytes[at] ?? 0xff;
    const low = byte & 0x0f;
    const high = (byte >> 4) & 0x0f;
    if (low === 0x0f) {
      ended = true;
      break;
    }
    digits += bcdDigit(low);
    if (high === 0x0f) {
      ended = true;
      break;
    }
    digits += bcdDigit(high);
  }
  if (digits.length === 0) return "";
  return (tonNpi & 0x70) === 0x10 ? "+" + digits : digits;
};

/** One ADN record (name then number), or null for an empty or all-FF record. */
export const decodeAdn = (bytes: number[]): SimContact | null => {
  if (bytes.length < 14) return null;
  let empty = true;
  for (const byte of bytes) {
    if (byte !== 0xff) {
      empty = false;
      break;
    }
  }
  if (empty) return null;
  const alphaLength = bytes.length - 14;
  const alpha = bytes.slice(0, alphaLength);
  const record = bytes.slice(alphaLength);
  const length = record[0] ?? 0x00;
  const tonNpi = record[1] ?? 0xff;
  const name = decodeAlpha(alpha);
  const number = decodeNumber(length, tonNpi, record.slice(2));
  if (name.length === 0 && number.length === 0) return null;
  return { name, number };
};

/** A TLV's value range, walking nested constructed tags, collecting every C0 file id. */
const walkTlv = (bytes: number[], start: number, end: number, ids: number[]): void => {
  let at = start;
  while (at + 1 < end) {
    const tag = bytes[at] ?? 0;
    let length = bytes[at + 1] ?? 0;
    let value = at + 2;
    if (length === 0x81 && value < end) {
      length = bytes[value] ?? 0;
      value += 1;
    } else if (length === 0x82 && value + 1 < end) {
      length = (bytes[value] ?? 0) * 256 + (bytes[value + 1] ?? 0);
      value += 2;
    }
    const valueEnd = Math.min(value + length, end);
    if (valueEnd <= at) break;
    if (tag === 0xc0 && length >= 2) {
      ids.push(((bytes[value] ?? 0) << 8) | (bytes[value + 1] ?? 0));
    } else if (tag === 0xa8) {
      walkTlv(bytes, value, valueEnd, ids);
    }
    at = valueEnd;
  }
};

/** The ADN file ids named by a USIM phonebook's PBR record (0x4F3A on the phone here). */
export const parsePbr = (bytes: number[]): number[] => {
  const ids: number[] = [];
  walkTlv(bytes, 0, bytes.length, ids);
  return [...new Set(ids)];
};

/** Hex bytes, however qmicli spaces or punctuates them. */
export const parseHex = (text: string): number[] => {
  const clean = text.replace(/[^0-9A-Fa-f]/g, "");
  if (clean.length === 0 || clean.length % 2 !== 0) return [];
  const bytes: number[] = [];
  for (let at = 0; at < clean.length; at += 2) bytes.push(parseInt(clean.slice(at, at + 2), 16));
  return bytes;
};

/** The helper's answer text: its records, or the one reason it read none. */
export const parseSimPhonebook = (text: string): SimPhonebookAnswer => {
  const entries: SimPhonebookEntry[] = [];
  let error = "";
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line.length === 0) continue;
    const parts = line.split(/\s+/);
    const kind = parts[0] ?? "";
    if (kind === "token") continue;
    if (kind === "error") {
      error = parts[1] ?? "read-failed";
      continue;
    }
    if (kind !== "ADN" && kind !== "USIM") continue;
    const record = Number(parts[1] ?? "");
    if (!Number.isInteger(record) || record < 1) continue;
    const bytes = parseHex(parts[2] ?? "");
    if (bytes.length === 0) continue;
    entries.push({ phonebook: kind, record, bytes });
  }
  return { entries, error };
};
