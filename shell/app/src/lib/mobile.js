/**
 * @file Mobile data's words in Settings › Network: why it is down, which access point it uses, and
 * the check on an access point the person types (design/GUIDELINES.md, plain words).
 */
/** @import { MobileApn, MobileData } from "../../../contract.ts" */

import { t } from "@lightstart/i18n";

/**
 * A key's text in the current language, or the English fallback when the page has no dictionary.
 * @param {string} key
 * @param {string} fallback
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
const text = (key, fallback, params) => {
  const value = t(key, params);
  return value === key ? fallback : value;
};

/**
 * An IP version whose label is read in the current language.
 * @param {string} value
 * @param {string} key
 * @param {string} fallback
 * @returns {readonly [string, string]}
 */
const ipType = (value, key, fallback) => {
  const row = [value, fallback];
  Object.defineProperty(row, 1, { enumerable: true, get: () => text(key, fallback) });
  return /** @type {readonly [string, string]} */ (/** @type {unknown} */ (row));
};

/** The bearer's IP versions, as the access point's sheet offers them. */
export const IP_TYPES = Object.freeze([
  ipType("", "looks.mobile.ip.auto", "Automatic"),
  ipType("ipv4v6", "looks.mobile.ip.both", "Both"),
  ipType("ipv4", "looks.mobile.ip.ipv4", "IPv4"),
  ipType("ipv6", "looks.mobile.ip.ipv6", "IPv6"),
]);

/**
 * The Mobile data row's caption: what is wrong in a few words, else the carrier.
 * @param {MobileData} mobile
 * @returns {string}
 */
export const mobileCaption = (mobile) => {
  switch (mobile.problem) {
    case "no-sim": return text("looks.mobile.caption.noSim", "No SIM");
    case "sim-locked": return text("looks.mobile.caption.simLocked", "SIM locked");
    case "no-apn": return text("looks.mobile.caption.noApn", "Needs an access point");
    case "choose-apn": return text("looks.mobile.caption.chooseApn", "Choose an access point");
    case "throttled": return text("looks.mobile.caption.throttled", "Waiting to retry");
    case "failed": return text("looks.mobile.caption.failed", "Not connected");
    default: return mobile.carrier.name.length > 0
      ? mobile.carrier.name
      : mobile.on
        ? text("looks.mobile.caption.on", "On")
        : text("looks.mobile.caption.off", "Off");
  }
};

/**
 * What to do about a problem, as a sentence; "" when there is none.
 * @param {MobileData} mobile
 * @returns {string}
 */
export const mobileAdvice = (mobile) => {
  const carrier = mobile.carrier.name.length > 0 ? mobile.carrier.name : "your carrier";
  switch (mobile.problem) {
    case "no-sim": return text("looks.mobile.advice.noSim", "Put a SIM in to use mobile data.");
    case "sim-locked": return text("looks.mobile.advice.simLocked", "Unlock the SIM with its PIN to use mobile data.");
    case "no-apn": return text("looks.mobile.advice.noApn", `carlOS does not know ${carrier}'s access point. Type the one ${carrier} gives for data (it is on their website or in their texts).`, { carrier });
    case "choose-apn": return text("looks.mobile.advice.chooseApn", `Several carriers share ${carrier}'s network. Choose yours in Access point.`, { carrier });
    case "throttled": return text("looks.mobile.advice.throttled", "The modem is waiting a few minutes after failed attempts before it tries again.");
    case "failed": return text("looks.mobile.advice.failed", "Mobile data could not connect. Check the access point, or turn it off and on.");
    default: return "";
  }
};

/**
 * The Access point row's value: automatic or the person's, and the APN in use.
 * @param {MobileApn} apn
 * @returns {string}
 */
export const apnSummary = (apn) => {
  const name = apn.name.length > 0 ? apn.name : text("looks.mobile.apn.none", "none");
  return apn.mode === "auto" ? text("looks.mobile.apn.automatic", "Automatic · " + name, { name }) : name;
};

/**
 * What is wrong with a typed access point; "" when it can be saved.
 * @param {{ apn: string, username: string }} form
 * @returns {string}
 */
export const apnFormError = (form) => {
  const apn = form.apn.trim();
  if (apn.length === 0) return text("looks.mobile.error.empty", "Type the access point's name.");
  if (/\s/.test(apn)) return text("looks.mobile.error.spaces", "An access point's name has no spaces.");
  if (apn.length > 100) return text("looks.mobile.error.long", "That name is too long for an access point.");
  if (/\s/.test(form.username.trim())) return text("looks.mobile.error.username", "A username has no spaces.");
  return "";
};
