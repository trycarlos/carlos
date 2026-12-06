/**
 * @file Dates, times, numbers and relative times as the person's language writes them. The shell
 * writes clocks 24-hour and zero-padded; other text follows `Intl` in the current language
 * (`language()` from `@lightstart/i18n`), English as `en-GB` so its order matches the words the
 * shell shipped with, Portuguese (Brazil) as `pt-BR`. Pure apart from the language it reads.
 */
import { language } from "@lightstart/i18n";

/** The `Intl` locale for a language tag: Brazil's Portuguese, else the English the shell used. @param {string} [lang] @returns {string} */
export const localeOf = (lang = language()) => (lang.slice(0, 2).toLowerCase() === "pt" ? "pt-BR" : "en-GB");

/** The document's `lang` for a language tag. @param {string} [lang] @returns {string} */
export const htmlLangOf = (lang = language()) => (lang.slice(0, 2).toLowerCase() === "pt" ? "pt-BR" : "en");

/** @param {string} lang @returns {string} */
const justNow = (lang) => (lang.slice(0, 2).toLowerCase() === "pt" ? "agora" : "just now");

/**
 * A clock's text: 24-hour and zero-padded.
 * @param {Date} date
 * @param {string} [lang]
 * @returns {string}
 */
export const clockText = (date, lang = language()) =>
  new Intl.DateTimeFormat(localeOf(lang), { hour: "2-digit", minute: "2-digit", hour12: false }).format(date);

/**
 * A count grouped as the language writes it.
 * @param {number} value
 * @param {string} [lang]
 * @returns {string}
 */
export const formatCount = (value, lang = language()) => new Intl.NumberFormat(localeOf(lang)).format(Number(value));

/**
 * How long ago a moment was, in the largest whole unit.
 * @param {number} milliseconds
 * @param {number} [now]
 * @param {string} [lang]
 * @returns {string}
 */
export const relativeTime = (milliseconds, now = Date.now(), lang = language()) => {
  const diff = now - milliseconds;
  if (!Number.isFinite(diff) || diff < 0) return justNow(lang);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return justNow(lang);
  const relative = new Intl.RelativeTimeFormat(localeOf(lang), { numeric: "always" });
  if (minutes < 60) return relative.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return relative.format(-hours, "hour");
  return relative.format(-Math.floor(hours / 24), "day");
};

/**
 * A day in the short form a heading writes: the weekday, the day and the month, without commas.
 * @param {Date} date
 * @param {string} [lang]
 * @returns {string}
 */
export const shortDate = (date, lang = language()) => {
  const parts = new Intl.DateTimeFormat(localeOf(lang), { weekday: "short", day: "numeric", month: "short" }).formatToParts(date);
  /** @type {(type: string) => string} */
  const value = (type) => parts.find((part) => part.type === type)?.value ?? "";
  return [value("weekday"), value("day"), value("month")].filter((part) => part.length > 0).join(" ");
};

/**
 * A day and its month in the long form: "21 November", "21 de novembro".
 * @param {Date} date
 * @param {string} [lang]
 * @returns {string}
 */
export const dayMonth = (date, lang = language()) =>
  new Intl.DateTimeFormat(localeOf(lang), { day: "numeric", month: "long", timeZone: "UTC" }).format(date);

/**
 * The word a day heading uses for today or yesterday.
 * @param {number} offset
 * @param {string} [lang]
 * @returns {string}
 */
export const dayWord = (offset, lang = language()) => {
  const pt = lang.slice(0, 2).toLowerCase() === "pt";
  if (offset === 0) return pt ? "Hoje" : "Today";
  return pt ? "Ontem" : "Yesterday";
};

/**
 * A day in the long form: "Monday 12 January", or "segunda-feira, 12 de janeiro".
 * @param {Date} date
 * @param {boolean} [withYear]
 * @param {string} [lang]
 * @returns {string}
 */
export const longDay = (date, withYear = false, lang = language()) => {
  const locale = localeOf(lang);
  /** @type {Intl.DateTimeFormatOptions} */
  const options = withYear
    ? { weekday: "long", day: "numeric", month: "long", year: "numeric" }
    : { weekday: "long", day: "numeric", month: "long" };
  if (locale.startsWith("pt")) return new Intl.DateTimeFormat(locale, options).format(date);
  const parts = new Intl.DateTimeFormat(locale, options).formatToParts(date);
  /** @type {(type: string) => string} */
  const value = (type) => parts.find((part) => part.type === type)?.value ?? "";
  return [value("weekday"), value("day"), value("month"), ...(withYear ? [value("year")] : [])].filter((part) => part.length > 0).join(" ");
};

/**
 * A weekday as its short name, from its index with Sunday at 0.
 * @param {number} day
 * @param {string} [lang]
 * @returns {string}
 */
export const weekdayShort = (day, lang = language()) =>
  new Intl.DateTimeFormat(localeOf(lang), { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 7 + day)));

/**
 * A day and its short month: "05 Jan", or "05 de jan.".
 * @param {Date} date
 * @param {string} [lang]
 * @returns {string}
 */
export const dayShortMonth = (date, lang = language()) =>
  new Intl.DateTimeFormat(localeOf(lang), { day: "2-digit", month: "short" }).format(date);
