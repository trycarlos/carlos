/**
 * @file Files' sheets: the prompt for a name or a question, and the sort choices.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { SORT_CHOICES } from "../lib/files.js";

/** @import { SortKey } from "../lib/files.js" */

/** @typedef {{ title: string, value?: string, note?: string, confirm?: string }} PromptState */
/**
 * @typedef {{
 *   type: "prompt-close",
 * } | {
 *   type: "prompt-value", value: string,
 * } | {
 *   type: "prompt-finish", value: string | boolean,
 * } | {
 *   type: "sort-close" | "sort-ascending", ascending?: boolean,
 * } | {
 *   type: "sort-key", key: SortKey,
 * }} SheetsEvent
 */

class FilesSheets extends View.props({
  prompt: /** @type {import("@lightstart/light/types").TypeDefinition<PromptState | null>} */ (T.object({ attribute: false, defaultValue: null })),
  sortOpen: T.boolean({ defaultValue: false }),
  sortKey: T.string({ defaultValue: "name" }),
  sortAscending: T.boolean({ defaultValue: true }),
}) {
  firstUpdated() {
    this._focusPrompt();
  }

  updated() {
    this._focusPrompt();
  }

  _focusPrompt() {
    if (this.prompt === null || this.prompt.value === undefined) return;
    for (const delay of [0, 16, 50, 150]) setTimeout(() => this._attemptFocus(), delay);
  }

  _attemptFocus() {
    if (!this.isConnected || this.prompt === null || this.prompt.value === undefined) return;
    const field = this.$("lc-input.prompt-input");
    if (!(field instanceof HTMLElement)) return;
    const input = field.shadowRoot?.querySelector("input") ?? field.querySelector("input");
    if (input instanceof HTMLInputElement && document.activeElement !== input) input.focus();
  }

  _prompt() {
    const prompt = this.prompt;
    if (prompt === null) return nothing;
    return html`
      <carlos-sheet class="prompt" ?open=${true} ?grip=${true} title=${prompt.title} @close=${() => this.$emit("carlos-files-sheets", { type: "prompt-close" })}>
        ${prompt.value !== undefined ? html`<lc-input class="prompt-input" spellcheck="false" aria-label=${prompt.title} .value=${prompt.value} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this.$emit("carlos-files-sheets", { type: "prompt-value", value: event.detail.value })} @keydown=${(/** @type {KeyboardEvent} */ event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          this.$emit("carlos-files-sheets", { type: "prompt-finish", value: prompt.value });
        }}></lc-input>` : nothing}
        ${typeof prompt.note === "string" && prompt.note.length > 0 ? html`<div class="prompt-note">${prompt.note}</div>` : nothing}
        <div slot="actions" class="prompt-actions">
          <button type="button" class="fbtn" @click=${() => this.$emit("carlos-files-sheets", { type: "prompt-close" })}>${t("files.prompt.cancel")}</button>
          <button type="button" class="fbtn primary" @click=${() => this.$emit("carlos-files-sheets", { type: "prompt-finish", value: prompt.value === undefined ? true : prompt.value })}>${prompt.confirm ?? t("files.prompt.ok")}</button>
        </div>
      </carlos-sheet>
    `;
  }

  _sort() {
    if (!this.sortOpen) return nothing;
    return html`
      <carlos-sheet class="files-sort" ?open=${true} ?grip=${true} title=${t("files.sort.title")} @close=${() => this.$emit("carlos-files-sheets", { type: "sort-close" })}>
        <div class="sort-options">
          ${SORT_CHOICES.map(([id, label]) => html`
            <button type="button" class=${"sort-option" + (this.sortKey === id ? " on" : "")} @click=${() => this.$emit("carlos-files-sheets", { type: "sort-key", key: id })}>
              <span>${label}</span>
              <span class="sort-check">\u2713</span>
            </button>
          `)}
        </div>
        <div class="sort-directions">
          ${/** @type {Array<[boolean, string]>} */ ([[true, t("files.sort.ascending")], [false, t("files.sort.descending")]]).map(([ascending, label]) => html`
            <button type="button" class=${"sort-direction" + (this.sortAscending === ascending ? " on" : "")} @click=${() => this.$emit("carlos-files-sheets", { type: "sort-ascending", ascending })}>${label}</button>
          `)}
        </div>
      </carlos-sheet>
    `;
  }

  render() {
    return html`${this._prompt()}${this._sort()}`;
  }
}

View.register("carlos-files-sheets", FilesSheets);
