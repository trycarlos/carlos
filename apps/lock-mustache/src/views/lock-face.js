/**
 * @file The Mustache lock's face (the LockMustache boards): the date, the clock stacked, what waits,
 * and the mustache to slide along the foot into the lock. The finger leads; the lock pulls the
 * mustache in over the last stretch; let go before it and a spring brings it home. A tap on the
 * mustache or Enter does what the slide does, and to a screen reader the foot is one button. Its
 * first entry starts on the boot splash's picture (the mustache centred) and waits until carlOS
 * shows the lock before the mustache glides to the foot.
 */
import View from "@lightstart/light";
import { applyTheme } from "@lightstart/light/theme";
import { lightThemeOf } from "@carlos/host";
import { html, nothing, svg } from "@lightstart/light/html";
import lock from "../controllers/lock.js";
import { SELAWIK, fontFace } from "@carlos/ui/look/face.js";
import { NEXT, PAUSE, PLAY, PREVIOUS, songAt, timeLeft } from "@carlos/ui/look/music.js";
import { dateText, t } from "../lib/words.js";
import { MARK_WIDTH, clockParts, linesBeside, progressOf, pulled, tiltOf } from "../lib/look.js";

const MUSTACHE = "M128 114 C136 104 146 101 156 102 C170 104 182 116 195 127 C205 135 217 133 223 124 C229 114 228 99 217 93 C209 89 199 90 192 96 C199 84 214 79 228 83 C242 88 247 106 243 124 C239 146 224 161 200 168 C180 174 160 175 146 172 C138 170 132 165 128 158 Z M 128 114 C 120 104 110 101 100 102 C 86 104 74 116 61 127 C 51 135 39 133 33 124 C 27 114 28 99 39 93 C 47 89 57 90 64 96 C 57 84 42 79 28 83 C 14 88 9 106 13 124 C 17 146 32 161 56 168 C 76 174 96 175 110 172 C 118 170 124 165 128 158 Z";

/** @param {number} width */
const mark = (width) => html`<svg class="mu-mark" viewBox="6 76 244 102" width=${width} aria-hidden="true">${svg`<path d=${MUSTACHE}></path>`}</svg>`;

const LOCK = html`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg`<rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path>`}</svg>`;

const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * An element's box once it has one: the lock may be drawn while carlOS still hides it (the screen
 * off), when every box is empty and a glide measured then would scale from nothing. Null after a
 * second without one.
 * @param {Element | null} element
 * @returns {Promise<DOMRect | null>}
 */
const laidOut = async (element) => {
  if (element === null) return null;
  for (let frame = 0; frame < 60; frame += 1) {
    const box = element.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) return box;
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  return null;
};

/** Whether the lock is on a machine with a mouse, where a click or a key unlocks. @returns {boolean} */
const desktop = () => typeof matchMedia === "function" && matchMedia("(pointer: fine) and (hover: hover)").matches;

class LockFace extends View {
  /** @type {{ id: number, x: number, dx: number } | null} */
  _drag = null;
  _shownOnce = false;
  /** @type {import("@carlos/host").Theme | null} */
  _applied = null;
  _wakes = -1;

  connected() {
    this.addEventListener("pointerdown", (event) => this._down(/** @type {PointerEvent} */ (event)));
    this.addEventListener("pointermove", (event) => this._move(/** @type {PointerEvent} */ (event)));
    this.addEventListener("pointerup", (event) => this._up(/** @type {PointerEvent} */ (event)));
    this.addEventListener("pointercancel", (event) => this._up(/** @type {PointerEvent} */ (event)));
    this.addEventListener("click", (event) => this._click(/** @type {MouseEvent} */ (event)));
    document.addEventListener("keydown", this._anyKey);
    return null;
  }

