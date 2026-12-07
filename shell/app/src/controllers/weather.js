/**
 * @file The weather the lock screen and Start show, for the place the person chose (Settings ›
 * Weather). With no place it fetches nothing and leaves the weather out. "Here" reads the modem's
 * GPS once per refresh, rounds both coordinates before they leave the phone, and shows the sign
 * while it does. A city is looked up through Open-Meteo's geocoding after a short pause in typing.
 */
import { Controller } from "@lightstart/light/controller/class";
import { t } from "@lightstart/i18n";
import { effect, signal } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import { REFRESH, RETRY, forecastUrl, geocodeUrl, parseGeocodeResults, parseWeather, roundCoordinate } from "../lib/weather.js";
import lock from "./lock.js";
import permissions from "./permissions.js";
import preferences from "./preferences.js";
import windows from "./windows.js";

/** @import { FoundPlace, Weather, WeatherPlace } from "../lib/weather.js" */
/** @import { Setting } from "../models/setting.js" */

/** How long the modem's GPS may take for one reading. */
const LOCATE_TIMEOUT = 60000;
/** A first fix from cold (no position this session): satellites take minutes to gather. */
const FIRST_LOCATE_TIMEOUT = 10 * 60000;
/** How long typing rests before a geocoding request; and the shortest words looked up. */
const SEARCH_DEBOUNCE = 400;
const SEARCH_MIN = 2;

/**
 * Whether the weather is on automatic: a row that never picked a mode (its mode is "" or missing)
 * reads the position when it may. An explicit "off", "city" or "here" stays what it is.
 * @param {Setting | null | undefined} setting
 * @returns {boolean}
 */
const automaticOf = (setting) => {
  const mode = setting?.weather?.mode;
  return mode !== "city" && mode !== "here" && mode !== "off";
};

/**
 * The weather setting, with its defaults standing in.
 * @param {Setting | null | undefined} setting
 * @returns {WeatherPlace}
 */
const placeOf = (setting) => {
  const weather = setting?.weather;
  const mode = weather?.mode === "city" ? "city" : weather?.mode === "off" ? "off" : "here";
  return {
    mode,
    name: typeof weather?.name === "string" ? weather.name : "",
    latitude: typeof weather?.latitude === "number" ? weather.latitude : 0,
    longitude: typeof weather?.longitude === "number" ? weather.longitude : 0,
  };
};

