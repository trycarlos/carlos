/**
 * @file The first-use steps as data and small decisions: how many steps there are and the words each
 * one shows. Pure, so the controller and the view agree.
 */

export const STEP_COUNT = 5;

/**
 * The label of the one button in the foot of a step.
 * @param {number} step
 * @returns {string}
 */
export const primaryLabel = (step) => (step === 0 || step === STEP_COUNT - 1 ? "Start" : "Continue");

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
