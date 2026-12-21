/** The backend rejects writes to settings during a locked start. */
import { backendKeepsModels } from "./lib/backend/index.js";
import { legacySettings } from "./lib/legacy.js";

/** @import { AppSeeds } from "@lightstart/app/manifest" */

const storage = typeof localStorage === "undefined" ? null : localStorage;

/** @type {AppSeeds} */
const seeds = backendKeepsModels() ? {} : {
  setting: [{ id: "device", ...legacySettings(storage) }],
};

export default seeds;
