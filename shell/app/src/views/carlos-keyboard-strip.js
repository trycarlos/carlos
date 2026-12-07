/**
 * @file The keyboard's suggestion strip: the words it offers above the keys, the likeliest in the
 * middle and a step brighter; a tap on one is the board's press to read and type. In a login field
 * it offers the site's saved logins and Strong password instead, each a button with its icon and
 * its whole text, the strong password in the accent.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";

/** @import { LoginOfferEntry } from "../lib/passwords.js" */

class KeyboardStrip extends View.props({
  offers: /** @type {import("@lightstart/light/types").TypeDefinition<string[]>} */ (T.array({ defaultValue: [] })),
  logins: /** @type {import("@lightstart/light/types").TypeDefinition<LoginOfferEntry[]>} */ (T.array({ defaultValue: [] })),
  shown: T.boolean({ defaultValue: false }),
}) {
  render() {
    if (this.logins.length > 0)
      return html`
        <div class="sugg logins" data-shown=${this.shown ? "true" : "false"}>
          ${this.logins.map((entry, index) => html`<button type="button" tabindex="-1" class=${entry.kind} data-offer=${String(index)}><lc-icon name=${entry.kind === "strong" ? "os-lock" : "os-user"}></lc-icon><span>${entry.text}</span></button>`)}
        </div>`;
    return html`
      <div class="sugg" data-shown=${this.shown ? "true" : "false"}>
        ${this.offers.map((text, index) => html`<button type="button" tabindex="-1" class=${index === 1 ? "best" : ""} data-offer=${String(index)}>${text}</button>`)}
      </div>`;
  }
}

View.register("carlos-keyboard-strip", KeyboardStrip);
