/**
 * @file The Store's pure parts: its places, how a catalogue's apps make shelves, the week's pick,
 * the switches an app's `uses` become, the line an installed app shows for what it got, the line
 * its tested entry makes, and matching what a person types.
 */

/** @import { App, Catalogue, Installed } from "../../../backend/contract.ts" */

import { t } from "@lightstart/i18n";
import { servesApi } from "./components.js";
import { installGrants, labelOf } from "./permissions.js";
import { dayMonth } from "./locale.js";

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
 * A Store place with its words read in the current language.
 * @param {string} id
 * @param {string} labelKey
 * @param {string} titleKey
 * @param {string} label
 * @param {string} title
 * @param {string} icon
 */
const place = (id, labelKey, titleKey, label, title, icon) => ({
  id,
  icon,
  get label() {
    return text(labelKey, label);
  },
  get title() {
    return text(titleKey, title);
  },
});

/** The Store's places, in the order their pivots sit. */
export const STORE_PLACES = Object.freeze([
  place("discover", "store.nav.discover", "store.nav.discover", "discover", "Discover", "app-store"),
  place("categories", "store.nav.categories", "store.nav.categories", "categories", "Categories", "gridview"),
  place("installed", "store.nav.installed", "store.nav.installed", "installed", "Installed", "download"),
]);

/** @type {Readonly<Record<string, readonly [string, string]>>} */
const CATEGORY_LABELS = Object.freeze({
  InstantMessaging: ["store.categories.messaging", "Messaging"],
  Messaging: ["store.categories.messaging", "Messaging"],
  Network: ["store.categories.network", "Network"],
  Game: ["store.categories.play", "Play"],
  BoardGame: ["store.categories.play", "Play"],
  Play: ["store.categories.play", "Play"],
  AI: ["store.categories.ai", "AI"],
  ArtificialIntelligence: ["store.categories.ai", "AI"],
  News: ["store.categories.read", "Read"],
  Read: ["store.categories.read", "Read"],
  Books: ["store.categories.read", "Read"],
  Development: ["store.categories.make", "Make"],
  Make: ["store.categories.make", "Make"],
  Productivity: ["store.categories.make", "Make"],
  Utility: ["store.categories.tools", "Tools"],
  Tools: ["store.categories.tools", "Tools"],
  Social: ["store.categories.social", "Social"],
  Music: ["store.categories.music", "Music"],
  Video: ["store.categories.video", "Video"],
  Photo: ["store.categories.photos", "Photos"],
  Photos: ["store.categories.photos", "Photos"],
});

/**
 * The words a category reads as.
 * @param {string} category
 * @returns {string}
 */
export const categoryLabel = (category) => {
  const entry = CATEGORY_LABELS[category];
  return entry === undefined ? category.replace(/([a-z0-9])([A-Z])/g, "$1 $2") : text(entry[0], entry[1]);
};

/**
 * The shelf an app belongs on: its last category, which is its most specific one, in the Store's
 * words (WhatsApp's InstantMessaging is Messaging, Lichess's BoardGame is Play).
 * @param {App} app
 * @returns {string}
 */
export const categoryOf = (app) => {
  const last = app.categories[app.categories.length - 1];
  return typeof last === "string" && last.length > 0 ? categoryLabel(last) : text("store.categories.other", "Other");
};

/** @typedef {{ label: string, apps: App[] }} Shelf */

/**
 * The catalogue's apps in shelves by category, each shelf in the gallery's order of first
 * appearance and its apps in the catalogue's order.
 * @param {ReadonlyArray<App>} apps
 * @returns {Shelf[]}
 */
export const shelves = (apps) => {
  /** @type {Map<string, App[]>} */
  const groups = new Map();
  for (const app of apps) {
    const label = categoryOf(app);
    const group = groups.get(label);
    if (group === undefined) groups.set(label, [app]);
    else group.push(app);
  }
  return [...groups].map(([label, entries]) => ({ label, apps: entries }));
};

/**
 * The week's pick: the catalogue's most recently tested app, its name breaking a tie.
 * @param {ReadonlyArray<App>} apps
 * @returns {App | null}
 */
export const weekPick = (apps) => {
  let best = /** @type {App | null} */ (null);
  let bestAt = -1;
  for (const app of apps) {
    const at = app.tested.reduce((newest, test) => {
      const time = Date.parse(test.date);
      return Number.isFinite(time) && time > newest ? time : newest;
    }, -1);
    if (best === null || at > bestAt || (at === bestAt && app.name.localeCompare(best.name) < 0)) {
      best = app;
      bestAt = at;
    }
  }
  return best;
};

/** @typedef {{ use: string, label: string, caption: string }} UseSwitch */

/**
 * The `uses` entries that become their own switches: the install-time permissions other than
 * Notifications, which has its own row on the install sheet. Asked permissions are only named as
 * "may ask for" and are never switched on there.
 * @param {App} app
 * @returns {UseSwitch[]}
 */
