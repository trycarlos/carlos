/**
 * @file Glance's words: the labels and counts it writes, in English and Portuguese (Brazil),
 * chosen by the language carlOS sends in `lock.info`; and its date and time in that language
 * through `Intl`.
 */

/** @typedef {"en" | "pt"} Language */
/** @typedef {string | { one: string, other: string }} Entry */

/** @type {Readonly<Record<Language, Readonly<Record<string, Entry>>>>} */
const DICTIONARIES = Object.freeze({
  en: Object.freeze({
    unlock: "Unlock",
    swipe: "Swipe up to unlock",
    today: "Today",
    done: "{done} of {total} done",
    next: "next: {title}",
    messages: "Messages",
    new: { one: "{count} new", other: "{count} new" },
    open: { one: "{count} open", other: "{count} open" },
  }),
  pt: Object.freeze({
    unlock: "Desbloquear",
    swipe: "Deslize para cima para desbloquear",
    today: "Hoje",
    done: "{done} de {total} concluídas",
    next: "a seguir: {title}",
    messages: "Mensagens",
    new: { one: "{count} nova", other: "{count} novas" },
    open: { one: "{count} aberta", other: "{count} abertas" },
  }),
});

/**
 * The language carlOS sent, English for anything else.
 * @param {unknown} value
 * @returns {Language}
 */
export const languageOf = (value) => (value === "pt" ? "pt" : "en");

/**
 * The `Intl` locale for a language, as the shell writes it: en-GB or pt-BR.
 * @param {Language} language
 * @returns {string}
 */
export const localeOf = (language) => (language === "pt" ? "pt-BR" : "en-GB");

/**
 * A word in the language, with its `{holes}` filled; an unknown key falls back to English, then key.
 * @param {Language} language
 * @param {string} key
 * @param {Record<string, string | number>} [params]
 * @returns {string}
 */
export const t = (language, key, params = {}) => {
  const entry = DICTIONARIES[language][key] ?? DICTIONARIES.en[key] ?? key;
  const count = typeof params.count === "number" ? params.count : 0;
  let text = typeof entry === "string" ? entry : count === 1 ? entry.one : entry.other;
  for (const [name, value] of Object.entries(params)) text = text.replaceAll("{" + name + "}", String(value));
  return text;
};

/**
 * "20:22".
 * @param {Date} date
 * @param {Language} [language]
 * @returns {string}
 */
export const clockText = (date, language = "en") => new Intl.DateTimeFormat(localeOf(language), { hour: "2-digit", minute: "2-digit", hour12: false }).format(date);

/**
 * The date as the lock writes it: "Wednesday, 2 December", "quarta-feira, 2 de dezembro".
 * @param {Date} date
 * @param {Language} [language]
 * @returns {string}
 */
export const dateText = (date, language = "en") => {
  const locale = localeOf(language);
  if (locale.startsWith("pt")) return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(date);
  const parts = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).formatToParts(date);
  const value = (/** @type {string} */ type) => parts.find((part) => part.type === type)?.value ?? "";
  return value("weekday") + ", " + value("day") + " " + value("month");
};
