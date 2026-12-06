/** @file Music's player controls: shuffle, previous, play or pause, next and repeat. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @typedef {"shuffle" | "previous" | "toggle" | "next" | "repeat"} ControlAction */
/** @typedef {{ type: ControlAction }} ControlsEvent */

class MusicControls extends View.props({
  shuffle: T.boolean({ defaultValue: false }),
  repeat: T.boolean({ defaultValue: false }),
  playing: T.boolean({ defaultValue: false }),
}) {
  /**
   * @param {string} name
   * @param {string} label
   * @param {boolean} on
   * @param {ControlAction} action
   * @param {boolean} [big]
   * @param {number} [size]
   */
  _control(name, label, on, action, big = false, size = 22) {
    return html`<button type="button" class=${"music-control" + (big ? " primary" : "") + (on ? " on" : "")} aria-label=${label} @click=${(/** @type {Event} */ event) => { event.stopPropagation(); this.$emit("carlos-music-controls", { type: action }); }}>
      <lc-icon name=${"os-" + (name)} size=${String(size)}></lc-icon>
    </button>`;
  }

  render() {
    return html`<div class="music-controls">
      ${this._control("shuffle", t("music.controls.shuffle"), this.shuffle, "shuffle")}
      ${this._control("prev", t("music.controls.previous"), false, "previous")}
      ${this._control(this.playing ? "pause" : "play", this.playing ? t("music.controls.pause") : t("music.controls.play"), false, "toggle", true, 28)}
      ${this._control("next", t("music.controls.next"), false, "next")}
      ${this._control("repeat", t("music.controls.repeat"), this.repeat, "repeat")}
    </div>`;
  }
}

View.register("carlos-music-controls", MusicControls);
