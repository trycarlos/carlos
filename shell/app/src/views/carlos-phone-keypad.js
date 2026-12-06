/** @file Phone's keypad: the number, the people it matches, the dial pad and Call and Backspace. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { digitsOf, formatDial, matchText } from "../lib/phone.js";

/** @import { Contact } from "../../../contract.ts" */

/** @typedef {{ type: "key", key: string } | { type: "call", number: string } | { type: "backspace" }} KeypadEvent */

const DIAL_KEYS = [
  ["1", ""],
  ["2", "ABC"],
  ["3", "DEF"],
  ["4", "GHI"],
  ["5", "JKL"],
  ["6", "MNO"],
  ["7", "PQRS"],
  ["8", "TUV"],
  ["9", "WXYZ"],
  ["*", ""],
  ["0", "+"],
  ["#", ""],
];

class PhoneKeypad extends View.props({
  text: T.string({ defaultValue: "" }),
  contacts: /** @type {import("@lightstart/light/types").TypeDefinition<Contact[]>} */ (T.array({ defaultValue: [] })),
}) {
  /** @type {ReturnType<typeof setTimeout> | null} */
  _holdTimer = null;
  _held = false;

  holdStart() {
    this.holdCancel();
    this._held = false;
    this._holdTimer = setTimeout(() => {
      this._held = true;
      this.$emit("carlos-phone-keypad", { type: "key", key: "+" });
    }, 500);
  }

  holdCancel() {
    if (this._holdTimer !== null) {
      clearTimeout(this._holdTimer);
      this._holdTimer = null;
    }
  }

  disconnected() {
    this.holdCancel();
    return null;
  }

  render() {
    const text = this.text;
    return html`
      <div class="phone-dialnum">${formatDial(text)}</div>
      <div class="phone-dialmatch">${matchText(this.contacts, text)}</div>
      <div class="phone-spacer"></div>
      <div class="phone-dialpad">
        ${DIAL_KEYS.map(([digit, letters]) => key(digit, html`
          <button class="phone-key" type="button" aria-label=${digit} data-key=${digit}
            @pointerdown=${() => digit === "0" ? this.holdStart() : undefined}
            @pointerup=${() => digit === "0" ? this.holdCancel() : undefined}
            @pointerleave=${() => digit === "0" ? this.holdCancel() : undefined}
            @click=${() => {
              if (digit === "0" && this._held) {
                this._held = false;
                return;
              }
              this.$emit("carlos-phone-keypad", { type: "key", key: digit });
            }}>
            <span>${digit}</span><small>${letters.length > 0 ? letters : "\u00a0"}</small>
          </button>
        `))}
      </div>
      <div class="phone-dialgo">
        <button class="phone-callbtn" type="button" aria-label=${t("phone.keypad.call")} @click=${() => {
          if (digitsOf(text).length > 0) this.$emit("carlos-phone-keypad", { type: "call", number: text });
        }}><lc-icon name="os-phone"></lc-icon></button>
        <button class="phone-back" type="button" aria-label=${t("phone.keypad.backspace")} @click=${() => this.$emit("carlos-phone-keypad", { type: "backspace" })}><lc-icon name="os-left"></lc-icon></button>
      </div>
    `;
  }
}

View.register("carlos-phone-keypad", PhoneKeypad);
