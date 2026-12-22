import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";
import type { ModelRow } from "@lightstart/light/model";
import { whileLocked } from "./while-locked.ts";

const setting = defineModel("setting", {
  theme: T.string({ defaultValue: "" }),
  layout: T.string({ defaultValue: "" }),
  /** What comes up over the ground (sheets, notifications, quick settings, menus): "calm" or "bold". */
  layers: T.string({ defaultValue: "calm" }),
  tiles: T.string({ defaultValue: "solid" }),
  background: T.string({ defaultValue: "dunes-mist" }),
  font: T.string({ defaultValue: "selawik" }),
  monoFont: T.string({ defaultValue: "annotation-mono" }),
  lockLook: T.string({ defaultValue: "" }),
  lockFont: T.string({ defaultValue: "" }),
  lockMessages: T.string({ defaultValue: "count" }),
  lockTask: T.string({ defaultValue: "title" }),
  lockWeather: T.boolean({ defaultValue: true }),
  lockMusic: T.boolean({ defaultValue: true }),
  lockLive: T.boolean({ defaultValue: true }),
  /** Settings › Privacy › Fitness: count steps all day from the phone's step counter. */
  fitnessSteps: T.boolean({ defaultValue: true }),
  homeLook: T.string({ defaultValue: "" }),
  homeOptions: T.object({ defaultValue: {} }),
  /** Browser sites' permissions, by origin: `{ [origin]: { granted: string[], refused: string[] } }`. */
  sitePermissions: T.object({ defaultValue: {} }),
  /** Per-site Chrome identity overrides, by host: `{ [host]: "mobile" | "desktop" }`. */
  siteAgents: T.object({ defaultValue: {} }),
  /** carlOS's own features' permissions, by feature id: `{ [feature]: { granted: string[], refused: string[] } }`. */
  systemPermissions: T.object({ defaultValue: {} }),
  /** The system's Location switch: off refuses apps, sites and weather without asking. */
  locationOn: T.boolean({ defaultValue: true }),
  /** Where Location comes from: "gps" (the modem's GPS) or "place" (a fixed place the person set). */
  locationSource: T.string({ defaultValue: "gps" }),
  /** The fixed place for Location when the source is "place": `{ name, latitude, longitude }` or null. */
  locationPlace: T.object({ defaultValue: null, nullable: true }),
  /** The keyboard package chosen; "" for carlOS's own, built into the shell. */
  keyboardLook: T.string({ defaultValue: "" }),
  /** What installed apps put on their live tiles, by app id: `{ [id]: { eyebrow, text, sub } }`. */
  gameTiles: T.object({ defaultValue: {} }),
  /** The installed apps whose companion page runs, by id. */
  pages: T.array({ defaultValue: [] }),
  onboarded: T.boolean({ defaultValue: false }),
  booted: T.boolean({ defaultValue: false }),
  quiet: T.boolean({ defaultValue: false }),
  devMenu: T.boolean({ defaultValue: false }),
  /** Developer options: the Developer page and its row in Settings stay available until turned off there. */
  developerMode: T.boolean({ defaultValue: false }),
  stayAwake: T.boolean({ defaultValue: false }),
  /** Developer: an app's window sleeps as soon as it leaves the front, to prove it comes back as it was. */
  sleepAtOnce: T.boolean({ defaultValue: false }),
  textSize: T.string({ defaultValue: "default" }),
  navButtons: T.string({ defaultValue: "spread" }),
  /** The interface's language: "en" or "pt" (Brazilian Portuguese). */
  language: T.string({ defaultValue: "en" }),
  /** Date and number formats as a BCP 47 locale ("pt-BR", "en-US", "en-GB"); "" follows the language. */
  region: T.string({ defaultValue: "" }),
  /** "h23" a 24-hour clock, "h12" a 12-hour one, "" the region's own. */
  hourCycle: T.string({ defaultValue: "" }),
  /** "" chooses the zone from the mobile network (automatic), else a zone name the person picked. */
  timeZone: T.string({ defaultValue: "" }),
  /**
   * Where the weather comes from: "city" for a place the person picked, "here" for the modem's GPS,
   * "off" when they turned it off, and "" for automatic (here, once they allow it).
   */
  weather: T.object({ defaultValue: { mode: "", name: "", latitude: 0, longitude: 0 } }),
  /** Where a web search goes: "duckduckgo", "google" or "kagi". */
  searchEngine: T.string({ defaultValue: "duckduckgo" }),
  callsSeenAt: T.number({ defaultValue: 0 }),
  /** Sites' ads and trackers blocked (the backend's blocklist). */
  blocking: T.boolean({ defaultValue: true }),
  /** Videos Chromium cannot play: make an H.264 copy when the video is opened. */
  convertOnOpen: T.boolean({ defaultValue: true }),
  /** Seconds of no touch before the screen turns off; 0 is never. */
  screenOffSeconds: T.number({ defaultValue: 60 }),
  /** Seconds the screen stays off before the device sleeps; 0 is never. */
  sleepAfterSeconds: T.number({ defaultValue: 30 }),
  /**
   * Whether the timeout is the machine's own: a phone keeps its minute, while a desktop never turns
   * off plugged in and waits ten minutes on battery. A chosen timeout turns this off.
   */
  screenOffAuto: T.boolean({ defaultValue: true }),
  /** What the interface is for: "auto" (the machine's form), "phone" or "desktop". */
  mode: T.string({ defaultValue: "auto" }),
  /** The gap between tiled windows on a desktop, in pixels (0, 8 or 16). */
  gap: T.number({ defaultValue: 8 }),
  /** The person's screen brightness, 0 to 100; null until they set one. */
  brightness: T.number({ defaultValue: null, nullable: true }),
  /** The person's sound volume, 0 to 100; null until they set one. */
  volume: T.number({ defaultValue: null, nullable: true }),
});

/** The phone's own choices, one row kept on the device. */
export type Setting = ModelRow<typeof setting>;

/** The page needs stayAwake to manage the display while charging. */
export default whileLocked(setting, ["stayAwake"]);
