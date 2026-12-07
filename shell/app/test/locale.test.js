import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  chooseZone,
  clockText,
  formatSettings,
  hourCycleOf,
  localeOf,
  sampleFormat,
  zoneLabel,
  zoneOffsetMinutes,
} from "../src/lib/locale.js";

/** @param {{ region?: string, hourCycle?: string, timeZone?: string }} format */
const setFormat = (format) => {
  formatSettings.value = { region: "", hourCycle: "", timeZone: "", ...format };
};

/** @param {string} text @returns {string} */
const plain = (text) => text.replace(/\u202f/g, " ").replace(/\u00a0/g, " ");

describe("the locale of the formats", () => {
  afterEach(() => setFormat({}));

  it("follows the language when no region is chosen", () => {
    assert.equal(localeOf("en", ""), "en-GB");
    assert.equal(localeOf("pt", ""), "pt-BR");
  });

  it("takes the region when there is one", () => {
    assert.equal(localeOf("en", "en-US"), "en-US");
    assert.equal(localeOf("pt", "pt-PT"), "pt-PT");
  });
});

describe("the clock", () => {
  afterEach(() => setFormat({}));

  it("writes 1:05 PM in the United States with the 12-hour clock", () => {
    setFormat({ region: "en-US", hourCycle: "h12" });
    const text = plain(clockText(new Date(2026, 11, 7, 13, 5)));
    assert.equal(text, "1:05 PM");
  });

  it("writes 13:05 in Brazil with the 24-hour clock", () => {
    setFormat({ region: "pt-BR", hourCycle: "h23" });
    assert.equal(clockText(new Date(2026, 11, 7, 13, 5)), "13:05");
  });

  it("takes the region's own clock when the person has not chosen one", () => {
    assert.equal(hourCycleOf("en-US"), "h12");
    assert.equal(hourCycleOf("en-GB"), "h23");
    setFormat({ region: "en-US" });
    assert.equal(plain(clockText(new Date(2026, 11, 7, 13, 5))), "1:05 PM");
  });

  it("shows a chosen zone's time", () => {
    setFormat({ region: "en-GB", hourCycle: "h23", timeZone: "America/Sao_Paulo" });
    assert.equal(clockText(new Date(Date.UTC(2026, 0, 7, 15, 5))), "12:05");
  });
});

describe("a region's example", () => {
  it("writes the date, the time and the number as Portuguese (Brazil) does", () => {
    assert.equal(sampleFormat("pt-BR"), "07/12/2026 · 13:05 · 1.234,5");
  });

  it("writes them as the United States does", () => {
    assert.equal(plain(sampleFormat("en-US")), "12/07/2026 · 1:05 PM · 1,234.5");
  });
});

describe("time zones", () => {
  it("reads a zone's offset in minutes", () => {
    assert.equal(zoneOffsetMinutes("America/Sao_Paulo", new Date(Date.UTC(2026, 0, 7))), -180);
  });

  it("chooses the network country's zone with the network's offset", () => {
    const zones = ["America/Noronha", "America/Sao_Paulo", "America/Manaus"];
    assert.equal(chooseZone(zones, -180, new Date(Date.UTC(2026, 0, 7))), "America/Sao_Paulo");
    assert.equal(chooseZone(zones, null), "America/Noronha");
  });

  it("writes a zone as a city and its offset", () => {
    assert.equal(zoneLabel("America/Sao_Paulo", new Date(Date.UTC(2026, 0, 7))), "Sao Paulo · GMT−3");
  });
});
