/**
 * @file Dates, times, numbers and relative times as the person's language and region write them.
 * The shell writes clocks through `Intl`; the locale is the region the person chose (`region`), else
 * the language's (`en-GB` so its order matches the words the shell shipped with, `pt-BR`), the hour
 * cycle is `hourCycle` when set, and the zone is `timeZone` when set, else the system's. The settings
 * come through `formatSettings`, which controllers/language.js keeps in step with the `setting` row.
 */
import { language } from "@lightstart/i18n";
import { signal } from "@lightstart/light/signals";

/** @typedef {{ region: string, hourCycle: string, timeZone: string }} FormatSettings */

/** The formatting choices in force, set by controllers/language.js. @type {import("@lightstart/light/signals").Signal<FormatSettings>} */
export const formatSettings = signal({ region: "", hourCycle: "", timeZone: "" });

/** @param {FormatSettings} format @returns {{ timeZone?: string }} */
const zoneOption = (format) => (format.timeZone.length > 0 ? { timeZone: format.timeZone } : {});

/**
 * @param {FormatSettings} format
 * @param {string} locale
 * @returns {Intl.DateTimeFormatOptions}
 */
const clockOptions = (format, locale) => {
  const cycle = format.hourCycle.length > 0 ? format.hourCycle : hourCycleOf(locale);
  return {
    hour: cycle === "h12" ? "numeric" : "2-digit",
    minute: "2-digit",
    ...(format.hourCycle.length > 0 ? { hourCycle: /** @type {"h12" | "h23"} */ (format.hourCycle) } : {}),
    ...zoneOption(format),
  };
};

/**
 * The `Intl` locale for a language tag and an optional region: the region when set, else Brazil's
 * Portuguese or the English the shell used.
 * @param {string} [lang]
 * @param {string} [region]
 * @returns {string}
 */
export const localeOf = (lang = language(), region = formatSettings.value.region) =>
  region.length > 0 ? region : (lang.slice(0, 2).toLowerCase() === "pt" ? "pt-BR" : "en-GB");

/** The document's `lang` for a language tag. @param {string} [lang] @returns {string} */
export const htmlLangOf = (lang = language()) => (lang.slice(0, 2).toLowerCase() === "pt" ? "pt-BR" : "en");

/** @param {string} lang @returns {string} */
const justNow = (lang) => (lang.slice(0, 2).toLowerCase() === "pt" ? "agora" : "just now");

/**
 * A clock's text: 24-hour and zero-padded, or as the region and the person's choice write it.
 * @param {Date} date
 * @param {string} [lang]
 * @returns {string}
 */
export const clockText = (date, lang = language()) => {
  const locale = localeOf(lang);
  return new Intl.DateTimeFormat(locale, clockOptions(formatSettings.value, locale)).format(date);
};

/**
 * A count grouped as the language and region write it.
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
  const parts = new Intl.DateTimeFormat(localeOf(lang), { weekday: "short", day: "numeric", month: "short", ...zoneOption(formatSettings.value) }).formatToParts(date);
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
    ? { weekday: "long", day: "numeric", month: "long", year: "numeric", ...zoneOption(formatSettings.value) }
    : { weekday: "long", day: "numeric", month: "long", ...zoneOption(formatSettings.value) };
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
  new Intl.DateTimeFormat(localeOf(lang), { day: "2-digit", month: "short", ...zoneOption(formatSettings.value) }).format(date);

/**
 * Whether a locale's own clock is the 12-hour or the 24-hour one, as "h12" or "h23".
 * @param {string} [locale]
 * @returns {"h12" | "h23"}
 */
export const hourCycleOf = (locale = localeOf()) => {
  const cycle = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
  return cycle === "h11" || cycle === "h12" ? "h12" : "h23";
};

/**
 * An example of a locale's date, time and number: "07/12/2026 · 13:05 · 1.234,5".
 * @param {string} [region]
 * @returns {string}
 */
export const sampleFormat = (region = formatSettings.value.region) => {
  const locale = region.length > 0 ? region : localeOf();
  const date = new Date(2026, 11, 7, 13, 5);
  const day = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", hourCycle: hourCycleOf(locale) }).format(date);
  const count = new Intl.NumberFormat(locale, { minimumFractionDigits: 1 }).format(1234.5);
  return [day, time, count].join(" · ");
};

/**
 * A country's name in the interface's language: "BR" as "Brasil".
 * @param {string} code
 * @param {string} [lang]
 * @returns {string}
 */
export const countryName = (code, lang = language()) => {
  if (code.length === 0) return "";
  try {
    return new Intl.DisplayNames([localeOf(lang, "")], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

/**
 * The city part of a zone's name: "America/Sao_Paulo" as "Sao Paulo".
 * @param {string} zone
 * @returns {string}
 */
export const zoneCity = (zone) => (zone.split("/").pop() ?? zone).replace(/_/g, " ");

/** @param {string} zone @param {Date} [date] @returns {string} */
const longOffsetOf = (zone, date = new Date()) =>
  new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" }).formatToParts(date).find((part) => part.type === "timeZoneName")?.value ?? "";

/**
 * A zone's offset from UTC now, in minutes: −180 for America/Sao_Paulo.
 * @param {string} zone
 * @param {Date} [date]
 * @returns {number}
 */
export const zoneOffsetMinutes = (zone, date = new Date()) => {
  const match = /^GMT(?:([+-])(\d{1,2})(?::(\d{2}))?)?$/.exec(longOffsetOf(zone, date));
  if (match === null || match[1] === undefined) return 0;
  const sign = match[1] === "-" ? -1 : 1;
  return sign * (Number(match[2]) * 60 + Number(match[3] ?? "0"));
};

/**
 * A zone's offset as a person reads it: "GMT−3", "GMT+5:30", or "GMT" for UTC.
 * @param {string} zone
 * @param {Date} [date]
 * @returns {string}
 */
export const zoneOffsetText = (zone, date = new Date()) => {
  const match = /^GMT(?:([+-])(\d{1,2})(?::(\d{2}))?)?$/.exec(longOffsetOf(zone, date));
  if (match === null || match[1] === undefined) return "GMT";
  const sign = match[1] === "-" ? "−" : "+";
  const hours = String(Number(match[2]));
  const minutes = match[3] ?? "00";
  return minutes === "00" ? "GMT" + sign + hours : "GMT" + sign + hours + ":" + minutes;
};

/**
 * A zone as the picker writes it: "São Paulo · GMT−3".
 * @param {string} zone
 * @param {Date} [date]
 * @returns {string}
 */
export const zoneLabel = (zone, date = new Date()) => zoneCity(zone) + " · " + zoneOffsetText(zone, date);

/**
 * The first zone whose offset matches the network's, else the first zone.
 * @param {readonly string[]} zones
 * @param {number | null} offset
 * @param {Date} [date]
 * @returns {string}
 */
export const chooseZone = (zones, offset, date = new Date()) => {
  if (zones.length === 0) return "";
  if (offset === null || offset === undefined) return zones[0] ?? "";
  return zones.find((zone) => zoneOffsetMinutes(zone, date) === offset) ?? zones[0] ?? "";
};
