import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { forecastUrl, geocodeUrl, parseGeocodeResults, parseWeather, roundCoordinate } from "../src/lib/weather.js";

describe("the weather's forecast URL", () => {
  it("is empty when there is no place", () => {
    assert.equal(forecastUrl(null), "");
    assert.equal(forecastUrl({ mode: "off", name: "", latitude: 0, longitude: 0 }), "");
    assert.equal(forecastUrl({ mode: "city", name: "", latitude: Number.NaN, longitude: Number.NaN }), "");
  });

  it("uses the chosen coordinates and language", () => {
    const url = forecastUrl({ mode: "city", name: "Lisbon", latitude: 38.7, longitude: -9.1 }, "pt");
    assert.match(url, /^https:\/\/api\.open-meteo\.com\/v1\/forecast\?/);
    assert.match(url, /latitude=38\.7/);
    assert.match(url, /longitude=-9\.1/);
    assert.match(url, /current=temperature_2m,weather_code/);
    assert.match(url, /lang=pt/);
  });
});

describe("the place read from the GPS", () => {
  it("rounds both coordinates to a tenth of a degree", () => {
    assert.equal(roundCoordinate(38.7223), 38.7);
    assert.equal(roundCoordinate(-9.1393), -9.1);
    assert.equal(roundCoordinate(-9.16), -9.2);
  });
});

describe("the geocoding search", () => {
  it("needs at least two characters", () => {
    assert.equal(geocodeUrl("a"), "");
    assert.match(geocodeUrl("Lisboa", "pt"), /language=pt/);
    assert.match(geocodeUrl("Lisboa"), /name=Lisboa/);
  });

  it("labels each place name, admin1 and country", () => {
    const found = parseGeocodeResults({
      results: [
        { id: 1, name: "Lisbon", admin1: "Lisbon", country: "Portugal", latitude: 38.7, longitude: -9.1 },
        { id: 2, name: "Nowhere", latitude: 1, longitude: 2 },
      ],
    });
    assert.deepEqual(found.map((entry) => entry.label), ["Lisbon, Lisbon, Portugal", "Nowhere"]);
  });
});

describe("parseWeather", () => {
  it("keeps the rounded temperature, the icon and the place's name", () => {
    assert.deepEqual(parseWeather({ current: { temperature_2m: 21.6, weather_code: 0 } }, "Here"), {
      temp: 22,
      code: 0,
      icon: "sun",
      place: "Here",
    });
  });
});
