/**
 * @file The keyboard's third row: shift (or the letters key on the symbols layer) before the bottom
 * letters and Backspace after them, each key marked down while a finger holds it.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

class KeyboardThird extends View.props({
  chars: T.string({ defaultValue: "" }),
  layer: T.string({ defaultValue: "letters" }),
  shift: T.string({ defaultValue: "off" }),
  upper: T.boolean({ defaultValue: false }),
  down: /** @type {import("@lightstart/light/types").TypeDefinition<string[]>} */ (T.array({ defaultValue: [] })),
}) {
  /** @param {string} base */
  _key(base) {
    const label = this.upper ? base.toUpperCase() : base;
    const key = "char:" + base;
    return html`<button type="button" tabindex="-1" class=${"key" + (this.down.includes(key) ? " down" : "")} data-key=${key} data-base=${base} data-char=${label}>${label}</button>`;
  }

  /**
   * @param {string} action
   * @param {import("@lightstart/light/html").TemplateValue} content
   * @param {string} className
   * @param {string} key
   * @param {string} [label]
   */
  _action(action, content, className, key, label = "") {
    return html`<button type="button" tabindex="-1" class=${"key " + className + (this.down.includes(key) ? " down" : "")} data-action=${action} data-key=${key} data-repeat=${action === "backspace" ? "true" : "false"} aria-label=${label === "" ? null : label}>${content}</button>`;
  }

  render() {
    const shift = this.shift;
    const shiftClass = "wide mod shift" + (shift === "once" ? " on" : shift === "lock" ? " on lock" : "");
    const lead = this.layer === "letters"
      ? this._action("shift", html`<lc-icon name="os-shift"></lc-icon>`, shiftClass, "action:shift", t("keyboard.shift"))
      : this._action("layer", "abc", "wide mod", "action:layer");
    return html`<div class="row">
      ${lead}${[...this.chars].map((base) => this._key(base))}${this._action("backspace", html`<lc-icon name="os-backspace"></lc-icon>`, "wide mod", "action:backspace", t("keyboard.backspace"))}
    </div>`;
  }
}

View.register("carlos-keyboard-third", KeyboardThird);
