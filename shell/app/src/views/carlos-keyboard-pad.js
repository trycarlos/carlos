/**
 * @file The keyboard's number pad, for a field that asks for a number or a phone number
 * (lib/keyboard.js, layerFor): 1 to 9 in three rows, then the letters key, the key beside 0 (a
 * decimal point, or + for a phone number), 0, Backspace and Enter. Its keys carry the same data as
 * the letters', so the board's presses read them the same way.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { PAD } from "../lib/keyboard.js";

class KeyboardPad extends View.props({
  extra: T.string({ defaultValue: "." }),
  enter: T.string({ defaultValue: "enter" }),
  down: /** @type {import("@lightstart/light/types").TypeDefinition<string[]>} */ (T.array({ defaultValue: [] })),
}) {
  /** @param {string} base */
  _key(base) {
    const key = "char:" + base;
    return html`<button type="button" tabindex="-1" class=${"key pad" + (this.down.includes(key) ? " down" : "")} data-key=${key} data-base=${base} data-char=${base}>${base}</button>`;
  }

  /**
   * @param {string} action
   * @param {import("@lightstart/light/html").TemplateValue} content
   * @param {string} className
   * @param {string} [label]
   */
  _action(action, content, className, label = "") {
    const key = "action:" + action;
    return html`<button type="button" tabindex="-1" class=${"key pad " + className + (this.down.includes(key) ? " down" : "")} data-action=${action} data-key=${key} data-repeat=${action === "backspace" ? "true" : "false"} aria-label=${label === "" ? null : label}>${content}</button>`;
  }

  render() {
    return html`
      ${PAD.map((row) => html`<div class="row">${[...row].map((base) => this._key(base))}</div>`)}
      <div class="row">
        ${this._action("layer", "abc", "mod")}
        ${this.extra.length > 0 ? this._key(this.extra) : html`<span class="key pad blank" aria-hidden="true"></span>`}
        ${this._key("0")}
        ${this._action("backspace", html`<lc-icon name="os-backspace"></lc-icon>`, "mod", t("keyboard.backspace"))}
        <carlos-keyboard-enter .enter=${this.enter} .down=${this.down}></carlos-keyboard-enter>
      </div>
    `;
  }
}

View.register("carlos-keyboard-pad", KeyboardPad);
