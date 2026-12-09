/**
 * @file The first-use steps as data and small decisions: how many steps there are and the words each
 * one shows. Pure, so the controller and the view agree.
 */

import { t } from "@lightstart/i18n";

export const STEP_COUNT = 5;

/**
 * A dictionary word, or the English it ships with when the page has no dictionary yet.
 * @param {string} key
 * @param {string} english
 * @returns {string}
 */
const word = (key, english) => {
  const text = t(key);
  return text === key ? english : text;
};

/**
 * The label of the one button in the foot of a step.
 * @param {number} step
 * @returns {string}
 */
export const primaryLabel = (step) => (step === 0 || step === STEP_COUNT - 1 ? word("onboarding.primary.start", "Start") : word("onboarding.primary.continue", "Continue"));

/**
 * The language the setup preselects: Portuguese for a browser that asks for it, else English.
 * @param {string} [navigatorLanguage]
 * @returns {"en" | "pt"}
 */
export const languageFrom = (navigatorLanguage) =>
  typeof navigatorLanguage === "string" && navigatorLanguage.slice(0, 2).toLowerCase() === "pt" ? "pt" : "en";

/**
 * The first letter of a name, capitalised; "" when there is no name.
 * @param {string} name
 * @returns {string}
 */
export const initialOf = (name) => {
  const trimmed = typeof name === "string" ? name.trim() : "";
  return trimmed.length > 0 ? trimmed.charAt(0).toUpperCase() : "";
};

/**
 * The first word of a name, for the Ready step's greeting; "" when there is no name.
 * @param {string} name
 * @returns {string}
 */
export const firstNameOf = (name) => {
  const trimmed = typeof name === "string" ? name.trim() : "";
  return trimmed.split(/\s+/)[0] ?? "";
};

/**
 * Whether the steps run on this visit: never after `setup=skip`, always when asked, and otherwise on
 * the first run only.
 * @param {{ setup?: string, onboarding?: boolean, onboarded?: boolean }} options
 * @returns {boolean}
 */
export const shouldStart = (options) => {
  if (options.setup === "skip") return false;
  if (options.onboarding === true) return true;
  return options.onboarded === false;
};

/**
 * The key of a step's words for the machine it sets up: a desktop's say computer where a phone's
 * say phone.
 * @param {"phone" | "desktop"} mode
 * @param {string} key
 * @returns {string}
 */
export const wordsFor = (mode, key) => (mode === "desktop" ? key + "Desktop" : key);
