/**
 * @file Music's now playing: the cover, the title and year, the scrubber and the player's controls.
 * The scrubber seeks by pointer, so a tap and a drag both choose a position.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withPointerDrag } from "@lightstart/components/mixins/pointer-drag.js";
import { timeText, yearText } from "../lib/music.js";

/** @import { ControlsEvent } from "./carlos-music-controls.js" */

/** @typedef {{ type: "seek", ratio: number } | { type: "control", action: "shuffle" | "previous" | "toggle" | "next" | "repeat" }} NowEvent */

const NowPlayingProps = View.props({
  hasTrack: T.boolean({ defaultValue: false }),
  cover: T.string({ defaultValue: "" }),
  title: T.string({ defaultValue: "" }),
  artist: T.string({ defaultValue: "" }),
  year: T.number({ defaultValue: 0 }),
  position: T.number({ defaultValue: 0 }),
  duration: T.number({ defaultValue: 0 }),
  playing: T.boolean({ defaultValue: false }),
  shuffle: T.boolean({ defaultValue: false }),
  repeat: T.boolean({ defaultValue: false }),
});

const NowPlayingBase = /** @type {typeof NowPlayingProps} */ (View.createClass("carlos-music-now-playing", { mixins: [withPointerDrag({ handle: ".music-progress" })] }, NowPlayingProps));

class MusicNowPlaying extends NowPlayingBase {
  static $methodHooks = true;

  /** @param {number} clientX */
  _seek(clientX) {
    if (!this.hasTrack) return;
    const bar = this.$(".music-progress");
    if (!(bar instanceof HTMLElement)) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return;
    this.$emit("carlos-music-now-playing", { type: "seek", ratio: (clientX - rect.left) / rect.width });
  }

  /** @param {{ x: number }} gesture */
  onDragStart({ x }) {
    this._seek(x);
  }

  /** @param {{ x: number }} gesture */
  onDragMove({ x }) {
    this._seek(x);
  }

  /** @param {{ x: number, cancelled: boolean }} gesture */
  onDragEnd({ x, cancelled }) {
    if (!cancelled) this._seek(x);
  }

  /** @param {ControlsEvent} detail */
  _onControls(detail) {
    this.$emit("carlos-music-now-playing", { type: "control", action: detail.type });
  }

  _controls() {
    return html`<carlos-music-controls .shuffle=${this.shuffle} .repeat=${this.repeat} .playing=${this.playing}
      @carlos-music-controls=${(/** @type {CustomEvent<ControlsEvent>} */ event) => this._onControls(event.detail)}></carlos-music-controls>`;
  }

  render() {
    const year = yearText(this.year);
    if (!this.hasTrack)
      return html`<div class="music-now">
        <div class="music-cover empty"><lc-icon name="os-music" size="48"></lc-icon></div>
        <div class="music-title">${t("music.now.nothing")}</div>
        <div class="music-eyebrow">${t("music.now.pick")}</div>
        <div class="music-scrub">
          <span class="music-time">0:00</span>
          <div class="music-progress"></div>
          <span class="music-time">0:00</span>
        </div>
        ${this._controls()}
      </div>`;

    const cover = this.cover;
    const duration = this.duration;
    const percent = duration > 0 ? Math.max(0, Math.min(100, (this.position / duration) * 100)) : 0;
    return html`<div class="music-now">
      <div class=${"music-cover" + (cover.length === 0 ? " empty" : "")} style=${cover.length === 0 ? "" : 'background-image:url("' + cover + '")'}>
        ${cover.length === 0 ? html`<lc-icon name="os-music" size="48"></lc-icon>` : nothing}
      </div>
      <div class="music-title">${this.title}</div>
      <div class="music-eyebrow">${this.artist + (year.length > 0 ? " · " + year : "")}</div>
      <div class="music-scrub">
        <span class="music-time">${timeText(this.position)}</span>
        <button type="button" class="music-progress" aria-label=${t("music.now.seek")}>
          <span class="music-progress-fill" style=${"width:" + String(percent) + "%"}></span>
        </button>
        <span class="music-time">${timeText(duration)}</span>
      </div>
      ${this._controls()}
    </div>`;
  }
}

View.register("carlos-music-now-playing", MusicNowPlaying);
