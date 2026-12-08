/**
 * @file The PIN sheet's steps, its digits and the root helper's answers, as plain data: which step
 * follows which, what a typed value means, and how each known helper sentence is read. The
 * controller keeps the answers on screen; the view draws the step's words.
 */

export const PIN_MIN = 4;
export const PIN_MAX = 12;

/** @typedef {"set" | "change" | "remove"} PinMode */
/** @typedef {"current" | "choose" | "confirm" | "saving" | "done" | "error"} PinStep */

/** @param {string} value @returns {string} */
export const pinDigits = (value) => value.replace(/[^0-9]/g, "").slice(0, PIN_MAX);

/** @param {string} value @returns {boolean} */
export const pinReady = (value) => value.length >= PIN_MIN && value.length <= PIN_MAX;

/** @param {PinMode} mode @returns {PinStep} */
export const firstStep = (mode) => (mode === "set" ? "choose" : "current");

/**
 * The step that follows once the current one is accepted.
 * @param {PinMode} mode
 * @param {PinStep} step
 * @returns {PinStep}
 */
export const nextStep = (mode, step) => {
  if (step === "current") return mode === "remove" ? "saving" : "choose";
  if (step === "choose") return "confirm";
  if (step === "confirm") return "saving";
  return step;
};

/**
 * @param {PinStep} step
 * @param {PinMode} mode
 * @returns {{ title: string, caption: string }}
 */
export const pinStepText = (step, mode) => {
  if (step === "current") return { title: "settings.pin.stepCurrent", caption: mode === "remove" ? "settings.pin.captionRemove" : "" };
  if (step === "choose") return { title: "settings.pin.stepChoose", caption: "settings.pin.captionChoose" };
  if (step === "confirm") return { title: "settings.pin.stepConfirm", caption: "settings.pin.captionConfirm" };
  if (step === "saving") return { title: "settings.pin.saving", caption: "" };
  if (step === "done")
    return {
      title: mode === "set" ? "settings.pin.doneSet" : mode === "remove" ? "settings.pin.doneRemoved" : "settings.pin.doneChanged",
      caption: "",
    };
  return { title: "settings.pin.stepError", caption: "" };
};

/**
 * @typedef {{ kind: "done", outcome: "changed" | "removed" } | { kind: "wrong" } | { kind: "error", reason: "" | "length" | "account" | "format" | "hash" }} PinAnswer
 */

/**
 * The root helper's sentence as one of the sheet's answers; anything unknown is a plain error.
 * @param {string} message
 * @returns {PinAnswer}
 */
export const pinAnswer = (message) => {
  const text = message.trim();
  if (text === "PIN removed.") return { kind: "done", outcome: "removed" };
  if (text === "PIN changed.") return { kind: "done", outcome: "changed" };
  if (text === "The current PIN is wrong.") return { kind: "wrong" };
  if (text === "A PIN is 4 to 12 digits.") return { kind: "error", reason: "length" };
  if (text === "Could not read the account.") return { kind: "error", reason: "account" };
  if (text === "The account's password uses a format this phone cannot check.") return { kind: "error", reason: "format" };
  if (text === "Could not change the PIN: this phone cannot hash it.") return { kind: "error", reason: "hash" };
  return { kind: "error", reason: "" };
};

/**
 * The plain line under a failed save, when the reason helps.
 * @param {string} reason
 * @returns {string}
 */
export const pinReasonText = (reason) => {
  if (reason === "length") return "settings.pin.error.length";
  if (reason === "account") return "settings.pin.reason.account";
  if (reason === "format") return "settings.pin.reason.format";
  if (reason === "hash") return "settings.pin.reason.hash";
  return "";
};