class WeatherController extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Weather | null>} */
  current = signal(/** @type {Weather | null} */ (null));
  /** The city search's words and answers, for Settings › Weather. */
  query = signal("");
  /** @type {import("@lightstart/light/signals").Signal<FoundPlace[]>} */
  results = signal(/** @type {FoundPlace[]} */ ([]));
  searching = signal(false);
  searchError = signal("");
  /** Whether the broker last allowed the weather to read the position. */
  locationAllowed = signal(true);
  /** The person declined the automatic ask: Settings should say to set a place. */
  needsPlace = signal(false);

  /** @type {ReturnType<typeof setTimeout> | null} */
  _timer = null;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _searchTimer = null;
  _hiddenAt = 0;
  _generation = 0;
  _searchGeneration = 0;
  _autoAsking = false;
  _suppressAuto = false;
  _waitingForAnswer = false;
  /** The last rounded "here" position, kept while no fix comes. @type {{ latitude: number; longitude: number } | null} */
  _lastHere = null;

  constructor() {
    super("weather");
  }

  connected() {
    this.$own(() => {
      if (this._timer !== null) clearTimeout(this._timer);
      if (this._searchTimer !== null) clearTimeout(this._searchTimer);
    });
    // The first run reads as soon as the setting row is there, and again whenever it changes.
    let key = "";
    const follow = effect(() => {
      const next = this._key();
      if (next === key) return;
      key = next;
      if (next.startsWith("unloaded|")) return;
      void this.refresh();
    });
    this.$own(() => follow.dispose());

    let homeShown = false;
    const home = effect(() => {
      const saved = preferences.saved.value;
      // Truthy, not true: rows from before the models kept "onboarded" as 1.
      const ready = Boolean(saved?.onboarded) && windows.front.value === null && !lock.locked.value;
      if (!ready) {
        homeShown = false;
        return;
      }
      if (homeShown) return;
      homeShown = true;
      void this._askAutomatically();
    });
    this.$own(() => home.dispose());
    void this.refresh();
    return null;
  }

  /** What a refresh depends on: the place and the language any text follows. @returns {string} */
  _key() {
    const saved = preferences.saved.value;
    const place = placeOf(saved);
    // Whether the setting row has loaded is part of it: the first reading of a session waits for the
    // person's choice and kept answers, then happens (the weather never refreshed at a start before).
    return [saved === null || saved === undefined ? "unloaded" : "loaded", place.mode, place.name, place.latitude, place.longitude, saved?.language ?? "en"].join("|");
  }

  /** @param {boolean} shown whether the page shows (carlos-root follows its visibility) */
  visible(shown) {
    if (!shown) {
      this._hiddenAt = Date.now();
      return;
    }
    const away = this._hiddenAt === 0 ? 0 : Date.now() - this._hiddenAt;
    this._hiddenAt = 0;
    if (away >= REFRESH) void this.refresh();
  }

  /** @param {number} wait */
  _schedule(wait) {
    if (this._timer !== null) clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      this._timer = null;
      void this.refresh();
    }, wait);
  }

  async refresh() {
    const generation = ++this._generation;
    const saved = preferences.saved.value;
    const place = placeOf(saved);
    if (place.mode === "off" || (place.mode === "city" && place.name.length === 0)) {
      if (this._timer !== null) clearTimeout(this._timer);
      this._timer = null;
      this.current.value = null;
      return;
    }
    if (typeof fetch !== "function") return;
    const lang = saved?.language ?? "en";
    const chosen = place.mode === "here" ? await this._here(generation) : place;
    if (generation !== this._generation) return;
    if (chosen === null) {
      const waiting = this._waitingForAnswer;
      this._waitingForAnswer = false;
      if (!waiting) this._schedule(this.locationAllowed.value ? RETRY : REFRESH);
      return;
    }
    await this._forecast(chosen, lang, generation);
  }

  /**
   * The forecast for a place, kept and scheduled unless a newer refresh took over.
   * @param {WeatherPlace} chosen
   * @param {string} lang
   * @param {number} generation
   * @returns {Promise<void>}
   */
  async _forecast(chosen, lang, generation) {
    const url = forecastUrl(chosen, lang);
    if (url.length === 0) return;
    try {
      const response = await fetch(url);
      if (generation !== this._generation) return;
      if (!response.ok) throw new Error("HTTP " + String(response.status));
      const next = parseWeather(await response.json(), chosen.name);
      if (generation !== this._generation) return;
      if (next === null) throw new Error("no current weather in the answer");
      const now = this.current.value;
      if (now === null || now.temp !== next.temp || now.code !== next.code || now.place !== next.place) this.current.value = next;
      this._schedule(REFRESH);
    } catch (error) {
      console.warn("weather: could not reach Open-Meteo: " + String(error));
      this._schedule(RETRY);
    }
  }

  /**
   * One position from the modem's GPS, rounded before it is used, with the status bar's sign up
   * meanwhile; the last rounded position stands in when no fix comes. Nothing is read while the
   * broker has no answer yet: the automatic ask waits for the home, and an explicit refusal or a
   * taken-back grant leaves no reading.
   * @param {number} generation
   * @returns {Promise<WeatherPlace | null>}
   */
  async _here(generation) {
    const answer = permissions.answerOf({ system: "weather" }, "location");
    if (answer === "ask") {
      this._waitingForAnswer = true;
      return null;
    }
    if (answer === "refuse") {
      this.locationAllowed.value = false;
      this.current.value = null;
      return null;
    }
    const allowed = await permissions.request({ system: "weather", permission: "location", front: false });
    if (generation !== this._generation) return null;
    if (!allowed) {
      this.locationAllowed.value = false;
      this.current.value = null;
      return null;
    }
    return this._read(generation);
  }

  /**
   * Read one rounded position, with the sign up, after the broker allowed it.
   * @param {number} generation
   * @returns {Promise<WeatherPlace | null>}
   */
  async _read(generation) {
    this.locationAllowed.value = true;
    permissions.started("system:weather", t("settings.weather.name"), "location");
    try {
      const fix = await backend().call.locateOnce(this._lastHere === null ? FIRST_LOCATE_TIMEOUT : LOCATE_TIMEOUT);
      if (fix !== null && typeof fix.latitude === "number" && typeof fix.longitude === "number" && Number.isFinite(fix.latitude) && Number.isFinite(fix.longitude)) {
        this._lastHere = { latitude: roundCoordinate(fix.latitude), longitude: roundCoordinate(fix.longitude) };
      }
    } catch (error) {
      console.warn("weather: could not read the position: " + String(error));
    } finally {
      permissions.stopped("system:weather", "location");
      permissions.forgetOnce("system:weather");
    }
    if (generation !== this._generation) return null;
    const at = this._lastHere;
    return at === null ? null : { mode: "here", name: "", latitude: at.latitude, longitude: at.longitude };
  }

  /**
   * The automatic first ask: only on the home (unlocked, no app in front, setup done), only while
   * the broker has no answer, and only once per showing of the home. Allowed, a reading follows and
   * the kept grant carries on silently; refused or dismissed, the weather turns off and stops
   * asking by itself.
   * @returns {Promise<void>}
   */
  async _askAutomatically() {
    if (this._autoAsking || this._suppressAuto) return;
    const saved = preferences.saved.peek();
    if (!saved?.onboarded || windows.front.peek() !== null || lock.locked.peek()) return;
    if (!automaticOf(saved) || placeOf(saved).mode !== "here") return;
    if (permissions.answerOf({ system: "weather" }, "location") !== "ask") return;
    this._autoAsking = true;
    let allowed = false;
    try {
      allowed = await permissions.request({ system: "weather", permission: "location", front: true });
    } finally {
      this._autoAsking = false;
    }
    if (!allowed) {
      this.needsPlace.value = true;
      this.locationAllowed.value = false;
      this.current.value = null;
      await preferences.save({ weather: { mode: "off", name: "", latitude: 0, longitude: 0 } });
      return;
    }
    this.needsPlace.value = false;
    this.locationAllowed.value = true;
    const generation = ++this._generation;
    const chosen = await this._read(generation);
    if (generation !== this._generation) return;
    if (chosen === null) {
      this._schedule(RETRY);
      return;
    }
    await this._forecast(chosen, preferences.saved.peek()?.language ?? "en", generation);
  }

  /** Turn the weather off and keep that. @returns {Promise<void>} */
  async turnOff() {
    this.locationAllowed.value = true;
    this.needsPlace.value = false;
    this._suppressAuto = true;
    await preferences.save({ weather: { mode: "off", name: "", latitude: 0, longitude: 0 } });
  }

  /** Keep a city found through the geocoding search. @param {FoundPlace} found */
  async pickCity(found) {
    this.locationAllowed.value = true;
    this.needsPlace.value = false;
    this._suppressAuto = true;
    await preferences.save({ weather: { mode: "city", name: found.name, latitude: found.latitude, longitude: found.longitude } });
    this.query.value = "";
    this.results.value = [];
    this.searchError.value = "";
  }

  /**
   * Keep "here": ask the broker first, then save the mode and read once. A refusal leaves the mode
   * as it was.
   * @returns {Promise<void>}
   */
  async useHere() {
    const allowed = await permissions.request({ system: "weather", permission: "location", front: true });
    if (!allowed) {
      this.locationAllowed.value = false;
      this._suppressAuto = true;
      return;
    }
    this.locationAllowed.value = true;
    this.needsPlace.value = false;
    this._suppressAuto = false;
    const place = placeOf(preferences.saved.value);
    const last = this._lastHere;
    await preferences.save({
      weather: {
        mode: "here",
        name: "",
        latitude: last?.latitude ?? (place.mode === "here" ? place.latitude : 0),
        longitude: last?.longitude ?? (place.mode === "here" ? place.longitude : 0),
      },
    });
    if (place.mode === "here") void this.refresh();
  }

  /** Show the city search for the place already kept, or an empty one. @returns {Promise<void>} */
  async chooseCity() {
    this.locationAllowed.value = true;
    this.needsPlace.value = false;
    this._suppressAuto = true;
    const place = placeOf(preferences.saved.value);
    await preferences.save({
      weather: {
        mode: "city",
        name: place.mode === "city" ? place.name : "",
        latitude: place.mode === "city" ? place.latitude : 0,
        longitude: place.mode === "city" ? place.longitude : 0,
      },
    });
  }

  /**
   * Look a city up after the typing rests; at least two characters.
   * @param {string} text
   */
  setQuery(text) {
    const value = String(text);
    this.query.value = value;
    this.searchError.value = "";
    if (this._searchTimer !== null) clearTimeout(this._searchTimer);
    const generation = ++this._searchGeneration;
    if (value.trim().length < SEARCH_MIN) {
      this.results.value = [];
      this.searching.value = false;
      return;
    }
    this.searching.value = true;
    this._searchTimer = setTimeout(() => {
      this._searchTimer = null;
      void this._search(value, generation);
    }, SEARCH_DEBOUNCE);
  }

  /** @param {string} text @param {number} generation */
  async _search(text, generation) {
    if (typeof fetch !== "function") return;
    const url = geocodeUrl(text, preferences.saved.value?.language ?? "en");
    if (url.length === 0) return;
    try {
      const response = await fetch(url);
      if (generation !== this._searchGeneration) return;
      if (!response.ok) throw new Error("HTTP " + String(response.status));
      const found = parseGeocodeResults(await response.json());
      if (generation !== this._searchGeneration) return;
      this.results.value = found;
      this.searchError.value = "";
    } catch (error) {
      if (generation !== this._searchGeneration) return;
      this.results.value = [];
      this.searchError.value = String(error);
    } finally {
      if (generation === this._searchGeneration) this.searching.value = false;
    }
  }
}

export default new WeatherController();
