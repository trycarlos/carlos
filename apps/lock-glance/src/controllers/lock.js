/**
 * @file Glance's state: the theme and what the lock may show (the person, today, the projects, the
 * messages, the weather, the wallpaper) as carlOS gives them, the time, and where the lock is in its
 * life. It talks to carlOS only through its host API (`@carlos/host`): it waits for the client,
 * then follows what carlOS sends.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { follow, whenCarlos } from "@carlos/host";

/** @import { Carlos } from "@carlos/host" */

/**
 * @typedef {{ id: string, name: string, ground: string, ink: string, inkDim: string, accent: string, font: string, fontUrl: string }} Theme
 * @typedef {{ image: string, glyph: string, text: string, color: string, ink: boolean }} Mark
 * @typedef {{
 *   person: { name: string, picture: string | null },
 *   today: { done: number, total: number, next: { title: string, time: string, project: { name: string, color: string } | null } | null } | null,
 *   projects: { name: string, color: string, open: number, next: string | null }[],
 *   hub: { total: number, apps: { count: number, mark: Mark }[] },
 *   weather: { temp: number, icon: string, place: string } | null,
 *   wallpaper: string,
 * }} Glance
 * @typedef {"face" | "pin" | "leaving"} Phase
 */

/** @type {Theme} */
export const WALLPAPER = Object.freeze({ id: "wallpaper", name: "Wallpaper", ground: "#101114", ink: "#ffffff", inkDim: "#c8ccd6", accent: "#2d7dff", font: "Selawik, sans-serif", fontUrl: "" });

/** @type {Glance} */
export const EMPTY = Object.freeze({ person: { name: "", picture: null }, today: null, projects: [], hub: { total: 0, apps: [] }, weather: null, wallpaper: "" });

/**
 * @param {unknown} value
 * @returns {value is Glance}
 */
const isGlance = (value) => typeof value === "object" && value !== null && typeof Reflect.get(value, "person") === "object" && Array.isArray(Reflect.get(value, "projects"));

class Lock extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Theme>} */
  theme = signal(WALLPAPER);
  /** @type {import("@lightstart/light/signals").Signal<Glance>} */
  glance = signal(EMPTY);
  /** @type {import("@lightstart/light/signals").Signal<Date>} */
  now = signal(new Date());
  /** @type {import("@lightstart/light/signals").Signal<Phase>} */
  phase = signal(/** @type {Phase} */ ("face"));
  /** The person's language, as `lock.info` gives it. @type {import("@lightstart/light/signals").Signal<"en" | "pt">} */
  language = signal(/** @type {"en" | "pt"} */ ("en"));

  /** @type {Carlos | null} */
  _carlos = null;
  _drawn = false;

  constructor() {
    super("lock");
  }

  connected() {
    if (typeof window === "undefined") return null;
    const tick = setInterval(() => {
      this.now.value = new Date();
    }, 15000);
    this.$own(() => clearInterval(tick));
    void this._start();
    return null;
  }

  async _start() {
    const carlos = await whenCarlos();
    if (carlos === null) return;
    this._carlos = carlos;
    if (this._drawn) void carlos.request("lock.shown").catch(() => null);
    await carlos.ready;
    const info = /** @type {{ theme?: Theme, language?: string } | null} */ (await carlos.request("lock.info").catch(() => null));
    if (info !== null && info.theme !== undefined) this.theme.value = info.theme;
    if (info !== null) this.language.value = info.language === "pt" ? "pt" : "en";
    this.$own(follow("lock.glance", this.glance, isGlance));
    this.$own(follow("lock.theme", this.theme));
    this.$own(carlos.on("lock.wake", () => {
      this.now.value = new Date();
      void this._refresh(carlos);
    }));
    this.$own(carlos.on("lock.pin", (/** @type {unknown} */ value) => {
      const state = typeof value === "object" && value !== null ? Reflect.get(value, "state") : "";
      if (state === "shown") this.phase.value = "pin";
      else if (state === "cancelled") this.phase.value = "face";
    }));
  }

  /**
   * Reads the info again when the screen comes on, so a language chosen while it was off reaches
   * the tiles.
   * @param {Carlos} carlos
   * @returns {Promise<void>}
   */
  async _refresh(carlos) {
    const info = /** @type {{ theme?: Theme, language?: string } | null} */ (await carlos.request("lock.info").catch(() => null));
    if (info !== null && info.theme !== undefined) this.theme.value = info.theme;
    if (info !== null) this.language.value = info.language === "pt" ? "pt" : "en";
  }

  shown() {
    this._drawn = true;
    if (this._carlos !== null) void this._carlos.request("lock.shown").catch(() => null);
  }

  /** @returns {Promise<"open" | "pin">} */
  async unlock() {
    const carlos = this._carlos;
    if (carlos === null) return "pin";
    const answer = await carlos.request("lock.unlock").catch(() => "pin");
    if (answer === "open") {
      this.phase.value = "leaving";
      return "open";
    }
    this.phase.value = "pin";
    return "pin";
  }

  opened() {
    void this._carlos?.request("lock.opened").catch(() => null);
  }
}

export default new Lock();
