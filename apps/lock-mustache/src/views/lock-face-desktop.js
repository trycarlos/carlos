/**
 * @file The Mustache lock's desktop face: the theme's ground full screen, the hour large in the
 * upper part with the day under it, what waits and the song at the bottom left, the mustache small
 * as the brand. It is one screen with the shell's sign-in, which carlOS draws in the middle below
 * the hour (the person's name and the PIN or an arrow), so the face keeps the middle clear and takes
 * no keys: the PIN is never the package's to see.
 */
import View from "@lightstart/light";
import { applyTheme } from "@lightstart/light/theme";
import { lightThemeOf } from "@carlos/host";
import { html, nothing, svg } from "@lightstart/light/html";
import lock from "../controllers/lock.js";
import { SELAWIK, fontFace } from "@carlos/ui/look/face.js";
import { NEXT, PAUSE, PLAY, PREVIOUS, songAt, timeLeft } from "@carlos/ui/look/music.js";
import { dateText, t } from "../lib/words.js";
import { clockParts, linesBeside } from "../lib/look.js";

const MUSTACHE = "M128 114 C136 104 146 101 156 102 C170 104 182 116 195 127 C205 135 217 133 223 124 C229 114 228 99 217 93 C209 89 199 90 192 96 C199 84 214 79 228 83 C242 88 247 106 243 124 C239 146 224 161 200 168 C180 174 160 175 146 172 C138 170 132 165 128 158 Z M 128 114 C 120 104 110 101 100 102 C 86 104 74 116 61 127 C 51 135 39 133 33 124 C 27 114 28 99 39 93 C 47 89 57 90 64 96 C 57 84 42 79 28 83 C 14 88 9 106 13 124 C 17 146 32 161 56 168 C 76 174 96 175 110 172 C 118 170 124 165 128 158 Z";

/** @param {number} width */
const mark = (width) => html`<svg class="fd-mark" viewBox="6 76 244 102" width=${width} aria-hidden="true">${svg`<path d=${MUSTACHE}></path>`}</svg>`;

class LockFaceDesktop extends View {
  _shownOnce = false;
  /** @type {import("@carlos/host").Theme | null} */
  _applied = null;

  updated() {
    const theme = lock.theme.value;
    if (theme !== this._applied) {
      this._applied = theme;
      applyTheme(/** @type {import("@lightstart/light/theme").ThemeData} */ (lightThemeOf(theme)));
      document.documentElement.style.setProperty("--font-family-base", theme.font);
    }
    this._face(theme.font, theme.fontUrl);
    if (!this._shownOnce) {
      this._shownOnce = true;
      requestAnimationFrame(() => lock.shown());
    }
  }

  /**
   * @param {string} font
   * @param {string} fontUrl
   */
  _face(font, fontUrl) {
    let style = document.getElementById("mu-font");
    if (style === null) {
      style = document.createElement("style");
      style.id = "mu-font";
      document.head.append(style);
    }
    const rule = SELAWIK + "\n" + fontFace(font, fontUrl);
    if (style.textContent !== rule) style.textContent = rule;
  }

  /**
   * @param {import("@carlos/host").Music} music
   * @param {Date} now
   * @param {"en" | "pt"} language
   */
  music(music, now, language) {
    const at = songAt(music, now.getTime());
    const share = music.duration > 0 ? Math.min(100, (at / music.duration) * 100) : 0;
    return html`
      <div class="fd-music">
        <div class="fd-song">${music.title}${music.artist.length > 0 ? html` <small>· ${music.artist}</small>` : nothing}</div>
        ${music.duration > 0 ? html`<div class="fd-progress"><span class="line"><i style=${"width:" + share.toFixed(1) + "%"}></i></span><span>${timeLeft(at, music.duration)}</span></div>` : nothing}
        <div class="fd-controls">
          <button type="button" aria-label=${t(language, "previous")} @click=${() => void lock.control("previous")}>${PREVIOUS}</button>
          <button type="button" class="pp" aria-label=${music.playing ? t(language, "pause") : t(language, "play")} @click=${() => void lock.control("toggle")}>${music.playing ? PAUSE : PLAY}</button>
          <button type="button" aria-label=${t(language, "next")} @click=${() => void lock.control("next")}>${NEXT}</button>
        </div>
      </div>`;
  }

  render() {
    const now = lock.now.value;
    const language = lock.language.value;
    const [hours, minutes] = clockParts(now, language);
    const lines = linesBeside(lock.lines.value, lock.music.value !== null);
    const music = lock.music.value;
    return html`
      <div class="fd">
        <div class="fd-brand">${mark(28)}</div>
        <div class="fd-main">
          <div class="fd-time" aria-label=${hours + ":" + minutes}><span>${hours}</span><span class="fd-colon">:</span><span>${minutes}</span></div>
          <div class="fd-date">${dateText(now, language)}</div>
        </div>
        <div class="fd-aside">
          <dl class="fd-glance">
            ${lines.map((line) => html`<dt>${line.label}</dt><dd>${line.text}${line.detail.length > 0 ? html` <small>· ${line.detail}</small>` : nothing}</dd>`)}
          </dl>
          ${music === null ? nothing : this.music(music, now, language)}
        </div>
      </div>
    `;
  }
}

View.register("lock-face-desktop", LockFaceDesktop);
