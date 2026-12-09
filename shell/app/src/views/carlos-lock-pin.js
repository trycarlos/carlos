/**
 * @file The PIN page over the lock: the package's mark, the time, a square per digit typed and the
 * keypad; with a keyboard the digits, Backspace, Enter and Escape work as the keys do, the page
 * taking the focus from the lock's frame when it shows. A desktop signs in on the lock itself, one
 * screen with the package's face, below its hour: the person's picture or initial, their name, then
 * the PIN's field with its arrow, or the arrow alone when there is no PIN; its keypad only for a
 * touch screen without a keyboard. A click on the face (its music) takes the focus into its frame;
 * the sign-in takes it back, so typing always goes to the PIN.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import clock from "../controllers/clock.js";
import lock from "../controllers/lock.js";
import person from "../controllers/person.js";
import system from "../controllers/system.js";
import { clockText } from "../lib/time.js";

/**
 * @param {string} digit
 * @param {boolean} disabled
 */
const pinKey = (digit, disabled) => html`
  <button type="button" class="lock-pin-key" data-digit=${digit} ?disabled=${disabled}
    @pointerdown=${(/** @type {PointerEvent} */ event) => { event.preventDefault(); lock.pressDigit(digit); }}
    @click=${(/** @type {MouseEvent} */ event) => { if (event.detail === 0) lock.pressDigit(digit); }}>${digit}</button>`;

class LockPin extends View.props({ mark: T.string({ defaultValue: "" }) }) {
  connected() {
    this.tabIndex = -1;
    this.addEventListener("keydown", (event) => this._key(/** @type {KeyboardEvent} */ (event)));
    this.addEventListener("focusout", this._refocus);
  }

  updated() {
    if ((lock.pinShown.value || this._signing()) && !this.contains(document.activeElement)) this.focus({ preventScroll: true });
  }

  /** @returns {boolean} */
  _signing() {
    return lock.locked.value && system.mode.value === "desktop";
  }

  /** @returns {void} */
  _refocus = () => {
    setTimeout(() => {
      if (!this._signing() || !this.isConnected) return;
      const active = document.activeElement;
      if (active === null || active === document.body || active.closest("carlos-lock") !== null && !this.contains(active)) this.focus({ preventScroll: true });
    }, 0);
  };

  /** @param {KeyboardEvent} event */
  _key(event) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (/^[0-9]$/.test(event.key)) lock.pressDigit(event.key);
    else if (event.key === "Backspace") lock.backspace();
    else if (event.key === "Enter") lock.signIn();
    else if (event.key === "Escape") lock.cancelPin();
    else return;
    event.preventDefault();
  }

  /** @returns {import("@lightstart/light/html").TemplateResult} */
  _desktop() {
    const name = person.name.value.length > 0 ? person.name.value : t("lock.signIn.you");
    const picture = person.picture.value;
    const digits = lock.pinDigits.value;
    const disabled = lock.pinBusy.value || lock.pinWaiting.value;
    const input = system.input.value;
    return html`
      <div class="lock-signin">
        <div class="lock-signin-face" style=${picture === null ? "" : "background-image:url(\"" + picture + "\")"}>${picture === null ? name.slice(0, 1).toUpperCase() : nothing}</div>
        <div class="lock-signin-name">${name}</div>
        ${lock.pinNeeded.value ? html`
          <div class=${"lock-signin-field" + (lock.pinWrong.value ? " wrong" : "")} role="textbox" aria-label=${t("lock.signIn.field")}>
            <span class="lock-signin-dots">${digits.length === 0 ? html`<span class="lock-signin-hint">${t("lock.signIn.field")}</span>` : [...digits].map(() => html`<span class="lock-pin-dot"></span>`)}</span>
            <button type="button" class="lock-signin-go" aria-label=${t("lock.signIn.button")} ?disabled=${disabled || digits.length === 0} @click=${() => lock.signIn()}><lc-icon name="arrow-right"></lc-icon></button>
          </div>
          ${input.touch && !input.keyboard ? this._pad(disabled) : nothing}`
          : html`<button type="button" class="lock-signin-go alone" aria-label=${t("lock.signIn.button")} @click=${() => lock.signIn()}><lc-icon name="arrow-right"></lc-icon></button>`}
        <div class="lock-pin-error">${lock.pinError.value}</div>
      </div>
    `;
  }

  /** @param {boolean} disabled */
  _pad(disabled) {
    return html`<div class=${"lock-pin-pad" + (lock.pinWaiting.value ? " waiting" : "")}>
      ${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => pinKey(digit, disabled))}
      <span class="lock-pin-key blank"></span>
      ${pinKey("0", disabled)}
      <button type="button" class="lock-pin-key lock-pin-backspace" aria-label=${t("lock.pin.backspace")} ?disabled=${disabled}
        @pointerdown=${(/** @type {PointerEvent} */ event) => { event.preventDefault(); lock.backspace(); }}
        @click=${(/** @type {MouseEvent} */ event) => { if (event.detail === 0) lock.backspace(); }}><lc-icon name="os-backspace"></lc-icon></button>
    </div>`;
  }

  render() {
    if (system.mode.value === "desktop") return lock.locked.value ? this._desktop() : nothing;
    if (!lock.pinShown.value) return nothing;
    const now = clock.now.value;
    const digits = lock.pinDigits.value;
    const disabled = lock.pinBusy.value || lock.pinWaiting.value;
    const mark = this.mark;
    return html`
      <div class="lock-pin">
        ${mark.length === 0 ? nothing : html`<img class=${"lock-pin-mark" + (lock.pinWrong.value ? " wrong" : "")} src=${mark} alt="">`}
        <div class="lock-pin-time">${clockText(now)}</div>
        <div class="lock-pin-eyebrow">${t("lock.pin.enter")}</div>
        <div class=${"lock-pin-dots" + (lock.pinWrong.value ? " wrong" : "")}>${[...digits].map(() => html`<span class="lock-pin-dot"></span>`)}</div>
        <div class=${"lock-pin-pad" + (lock.pinWaiting.value ? " waiting" : "")}>
          ${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => pinKey(digit, disabled))}
          <span class="lock-pin-key blank"></span>
          ${pinKey("0", disabled)}
          <button type="button" class="lock-pin-key lock-pin-backspace" aria-label=${t("lock.pin.backspace")} ?disabled=${disabled}
            @pointerdown=${(/** @type {PointerEvent} */ event) => { event.preventDefault(); lock.backspace(); }}
            @click=${(/** @type {MouseEvent} */ event) => { if (event.detail === 0) lock.backspace(); }}><lc-icon name="os-backspace"></lc-icon></button>
        </div>
        <div class="lock-pin-error">${lock.pinError.value}</div>
        <button type="button" class="lock-pin-cancel" @click=${() => lock.cancelPin()}>${t("lock.pin.cancel")}</button>
      </div>
    `;
  }
}

View.register("carlos-lock-pin", LockPin);
