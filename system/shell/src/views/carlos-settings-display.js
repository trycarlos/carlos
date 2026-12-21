import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import appearance from "../controllers/appearance.js";
import device from "../controllers/device.js";
import settings from "../controllers/settings.js";
import system from "../controllers/system.js";
import look from "../controllers/look.js";
import language from "../controllers/language.js";
import { FONTS } from "../lib/appearance.js";
import { NAV_BUTTONS } from "../lib/navbar.js";
import { screenOffAutomaticKey } from "../lib/power.js";
import { TEXT_SIZES } from "../lib/size.js";
import { LANGUAGE_CHOICES, SCALES, SCREEN_OFF_CHOICES, SLEEP_AFTER_CHOICES, choiceLabel, choiceOptions } from "../lib/settings.js";
import { actionItem, choices, endBox, group, item, slider, valueText } from "./carlos-settings-parts.js";
/** @import { Output, ScreenSettings } from "../../../backend/contract.ts" */

class SettingsDisplay extends View {
  lookItem() {
    const font = FONTS.find((entry) => entry.id === appearance.font.value) ?? FONTS[0];
    const caption = [look.layout.value.name, look.theme.value.name, font.name].join(" · ");
    return actionItem(t("settings.display.look"), caption, endBox(html`<lc-icon name="os-right"></lc-icon>`), () => settings.setPage("look"));
  }

  /** @param {ScreenSettings} screen */
  screenOff(screen) {
    const automatic = t(screenOffAutomaticKey({
      automatic: true,
      seconds: screen.screenOffSeconds,
      mode: system.mode.value,
      battery: device.now("battery"),
    }));
    /** @type {ReadonlyArray<readonly [string | number, string]>} */
    const options = [["auto", t("settings.choices.screenOff.automatic")], ...choiceOptions(SCREEN_OFF_CHOICES)];
    return actionItem(
      t("settings.display.screenOff"),
      t("settings.display.screenOffCaption"),
      valueText(screen.screenOffAuto ? automatic : choiceLabel(SCREEN_OFF_CHOICES, screen.screenOffSeconds, t("settings.choices.screenOff.minute1"))),
      () => settings.openChoice(
        t("settings.display.screenOff"),
        options,
        screen.screenOffAuto ? "auto" : screen.screenOffSeconds,
        (value) => {
          if (value === "auto") void settings.changeScreenOffAuto(true);
          else void settings.changeScreenOff(Number(value));
        },
      ),
      settings.screenBusy.value,
    );
  }

  /** @param {ScreenSettings} screen */
  sleepAfter(screen) {
    if (device.now("battery")?.present !== true) return nothing;
    const label = t("settings.display.sleepAfter");
    const blocked = typeof screen.sleepBlocked === "string" ? screen.sleepBlocked : "";
    const disabled = blocked.length > 0 || settings.screenBusy.value;
    const options = choiceOptions(SLEEP_AFTER_CHOICES).map(([value, text]) => ({ value: String(value), label: text }));
    return item(
      label,
      t("settings.display.sleepAfterCaption"),
      choices(label, options, String(screen.sleepAfterSeconds), (value) => { void settings.changeSleepAfter(Number(value)); }, disabled),
      blocked.length > 0 ? t("settings.display.sleepBlocked", { reason: blocked }) : "",
    );
  }