export const useSwitches = (app) =>
  installGrants(app.uses)
    .filter((use) => use !== "notifications")
    .map((use) => ({
      use,
      label: labelOf(use),
      caption: text("store.install.onByDefault", "On by default; changeable later"),
    }));

/**
 * What an installed app got, in the installed list's words: its phone layout, its notifications
 * and the other permissions it was granted; a site with none says so, and a PWA says it works
 * offline.
 * @param {Installed} app
 * @returns {string}
 */
export const gotText = (app) => {
  const parts = [];
  if (app.adapter !== null) parts.push(text("store.got.phoneLayout", "Phone layout"));
  if (app.notifications) parts.push(text("store.got.notifications", "notifications"));
  for (const use of app.granted) {
    if (use === "notifications") continue;
    parts.push(labelOf(use).toLowerCase());
  }
  if (parts.length === 0) {
    if (app.kind === "pwa") return text("store.got.offline", "Works offline");
    if (app.kind === "shell") return text("store.got.carlosApp", "A carlOS app");
    return text("store.got.site", "A site");
  }
  return parts.join(" · ");
};

/**
 * Where an app was last tested, in the page's words: the device, the day and month, and "works".
 * @param {App} app
 * @returns {string}
 */
export const testedLine = (app) => {
  const test = app.tested[0];
  if (test === undefined) return "";
  const device = test.device.replace(/\s*\([^)]*\)/g, "").replace(/^Xiaomi\s+/i, "").trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(test.date);
  const when = match === null ? test.date : dayMonth(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))));
  return [device, when, text("store.tested.works", "works")].filter((part) => part.length > 0).join(" · ");
};

/**
 * The apps the Store shows: the catalogue's apps in their order, then the installed records that
 * are carlOS's own (system Light apps not already in the catalogue's apps).
 * @param {ReadonlyArray<App>} apps
 * @param {ReadonlyArray<Installed>} installed
 * @returns {App[]}
 */
export const shownApps = (apps, installed) => {
  const listed = new Set(apps.map((app) => app.id));
  return [...apps, ...installed.filter((entry) => entry.system === true && entry.kind === "light" && !listed.has(entry.id))];
};

/**
 * Apps that match what was typed, by name, id, category or folder.
 * @param {string} query
 * @param {ReadonlyArray<App>} apps
 * @returns {App[]}
 */
export const matchApps = (query, apps) => {
  const value = query.trim().toLowerCase();
  if (value.length === 0) return [];
  return apps.filter((app) => {
    const haystack = [app.name, app.id, ...app.categories, app.folder ?? ""].join(" ").toLowerCase();
    return haystack.includes(value);
  });
};

/**
 * The numeric parts of a version such as "1.0.1", in order.
 * @param {string} value
 * @returns {number[]}
 */
const versionParts = (value) =>
  value
    .split(/[^0-9]+/)
    .filter((part) => part.length > 0)
    .map((part) => Number(part));

/**
 * Compare two versions ("1.0.1") part by part: positive when `a` is newer than `b`, 0 when they
 * are the same.
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export const compareVersions = (a, b) => {
  const left = versionParts(a);
  const right = versionParts(b);
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
};

/**
 * The catalogue's app that is newer than the installed one, or null. An app that ships with carlOS
 * is looked up in the catalogue's own list of them, and only a version this carlOS can run is
 * offered; a developer's app updates from its address, never from the catalogue.
 * @param {Installed} installed
 * @param {Pick<Catalogue, "apps" | "system">} catalogue
 * @returns {App | null}
 */
export const updateOf = (installed, catalogue) => {
  const system = installed.system === true;
  if (installed.source === "developer" || (installed.source === "shell" && !system)) return null;
  const candidate = (system ? catalogue.system : catalogue.apps).find((app) => app.id === installed.id);
  if (candidate === undefined || candidate.version.length === 0) return null;
  if (system && !servesApi(candidate)) return null;
  return compareVersions(candidate.version, installed.version) > 0 ? candidate : null;
};

/** @typedef {{ entry: Installed, app: App }} AppUpdate */

/**
 * Every installed app the catalogue has a newer version of, with that version.
 * @param {ReadonlyArray<Installed>} installed
 * @param {Pick<Catalogue, "apps" | "system">} catalogue
 * @returns {AppUpdate[]}
 */
export const updatesFor = (installed, catalogue) => {
  /** @type {AppUpdate[]} */
  const updates = [];
  for (const entry of installed) {
    const app = updateOf(entry, catalogue);
    if (app !== null) updates.push({ entry, app });
  }
  return updates;
};

/** @typedef {{ camera: boolean, modem: boolean, touch: boolean, keyboard: boolean }} Hardware */

/**
 * Whether this machine has every piece of hardware an app's record `needs`: the Store offers an
 * app only where it can run (ARCHITECTURE.md, "The desktop").
 * @param {{ needs?: ReadonlyArray<string> }} app
 * @param {Hardware} have
 * @returns {boolean}
 */
export const meetsNeeds = (app, have) =>
  (app.needs ?? []).every((need) => need !== "camera" && need !== "modem" && need !== "touch" && need !== "keyboard" ? true : have[need]);
