/**
 * @file The Store's pure parts: its places, how a catalogue's apps make shelves, the week's pick,
 * the switches an app's `uses` become, the line an installed app shows for what it got, the line
 * its tested entry makes, and matching what a person types.
 */

/** @import { App, Installed } from "../../../contract.ts" */

import { installGrants, labelOf } from "./permissions.js";

/** The Store's places, in the order their pivots sit. */
export const STORE_PLACES = Object.freeze([
  { id: "discover", label: "discover", title: "Discover", icon: "app-store" },
  { id: "categories", label: "categories", title: "Categories", icon: "gridview" },
  { id: "installed", label: "installed", title: "Installed", icon: "download" },
]);

const CATEGORY_LABELS = Object.freeze({
  InstantMessaging: "Messaging",
  Messaging: "Messaging",
  Network: "Network",
  Game: "Play",
  BoardGame: "Play",
  Play: "Play",
  AI: "AI",
  ArtificialIntelligence: "AI",
  News: "Read",
  Read: "Read",
  Books: "Read",
  Development: "Make",
  Make: "Make",
  Productivity: "Make",
  Utility: "Tools",
  Tools: "Tools",
  Social: "Social",
  Music: "Music",
  Video: "Video",
  Photo: "Photos",
  Photos: "Photos",
});

/**
 * The words a category reads as.
 * @param {string} category
 * @returns {string}
 */
export const categoryLabel = (category) => CATEGORY_LABELS[/** @type {keyof typeof CATEGORY_LABELS} */ (category)] ?? category.replace(/([a-z0-9])([A-Z])/g, "$1 $2");

/**
 * The shelf an app belongs on: its last category, which is its most specific one, in the Store's
 * words (WhatsApp's InstantMessaging is Messaging, Lichess's BoardGame is Play).
 * @param {App} app
 * @returns {string}
 */
export const categoryOf = (app) => {
  const last = app.categories[app.categories.length - 1];
  return typeof last === "string" && last.length > 0 ? categoryLabel(last) : "Other";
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
      caption: "On by default; changeable later",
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
  if (app.adapter !== null) parts.push("Phone layout");
  if (app.notifications) parts.push("notifications");
  for (const use of app.granted) {
    if (use === "notifications") continue;
    parts.push(labelOf(use).toLowerCase());
  }
  if (parts.length === 0) {
    if (app.kind === "pwa") return "Works offline";
    if (app.kind === "shell") return "A carlOS app";
    return "A site";
  }
  return parts.join(" · ");
};

const MONTHS = Object.freeze(["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]);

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
  const day = match === null ? "" : String(Number(match[3]));
  const month = match === null ? "" : MONTHS[Number(match[2]) - 1] ?? "";
  const when = day.length > 0 && month.length > 0 ? day + " " + month : test.date;
  return [device, when, "works"].filter((part) => part.length > 0).join(" · ");
};

/**
 * The catalogue's apps that match what was typed, by name, id or category.
 * @param {string} query
 * @param {ReadonlyArray<App>} apps
 * @returns {App[]}
 */
export const matchApps = (query, apps) => {
  const value = query.trim().toLowerCase();
  if (value.length === 0) return [];
  return apps.filter((app) => {
    const haystack = [app.name, app.id, ...app.categories].join(" ").toLowerCase();
    return haystack.includes(value);
  });
};
