/**
 * @file Phone numbers as handles: a number written any way a person or an export writes it, made
 * E.164 with the person's region, matched to another spelling, or kept as `tel:` when it cannot be
 * normalised. A small table of calling codes, trunk prefixes, international prefixes and national
 * lengths (no library) for the countries carlOS's people come from.
 */

interface Country {
  /** The calling code, without the plus. */
  code: string;
  /** The prefix a national number is written with, and left off when written in full. */
  trunk: string;
  /** What a call to another country starts with inside this one. */
  intl: string;
  /** How many digits a national number has, after its trunk prefix. */
  lengths: number[];
}

/** The countries the table knows, by ISO region. */
const COUNTRIES: Record<string, Country> = {
  BR: { code: "55", trunk: "0", intl: "00", lengths: [10, 11] },
  PT: { code: "351", trunk: "", intl: "00", lengths: [9] },
  US: { code: "1", trunk: "1", intl: "011", lengths: [10] },
  CA: { code: "1", trunk: "1", intl: "011", lengths: [10] },
  GB: { code: "44", trunk: "0", intl: "00", lengths: [10] },
  DE: { code: "49", trunk: "0", intl: "00", lengths: [5, 6, 7, 8, 9, 10, 11] },
  FR: { code: "33", trunk: "0", intl: "00", lengths: [9] },
  ES: { code: "34", trunk: "", intl: "00", lengths: [9] },
  IT: { code: "39", trunk: "", intl: "00", lengths: [6, 7, 8, 9, 10, 11] },
  MX: { code: "52", trunk: "", intl: "00", lengths: [10] },
  AR: { code: "54", trunk: "0", intl: "00", lengths: [10] },
  AU: { code: "61", trunk: "0", intl: "0011", lengths: [9] },
  IN: { code: "91", trunk: "0", intl: "00", lengths: [10] },
  JP: { code: "81", trunk: "0", intl: "010", lengths: [9, 10] },
};

/** Only the digits of a written number. */
const digitsOnly = (value: string): string => value.replace(/[^0-9]/g, "");

/** An international number's digits, with the plus, when it can be one at all. */
const international = (digits: string): string | null => (digits.length >= 4 && digits.length <= 15 ? "+" + digits : null);

/**
 * A national number's digits, its carrier-selection code and trunk prefix removed. Brazil writes
 * `0 15 11 9…` and `0 21 11 9…`: a trunk 0, a two-digit carrier and then the area code, so a
 * national part longer than its lengths carries one.
 */
const nationalDigitsOf = (country: Country, region: string, digits: string): string | null => {
  if (region === "BR") {
    let national = digits;
    if (digits.startsWith("0")) {
      const rest = digits.slice(1);
      national = rest.length === 12 || rest.length === 13 ? rest.slice(2) : rest;
    } else if (digits.length !== 10 && digits.length !== 11 && (digits.length === 12 || digits.length === 13)) {
      national = digits.slice(2);
    }
    return national.length === 10 || national.length === 11 ? national : null;
  }
  let national = digits;
  if (region === "MX" && national.startsWith("01") && national.length === 12) national = national.slice(2);
  if (country.trunk.length > 0 && national.startsWith(country.trunk)) national = national.slice(country.trunk.length);
  return country.lengths.includes(national.length) ? national : null;
};

/** A number as E.164 (`+5511…`), or null for a short code, a USSD code, junk, or a length the region does not use. */
export const toE164 = (raw: string, region: string): string | null => {
  const text = raw.trim();
  if (text.length === 0) return null;
  if (/[*#]/.test(text)) return null;
  const plus = text.startsWith("+");
  const body = plus ? text.slice(1) : text;
  if (/[^0-9\s\-().]/.test(body)) return null;
  const digits = digitsOnly(body);
  if (digits.length === 0) return null;
  if (plus) return international(digits);
  const iso = region.trim().toUpperCase();
  const country = COUNTRIES[iso];
  if (country === undefined) return null;
  if (country.intl.length > 0 && digits.startsWith(country.intl)) return international(digits.slice(country.intl.length));
  if (digits.startsWith("00")) return international(digits.slice(2));
  const national = nationalDigitsOf(country, iso, digits);
  return national === null ? null : "+" + country.code + national;
};

/** Whether two spellings are the same number: the same E.164, the same digits, or the same last eight of eight or more. */
export const matchNumbers = (a: string, b: string, region: string): boolean => {
  const left = toE164(a, region);
  const right = toE164(b, region);
  if (left !== null && right !== null && left === right) return true;
  const da = digitsOnly(a);
  const db = digitsOnly(b);
  if (da.length === 0 || db.length === 0) return a.trim() === b.trim() && a.trim().length > 0;
  if (da === db) return true;
  return da.length >= 8 && db.length >= 8 && da.slice(-8) === db.slice(-8);
};

/** A number as a `tel:` handle: E.164 when it can be, its digits for a short code, its raw text for USSD or junk. */
export const telHandle = (raw: string, region: string): string => {
  const e164 = toE164(raw, region);
  if (e164 !== null) return "tel:" + e164;
  const text = raw.trim();
  if (/[*#]/.test(text)) return "tel:" + text;
  const digits = digitsOnly(text);
  return "tel:" + (digits.length > 0 ? digits : text);
};
