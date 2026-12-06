/**
 * @file The keyboard's Enter, labelled as the field asks (`enterkeyhint`, lib/keyboard.js): the
 * return mark for a plain Enter, else its word (Go, Search, Send, Next, Done, Back).
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** The hints with a word on the key. @type {ReadonlySet<string>} */
const WORDS = new Set(["done", "go", "next", "previous", "search", "send"]);

class KeyboardEnter extends View.props({
  enter: T.string({ defaultValue: "enter" }),
  down: /** @type {import("@lightstart/light/types").TypeDefinition<string[]>} */ (T.array({ defaultValue: [] })),
}) {
  render() {
    const word = WORDS.has(this.enter) ? t("keyboard.enter." + this.enter) : undefined;
    const down = this.down.includes("action:enter");
    return html`<button type="button" tabindex="-1" class=${"key wide enter" + (word === undefined ? "" : " word") + (down ? " down" : "")} data-action="enter" data-key="action:enter" data-repeat="false" data-enter=${this.enter} aria-label=${word ?? t("keyboard.enter.enter")}>${word === undefined ? html`<lc-icon name="os-enter"></lc-icon>` : word}</button>`;
  }
}

View.register("carlos-keyboard-enter", KeyboardEnter);
