/**
 * @file The weather Start and the lock screen show: Open-Meteo's current temperature and code for
 * one place, turned into a whole degree and an icon name. Refreshed every half hour, and again
 * after five minutes when a fetch fails.
 */

import { localeOf } from "./locale.js";

export const PLACE = Object.freeze({ place: "Rio de Janeiro", latitude: -22.9068, longitude: -43.1729 });
export const REFRESH = 30 * 60 * 1000;
export const RETRY = 5 * 60 * 1000;

/** @typedef {{ temp: number, code: number, icon: string, place: string }} Weather */

/** @param {number} code a WMO weather code */
export const iconFor = (code) => {
  if (code <= 1) return "sun";
  if (code <= 48) return "cloud";
  if (code <= 67) return "rain";
  if (code <= 77) return "snow";
  if (code <= 82) return "rain";
  if (code <= 86) return "snow";
  if (code >= 95) return "storm";
  return "cloud";
};

/** The forecast's URL for the place. */
export const forecastUrl = () =>
  "https://api.open-meteo.com/v1/forecast?latitude=" + encodeURIComponent(String(PLACE.latitude)) +
  "&longitude=" + encodeURIComponent(String(PLACE.longitude)) + "&current=temperature_2m,weather_code&timezone=auto";

/**
 * @param {unknown} data Open-Meteo's answer
 * @returns {Weather | null}
 */
export const parseWeather = (data) => {
  if (typeof data !== "object" || data === null) return null;
  const current = /** @type {{ current?: unknown }} */ (data).current;
  if (typeof current !== "object" || current === null) return null;
  const { temperature_2m: temperature, weather_code: code } = /** @type {{ temperature_2m?: unknown, weather_code?: unknown }} */ (current);
  if (typeof temperature !== "number" || typeof code !== "number") return null;
  return { temp: Math.round(temperature), code, icon: iconFor(code), place: PLACE.place };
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
