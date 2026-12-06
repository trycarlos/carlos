/** @file Phone's sheets: the letter jump, Import contacts, Delete person, and the new or edited person. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @import { Contact } from "../../../contract.ts" */

/** @typedef {{ number: string, kind: string }} ContactRow */
/** @typedef {{ kind: "letters", letters: string[] } | { kind: "import" } | { kind: "contact", person: Contact | null } | { kind: "delete", person: Contact }} Overlay */
/**
 * @typedef {{
 *   type: "close" | "import-run" | "delete" | "add-number" | "save",
 * } | {
 *   type: "import-path" | "name", value: string,
 * } | {
 *   type: "number" | "kind", index: number, value: string,
 * } | {
 *   type: "remove-number", index: number,
 * } | {
 *   type: "letters-jump", letter: string,
 * }} SheetsEvent
 */

class PhoneSheets extends View.props({
  overlay: /** @type {import("@lightstart/light/types").TypeDefinition<Overlay | null>} */ (T.object({ attribute: false, defaultValue: null })),
  importPath: T.string({ defaultValue: "" }),
  importStatus: T.string({ defaultValue: "" }),
  importStatusShown: T.boolean({ defaultValue: false }),
  contactName: T.string({ defaultValue: "" }),
  contactRows: /** @type {import("@lightstart/light/types").TypeDefinition<ContactRow[]>} */ (T.array({ defaultValue: [] })),
  contactError: T.string({ defaultValue: "" }),
}) {
  _overlayKind = "";
  _rowCount = 0;

  updated() {
    const overlay = this.overlay;
    const kind = overlay === null ? "" : overlay.kind;
    if (kind === "contact" && this._overlayKind !== "contact") {
      const field = this.$("carlos-sheet .phone-field input");
      if (field instanceof HTMLElement) field.focus();
      else requestAnimationFrame(() => /** @type {HTMLInputElement | null} */ (this.$("carlos-sheet .phone-field input"))?.focus());
    }
    if (kind === "contact" && this.contactRows.length > this._rowCount && this._overlayKind === "contact") {
      const rows = this.$$(".phone-numberrows lc-list-row");
      const last = /** @type {Element | undefined} */ (rows[rows.length - 1]);
      const field = last?.querySelector(".phone-field input");
      if (field instanceof HTMLElement) field.focus();
      else requestAnimationFrame(() => /** @type {HTMLInputElement | null} */ (last?.querySelector(".phone-field input"))?.focus());
    }
    this._overlayKind = kind;
    this._rowCount = this.contactRows.length;
  }

  render() {
    const overlay = this.overlay;
    if (overlay === null) return nothing;
    if (overlay.kind === "letters")
      return html`
        <carlos-sheet ?open=${true} class="phone-letters-sheet" @close=${() => this.$emit("carlos-phone-sheets", { type: "close" })}>
          <div class="phone-letters">
            ${overlay.letters.map((letter) => html`
              <button class="phone-letterbtn" type="button" aria-label=${t("phone.people.jump", { letter })} @click=${() => this.$emit("carlos-phone-sheets", { type: "letters-jump", letter })}>${letter.toLowerCase()}</button>
            `)}
          </div>
        </carlos-sheet>
      `;

    if (overlay.kind === "import")
      return html`
        <carlos-sheet ?open=${true} ?grip=${true} title=${t("phone.sheets.importTitle")} caption=${t("phone.sheets.importCaption")} @close=${() => this.$emit("carlos-phone-sheets", { type: "close" })}>
          <lc-input class="phone-field" type="text" autocomplete="off" spellcheck="false" placeholder=${t("phone.sheets.pathPlaceholder")} aria-label=${t("phone.sheets.pathLabel")} .value=${this.importPath} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this.$emit("carlos-phone-sheets", { type: "import-path", value: event.detail.value })}></lc-input>
          <div class="phone-sheet-status" ?hidden=${!this.importStatusShown}>${this.importStatus}</div>
          <div slot="actions" class="phone-actions">
            <button class="phone-btn" type="button" @click=${() => this.$emit("carlos-phone-sheets", { type: "close" })}>${t("phone.sheets.cancel")}</button>
            <button class="phone-btn primary" type="button" @click=${() => this.$emit("carlos-phone-sheets", { type: "import-run" })}>${t("phone.sheets.import")}</button>
          </div>
        </carlos-sheet>
      `;

    if (overlay.kind === "delete")
      return html`
        <carlos-sheet ?open=${true} ?grip=${true} title=${t("phone.sheets.deleteTitle", { name: overlay.person.name })} caption=${t("phone.sheets.deleteCaption")} @close=${() => this.$emit("carlos-phone-sheets", { type: "close" })}>
          <div slot="actions" class="phone-actions">
            <button class="phone-btn" type="button" @click=${() => this.$emit("carlos-phone-sheets", { type: "close" })}>${t("phone.sheets.cancel")}</button>
            <button class="phone-btn danger" type="button" @click=${() => this.$emit("carlos-phone-sheets", { type: "delete" })}>${t("phone.sheets.delete")}</button>
          </div>
        </carlos-sheet>
      `;

    return html`
      <carlos-sheet ?open=${true} ?grip=${true} title=${overlay.person === null ? t("phone.sheets.newPerson") : t("phone.sheets.editPerson")} @close=${() => this.$emit("carlos-phone-sheets", { type: "close" })}>
        <lc-input class="phone-field" type="text" autocomplete="off" spellcheck="false" placeholder=${t("phone.sheets.namePlaceholder")} aria-label=${t("phone.sheets.nameLabel")} .value=${this.contactName} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this.$emit("carlos-phone-sheets", { type: "name", value: event.detail.value })}></lc-input>
        <div class="phone-eyebrow">${t("phone.sheets.numbers")}</div>
        <div class="phone-numberrows">
          ${this.contactRows.map((row, index) => html`
            <lc-list-row static>
              <lc-input slot="label" class="phone-field" type="text" autocomplete="off" spellcheck="false" placeholder=${t("phone.sheets.numberPlaceholder")} aria-label=${t("phone.sheets.numberLabel")} .value=${row.number} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this.$emit("carlos-phone-sheets", { type: "number", index, value: event.detail.value })}></lc-input>
              <lc-input slot="label" class="phone-field phone-kindfield" type="text" autocomplete="off" spellcheck="false" placeholder=${t("phone.sheets.kindPlaceholder")} aria-label=${t("phone.sheets.kindLabel")} .value=${row.kind} @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => this.$emit("carlos-phone-sheets", { type: "kind", index, value: event.detail.value })}></lc-input>
              <button slot="trailing" class="phone-numremove" type="button" aria-label=${t("phone.sheets.removeNumber")} @click=${() => this.$emit("carlos-phone-sheets", { type: "remove-number", index })}><lc-icon name="os-x"></lc-icon></button>
            </lc-list-row>
          `)}
        </div>
        <button class="phone-addnumber" type="button" aria-label=${t("phone.sheets.addNumber")} @click=${() => this.$emit("carlos-phone-sheets", { type: "add-number" })}><lc-icon name="os-plus"></lc-icon><span>${t("phone.sheets.addNumber")}</span></button>
        <div class="phone-error" ?hidden=${this.contactError.length === 0}>${this.contactError}</div>
        <div slot="actions" class="phone-actions">
          <button class="phone-btn" type="button" @click=${() => this.$emit("carlos-phone-sheets", { type: "close" })}>${t("phone.sheets.cancel")}</button>
          <button class="phone-btn primary" type="button" @click=${() => this.$emit("carlos-phone-sheets", { type: "save" })}>${t("phone.sheets.save")}</button>
        </div>
      </carlos-sheet>
    `;
  }
}

View.register("carlos-phone-sheets", PhoneSheets);
