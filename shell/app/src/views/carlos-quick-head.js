/**
 * @file Quick settings' head: the time, large, the date with the battery beside it, and a line for
 * each permission in use, which opens the app's permissions.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { labelOf } from "../lib/permissions.js";

/** @typedef {{ key: string, who: string, permission: string }} Using */

class QuickHead extends View.props({
  time: T.string({ defaultValue: "" }),
  when: T.string({ defaultValue: "" }),
  using: /** @type {import("@lightstart/light/types").TypeDefinition<Using[]>} */ (T.array({ defaultValue: [] })),
}) {
  render() {
    return html`<div class="qs-head">
      <span class="qs-clock">${this.time}</span>
      <span class="qs-when">${this.when}</span>
      ${this.using.length === 0 ? nothing : html`
        <div class="qs-using" part="carlos-quick-head-using">
          ${this.using.map((entry) => key(entry.key + "\u0000" + entry.permission, html`
            <button type="button" class="qs-using-line" @click=${() => this.$emit("carlos-quick-head-open", entry)}>
              ${t("shell.quick.using", { who: entry.who, permission: labelOf(entry.permission).toLowerCase() })}
            </button>
          `))}
        </div>
      `}
    </div>`;
  }
}

View.register("carlos-quick-head", QuickHead);
