/**
 * @file The boot layer: the boot splash's picture kept on screen while the shell starts, the
 * mustache centred on the lock look's ground at the size Plymouth draws it (a third of the width, a
 * sixth of the height at most). It waits until the fonts are in and a frame has painted, then fades
 * and hands over.
 */
import View from "@lightstart/light";
import { html, svg } from "@lightstart/light/html";
import { effect } from "@lightstart/light/signals";
import boot, { FADE_MS } from "../controllers/boot.js";
import { animate } from "../attach/motion.js";
import look from "../controllers/look.js";

/** carlOS's mustache, as the boot splash and the Mustache lock draw it. @type {string} */
const MUSTACHE = "M128 114 C136 104 146 101 156 102 C170 104 182 116 195 127 C205 135 217 133 223 124 C229 114 228 99 217 93 C209 89 199 90 192 96 C199 84 214 79 228 83 C242 88 247 106 243 124 C239 146 224 161 200 168 C180 174 160 175 146 172 C138 170 132 165 128 158 Z M 128 114 C 120 104 110 101 100 102 C 86 104 74 116 61 127 C 51 135 39 133 33 124 C 27 114 28 99 39 93 C 47 89 57 90 64 96 C 57 84 42 79 28 83 C 14 88 9 106 13 124 C 17 146 32 161 56 168 C 76 174 96 175 110 172 C 118 170 124 165 128 158 Z";

class BootView extends View {
  connected() {
    this.id = "boot";
    this.setAttribute("aria-hidden", "true");
    const applied = effect(() => {
      this.hidden = boot.done.value;
      this.style.display = boot.done.value ? "none" : "";
      const theme = look.packageTheme.value;
      this.style.setProperty("--carlos-boot-ground", theme.ground);
      this.style.setProperty("--carlos-boot-ink", theme.ink);
    });
    this.$own(() => applied.dispose());
  }

  firstUpdated() {
    void this._handOver();
  }

  /** @returns {Promise<void>} */
  async _handOver() {
    await document.fonts.ready.catch(() => undefined);
    await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
    if (boot.fades()) {
      const fade = animate(this, [{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: "ease", fill: "both" });
      this.$own(() => fade.cancel());
      await fade.finished.catch(() => undefined);
    }
    document.body.style.removeProperty("background");
    boot.handedOver();
  }

  render() {
    return html`<svg class="boot-mark" viewBox="6 76 244 102">${svg`<path d=${MUSTACHE}></path>`}</svg>`;
  }
}

View.register("carlos-boot", BootView);
