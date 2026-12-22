/**
 * @file The boot's handover: from the first paint the shell shows what the boot splash showed, the
 * mustache centred on the lock look's ground, then fades away once the shell has painted; the lock
 * is the compositor's and is up before the page starts. The boot layer's view (carlos-boot) runs
 * the fade; this holds whether the handover is done and whether it fades.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";
import app from "../app.js";
import system from "./system.js";

/** How long the layer takes to fade once the shell has painted. */
export const FADE_MS = 220;

/**
 * Whether the boot hands over without the fade.
 * @param {string} boot
 * @returns {boolean}
 */
export const bootIsFast = (boot) => boot === "fast";

class Boot extends Controller {
  /** True once the boot has handed over to the shell. @type {import("@lightstart/light/signals").Signal<boolean>} */
  done = signal(false);

  constructor() {
    super("boot");
  }

  /** @returns {boolean} whether the layer fades (not on a fast boot) */
  fades() {
    return !bootIsFast(app.args.string("boot") ?? "") && !system.reducedMotion.peek();
  }

  /** The layer is gone: the shell has the screen. @returns {void} */
  handedOver() {
    this.done.value = true;
  }
}

export default new Boot();
