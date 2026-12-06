import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import appearance from "../controllers/appearance.js";
import settings from "../controllers/settings.js";
import system from "../controllers/system.js";
import look from "../controllers/look.js";
import language from "../controllers/language.js";
import { FONTS } from "../lib/appearance.js";
import { NAV_BUTTONS } from "../lib/navbar.js";
import { TEXT_SIZES } from "../lib/size.js";
import { LANGUAGE_CHOICES, LOCK_CHOICES, SCALES, SCREEN_OFF_CHOICES, choiceLabel } from "../lib/settings.js";
import { actionItem, choices, endBox, group, item, slider, valueText } from "./carlos-settings-parts.js";
/** @import { Output } from "../../../contract.ts" */

class SettingsDisplay extends View {
  lookItem() {
    const font = FONTS.find((entry) => entry.id === appearance.font.value) ?? FONTS[0];
    const caption = [look.layout.value.name, look.theme.value.name, font.name].join(" · ");
    return actionItem("Look", caption, endBox(html`<lc-icon name="os-right"></lc-icon>`), () => settings.setPage("look"));
  }

  /** @param {Output} output */
  output(output) {
    const modeKey = output.name + ":mode";
    const scaleKey = output.name + ":scale";
    const modeBusy = settings.displayBusy.value.has(modeKey);
    const scaleBusy = settings.displayBusy.value.has(scaleKey);
    const current = output.modes.findIndex((mode) => mode.width === output.current.width && mode.height === output.current.height && mode.refresh === output.current.refresh);
    const select = html`
      <select class="settings-select" aria-label=${output.name + " resolution"} ?disabled=${modeBusy} .value=${String(Math.max(0, current))}
        @change=${(/** @type {Event} */ event) => {
          const target = /** @type {HTMLSelectElement} */ (event.currentTarget);
          const chosen = output.modes[Number(target.value)];
          if (chosen !== undefined) void settings.changeMode(output.name, chosen);
        }}>
        ${output.modes.map((mode, index) => key(String(index), html`
          <option value=${String(index)}>${mode.width + "×" + mode.height + ", " + mode.refresh + " Hz"}</option>
        `))}
      </select>
    `;
    const scaleNow = SCALES.find((scale) => Math.abs(output.scale - scale) < 0.001);
    const seg = choices("Scale", SCALES.map((scale) => ({ value: String(scale), label: Math.round(scale * 100) + "%" })), scaleNow === undefined ? "" : String(scaleNow), (value) => {
      void settings.changeScale(output.name, Number(value));
    }, scaleBusy);
    return group(output.description.length > 0 ? output.description : output.name, [
      item("Resolution", "The size and refresh rate", select, settings.displayErrors.value.get(modeKey)),
      item("Scale", "How large interface elements are", seg, settings.displayErrors.value.get(scaleKey)),
    ]);
  }

  render() {
    const display = settings.display.value;
    const brightness = settings.brightness.value;
    const screen = settings.screen.value;
    const compact = system.size.value === "compact";
    return html`
      ${group(null, [this.lookItem()])}
      ${group(null, [
        actionItem(
          t("settings.display.language"),
          t("settings.display.languageCaption"),
          valueText(choiceLabel(LANGUAGE_CHOICES, language.current.value, "English")),
          () => settings.openChoice(t("settings.display.languageTitle"), LANGUAGE_CHOICES, language.current.value, (value) => { void language.set(String(value)); }),
        ),
      ])}
      ${compact ? group(null, [
        item("Text size", "Everything on the phone, larger or smaller", choices("Text size", TEXT_SIZES.map((entry) => ({ value: entry.id, label: entry.name })), appearance.textSize.value, (value) => void appearance.setTextSize(value))),
        item("Navigation buttons", "Across the bottom, or together in the middle", choices("Navigation buttons", NAV_BUTTONS.map((entry) => ({ value: entry.id, label: entry.name })), appearance.navButtons.value, (value) => void appearance.setNavButtons(value === "centred" ? "centred" : "spread"))),
      ]) : nothing}
      ${settings.displayError.value.length > 0 ? html`<p class="settings-error">${settings.displayError.value}</p>` : nothing}
      ${display === null ? html`
        ${settings.displayError.value.length === 0 ? html`<p class="settings-note">Checking…</p>` : nothing}
      ` : html`
        ${settings.brightnessError.value.length > 0 ? html`<p class="settings-error">${settings.brightnessError.value}</p>` : nothing}
        ${brightness !== null && brightness.present === true ? group(null, [
          item("Brightness", "The screen's backlight", slider("brightness", brightness.level, 1)),
        ]) : nothing}
        ${compact ? html`
          ${settings.screenError.value.length > 0 ? html`<p class="settings-error">${settings.screenError.value}</p>` : nothing}
          ${screen === null
            ? settings.screenError.value.length === 0 ? html`<p class="settings-note">Checking…</p>` : nothing
            : group("Screen", [
              actionItem(
                "Screen off after",
                "Untouched this long, the screen turns off",
                valueText(choiceLabel(SCREEN_OFF_CHOICES, screen.screenOffSeconds, "1 minute")),
                () => settings.openChoice("Screen off after", SCREEN_OFF_CHOICES, screen.screenOffSeconds, (value) => { void settings.changeScreenOff(Number(value)); }),
                settings.screenBusy.value,
              ),
              actionItem(
                "Lock",
                "When the phone locks itself",
                valueText(choiceLabel(LOCK_CHOICES, screen.lockOn, "Only with the power key")),
                () => settings.openChoice("Lock", LOCK_CHOICES, screen.lockOn, (value) => { void settings.changeLockOn(String(value)); }),
                settings.screenBusy.value,
              ),
            ])}
        ` : nothing}
        ${display.outputs.length === 0 ? html`<p class="settings-note">No outputs.</p>` : nothing}
        ${display.outputs.map((output) => key(output.name, this.output(output)))}
      `}
    `;
  }
}

View.register("carlos-settings-display", SettingsDisplay);
