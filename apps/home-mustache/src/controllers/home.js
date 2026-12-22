/**
 * @file The Mustache home's state: the theme, the settings and the room the bars take, which carlOS
 * gives in home.info; the lines of what waits; the apps; what is playing; the time. It talks to
 * carlOS only through its host API (`@carlos/host`): it waits for the client, then follows each
 * value carlOS sends.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { follow, isMusic, whenCarlos } from "@carlos/host";

/** @import { Carlos, Line, LiveLine, Music, WorkoutBox } from "@carlos/host" */

/**
 * @typedef {{ id: string, name: string, ground: string, ink: string, inkDim: string, accent: string, font: string, fontUrl: string }} Theme
 * @typedef {{ image: string, glyph: string, text: string, color: string, ink: boolean, on?: "square" | "ink", tiles?: string[] }} Mark
 * @typedef {{ id: string, name: string, mark: Mark, live: string, apps?: HomeApp[], caption?: string }} HomeApp
 * @typedef {{ pinned: HomeApp[], others: HomeApp[], dock: HomeApp[] }} Apps
 * @typedef {{ theme: Theme, options: Record<string, string>, insets: { top: number, bottom: number }, person?: { name: string }, language?: string }} Info
 */

/** @type {Theme} */
export const COBALT = Object.freeze({ id: "cobalt", name: "Cobalt", ground: "#2457c5", ink: "#f3ead8", inkDim: "#dad8d6", accent: "#f3ead8", font: "Selawik, sans-serif", fontUrl: "" });

/** @param {unknown} value @returns {value is Apps} */
const isApps = (value) => typeof value === "object" && value !== null && Array.isArray(Reflect.get(value, "pinned")) && Array.isArray(Reflect.get(value, "others")) && Array.isArray(Reflect.get(value, "dock"));

/** @param {unknown} value @returns {value is Info} */
const isInfo = (value) => typeof value === "object" && value !== null && typeof Reflect.get(value, "theme") === "object";

class Home extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Theme>} */
  theme = signal(COBALT);
  /** @type {import("@lightstart/light/signals").Signal<Record<string, string>>} */
  options = signal(/** @type {Record<string, string>} */ ({ layout: "lines", marks: "square" }));
  insets = signal({ top: 44, bottom: 62 });
  name = signal("");
  /** The person's language, as `home.info` gives it. @type {import("@lightstart/light/signals").Signal<"en" | "pt">} */
  language = signal(/** @type {"en" | "pt"} */ ("en"));
  /** @type {import("@lightstart/light/signals").Signal<Line[]>} */
  lines = signal(/** @type {Line[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<Apps>} */
  apps = signal(/** @type {Apps} */ ({ pinned: [], others: [], dock: [] }));
  /** @type {import("@lightstart/light/signals").Signal<Music | null>} */
  music = signal(/** @type {Music | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<WorkoutBox | null>} */
  workout = signal(/** @type {WorkoutBox | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<LiveLine[]>} */
  live = signal(/** @type {LiveLine[]} */ ([]));
  now = signal(new Date());
  ready = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<Info | null>} */
  info = signal(/** @type {Info | null} */ (null));

  /** @type {Carlos | null} */
  _carlos = null;

  constructor() {
    super("home");
  }

  connected() {
    if (typeof window === "undefined") return null;
    const tick = setInterval(() => {
      const now = new Date();
      if (this.music.value?.playing === true || now.getMinutes() !== this.now.value.getMinutes()) this.now.value = now;
    }, 1000);
    this.$own(() => clearInterval(tick));
    this.$own(this.info.subscribe((value) => {
      if (value !== null) this._info(value);
    }));
    void this._start();
    return null;
  }

  /** @param {Info} info */
  _info(info) {
    this.theme.value = info.theme;
    if (typeof info.options === "object" && info.options !== null) this.options.value = { ...this.options.value, ...info.options };
    if (typeof info.insets === "object" && info.insets !== null) this.insets.value = info.insets;
    if (typeof info.person?.name === "string") this.name.value = info.person.name;
    this.language.value = info.language === "pt" ? "pt" : "en";
  }

  async _start() {
    const carlos = await whenCarlos();
    if (carlos === null) {
      this.ready.value = true;
      return;
    }
    this._carlos = carlos;
    await carlos.ready;
    this.$own(follow("home.info", this.info, isInfo));
    this.$own(follow("home.lines", this.lines));
    this.$own(follow("home.apps", this.apps, isApps));
    this.$own(follow("home.music", this.music));
    this.$own(follow("home.workout", this.workout));
    this.$own(follow("home.live", this.live));
    this.ready.value = true;
  }

  shown() {
    void this._carlos?.request("home.shown").catch(() => null);
  }

  /** The folder open in place of the blocks (a `folder:` id carlOS gives), or "" for none. @type {import("@lightstart/light/signals").Signal<string>} */
  folder = signal("");

  /** The open folder's entry, or null when none is open or it is gone. @returns {HomeApp | null} */
  openFolder() {
    const id = this.folder.value;
    if (id.length === 0) return null;
    const apps = this.apps.value;
    return [...apps.pinned, ...apps.others].find((app) => app.id === id && Array.isArray(app.apps)) ?? null;
  }

  /** Open an app through carlOS, or a folder in place of the blocks. @param {string} id */
  open(id) {
    if (id.length === 0) return;
    if (id.startsWith("folder:")) {
      this.folder.value = id;
      return;
    }
    this.folder.value = "";
    void this._carlos?.request("home.open", [id]).catch(() => null);
  }

  /** Open the newest waiting notice of an app, or the app when none waits. @param {string} app */
  openLine(app) {
    if (app.length === 0) return;
    void this._carlos?.request("home.live.open", [app]).catch(() => null);
  }

  closeFolder() {
    this.folder.value = "";
  }

  search() {
    void this._carlos?.request("home.search").catch(() => null);
  }

  /**
   * Pause, resume or lap the running workout.
   * @param {"pause" | "resume" | "lap"} action
   */
  async workoutControl(action) {
    await this._carlos?.request("home.workout.control", [action]).catch(() => false);
  }

  /**
   * An app's live action.
   * @param {string} app
   * @param {string} actionId
   */
  liveAction(app, actionId) {
    void this._carlos?.request("home.live.action", [app, actionId]).catch(() => null);
  }

  /** @param {"toggle" | "next" | "previous"} control */
  async control(control) {
    const carlos = this._carlos;
    if (carlos === null) return;
    const value = await carlos.request("home.music." + control).catch(() => null);
    this.music.value = isMusic(value) ? value : null;
  }
}

export default new Home();
