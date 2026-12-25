/**
 * @file The keyboard's tools, in the bar above the keys when no word is offered: one button a tool,
 * each its icon, lit in the accent while it is on. A tap is the board's press to read (the keyboard
 * view handles it).
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @import { ToolPart } from "../lib/keyboard-bar.js" */

/** The tools' icons, named at run time. @type {ReadonlyArray<string>} */
export const icons = ["os-translate", "os-nav-mustache", "os-paste", "os-emoji", "os-keys"];

class KeyboardTools extends View.props({
  tools: /** @type {import("@lightstart/light/types").TypeDefinition<ToolPart[]>} */ (T.array({ attribute: false, defaultValue: [] })),
}) {
  render() {
    return html`<div class="tools">
      ${this.tools.map(
        (tool) => html`<button type="button" tabindex="-1" class=${"tool" + (tool.on ? " on" : "")} data-tool=${tool.id} aria-label=${t("keyboard.tools." + tool.id)} aria-pressed=${tool.on ? "true" : "false"}><lc-icon name=${tool.icon}></lc-icon></button>`,
      )}
    </div>`;
  }
}

View.register("carlos-keyboard-tools", KeyboardTools);
