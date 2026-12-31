import { API_LEVEL } from "../src/lib/host-api.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  meetsNeeds,
  categoryLabel,
  categoryOf,
  compareVersions,
  gotText,
  matchApps,
  shelves,
  shownApps,
  testedLine,
  updateOf,
  updatesFor,
  useSwitches,
  weekPick,
} from "../src/lib/store.js";

/** @typedef {import("../../backend/contract.ts").App} App */

/** @param {Partial<App>} changes @returns {App} */
const app = (changes) => ({
  id: "app",
  kind: "site",
  name: "App",
  description: "",
  icon: { name: "", url: "", file: "", text: "", ink: false },
  color: "#128c4a",
  categories: [],
  layouts: ["phone", "desktop"],
  entry: "https://example.com/",
  window: null,
  adapter: null,
  uses: [],
  version: "",
  lock: null,
  home: null,
  source: "catalogue",
  tested: [],
  ...changes,
});

const lichess = app({
  id: "lichess",
  name: "Lichess",
  color: "#f4f4f2",
  categories: ["Game", "BoardGame"],
  icon: { name: "", url: "https://lichess.example/icon.png", file: "", text: "", ink: false },
  tested: [{ date: "2026-11-21", device: "Xiaomi Redmi Note 9 Pro Max (excalibur)", os: "postmarketOS" }],
});

const whatsapp = app({
  id: "whatsapp",
  name: "WhatsApp",
  categories: ["Network", "InstantMessaging"],
  icon: { name: "", url: "", file: "", text: "W", ink: false },
  adapter: { css: "adapter.css", js: "adapter.js", runAt: "document-idle" },
  uses: ["notifications", "location"],
  tested: [{ date: "2026-11-20", device: "Xiaomi Redmi Note 9 Pro Max", os: "postmarketOS" }],
});

test("categories read as the Store's words", () => {
  assert.equal(categoryLabel("InstantMessaging"), "Messaging");
  assert.equal(categoryLabel("BoardGame"), "Play");
  assert.equal(categoryLabel("WeatherThing"), "Weather Thing");
  assert.equal(categoryOf(whatsapp), "Messaging");
  assert.equal(categoryOf(lichess), "Play");
  assert.equal(categoryOf(app({ categories: [] })), "Other");
});

test("shelves group apps under their last, most specific category", () => {
  const groups = shelves([whatsapp, lichess]);
  assert.deepEqual(groups.map((group) => group.label), ["Messaging", "Play"]);
  assert.deepEqual(groups[0]?.apps.map((entry) => entry.id), ["whatsapp"]);
  assert.deepEqual(groups[1]?.apps.map((entry) => entry.id), ["lichess"]);
});

test("the week's pick is the most recently tested app, its name breaking a tie", () => {
  assert.equal(weekPick([whatsapp, lichess])?.id, "lichess");
  const older = app({ id: "older", name: "Older", tested: [{ date: "2026-01-01", device: "", os: "" }] });
  assert.equal(weekPick([older, lichess])?.id, "lichess");
  assert.equal(weekPick([]), null);
});

test("only install permissions other than notifications become switches", () => {
  const switches = useSwitches(app({ uses: ["notifications", "system:battery", "camera", "system:network", "location"] }));
  assert.deepEqual(switches.map((entry) => entry.use), ["system:battery", "system:network"]);
  assert.equal(switches[0]?.label, "Battery");
  assert.deepEqual(useSwitches(app({ uses: ["files:pictures", "camera"] })), []);
});

test("what an installed app got reads as its layout, notifications and grants", () => {
  const installed = { ...whatsapp, granted: ["notifications", "location"], refused: [], start: true, notifications: true, addedAt: 0, updatedAt: 0 };
  assert.equal(gotText(installed), "Phone layout · notifications · location");
  const simple = { ...lichess, granted: [], refused: [], start: true, notifications: false, addedAt: 0, updatedAt: 0 };
  assert.equal(gotText(simple), "A site");
  const pwa = { ...simple, kind: /** @type {const} */ ("pwa") };
  assert.equal(gotText(pwa), "Works offline");
});

test("matching searches names, ids and categories without case", () => {
  assert.deepEqual(matchApps("lich", [whatsapp, lichess]).map((entry) => entry.id), ["lichess"]);
  assert.deepEqual(matchApps("MESSAGING", [whatsapp, lichess]).map((entry) => entry.id), ["whatsapp"]);
  assert.deepEqual(matchApps("  ", [whatsapp, lichess]), []);
  assert.deepEqual(matchApps("puzzle", [whatsapp, lichess]), []);
});

