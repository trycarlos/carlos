/**
 * @file The lock screen's host: it covers the screen while the shell is locked, paints the look's
 * theme, and shows the chosen lock package in the lock component's frame (carlos-component-frame,
 * which runs its health check). There is one lock, the person's: when it fails (no origin to serve
 * it from, or nothing drawn ten seconds after the screen came on), or it is made only for phones and
 * this is a desktop (its record's `layouts`), no other lock face stands in; the theme's ground stays,
 * and a tap, a click or a key goes to the PIN (or opens, without one), the journal saying why. The
 * PIN keypad is a view of its own, drawn above it.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { attachBackdrop } from "../attach/backdrop.js";
import lock from "../controllers/lock.js";
import lockLook from "../controllers/lock-look.js";
import systemLook from "../controllers/look.js";
import { t } from "@lightstart/i18n";
import system from "../controllers/system.js";

/** @import { App } from "../../../contract.ts" */
/** @import { ComponentFrameEvent } from "./carlos-component-frame.js" */

class LockView extends View {
  /** @type {"frame" | "fallback"} */
  _phase = "frame";
  /** @type {string} */
  _lookId = "";
  /** Where the package is served from, for its mark (its origin, or its folder in a tab). */
  _base = "";

  connected() {
    this.id = "lock";
    this.classList.add("lockscreen");
    this.$own(attachBackdrop(this));
    this.hidden = !lock.locked.value;
    document.addEventListener("keydown", this._key);
    this.$own(() => document.removeEventListener("keydown", this._key));
    return null;
  }

  updated() {
    this.hidden = !lock.locked.value;
    if (!lock.locked.value) {
      this._reset();
      return;
    }
    const look = lockLook.look.value;
    const id = look === null ? "" : look.id;
    if (id !== this._lookId) {
      this._lookId = id;
      this._base = "";
      this._phase = "frame";
      void this.$requestUpdate();
    }
  }

  _reset() {
    this._lookId = "";
    this._base = "";
    this._phase = "frame";
  }

  /** @param {ComponentFrameEvent} detail */
  _onFrame(detail) {
    if (detail.type === "placed") this._base = detail.base;
    else if (this._phase !== "fallback") this._phase = "fallback";
    void this.$requestUpdate();
  }

  /**
   * The package's mark beside the keypad, from where the package is served.
   * @param {App | null} look
   * @returns {string}
   */
  _markOf(look) {
    if (look === null || look.lock === null || look.lock.mark.length === 0 || this._phase !== "frame") return "";
    const base = this._base;
    if (base.length === 0) return "";
    const prefix = base.endsWith("/") ? base : base + "/";
    return prefix + look.lock.mark.replace(/^\/+/, "");
  }

  /** @returns {Promise<void>} */
  async _go() {
    if (lock.pinShown.value) return;
    if ((await lock.go()) === "open") lock.opened();
  }

  /** @param {KeyboardEvent} event */
  _key = (event) => {
    if (!lock.locked.value || lock.pinShown.value || system.mode.value === "desktop" || this.querySelector(".lock-failed") === null) return;
    if (["Shift", "Control", "Alt", "Meta", "Tab"].includes(event.key)) return;
    event.preventDefault();
    void this._go();
  };

  /** @param {App | null} look @param {string} ground */
  _content(look, ground) {
    const unfit = look !== null && system.mode.value === "desktop" && !look.layouts.includes("desktop");
    if (this._phase === "fallback" || look === null || unfit) {
      if (!lock.fellBack.value) queueMicrotask(() => (lock.fellBack.value = true));
      return html`<button type="button" class="lock-failed" aria-label=${t("lock.fallback.unlock")} @click=${() => void this._go()}></button>`;
    }
    return html`<carlos-component-frame component="lock" .record=${look} .shown=${lock.packageShown.value} ground=${ground}
      @carlos-component-frame=${(/** @type {CustomEvent<ComponentFrameEvent>} */ event) => this._onFrame(event.detail)}></carlos-component-frame>`;
  }

  render() {
    this.classList.toggle("leaving", lock.leaving.value);
    if (!lock.locked.value) return nothing;
    const look = lockLook.look.value;
    const theme = systemLook.packageTheme.value;
    this.style.setProperty("--carlos-lock-ground", theme.ground);
    this.style.setProperty("--carlos-lock-ink", theme.ink);
    this.style.setProperty("--carlos-lock-ink-dim", theme.inkDim);
    this.style.setProperty("--carlos-lock-accent", theme.accent);
    this.style.setProperty("--carlos-lock-font", theme.font);
    return html`
      ${this._content(look, theme.ground)}
      ${lock.pinShown.value || system.mode.value === "desktop" ? html`<carlos-lock-pin mark=${this._markOf(look)}></carlos-lock-pin>` : nothing}
    `;
  }
}

View.register("carlos-lock", LockView);
