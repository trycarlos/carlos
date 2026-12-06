/**
 * @file The keyboard component (docs/components.md, "The keyboard"): the keyboard packages there
 * are, the one chosen (the address bar's `keyboard` tries one without saving; "" is carlOS's own,
 * built into the shell), whether it has drawn its first frame or failed, and the room it asked for.
 * A package that needs a newer contract than carlOS serves, or that fails its health check, gives
 * way to the built-in keyboard, which is also the fallback.
 */
import { Controller } from "@lightstart/light/controller/class";
import { resource } from "@lightstart/light/controller/resource";
import { computed, signal } from "@lightstart/light/signals";
import app from "../app.js";
import preferences from "./preferences.js";
import { backend } from "../lib/backend/index.js";
import { speaks } from "../lib/components.js";

/** @import { App } from "../../../contract.ts" */

class KeyboardLook extends Controller {
  keyboardLooks = resource(() => backend().call.keyboardLooks(), { name: "keyboard-look.keyboards", ready: false });
  /** @type {import("@lightstart/light/signals").Computed<App[]>} */
  keyboards = computed(() => this.keyboardLooks.value.value ?? []);
  /** The keyboard package whose first frame is drawn ("" until one says so). */
  shownId = signal("");
  /** The keyboard package that failed: the built-in keyboard stands in for it until another is chosen. */
  failedId = signal("");
  /** The height the shown package asked for, in pixels (0 until it says). */
  height = signal(0);

  /** The chosen id: the address bar's, else the saved one, "" for carlOS's own. */
  chosenId = computed(() => app.args.string("keyboard") ?? preferences.saved.value?.keyboardLook ?? "");

  /** The chosen package, null for the built-in keyboard (none chosen, not installed, or a contract carlOS does not serve). @type {import("@lightstart/light/signals").Computed<App | null>} */
  chosen = computed(() => {
    const id = this.chosenId.value;
    if (id.length === 0) return null;
    const found = this.keyboards.value.find((one) => one.id === id) ?? null;
    return found !== null && speaks(found) ? found : null;
  });

  /** The package the keyboard shows, unless it failed; null for the built-in keyboard. @type {import("@lightstart/light/signals").Computed<App | null>} */
  shown = computed(() => {
    const chosen = this.chosen.value;
    return chosen !== null && chosen.id !== this.failedId.value ? chosen : null;
  });

  constructor() {
    super("keyboard-look");
  }

  connected() {
    this.$own(backend().on("installed", () => void this.load()));
    return this.load();
  }

  async load() {
    await this.keyboardLooks.refresh().catch(() => undefined);
  }

  /** A keyboard package drew its first frame. @param {string} id */
  drawn(id) {
    this.shownId.value = id;
  }

  /** A keyboard package failed its health check. @param {string} id */
  failed(id) {
    if (this.shownId.value !== id) this.failedId.value = id;
  }

  /** The room a keyboard package takes. @param {number} px */
  setHeight(px) {
    this.height.value = Math.round(px);
  }

  /** @param {string} id a keyboard package's id, "" for carlOS's own */
  setLook(id) {
    this.failedId.value = "";
    return preferences.save({ keyboardLook: id });
  }
}

export default new KeyboardLook();