test("the Store shows the catalogue's apps then carlOS's own installed Light apps, once each", () => {
  const listed = app({ id: "notes", name: "Notes" });
  const video = installedApp({ id: "video", name: "Video", kind: "light", system: true, source: "shell" });
  const updated = installedApp({ id: "music", name: "Music", kind: "light", system: true, source: "catalogue" });
  const duplicate = installedApp({ id: "notes", name: "Notes again", kind: "light", system: true, source: "shell" });
  const site = installedApp({ id: "whatsapp", name: "WhatsApp", kind: "site", system: true, source: "shell" });
  const made = installedApp({ id: "made", name: "Made", kind: "light", source: "made" });
  const shown = shownApps([listed], [video, updated, duplicate, site, made]);
  assert.deepEqual(shown.map((entry) => entry.id), ["notes", "video", "music"]);
});

test("matching finds an app by its folder too", () => {
  const video = app({ id: "video", name: "Video", categories: ["Make"], folder: "studio" });
  assert.deepEqual(matchApps("studio", [whatsapp, video]).map((entry) => entry.id), ["video"]);
});

test("the tested line names the device, the day and that it works", () => {
  assert.equal(testedLine(lichess), "Redmi Note 9 Pro Max · 21 November · works");
  assert.equal(testedLine(app({ tested: [] })), "");
});

test("versions compare by number, part by part", () => {
  assert.ok(compareVersions("1.0.1", "1.0") > 0);
  assert.ok(compareVersions("1.0", "1.0.1") < 0);
  assert.equal(compareVersions("1.0.0", "1.0"), 0);
  assert.ok(compareVersions("10.0", "9.9") > 0);
});

/** @param {Partial<App>} changes @returns {import("../../backend/contract.ts").Installed} */
const installedApp = (changes) => ({
  ...app(changes),
  granted: [],
  refused: [],
  start: true,
  notifications: false,
  addedAt: 0,
  updatedAt: 0,
  ...changes,
});

test("the update list names each app the catalogue has a newer version of", () => {
  const current = installedApp({ id: "notes", name: "Notes", version: "1.0.0" });
  const newer = app({ id: "notes", name: "Notes", version: "1.0.1" });
  const same = app({ id: "lichess", name: "Lichess", version: "1.0.0" });
  const other = installedApp({ id: "lichess", name: "Lichess", version: "1.0.0" });

  const updates = updatesFor([current, other], { apps: [newer, same], system: [] });
  assert.deepEqual(updates.map((entry) => entry.entry.id), ["notes"]);
  assert.equal(updates[0]?.app.version, "1.0.1");
  assert.equal(updateOf(other, { apps: [newer, same], system: [] }), null);
  assert.equal(updateOf(current, { apps: [newer], system: [] })?.version, "1.0.1");
});

test("an app that ships with carlOS updates from the catalogue's own list, up to what this carlOS serves", () => {
  const shipped = installedApp({ id: "music", name: "Music", version: "2.0.0", system: true, source: "shell" });
  const updated = installedApp({ id: "music", name: "Music", version: "2.0.1", system: true, source: "catalogue" });
  const newer = app({ id: "music", name: "Music", version: "2.0.1", system: true, api: API_LEVEL });
  const ahead = app({ id: "music", name: "Music", version: "3.0.0", system: true, api: API_LEVEL + 1 });
  assert.equal(updateOf(shipped, { apps: [], system: [newer] })?.version, "2.0.1");
  assert.equal(updateOf(updated, { apps: [], system: [newer] }), null);
  assert.equal(updateOf(shipped, { apps: [], system: [ahead] }), null, "it needs a newer carlOS");
  assert.equal(updateOf(shipped, { apps: [newer], system: [] }), null, "an app of the Store with its id is not its update");
});

test("a developer's app is never updated from the catalogue", () => {
  const newer = app({ id: "notes", name: "Notes", version: "2.0.0" });
  const developer = installedApp({ id: "notes", name: "Notes", version: "1.0.0", source: "developer" });
  assert.equal(updateOf(developer, { apps: [newer], system: [newer] }), null);
  assert.deepEqual(updatesFor([developer], { apps: [newer], system: [] }), []);
});

test("the Store offers an app only where the hardware it needs is", () => {
  const phone = { camera: true, modem: true, touch: true, keyboard: false };
  const desktop = { camera: false, modem: false, touch: false, keyboard: true };
  assert.equal(meetsNeeds({}, desktop), true);
  assert.equal(meetsNeeds({ needs: ["camera", "touch"] }, phone), true);
  assert.equal(meetsNeeds({ needs: ["camera"] }, desktop), false);
  assert.equal(meetsNeeds({ needs: ["keyboard"] }, phone), false);
  assert.equal(meetsNeeds({ needs: ["a later need"] }, desktop), true);
});