  updated() {
    const theme = lock.theme.value;
    if (theme !== this._applied) {
      this._applied = theme;
      applyTheme(lightThemeOf(theme));
      document.documentElement.style.setProperty("--font-family-base", theme.font);
    }
    this._face(theme.font, theme.fontUrl);
    if (!this._shownOnce) {
      this._shownOnce = true;
      requestAnimationFrame(() => lock.shown());
    }
    if (lock.wakes.value !== this._wakes) {
      this._wakes = lock.wakes.value;
      void this._enter();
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

  /** @returns {{ slide: HTMLElement, handle: HTMLElement, lockGlyph: HTMLElement, face: HTMLElement, travel: number } | null} */
  _parts() {
    const slide = this.querySelector(".mu-slide");
    const handle = this.querySelector(".mu-handle");
    const lockGlyph = this.querySelector(".mu-lock");
    const face = this.querySelector(".mu-face");
    if (!(slide instanceof HTMLElement) || !(handle instanceof HTMLElement) || !(lockGlyph instanceof HTMLElement) || !(face instanceof HTMLElement)) return null;
    const travel = slide.clientWidth - handle.clientWidth;
    return { slide, handle, lockGlyph, face, travel };
  }

  async _enter() {
    const parts = this._parts();
    const boot = this.querySelector(".mu-boot");
    if (parts === null || !(boot instanceof HTMLElement)) {
      lock.entered();
      return;
    }
    if (reduced()) {
      boot.hidden = true;
      lock.entered();
      return;
    }
    await lock.revealed;
    boot.hidden = false;
    const from = await laidOut(boot.querySelector(".mu-mark"));
    const to = await laidOut(parts.handle.querySelector(".mu-mark"));
    const lines = [...this.querySelectorAll(".mu-date, .mu-clock, .mu-glance dt, .mu-glance dd, .mu-hint, .mu-lock")];
    const rise = () => lines.forEach((line, index) => {
      if (!(line instanceof HTMLElement)) return;
      line.style.opacity = "";
      line.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out", delay: 40 + index * 20, fill: "backwards" });
    });
    if (from !== null && to !== null) {
      const scale = to.width / from.width;
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      parts.handle.style.visibility = "hidden";
      for (const line of lines) if (line instanceof HTMLElement) line.style.opacity = "0";
      await new Promise((resolve) => setTimeout(resolve, 80));
      const glide = boot.animate(
        [
          { transform: "translate(0, 0) scale(1)" },
          { transform: "translate(" + String(dx) + "px, " + String(dy) + "px) scale(" + String(scale) + ")" },
        ],
        { duration: 360, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" },
      );
      rise();
      await glide.finished.catch(() => null);
    } else rise();
    parts.handle.style.visibility = "";
    boot.hidden = true;
    boot.getAnimations().forEach((animation) => animation.cancel());
    lock.entered();
  }

  /** @param {PointerEvent} event */
  _down(event) {
    if (lock.phase.value !== "face" || this._drag !== null) return;
    const target = event.target;
    if (!(target instanceof Element) || target.closest(".mu-handle") === null) return;
    this._drag = { id: event.pointerId, x: event.clientX, dx: 0 };
    this.setPointerCapture(event.pointerId);
    this.querySelector(".mu-slide")?.classList.add("sliding");
    this._place(0, false);
  }

  /** @param {PointerEvent} event */
  _move(event) {
    const drag = this._drag;
    if (drag === null || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    drag.dx = dx;
    this._place(dx, false);
  }

  /** @param {PointerEvent} event */
  _up(event) {
    const drag = this._drag;
    if (drag === null || event.pointerId !== drag.id) return;
    this._drag = null;
    const parts = this._parts();
    if (parts === null) return;
    if (event.type === "pointerup" && pulled(drag.dx, parts.travel)) {
      this._place(parts.travel, false);
      void this._unlock();
      return;
    }
    this._home();
  }

  /**
   * Put the mustache at dx along the track, the face dimming as it goes.
   * @param {number} dx
   * @param {boolean} settle
   */
  _place(dx, settle) {
    const parts = this._parts();
    if (parts === null) return;
    const near = pulled(dx, parts.travel);
    const x = near ? parts.travel : Math.min(parts.travel, Math.max(0, dx));
    const progress = progressOf(x, parts.travel);
    parts.handle.style.transition = settle ? "transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1)" : near ? "transform 120ms ease-out" : "none";
    parts.handle.style.transform = "translateX(" + String(x) + "px) rotate(" + String(reduced() ? 0 : tiltOf(x)) + "deg)";
    parts.lockGlyph.classList.toggle("ready", near);
    parts.face.style.opacity = String(1 - 0.4 * progress);
  }

  _home() {
    this.querySelector(".mu-slide")?.classList.remove("sliding");
    this._place(0, !reduced());
    const parts = this._parts();
    if (parts !== null) parts.face.style.opacity = "";
  }

  async _unlock() {
    const parts = this._parts();
    if (parts !== null) parts.lockGlyph.classList.add("docked");
    const answer = await lock.unlock();
    if (answer === "open") this._leave();
    else this._home();
  }

  /** Done: carlOS dissolves the lock over the home from here, so the face moves nothing away. @returns {void} */
  _leave() {
    lock.opened();
  }

  disconnected() {
    document.removeEventListener("keydown", this._anyKey);
  }

  /**
   * With a mouse and a keyboard (a desktop) a key or a click on the face unlocks, as a slide does
   * on a phone; the music's controls and the slide keep their own.
   * @param {KeyboardEvent} event
   */
  _anyKey = (event) => {
    if (!desktop() || event.defaultPrevented || ["Shift", "Control", "Alt", "Meta", "Tab", "Escape"].includes(event.key)) return;
    if (event.target instanceof Element && event.target.closest(".mu-slide, .mu-controls") !== null) return;
    event.preventDefault();
    this._tap();
  };

  /** @param {MouseEvent} event */
  _click(event) {
    if (!desktop() || event.detail === 0) return;
    if (event.target instanceof Element && event.target.closest(".mu-slide, .mu-controls") !== null) return;
    this._tap();
  }

  /** @param {KeyboardEvent} event */
  _key(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    this._tap();
  }

  _tap() {
    if (lock.phase.value !== "face") return;
    const parts = this._parts();
    if (parts === null) return;
    this.querySelector(".mu-slide")?.classList.add("sliding");
    this._place(parts.travel, !reduced());
    void this._unlock();
  }

  /**
   * The music block (LockMustacheMusic): the song, how far it is with the time left, and the controls,
   * which act without unlocking.
   * @param {import("@carlos/host").Music} music
   * @param {Date} now
   * @param {"en" | "pt"} language
   */
  music(music, now, language) {
    const at = songAt(music, now.getTime());
    const share = music.duration > 0 ? Math.min(100, (at / music.duration) * 100) : 0;
    const stop = (/** @type {Event} */ event) => event.stopPropagation();
    return html`
      <dt>${music.playing ? t(language, "playing") : t(language, "paused")}</dt>
      <dd class="mu-music">
        <div class="mu-song">${music.title}${music.artist.length > 0 ? html` <small>· ${music.artist}</small>` : nothing}</div>
        ${music.duration > 0 ? html`<div class="mu-progress"><span class="line"><i style=${"width:" + share.toFixed(1) + "%"}></i></span><span>${timeLeft(at, music.duration)}</span></div>` : nothing}
        <div class="mu-controls" @pointerdown=${stop}>
          <button type="button" aria-label=${t(language, "previous")} @click=${() => void lock.control("previous")}>${PREVIOUS}</button>
          <button type="button" class="pp" aria-label=${music.playing ? t(language, "pause") : t(language, "play")} @click=${() => void lock.control("toggle")}>${music.playing ? PAUSE : PLAY}</button>
          <button type="button" aria-label=${t(language, "next")} @click=${() => void lock.control("next")}>${NEXT}</button>
        </div>
      </dd>`;
  }

  render() {
    const now = lock.now.value;
    const language = lock.language.value;
    const [hours, minutes] = clockParts(now, language);
    const phase = lock.phase.value;
    const lines = lock.lines.value;
    const music = lock.music.value;
    return html`
      <div class=${"mu " + phase}>
        <div class="mu-face">
          <div class="mu-date">${dateText(now, language)}</div>
          <div class="mu-clock" aria-label=${hours + ":" + minutes}><span>${hours}</span><span>${minutes}</span></div>
          <dl class="mu-glance">
            ${linesBeside(lines, music !== null).map((line) => html`<dt>${line.label}</dt><dd>${line.text}${line.detail.length > 0 ? html` <small>· ${line.detail}</small>` : nothing}</dd>`)}
            ${music === null ? nothing : this.music(music, now, language)}
          </dl>
        </div>
        <div class="mu-slide" role="button" tabindex="0" aria-label=${t(language, "unlock")} ?hidden=${phase === "pin"}
          @keydown=${(/** @type {KeyboardEvent} */ event) => this._key(event)}>
          <span class="mu-handle" @click=${(/** @type {MouseEvent} */ event) => { if (event.detail === 0) this._tap(); }}>${mark(MARK_WIDTH)}</span>
          <span class="mu-hint">${t(language, desktop() ? "press" : "slide")}</span>
          <span class="mu-lock" @click=${() => this._tap()}>${LOCK}</span>
        </div>
        <div class="mu-boot" hidden>${mark(MARK_WIDTH)}</div>
      </div>
    `;
  }
}

View.register("lock-face", LockFace);
