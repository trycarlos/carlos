import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clampZoom, parseUnread, resolveIcon, siteForHost } from "../src/lib/browser.js";

/** @type {import("../../contract.ts").Installed[]} */
const installed = [
  {
    id: "whatsapp",
    kind: "site",
    name: "WhatsApp",
    description: "",
    icon: { name: "app-whatsapp", url: "", file: "", text: "", ink: false },
    color: "#128c4a",
    categories: [],
    layouts: ["phone", "desktop"],
    entry: "https://web.whatsapp.com",
    window: null,
    adapter: null,
    uses: [],
    version: "",
    lock: null,
    home: null,
    source: "catalogue",
    tested: [],
    granted: [],
    refused: [],
    start: false,
    notifications: false,
    addedAt: 1,
    updatedAt: 1,
  },
  {
    id: "instagram",
    kind: "site",
    name: "Instagram",
    description: "",
    icon: { name: "app-instagram", url: "", file: "", text: "", ink: false },
    color: "#c13584",
    categories: [],
    layouts: ["phone", "desktop"],
    entry: "https://www.instagram.com",
    window: null,
    adapter: null,
    uses: [],
    version: "",
    lock: null,
    home: null,
    source: "catalogue",
    tested: [],
    granted: [],
    refused: [],
    start: false,
    notifications: false,
    addedAt: 2,
    updatedAt: 2,
  },
];

describe("siteForHost", () => {
  it("finds the installed site for a host and its www name", () => {
    assert.deepEqual(siteForHost("web.whatsapp.com", installed), { id: "whatsapp", name: "WhatsApp", url: "https://web.whatsapp.com" });
    assert.deepEqual(siteForHost("www.instagram.com", installed), { id: "instagram", name: "Instagram", url: "https://www.instagram.com" });
  });

  it("is null for a site that is not installed", () => {
    assert.equal(siteForHost("example.com", installed), null);
    assert.equal(siteForHost("", installed), null);
  });
});

describe("parseUnread", () => {
  it("reads a leading count, with or without a plus", () => {
    assert.equal(parseUnread("(3) WhatsApp"), 3);
    assert.equal(parseUnread(" (12+) Instagram"), 12);
  });

  it("is zero for a title without one", () => {
    assert.equal(parseUnread("WhatsApp"), 0);
    assert.equal(parseUnread("(many) x"), 0);
  });
});

describe("resolveIcon", () => {
  it("makes a page icon absolute and falls back to favicon.ico", () => {
    assert.equal(resolveIcon("/icon.png", "https://example.com/a"), "https://example.com/icon.png");
    assert.equal(resolveIcon("", "https://example.com/a"), "https://example.com/favicon.ico");
    assert.equal(resolveIcon("", "not a url"), "");
  });
});

describe("clampZoom", () => {
  it("keeps a tab's zoom between a quarter and five", () => {
    assert.equal(clampZoom(1.234), 1.23);
    assert.equal(clampZoom(0), 0.25);
    assert.equal(clampZoom(9), 5);
    assert.equal(clampZoom(Number.NaN), 1);
  });
});
