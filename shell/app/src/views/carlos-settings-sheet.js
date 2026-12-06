import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import settings from "../controllers/settings.js";
import { IP_TYPES } from "../lib/mobile.js";
import { button, checkIcon } from "./carlos-settings-parts.js";
/** @import { ApnSheet } from "../controllers/settings.js" */

class SettingsSheet extends View {
  updated() {
    const input = this.$(".settings-sheet-input input");
    const typing = document.activeElement instanceof HTMLInputElement && this.contains(document.activeElement);
    if (input instanceof HTMLElement && !typing) input.focus();
    else if (!typing)
      requestAnimationFrame(() => {
        if (document.activeElement instanceof HTMLInputElement && this.contains(document.activeElement)) return;
        /** @type {HTMLInputElement | null} */ (this.$(".settings-sheet-input input"))?.focus();
      });
  }

  /**
   * @param {string} label
   * @param {"apn" | "username" | "password"} field
   * @param {string} value
   * @param {string} type
   */
  apnField(label, field, value, type = "text") {
    return html`
      <label class="settings-sheet-label">${label}
        <lc-input type=${type} class="settings-sheet-input" autocomplete="off" autocapitalize="off" spellcheck="false" .value=${value}
          @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => settings.setApnField(field, event.detail.value)}
          @keydown=${(/** @type {KeyboardEvent} */ event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            void settings.chooseApn("form");
          }}></lc-input>
      </label>
    `;
  }

  /** @param {ApnSheet} sheet */
  apn(sheet) {
    const using = settings.mobile.value?.apn;
    const auto = using === undefined || using.mode === "auto";
    const carrier = sheet.carrier.name.length > 0 ? sheet.carrier.name + (sheet.carrier.code.length > 0 ? " · " + sheet.carrier.code : "") : t("settings.sheet.noCarrier");
    const form = sheet.form;
    return html`
      <carlos-sheet class="settings-sheet settings-apn" ?open=${true} ?grip=${true} title=${t("settings.sheet.apnTitle")} caption=${carrier}
        @close=${() => settings.closeApn()}>
        ${form === null ? html`
          <div class="settings-sheet-options">
            <button type="button" class=${"settings-sheet-option" + (auto ? " on" : "")} ?disabled=${sheet.busy} @click=${() => void settings.chooseApn("auto")}>
              <span class="settings-sheet-option-text"><span>${t("settings.sheet.auto")}</span><small>${t("settings.sheet.autoCaption")}</small></span>
              ${auto ? checkIcon() : nothing}
            </button>
            ${sheet.entries.map((entry) => {
              const on = !auto && using !== undefined && using.name === entry.apn;
              return key(entry.provider + " " + entry.apn, html`
                <button type="button" class=${"settings-sheet-option" + (on ? " on" : "")} ?disabled=${sheet.busy} @click=${() => void settings.chooseApn(entry)}>
                  <span class="settings-sheet-option-text"><span>${entry.apn}</span><small>${entry.provider}</small></span>
                  ${on ? checkIcon() : nothing}
                </button>
              `);
            })}
            <button type="button" class="settings-sheet-option" ?disabled=${sheet.busy} @click=${() => settings.openApnForm()}>
              <span class="settings-sheet-option-text"><span>${t("settings.sheet.typeOwn")}</span><small>${t("settings.sheet.typeOwnCaption")}</small></span>
            </button>
          </div>
          ${sheet.loading ? html`<div class="settings-sheet-caption">${t("settings.sheet.lookingUp")}</div>` : nothing}
          ${sheet.error.length > 0 ? html`<div class="settings-error">${sheet.error}</div>` : nothing}
          <div slot="actions" class="settings-sheet-actions">${button(t("settings.sheet.cancel"), () => settings.closeApn())}</div>
        ` : html`
          ${this.apnField(t("settings.sheet.apnName"), "apn", form.apn)}
          ${this.apnField(t("settings.sheet.username"), "username", form.username)}
          ${this.apnField(t("settings.sheet.password"), "password", form.password, "password")}
          <div class="settings-sheet-label">${t("settings.sheet.ipVersion")}
            <div class="settings-sheet-seg" role="radiogroup" aria-label=${t("settings.sheet.ipVersion")}>
              ${IP_TYPES.map(([value, label]) => key(value || "auto", html`
                <button type="button" role="radio" aria-checked=${form.ipType === value ? "true" : "false"} class=${form.ipType === value ? "on" : ""}
                  @click=${() => settings.setApnField("ipType", value)}>${label}</button>
              `))}
            </div>
          </div>
          ${sheet.error.length > 0 ? html`<div class="settings-error">${sheet.error}</div>` : nothing}
          <div slot="actions" class="settings-sheet-actions">
            ${button(t("settings.sheet.cancel"), () => settings.closeApn())}
            ${button(sheet.busy ? t("settings.sheet.saving") : t("settings.sheet.save"), () => void settings.chooseApn("form"), { primary: true, disabled: sheet.busy })}
          </div>
        `}
      </carlos-sheet>
    `;
  }

  render() {
    const join = settings.join.value;
    const choice = settings.choice.value;
    const apnSheet = settings.apnSheet.value;
    return html`
      ${apnSheet !== null ? this.apn(apnSheet) : nothing}
      ${apnSheet === null && choice !== null ? html`
        <carlos-sheet class="settings-sheet" ?open=${true} ?grip=${true} title=${choice.title} @close=${() => settings.closeChoice()}>
          <div class="settings-sheet-options">
            ${choice.options.map(([value, label]) => key(String(value), html`
              <button type="button" class=${"settings-sheet-option" + (value === choice.current ? " on" : "")} @click=${() => void settings.pickChoice(value)}>
                <span>${label}</span>
                ${value === choice.current ? checkIcon() : nothing}
              </button>
            `))}
          </div>
          <div slot="actions" class="settings-sheet-actions">${button(t("settings.sheet.cancel"), () => settings.closeChoice())}</div>
        </carlos-sheet>
      ` : nothing}
      ${apnSheet === null && choice === null && join !== null ? html`
        <carlos-sheet class="settings-sheet" ?open=${true} ?grip=${true} title=${join.ssid} caption=${t("settings.sheet.joinCaption")}
          @close=${() => settings.closeJoin()}>
          <div class="settings-sheet-field">
            <lc-input type=${join.show ? "text" : "password"} class="settings-sheet-input" autocomplete="off" spellcheck="false"
              aria-label=${t("settings.sheet.passwordAria", { ssid: join.ssid })} .value=${join.password}
              @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => settings.setJoinPassword(event.detail.value)}
              @keydown=${(/** @type {KeyboardEvent} */ event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                void settings.submitJoin();
              }}></lc-input>
            ${button(join.show ? t("settings.sheet.hide") : t("settings.sheet.show"), () => settings.toggleJoinShow())}
          </div>
          ${join.error.length > 0 ? html`<div class="settings-error">${join.error}</div>` : nothing}
          <div slot="actions" class="settings-sheet-actions">
            ${button(t("settings.sheet.cancel"), () => settings.closeJoin())}
            ${button(join.busy ? t("settings.sheet.connecting") : t("settings.sheet.join"), () => void settings.submitJoin(), { primary: true, disabled: join.busy })}
          </div>
        </carlos-sheet>
      ` : nothing}
    `;
  }
}

View.register("carlos-settings-sheet", SettingsSheet);
