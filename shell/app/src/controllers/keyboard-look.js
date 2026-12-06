/**
 * @file The keyboard component (docs/components.md, "The keyboard"): the keyboard packages there
 * are and the one chosen (the address bar's `keyboard` tries one without saving; "" is carlOS's
 * own). A layout keyboard's layout and word lists are read from its bundle and drawn by carlOS's
 * keyboard in the shell's page; a frame keyboard is its own page in the keyboard's frame, with
 * whether it has drawn its first frame and the room it asked for. A package that needs a newer
 * contract than carlOS serves, whose layout does not fit, or that fails its health check gives way
 * to carlOS's own keyboard, which is also the fallback.
 */
import { Controller } from "@lightstart/light/controller/class";
import { resource } from "@lightstart/light/controller/resource";
import { computed, effect, signal } from "@lightstart/light/signals";
import app from "../app.js";
import preferences from "./preferences.js";
import safeMode from "./safe-mode.js";
import { backend } from "../lib/backend/index.js";
import { speaks } from "../lib/components.js";
import { DEFAULT_LAYOUT, layoutOf } from "../lib/keyboard-layout.js";
import keyboard from "./keyboard.js";
import language from "./language.js";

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

  /** The chosen id: the address bar's, else the saved one, "" for carlOS's own (always "" in safe mode). Until a keyboard is chosen, Portuguese's is the default when its package is installed. */
  chosenId = computed(() => {
    if (safeMode.on.value) return "";
    const tried = app.args.string("keyboard");
    if (tried !== undefined) return tried;
    const saved = preferences.saved.value?.keyboardLook;
    if (saved !== undefined && saved !== "") return saved;
    if (language.current.value === "pt" && this.keyboards.value.some((one) => one.id === "keyboard-abnt2")) return "keyboard-abnt2";
    return "";
  });

  /** The chosen package, null for the built-in keyboard (none chosen, not installed, or a contract carlOS does not serve). @type {import("@lightstart/light/signals").Computed<App | null>} */
  chosen = computed(() => {
    const id = this.chosenId.value;
    if (id.length === 0) return null;
    const found = this.keyboards.value.find((one) => one.id === id) ?? null;
    return found !== null && speaks(found) ? found : null;
  });

  /** The frame keyboard the keyboard shows in its frame, unless it failed; null for a layout keyboard and for carlOS's own. @type {import("@lightstart/light/signals").Computed<App | null>} */
  shown = computed(() => {
    const chosen = this.chosen.value;
    return chosen !== null && chosen.keyboard?.mode === "frame" && chosen.id !== this.failedId.value ? chosen : null;
  });

  /** The layout keyboard whose layout the keyboard draws, "" for carlOS's own. */
  layoutId = signal("");

  constructor() {
    super("keyboard-look");
  }

  connected() {
    this.$own(backend().on("installed", () => void this.load()));
    const follow = effect(() => {
      const chosen = this.chosen.value;
      void this._useLayout(chosen !== null && chosen.keyboard?.mode === "layout" ? chosen.id : "");
    });
    this.$own(() => follow.dispose());
    return this.load();
  }

  /**
   * The keyboard draws a layout keyboard's layout, read from its bundle and checked
   * (lib/keyboard-layout.js), or carlOS's own: for "", and when the layout cannot be read or does
   * not fit, which counts as the package failing.
   * @param {string} id
   */
  async _useLayout(id) {
    if (id === this.layoutId.peek()) return;
    this.layoutId.value = id;
    if (id.length === 0) {
      keyboard.useLayout(DEFAULT_LAYOUT);
      return;
    }
    /** @type {import("../../../contract.ts").KeyboardLayoutFile | null} */
    let file = null;
    try {
      file = await backend().call.keyboardLayout(id);
    } catch {
      file = null;
    }
    if (this.layoutId.peek() !== id) return;
    const layout = file === null ? null : layoutOf(file.layout);
    if (file === null || layout === null) {
      this.failed(id);
      this.layoutId.value = "";
      keyboard.useLayout(DEFAULT_LAYOUT);
      void backend().log("warn", "keyboard " + id + ": its layout could not be read or does not fit; carlOS's own stands in");
      return;
    }
    keyboard.useLayout(layout, file.words);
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
