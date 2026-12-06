import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import clock from "../controllers/clock.js";
import lock from "../controllers/lock.js";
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
  render() {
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
