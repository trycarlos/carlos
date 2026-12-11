/** @file Phone's keypad: the number, the people it matches, the dial pad, Call and Backspace. */
import View from "@lightstart/light";
import { html, key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import phone from "../controllers/phone.js";
import { digitsOf, formatDial, formatNumber, initialOf, avatarColour } from "../lib/phone.js";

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

class PhoneKeypad extends View {
  static $trackRender = true;

  /** @type {ReturnType<typeof setTimeout> | null} */
  _holdTimer = null;
  _held = false;

  disconnected() {
    this._holdCancel();
    return null;
  }

  _holdStart() {
    this._holdCancel();
    this._held = false;
    this._holdTimer = setTimeout(() => {
      this._held = true;
      phone.addKey("+");
    }, 500);
  }

  _holdCancel() {
    if (this._holdTimer !== null) {
      clearTimeout(this._holdTimer);
      this._holdTimer = null;
    }
  }

  render() {
    const text = phone.keypadText.value;
    const matches = phone.matches.value.slice(0, 8);
    return html`<div class="phone-keypad">
      <div class="phone-dialnum">${formatDial(text)}</div>
      ${matches.length === 0 ? "" : html`<div class="phone-matches">
        <div class="phone-section">${t("phone.keypad.matches")}</div>
        ${matches.map((match) => key(match.person.id, html`<div class="phone-person" role="button" tabindex="0"
          @click=${() => void phone.place(match.number)}
          @keydown=${(/** @type {KeyboardEvent} */ event) => {
            if (event.key === "Enter" && !event.repeat) void phone.place(match.number);
          }}>
          <span class="phone-avatar" style=${"background:" + avatarColour(match.person.name)}>${initialOf(match.person.name)}</span>
          <div class="phone-grow">
            <div class="phone-person-name static">${match.person.name}</div>
            <div class="phone-person-number">${match.kind} · ${formatNumber(match.number)}</div>
          </div>
          <span class="phone-dial"><lc-icon name="phone"></lc-icon></span>
        </div>`))}
      </div>`}
      <div class="phone-spacer"></div>
      <div class="phone-dialpad">
        ${DIAL_KEYS.map(([digit, letters]) => key(digit, html`<button class="phone-key" type="button" aria-label=${digit} data-key=${digit}
          @pointerdown=${() => {
            if (digit === "0") this._holdStart();
          }}
          @pointerup=${() => {
            if (digit === "0") this._holdCancel();
          }}
          @pointerleave=${() => {
            if (digit === "0") this._holdCancel();
          }}
          @click=${() => {
            if (digit === "0" && this._held) {
              this._held = false;
              return;
            }
            phone.addKey(digit);
          }}>
          <span>${digit}</span><small>${letters.length > 0 ? letters : "\u00a0"}</small>
        </button>`))}
      </div>
      <div class="phone-dialgo">
        <button class="phone-callbtn" type="button" aria-label=${t("phone.keypad.call")} ?disabled=${digitsOf(text).length === 0}
          @click=${() => void phone.place(text)}><lc-icon name="phone"></lc-icon></button>
        <button class="phone-back" type="button" aria-label=${t("phone.keypad.backspace")} @click=${() => phone.backspace()}><lc-icon name="delete"></lc-icon></button>
      </div>
    </div>`;
  }
}

View.register("phone-keypad", PhoneKeypad);
