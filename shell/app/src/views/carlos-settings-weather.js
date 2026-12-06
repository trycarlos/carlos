/**
 * @file Settings' Weather page: off, a city found through Open-Meteo's geocoding, or the phone's
 * own position. The search rests 400 ms between requests and looks a city up from two letters.
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import preferences from "../controllers/preferences.js";
import weather from "../controllers/weather.js";
import { actionItem, choices, group, item } from "./carlos-settings-parts.js";

class SettingsWeather extends View {
  /** The chosen mode and place, with its defaults. */
  place() {
    const saved = preferences.saved.value?.weather;
    const mode = saved?.mode === "city" ? "city" : saved?.mode === "off" ? "off" : "here";
    return {
      mode,
      name: typeof saved?.name === "string" ? saved.name : "",
      latitude: typeof saved?.latitude === "number" ? saved.latitude : 0,
      longitude: typeof saved?.longitude === "number" ? saved.longitude : 0,
    };
  }

  /** @param {string} value */
  pickMode(value) {
    if (value === "off") void weather.turnOff();
    else if (value === "here") void weather.useHere();
    else void weather.chooseCity();
  }

  /** The city search: the field, its rest, and the places it finds. */
  citySection() {
    const place = this.place();
    const results = weather.results.value;
    const search = html`
      <lc-input class="settings-weather-input" type="text" autocomplete="off" spellcheck="false"
        placeholder=${t("settings.weather.searchPlaceholder")} aria-label=${t("settings.weather.searchPlaceholder")}
        .value=${weather.query.value}
        @input=${(/** @type {CustomEvent<{ value: string }>} */ event) => weather.setQuery(event.detail.value)}></lc-input>
    `;
    const kept = place.mode === "city" && place.name.length > 0
      ? item(t("settings.weather.cityGroup"), t("settings.weather.chosen", { name: place.name }), null)
      : nothing;
    const found = weather.searching.value
      ? html`<p class="settings-note">${t("settings.weather.searching")}</p>`
      : weather.searchError.value.length > 0
        ? html`<p class="settings-error">${t("settings.weather.searchFailed")}</p>`
        : results.length === 0
          ? (weather.query.value.trim().length >= 2 ? html`<p class="settings-note">${t("settings.weather.noResults")}</p>` : nothing)
          : group(t("settings.weather.resultsGroup"), results.map((entry) => key(entry.id,
            actionItem(entry.label, "", null, () => void weather.pickCity(entry)))));
    return html`
      ${group(t("settings.weather.cityGroup"), [html`<div class="settings-weather-search">${search}</div>`, kept])}
      ${found}
    `;
  }

  render() {
    const place = this.place();
    const mode = choices(t("settings.weather.mode"), [
      { value: "off", label: t("settings.weather.off") },
      { value: "city", label: t("settings.weather.city") },
      { value: "here", label: t("settings.weather.here") },
    ], place.mode, (value) => this.pickMode(value));
    const here = place.mode === "here"
      ? html`<p class="settings-note">${t("settings.weather.hereNote")}</p>`
      : nothing;
    const off = place.mode === "off"
      ? html`<p class="settings-note">${t("settings.weather.offNote")}</p>`
      : nothing;
    const denied = weather.locationAllowed.value
      ? nothing
      : html`<p class="settings-error">${t("settings.weather.locationNotAllowed")}</p><p class="settings-note">${t("settings.weather.locationNotAllowedNote")}</p>`;
    const hint = weather.needsPlace.value
      ? html`<p class="settings-note settings-weather-set-place">${t("settings.weather.setPlace")}</p>`
      : nothing;
    return html`
      <div class="settings-weather-mode">${mode}</div>
      ${hint}
      ${off}
      ${denied}
      ${place.mode === "city" ? this.citySection() : nothing}
      ${here}
    `;
  }
}

View.register("carlos-settings-weather", SettingsWeather);
