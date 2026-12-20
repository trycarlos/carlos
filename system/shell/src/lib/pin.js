/**
 * @file The lock secret sheet's steps and fields, as plain data: which step follows which, what a
 * typed value means under the rule identity gave, and which words a step uses for the secret in
 * force, a PIN or a password. The sheet sets PINs; the controller keeps the answers on screen and
 * the view draws the step's words.
 */

/** @import { SecretKind, SecretRules } from "../../../backend/contract.ts" */

/** @typedef {"set" | "change" | "remove"} PinMode */
/** @typedef {"current" | "choose" | "confirm" | "saving" | "done" | "error"} PinStep */

/** @typedef {{ digits: boolean, min: number, max: number }} PinField */

/** @param {SecretKind} owner @returns {PinField} */
export const currentField = (owner) =>
  owner.kind === "none" ? { digits: false, min: 1, max: Number.POSITIVE_INFINITY } : { digits: owner.kind === "pin", min: owner.min, max: owner.max };

/** @param {string} value @param {PinField} field @returns {string} */
export const pinTyped = (value, field) => (field.digits ? value.replace(/[^0-9]/g, "").slice(0, field.max) : value);

/** @param {string} value @param {PinField} field @returns {boolean} */
export const pinReady = (value, field) => {
  const size = new TextEncoder().encode(value).length;
  return size >= field.min && size <= field.max;
};

/** @param {SecretKind} owner @param {SecretRules} rules @returns {boolean} */
export const pinShort = (owner, rules) => owner.kind === "pin" && owner.min < rules.pin[0];

/** @param {string} key @param {SecretKind["kind"] | null} kind @returns {string} */
export const pinWords = (key, kind) => (kind === "password" ? key + "Password" : key);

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
 * The step's title and caption keys. The current step, a removal and a failed change speak of the
 * secret in force; a new secret is a PIN, so a password changed is a PIN set. The choose step's
 * caption is the PIN's rule, drawn with its lengths.
 * @param {PinStep} step
 * @param {PinMode} mode
 * @param {SecretKind["kind"]} owner The kind of the secret in force.
 * @returns {{ title: string, caption: string }}
 */
export const pinStepText = (step, mode, owner) => {
  if (step === "current") return { title: pinWords("settings.pin.stepCurrent", owner), caption: mode === "remove" ? "settings.pin.captionRemove" : "" };
  if (step === "choose") return { title: "settings.pin.stepChoose", caption: "settings.pin.rule" };
  if (step === "confirm") return { title: "settings.pin.stepConfirm", caption: "settings.pin.captionConfirm" };
  if (step === "saving") return { title: "settings.pin.saving", caption: "" };
  if (step === "done") {
    if (mode === "remove") return { title: pinWords("settings.pin.doneRemoved", owner), caption: "" };
    return { title: mode === "change" && owner !== "password" ? "settings.pin.doneChanged" : "settings.pin.doneSet", caption: "" };
  }
  return { title: pinWords("settings.pin.stepError", mode === "set" ? "pin" : owner), caption: "" };
};
