/**
 * @file The keyboard's emoji (lib/keyboard.js, EMOJI): four rows of the faces, hands and hearts
 * people send most, then the letters key, space, Backspace and Enter. Its keys carry the same data
 * as the letters', so the board's presses read them the same way.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { EMOJI } from "../lib/keyboard.js";

class KeyboardEmoji extends View.props({
  enter: T.string({ defaultValue: "enter" }),
  down: /** @type {import("@lightstart/light/types").TypeDefinition<string[]>} */ (T.array({ defaultValue: [] })),
}) {
  /** @param {string} glyph */
  _key(glyph) {
    const key = "char:" + glyph;
    return html`<button type="button" tabindex="-1" class=${"key emoji" + (this.down.includes(key) ? " down" : "")} data-key=${key} data-base=${glyph} data-char=${glyph}>${glyph}</button>`;
  }

  /**
   * @param {string} action
   * @param {import("@lightstart/light/html").TemplateValue} content
   * @param {string} className
   * @param {string} [label]
   */
  _action(action, content, className, label = "") {
    const key = "action:" + action;
    return html`<button type="button" tabindex="-1" class=${"key " + className + (this.down.includes(key) ? " down" : "")} data-action=${action} data-key=${key} data-repeat=${action === "backspace" ? "true" : "false"} aria-label=${label === "" ? null : label}>${content}</button>`;
  }

  render() {
    return html`
      ${EMOJI.map((row) => html`<div class="row">${row.map((glyph) => this._key(glyph))}</div>`)}
      <div class="row">
        ${this._action("layer", "abc", "wide mod")}
        ${this._action("space", t("keyboard.space"), "space")}
        ${this._action("backspace", html`<lc-icon name="os-backspace"></lc-icon>`, "wide mod", t("keyboard.backspace"))}
        <carlos-keyboard-enter .enter=${this.enter} .down=${this.down}></carlos-keyboard-enter>
      </div>
    `;
  }
}

View.register("carlos-keyboard-emoji", KeyboardEmoji);