  /** @param {Output} output */
  output(output) {
    const modeKey = output.name + ":mode";
    const scaleKey = output.name + ":scale";
    const modeBusy = settings.displayBusy.value.has(modeKey);
    const scaleBusy = settings.displayBusy.value.has(scaleKey);
    const current = output.modes.findIndex((mode) => mode.width === output.current.width && mode.height === output.current.height && mode.refresh === output.current.refresh);
    const select = html`
      <select class="settings-select" aria-label=${t("settings.display.resolutionAria", { name: output.name })} ?disabled=${modeBusy} .value=${String(Math.max(0, current))}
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
    const seg = choices(t("settings.display.scale"), SCALES.map((scale) => ({ value: String(scale), label: Math.round(scale * 100) + "%" })), scaleNow === undefined ? "" : String(scaleNow), (value) => {
      void settings.changeScale(output.name, Number(value));
    }, scaleBusy);
    return group(output.description.length > 0 ? output.description : output.name, [
      item(t("settings.display.resolution"), t("settings.display.resolutionCaption"), select, settings.displayErrors.value.get(modeKey)),
      item(t("settings.display.scale"), t("settings.display.scaleCaption"), seg, settings.displayErrors.value.get(scaleKey)),
    ]);
  }

  render() {
    const display = settings.display.value;
    const brightness = settings.brightness.value;
    const screen = settings.screen.value;
    const compact = system.size.value === "compact";
    const detected = system.detected.value;
    const automatic = detected === "phone"
      ? t("settings.display.modeAutomaticPhone")
      : detected === "desktop"
        ? t("settings.display.modeAutomaticDesktop")
        : t("settings.display.modeAutomaticWidth");
    const modeOptions = [
      { value: "auto", label: automatic },
      { value: "phone", label: t("settings.display.modePhone") },
      { value: "desktop", label: t("settings.display.modeDesktop") },
    ];
    return html`
      ${group(null, [this.lookItem()])}
      ${group(null, [
        item(
          t("settings.display.mode"),
          t("settings.display.modeCaption"),
          choices(t("settings.display.mode"), modeOptions, system.choice.value, (value) => { void settings.changeDeviceMode(/** @type {"auto" | "phone" | "desktop"} */ (value)); }, settings.screenBusy.value),
          settings.displayErrors.value.get("screen"),
        ),
      ])}
      ${group(null, [
        actionItem(
          t("settings.display.languageRegion"),
          t("settings.display.languageRegionCaption"),
          valueText(choiceLabel(LANGUAGE_CHOICES, language.current.value, "English")),
          () => settings.setPage("region"),
        ),
      ])}
      ${compact ? group(null, [
        item(t("settings.display.textSize"), t("settings.display.textSizeCaption"), choices(t("settings.display.textSize"), TEXT_SIZES.map((entry) => ({ value: entry.id, label: entry.name })), appearance.textSize.value, (value) => void appearance.setTextSize(value))),
        item(t("settings.display.navButtons"), t("settings.display.navButtonsCaption"), choices(t("settings.display.navButtons"), NAV_BUTTONS.map((entry) => ({ value: entry.id, label: entry.name })), appearance.navButtons.value, (value) => void appearance.setNavButtons(value === "centred" ? "centred" : "spread"))),
      ]) : nothing}
      ${settings.displayError.value.length > 0 ? html`<p class="settings-error">${settings.displayError.value}</p>` : nothing}
      ${display === null ? html`
        ${settings.displayError.value.length === 0 ? html`<p class="settings-note">${t("settings.display.checking")}</p>` : nothing}
      ` : html`
        ${settings.brightnessError.value.length > 0 ? html`<p class="settings-error">${settings.brightnessError.value}</p>` : nothing}
        ${brightness !== null && brightness.present === true ? group(null, [
          item(t("settings.display.brightness"), t("settings.display.brightnessCaption"), slider("brightness", brightness.level, 1)),
        ]) : nothing}
        ${settings.screenError.value.length > 0 ? html`<p class="settings-error">${settings.screenError.value}</p>` : nothing}
        ${screen === null
          ? settings.screenError.value.length === 0 ? html`<p class="settings-note">${t("settings.display.checking")}</p>` : nothing
          : group(t("settings.display.screenGroup"), [
            this.screenOff(screen),
            this.sleepAfter(screen),
          ])}
        ${display.outputs.length === 0 ? html`<p class="settings-note">${t("settings.display.noOutputs")}</p>` : nothing}
        ${display.outputs.map((output) => key(output.name, this.output(output)))}
      `}
    `;
  }
}

View.register("carlos-settings-display", SettingsDisplay);
