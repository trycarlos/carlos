/**
 * @file The lock screen's host: it covers the screen while the shell is locked, paints the look's
 * theme, and shows the chosen lock package in the lock component's frame (carlos-component-frame,
 * which runs its health check) or the shell's own fallback when there is none or it failed. The
 * PIN keypad and the fallback are views of their own, drawn above it.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { attachBackdrop } from "../attach/backdrop.js";
import lock from "../controllers/lock.js";
import lockLook from "../controllers/lock-look.js";
import systemLook from "../controllers/look.js";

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

  /** @param {App | null} look @param {string} ground */
  _content(look, ground) {
    if (this._phase === "fallback" || look === null) {
      if (!lock.fellBack.value) queueMicrotask(() => (lock.fellBack.value = true));
      return html`<carlos-lock-fallback></carlos-lock-fallback>`;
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
      ${lock.pinShown.value ? html`<carlos-lock-pin mark=${this._markOf(look)}></carlos-lock-pin>` : nothing}
    `;
  }
}

View.register("carlos-lock", LockView);
