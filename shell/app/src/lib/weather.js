/**
 * @file The weather Start and the lock screen show: Open-Meteo's current temperature and code for
 * the place the person chose, turned into a whole degree and an icon name. Refreshed every half
 * hour, and again after five minutes when a fetch fails. A "here" place is the modem's GPS reading
 * rounded to a tenth of a degree before anything leaves the phone, and a city is found through
 * Open-Meteo's geocoding API.
 */

import { language } from "@lightstart/i18n";
import { localeOf } from "./locale.js";

export const REFRESH = 30 * 60 * 1000;
export const RETRY = 5 * 60 * 1000;

/** @typedef {{ mode: "off" | "city" | "here", name: string, latitude: number, longitude: number }} WeatherPlace */
/** @typedef {{ temp: number, code: number, icon: string, place: string }} Weather */
/** @typedef {{ id: string, name: string, latitude: number, longitude: number, label: string }} FoundPlace */

/** The two-letter language Open-Meteo writes text in. @param {string} [lang] @returns {string} */
const langCode = (lang = language()) => (lang.slice(0, 2).toLowerCase() === "pt" ? "pt" : "en");

/**
 * A coordinate rounded to a tenth of a degree (about 11 km): what leaves the phone for "here".
 * @param {number} value
 * @returns {number}
 */
export const roundCoordinate = (value) => Math.round(Number(value) * 10) / 10;

/** @param {unknown} code a WMO weather code */
export const iconFor = (code) => {
  if (typeof code !== "number") return "cloud";
  if (code <= 1) return "sun";
  if (code <= 48) return "cloud";
  if (code <= 67) return "rain";
  if (code <= 77) return "snow";
  if (code <= 82) return "rain";
  if (code <= 86) return "snow";
  if (code >= 95) return "storm";
  return "cloud";
};

/**
 * Whether a place has coordinates to ask the forecast by.
 * @param {unknown} place
 * @returns {place is WeatherPlace}
 */
const hasCoordinates = (place) =>
  typeof place === "object" && place !== null &&
  Number.isFinite(Number(/** @type {{ latitude?: unknown }} */ (place).latitude)) &&
  Number.isFinite(Number(/** @type {{ longitude?: unknown }} */ (place).longitude));

/**
 * The forecast's URL for the chosen coordinates and the interface's language, or "" when there is
 * no place to ask by (weather off, or a city not picked yet).
 * @param {WeatherPlace | null | undefined} place
 * @param {string} [lang]
 * @returns {string}
 */
export const forecastUrl = (place, lang = language()) => {
  if (!hasCoordinates(place) || place.mode === "off") return "";
  return "https://api.open-meteo.com/v1/forecast?latitude=" + encodeURIComponent(String(place.latitude)) +
    "&longitude=" + encodeURIComponent(String(place.longitude)) +
    "&current=temperature_2m,weather_code&timezone=auto&lang=" + encodeURIComponent(langCode(lang));
};

/**
 * The geocoding search's URL, or "" when the words are too short to look up.
 * @param {string} query
 * @param {string} [lang]
 * @returns {string}
 */
export const geocodeUrl = (query, lang = language()) => {
  const term = String(query).trim();
  if (term.length < 2) return "";
  return "https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(term) +
    "&count=8&language=" + encodeURIComponent(langCode(lang)) + "&format=json";
};

/**
 * The places Open-Meteo's geocoding answer holds, each labelled "name, admin1, country".
 * @param {unknown} data
 * @returns {FoundPlace[]}
 */
export const parseGeocodeResults = (data) => {
  if (typeof data !== "object" || data === null) return [];
  const results = /** @type {{ results?: unknown }} */ (data).results;
  if (!Array.isArray(results)) return [];
  /** @type {FoundPlace[]} */
  const found = [];
  for (const entry of results) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = /** @type {Record<string, unknown>} */ (entry);
    const name = typeof record["name"] === "string" ? record["name"] : "";
    const latitude = Number(record["latitude"]);
    const longitude = Number(record["longitude"]);
    if (name.length === 0 || !Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
    const label = [name, record["admin1"], record["country"]]
      .filter((part) => typeof part === "string" && part.trim().length > 0)
      .join(", ");
    found.push({ id: String(record["id"] ?? label), name, latitude, longitude, label });
  }
  return found;
};

/**
 * @param {unknown} data Open-Meteo's answer
 * @param {string} [place] the place's name for the line
 * @returns {Weather | null}
 */
export const parseWeather = (data, place = "") => {
  if (typeof data !== "object" || data === null) return null;
  const current = /** @type {{ current?: unknown }} */ (data).current;
  if (typeof current !== "object" || current === null) return null;
  const { temperature_2m: temperature, weather_code: code } = /** @type {{ temperature_2m?: unknown, weather_code?: unknown }} */ (current);
  if (typeof temperature !== "number" || typeof code !== "number") return null;
  return { temp: Math.round(temperature), code, icon: iconFor(code), place };
};

/**
 * "Tuesday 1 December", "terça-feira 1 de dezembro".
 * @param {Date} date
 * @returns {string}
 */
export const longDate = (date) => {
  const parts = new Intl.DateTimeFormat(localeOf(), { weekday: "long", day: "numeric", month: "long" }).formatToParts(date);
  /** @param {string} type */
  const value = (type) => parts.find((part) => part.type === type)?.value ?? "";
  return [value("weekday"), value("day"), value("month")].filter((part) => part.length > 0).join(" ");
};
