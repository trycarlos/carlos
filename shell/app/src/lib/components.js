/**
 * @file carlOS's components (ARCHITECTURE.md, "Components"): the slots the system fills with one package at a
 * time, each defined once here. A component's package is a bundle like a Light app, opened in a
 * frame the shell keeps for it (carlos-component-frame): a controlled frame at the package's own
 * origin on carlOS, an iframe from the copy of its bundle in the page's own build in a tab.
 */

import { API_LEVEL, apiOf } from "./host-api.js";

/** @import { App, Installed } from "../../../contract.ts" */

/**
 * A component as the shell knows it: its name (also its host API namespace), the record kind of its
 * packages, the folder of the page's build its bundles are copied to for a tab, and how long its
 * package has, with the screen on, to say its first frame is drawn before the fallback stands in.
 * @typedef {{ name: string, kind: string, folder: string, shownWithin: number }} Component
 */

/** @type {Readonly<Record<"lock" | "home" | "keyboard", Component>>} */
export const COMPONENTS = Object.freeze({
  lock: Object.freeze({ name: "lock", kind: "lockscreen", folder: "locks", shownWithin: 10000 }),
  home: Object.freeze({ name: "home", kind: "home", folder: "homes", shownWithin: 4000 }),
  keyboard: Object.freeze({ name: "keyboard", kind: "keyboard", folder: "keyboards", shownWithin: 3000 }),
});

/** The keyboard contract's versions carlOS serves: up to this one. */
export const KEYBOARD_API = 1;

/**
 * Whether carlOS serves the contract version a package says it speaks (a keyboard's `keyboard.api`;
 * the lock and the home have one version, unnamed): a package that needs a newer one is refused,
 * named, instead of run half-working.
 * @param {App} record
 * @returns {boolean}
 */
export const speaks = (record) => record.kind !== "keyboard" || (typeof record.keyboard?.api === "number" && record.keyboard.api >= 1 && record.keyboard.api <= KEYBOARD_API);

/**
 * Whether carlOS serves the app API level a record needs (its `api`; 1 when it names none): an app
 * that needs a newer level is refused rather than run half-working.
 * @param {App} record
 * @returns {boolean}
 */
export const servesApi = (record) => apiOf(record) <= API_LEVEL;

/**
 * Where a tab loads a package: an absolute entry as given (a test's package), else the copy of its
 * bundle in the page's own build (a catalogue entry such as "bundle/" names a folder in the
 * catalogue, not an address here).
 * @param {Component} component
 * @param {App} record
 * @returns {string}
 */
export const sourceOf = (component, record) => (record.entry.startsWith("/") ? record.entry : "/" + component.folder + "/" + record.id + "/index.html");

/**
 * The folder a tab's package is served from, ending in "/" ("" for none).
 * @param {string} source
 * @returns {string}
 */
export const folderOf = (source) => {
  const at = source.lastIndexOf("/");
  return at < 0 ? "" : source.slice(0, at + 1);
};

/**
 * A package's partition: its own storage, apart from the shell's and every app's.
 * @param {Component} component
 * @param {App} record
 * @returns {string}
 */
export const partitionOf = (component, record) => "persist:" + component.name + "-" + record.id;

/**
 * A package's record as the host API sees an installed app: a component's package needs no grant
 * (what it may call is its component's namespace, `refusal` in lib/host-api.js).
 * @param {App} record
 * @returns {Installed}
 */
export const installedOf = (record) => ({ ...record, granted: [], refused: [], start: false, notifications: false, addedAt: 0, updatedAt: 0 });
