/**
 * @file The Mustache home's words: the greeting, the line words and the music labels, in English
 * and Portuguese (Brazil), chosen by the language carlOS sends in `home.info`; and its date in
 * that language through `Intl`.
 */

/** @typedef {"en" | "pt"} Language */
/** @typedef {string | { one: string, other: string }} Entry */

/** @type {Readonly<Record<Language, Readonly<Record<string, Entry>>>>} */
const DICTIONARIES = Object.freeze({
  en: Object.freeze({
    "greeting.morning": "Good morning",
    "greeting.afternoon": "Good afternoon",
    "greeting.evening": "Good evening",
    "greeting.to": "{greeting}, {name}",
    playing: "Playing",
    paused: "Paused",
    previous: "Previous",
    play: "Play",
    pause: "Pause",
    next: "Next",
    apps: "Apps",
    "word.messages": "Messages",
    "word.next": "Today",
    "word.playing": "Music",
    "word.weather": "Weather",
    "word.battery": "Battery",
  }),
  pt: Object.freeze({
    "greeting.morning": "Bom dia",
    "greeting.afternoon": "Boa tarde",
    "greeting.evening": "Boa noite",
    "greeting.to": "{greeting}, {name}",
    playing: "Tocando",
    paused: "Pausado",
    previous: "Anterior",
    play: "Reproduzir",
    pause: "Pausar",
    next: "Próxima",
    apps: "Aplicativos",
    "word.messages": "Mensagens",
    "word.next": "Hoje",
    "word.playing": "Música",
    "word.weather": "Tempo",
    "word.battery": "Bateria",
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
 * The date as the home writes it: "Wednesday, 2 December", "quarta-feira, 2 de dezembro".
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
