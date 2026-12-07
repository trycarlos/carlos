import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import language from "../controllers/language.js";
import region from "../controllers/region.js";
import settings from "../controllers/settings.js";
import { countryName, hourCycleOf, localeOf, sampleFormat } from "../lib/locale.js";
import { LANGUAGE_CHOICES, REGION_CHOICES, choiceLabel, choiceOptions, choiceText } from "../lib/settings.js";
import { actionItem, checkIcon, endBox, group, item, toggle, valueText } from "./carlos-settings-parts.js";

class SettingsRegion extends View {
  languageRow() {
    return actionItem(
      t("settings.region.language"),
      t("settings.display.languageCaption"),
      valueText(choiceLabel(LANGUAGE_CHOICES, language.current.value, "English")),
      () => settings.openChoice(t("settings.display.languageTitle"), choiceOptions(LANGUAGE_CHOICES), language.current.value, (value) => { void language.set(String(value)); }),
    );
  }

  formats() {
    const chosen = region.region.value;
    const auto = localeOf(language.current.value, "");
    return REGION_CHOICES.map((choice) => {
      const value = String(choice[0]);
      const example = sampleFormat(value.length > 0 ? value : auto);
      return actionItem(choiceText(choice), example, value === chosen ? endBox(checkIcon()) : nothing, () => { void region.setRegion(value); });
    });
  }

  hourClock() {
    const saved = region.hourCycle.value;
    const on = saved.length > 0 ? saved === "h23" : hourCycleOf(localeOf()) === "h23";
    return item(
      t("settings.region.hourClock"),
      t("settings.region.hourClockCaption"),
      toggle(on, t("settings.region.hourClock"), false, () => { void region.setHour24(!on); }),
    );
  }

  zoneRow() {
    const state = region.state.value;
    const country = region.networkCountry.value;
    const lines = [
      state === null ? t("settings.display.checking") : region.currentZone.value,
      country.length > 0 ? t("settings.region.network", { country: countryName(country) }) : "",
    ].filter((line) => line.length > 0);
    return item(
      t("settings.region.automatic"),
      lines.join(" · "),
      toggle(region.automatic.value, t("settings.region.automatic"), region.busy.value, () => { void region.setAutomatic(!region.automatic.value); }),
    );
  }

  picker() {
    const zones = region.choices.value;
    const current = region.timeZone.value;
    const search = html`
      <lc-input class="settings-region-search" type="text" autocomplete="off" spellcheck="false"
        placeholder=${t("settings.region.searchCity")} aria-label=${t("settings.region.searchCity")}
        .value=${region.query.value}
        @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => region.setQuery(event.detail.value)}></lc-input>
    `;
    return html`
      ${group(t("settings.region.timeZone"), [
        html`<div class="settings-region-search-field">${search}</div>`,
        ...zones.map((zone) => key(zone, actionItem(
          region.label(zone),
          "",
          zone === current ? endBox(checkIcon()) : nothing,
          () => { void region.choose(zone); },
          region.busy.value,
        ))),
        zones.length === 0 ? html`<p class="settings-note">${t("settings.region.noZones")}</p>` : nothing,
      ])}
    `;
  }

  render() {
    const state = region.state.value;
    const error = region.error.value;
    return html`
      ${group(t("settings.region.languageGroup"), [this.languageRow()])}
      ${group(t("settings.region.formatsGroup"), [this.formats()])}
      ${group(null, [this.hourClock()])}
      ${group(t("settings.region.timeZone"), [this.zoneRow()])}
      ${error.length > 0 ? html`<p class="settings-error">${error}</p>` : nothing}
      ${region.automatic.value ? nothing : this.picker()}
      ${state === null && region.error.value.length === 0 ? html`<p class="settings-note">${t("settings.display.checking")}</p>` : nothing}
    `;
  }
}

View.register("carlos-settings-region", SettingsRegion);
