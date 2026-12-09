/**
 * @file Music's now playing: the cover, the title and year, the scrubber you can seek by pointer,
 * and the player's controls. The player is carlOS's; this view only asks it and follows
 * `media.now`.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withPointerDrag } from "@lightstart/components/mixins/pointer-drag.js";
import music from "../controllers/music.js";
import { timeText, yearText } from "../lib/music.js";

const NowBase = View.createClass("music-now", { mixins: [withPointerDrag({ handle: ".music-progress" })] });

class MusicNow extends NowBase {
  static $methodHooks = true;

  /** @param {number} clientX */
  _seek(clientX) {
    if (!music.hasTrack.value) return;
    const bar = this.$(".music-progress");
    if (!(bar instanceof HTMLElement)) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return;
    music.seek((clientX - rect.left) / rect.width);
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

  /**
   * @param {string} name
   * @param {string} label
   * @param {boolean} on
   * @param {() => void} act
   * @param {boolean} [big]
   * @param {number} [size]
   */
  _control(name, label, on, act, big = false, size = 22) {
    return html`<button type="button" class=${"music-control" + (big ? " primary" : "") + (on ? " on" : "")} aria-label=${label} @click=${() => act()}>
      <lc-icon name=${name} size=${String(size)}></lc-icon>
    </button>`;
  }

  _controls() {
    const now = music.now.value;
    const playing = now?.playing === true;
    return html`<div class="music-controls">
      ${this._control("shuffle", t("music.controls.shuffle"), now?.shuffle === true, () => music.toggleShuffle())}
      ${this._control("skip-back", t("music.controls.previous"), false, () => music.previous())}
      ${this._control(playing ? "pause" : "play", playing ? t("music.controls.pause") : t("music.controls.play"), false, () => music.toggle(), true, 28)}
      ${this._control("skip-forward", t("music.controls.next"), false, () => music.next())}
      ${this._control("repeat", t("music.controls.repeat"), now?.repeat === true, () => music.toggleRepeat())}
    </div>`;
  }

  render() {
    const now = music.now.value;
    const year = now === null ? "" : yearText(now.year);
    const title = now === null ? t("music.now.nothing") : now.title;
    const artist = now === null ? t("music.now.pick") : now.artist + (year.length > 0 ? " · " + year : "");
    const cover = now?.cover ?? "";
    const percent = Math.round(music.progress.value * 100);
    return html`<div class="music-app">
      <div class="music-main">
        <div class="music-head">
          <button type="button" class="music-back" aria-label=${t("music.back")} @click=${() => music.goBack()}>
            <lc-icon name="chevron-left" size="20"></lc-icon>
          </button>
          <div class="music-eyebrow">${t("music.eyebrow")}</div>
        </div>
        <div class="music-scroll">
          <div class="music-now">
            <div class=${"music-cover" + (cover.length === 0 ? " empty" : "")} style=${cover.length === 0 ? "" : 'background-image:url("' + cover + '")'}>
              ${cover.length === 0 ? html`<lc-icon name="music" size="48"></lc-icon>` : nothing}
            </div>
            <div class="music-title">${title}</div>
            <div class="music-eyebrow">${artist}</div>
            <div class="music-scrub">
              <span class="music-time">${timeText(music.position.value)}</span>
              <button type="button" class="music-progress" aria-label=${t("music.now.seek")}>
                <span class="music-progress-fill" style=${"width:" + String(percent) + "%"}></span>
              </button>
              <span class="music-time">${timeText(music.duration.value)}</span>
            </div>
            ${this._controls()}
          </div>
        </div>
      </div>
    </div>`;
  }
}

View.register("music-now", MusicNow);
