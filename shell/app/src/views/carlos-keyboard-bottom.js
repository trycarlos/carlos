/**
 * @file The keyboard's bottom row: the layer key, the side key (a comma, or @ for an email address
 * and / for a web address; on the symbols, the key to the emoji), space, period and Enter (labelled
 * as the field asks), each marked down while a finger holds it.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

class KeyboardBottom extends View.props({
  layer: T.string({ defaultValue: "letters" }),
  upper: T.boolean({ defaultValue: false }),
  enter: T.string({ defaultValue: "enter" }),
  side: T.string({ defaultValue: "," }),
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
    return html`<div class="row">
      ${this._action("layer", this.layer === "letters" ? "&123" : "abc", "wide mod", "action:layer")}
      ${this.layer === "symbols" ? this._action("emoji", "☺", "mod emoji-key", "action:emoji", t("keyboard.emoji")) : this._key(this.side)}
      ${this._action("space", t("keyboard.space"), "space", "action:space")}
      ${this._key(".")}
      <carlos-keyboard-enter .enter=${this.enter} .down=${this.down}></carlos-keyboard-enter>
    </div>`;
  }
}

View.register("carlos-keyboard-bottom", KeyboardBottom);
