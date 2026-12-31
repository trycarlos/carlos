/**
 * @file The screen: whether this is a phone or a desktop and its size class (lib/size.js), from the
 * person's pin, the machine's form and the viewport Light's `env` reports; the input the machine
 * has; the phone's zoom; whether the person asked for less motion, and whether the page has
 * controlled frames (an isolated web app's), which carlos-root reads from the page. `carlos-root`
 * puts the size and the zoom on the page (`data-size`, the zoom) and holds back a phone's long-press
 * menu.
 */
import { Controller } from "@lightstart/light/controller/class";
import { env } from "@lightstart/light/env";
import { computed, signal } from "@lightstart/light/signals";
import app from "../app.js";
import appearance from "./appearance.js";
import device from "./device.js";
import { backend } from "../lib/backend/index.js";
import { inputOf, layoutWidthOf, modeOf, sizeIn, zoomFor } from "../lib/size.js";

/** The person's pin as screenSettings keeps it, else auto. @param {unknown} value @returns {"auto" | "phone" | "desktop"} */
const choiceOf = (value) => (value === "phone" || value === "desktop" ? value : "auto");

class System extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<number>} */
  width = signal(env.width);
  /** The person's choice of mode: "auto" follows the machine's form. @type {import("@lightstart/light/signals").Signal<"auto" | "phone" | "desktop">} */
  choice = signal(/** @type {"auto" | "phone" | "desktop"} */ ("auto"));
  /** What the machine's own form is for the interface, null until the backend has read it. @type {import("@lightstart/light/signals").Computed<"phone" | "desktop" | null>} */
  detected = computed(() => device.now("form")?.mode ?? null);
  /** The mode the interface is in: the URL's, the person's choice, the machine's form, else the width's. @type {import("@lightstart/light/signals").Computed<"phone" | "desktop">} */
  mode = computed(() => modeOf(app.args.string("mode") ?? this.choice.value, this.detected.value ?? undefined, this.width.value));
  /** The tab's input as its page reads it: touch, and a fine or hovering pointer. @type {import("@lightstart/light/signals").Signal<{ touch: boolean, fine: boolean }>} */
  tabInput = signal(/** @type {{ touch: boolean, fine: boolean }} */ ({ touch: env.isTouch, fine: false }));
  /** The input the machine has: its own form's, else the tab's pointer and media queries. @type {import("@lightstart/light/signals").Computed<{ touch: boolean, keyboard: boolean, pointer: boolean }>} */
  input = computed(() => {
    const form = device.now("form");
    if (form !== null && form !== undefined) return { touch: form.touch, keyboard: form.keyboard, pointer: form.pointer };
    return inputOf(this.tabInput.value);
  });
  /** @type {import("@lightstart/light/signals").Computed<"compact" | "medium" | "expanded">} */
  size = computed(() => sizeIn(this.mode.value, this.width.value));
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  reducedMotion = signal(false);
  /** @type {import("@lightstart/light/signals").Signal<boolean>} */
  controlledFrames = signal(false);
  zoom = computed(() => zoomFor(this.size.value, this.width.value, layoutWidthOf(appearance.textSize.value), device.now("form")?.chassis !== "handset"));

  constructor() {
    super("system");
  }

  connected() {
    this.$own(env.subscribe((snapshot) => {
      this.width.value = snapshot.width;
    }));
    void this.loadMode();
    return null;
  }

  /** @returns {Promise<void>} */
  async loadMode() {
    try {
      const settings = await backend().call.screenSettings();
      this.choice.value = choiceOf(settings.mode);
    } catch {}
  }

  /** @param {{ touch: boolean, fine: boolean }} value */
  setTabInput(value) {
    this.tabInput.value = value;
  }

  /** @param {unknown} value */
  setModeChoice(value) {
    this.choice.value = choiceOf(value);
  }

  /**
   * The viewport in the page's own CSS pixels: on the phone the window is 1.5 times the layout.
   * @returns {{ width: number, height: number, zoom: number }}
   */
  viewport() {
    const zoom = this.zoom.value;
    return { width: env.width / zoom, height: env.height / zoom, zoom };
  }
}

export default new System();
