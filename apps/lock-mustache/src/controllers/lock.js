/**
 * @file The Mustache lock's state: the theme and the lines carlOS gives it, the time, and where the
 * lock is in its life (entering, the face, the PIN over it, leaving). It talks to carlOS only
 * through its host API (`@carlos/host`): it waits for the client, then follows the lines, the
 * music and the theme carlOS sends. It tells carlOS the first frame is drawn (lock.shown) only once it is
 * drawn in the person's theme, so the boot layer never fades into another ground; carlOS answers
 * once the lock can be seen, which settles `revealed`.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import { follow, isMusic, whenCarlos } from "@carlos/host";

/** @import { Carlos, Line, Music } from "@carlos/host" */

/**
 * @typedef {{ id: string, name: string, ground: string, ink: string, inkDim: string, accent: string, font: string, fontUrl: string }} Theme
 * @typedef {"entering" | "face" | "pin" | "leaving"} Phase
 */

/** @type {Theme} */
export const COBALT = Object.freeze({ id: "cobalt", name: "Cobalt", ground: "#2457c5", ink: "#f3ead8", inkDim: "#dad8d6", accent: "#f3ead8", font: "Selawik, sans-serif", fontUrl: "" });

class Lock extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Theme>} */
  theme = signal(COBALT);
  /** @type {import("@lightstart/light/signals").Signal<Line[]>} */
  lines = signal(/** @type {Line[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<Date>} */
  now = signal(new Date());
  /** @type {import("@lightstart/light/signals").Signal<Phase>} */
  phase = signal(/** @type {Phase} */ ("entering"));
  wakes = signal(0);
  /** @type {import("@lightstart/light/signals").Signal<Music | null>} */
  music = signal(/** @type {Music | null} */ (null));
  /** The person's language, as `lock.info` gives it. @type {import("@lightstart/light/signals").Signal<"en" | "pt">} */
  language = signal(/** @type {"en" | "pt"} */ ("en"));

  /** @type {Carlos | null} */
  _carlos = null;
  _drawn = false;
  /** @type {() => void} */
  _reveal = () => {};
  /**
   * Settles once carlOS shows the lock (its boot layer gone), or at once without carlOS.
   * @type {Promise<void>}
   */
  revealed = new Promise((resolve) => {
    this._reveal = resolve;
  });

  constructor() {
    super("lock");
  }

  connected() {
    if (typeof window === "undefined") return null;
    const tick = setInterval(() => {
      const now = new Date();
      if (this.music.value?.playing === true || now.getMinutes() !== this.now.value.getMinutes()) this.now.value = now;
    }, 1000);
    this.$own(() => clearInterval(tick));
    void this._start();
    return null;
  }

  async _start() {
    const carlos = await whenCarlos();
    if (carlos === null) {
      this._reveal();
      return;
    }
    await carlos.ready;
    const info = /** @type {{ theme?: Theme, language?: string } | null} */ (await carlos.request("lock.info").catch(() => null));
    if (info !== null && info.theme !== undefined) this.theme.value = info.theme;
    if (info !== null) this.language.value = info.language === "pt" ? "pt" : "en";
    this._carlos = carlos;
    if (this._drawn) requestAnimationFrame(() => this._tellShown(carlos));
    this.$own(follow("lock.lines", this.lines));
    this.$own(follow("lock.music", this.music));
    this.$own(follow("lock.theme", this.theme));
    this.$own(carlos.on("lock.wake", () => {
      this.now.value = new Date();
      this.wakes.value += 1;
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
   * the face.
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
    if (this._carlos !== null) this._tellShown(this._carlos);
  }

  /** @param {Carlos} carlos */
  _tellShown(carlos) {
    void carlos.request("lock.shown").catch(() => null).then(() => this._reveal());
  }

  entered() {
    if (this.phase.value === "entering") this.phase.value = "face";
  }

  /**
   * @returns {Promise<"open" | "pin">}
   */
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

  /** @param {"toggle" | "next" | "previous"} control */
  async control(control) {
    const carlos = this._carlos;
    if (carlos === null) return;
    const value = await carlos.request("lock.music." + control).catch(() => null);
    if (isMusic(value)) this.music.value = value;
  }

  opened() {
    void this._carlos?.request("lock.opened").catch(() => null);
  }
}

export default new Lock();
