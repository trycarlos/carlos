import test from "node:test";
import assert from "node:assert/strict";
import {
  LOCK_CHOICES,
  SCREEN_OFF_CHOICES,
  choiceLabel,
  clampLevel,
  formatCount,
  formatUptime,
  gigabytes,
  pageAvailable,
  pinError,
  relativeTime,
  securitySummary,
  shownLine,
  signalShown,
  stateWords,
  summaryFor,
  updatesState,
  visiblePages,
} from "../src/lib/settings.js";

test("uptime is written in the largest units it has", () => {
  assert.equal(formatUptime(0), "0s");
  assert.equal(formatUptime(59), "59s");
  assert.equal(formatUptime(61), "1m 1s");
  assert.equal(formatUptime(3661), "1h 1m 1s");
  assert.equal(formatUptime(90061), "1d 1h 1m 1s");
  assert.equal(formatUptime(-3), "0s");
});

test("the shown line names the system the page runs on", () => {
  assert.equal(shownLine({ hostname: "carlos", kernel: "6.12.1", uptime: 61 }), "carlOS · carlos · 6.12.1 · up 1m 1s");
});

test("storage is one decimal of a gigabyte", () => {
  assert.equal(gigabytes(0), "0.0 GB");
  assert.equal(gigabytes(1024 * 1024 * 1024 * 2.5), "2.5 GB");
  assert.equal(gigabytes(-1), "0.0 GB");
});

test("relative times are measured from the given now", () => {
  const now = 1_700_000_000_000;
  assert.equal(relativeTime(now, now), "just now");
  assert.equal(relativeTime(now + 5000, now), "just now");
  assert.equal(relativeTime(now - 60_000, now), "1 minute ago");
  assert.equal(relativeTime(now - 120_000, now), "2 minutes ago");
  assert.equal(relativeTime(now - 3_600_000, now), "1 hour ago");
  assert.equal(relativeTime(now - 86_400_000, now), "1 day ago");
});

test("choice labels fall back for a value the list does not know", () => {
  assert.equal(choiceLabel(SCREEN_OFF_CHOICES, 60, "never"), "1 minute");
  assert.equal(choiceLabel(LOCK_CHOICES, "power-key", "never"), "Only with the power key");
  assert.equal(choiceLabel(LOCK_CHOICES, "nope", "fallback"), "fallback");
});

test("a level is rounded and kept inside its range", () => {
  assert.equal(clampLevel(12.6, 1), 13);
  assert.equal(clampLevel(-4, 0), 0);
  assert.equal(clampLevel(140, 1), 100);
});

test("state words replace the kernel's dashes", () => {
  assert.equal(stateWords("no-carrier"), "no carrier");
  assert.equal(stateWords(""), "unknown");
});

test("the signal arcs light with its strength", () => {
  assert.deepEqual(signalShown(10), [false, false, false]);
  assert.deepEqual(signalShown(60), [true, true, false]);
  assert.deepEqual(signalShown(90), [true, true, true]);
});

test("counts are grouped in English", () => {
  assert.equal(formatCount(80412), "80,412");
});

test("a PIN is four to thirty-two digits and both boxes match", () => {
  assert.equal(pinError("1234", "1234"), "");
  assert.equal(pinError("", ""), "");
  assert.equal(pinError("1234", "1235"), "The two PINs differ.");
  assert.equal(pinError("12", "12"), "A PIN is 4 to 32 digits.");
  assert.equal(pinError("12ab", "12ab"), "A PIN is 4 to 32 digits.");
});

test("Sound is shown only when a speaker is present, and Look always", () => {
  assert.equal(pageAvailable("sound", null), false);
  assert.equal(pageAvailable("sound", { present: true, level: 1, muted: false }), true);
  assert.equal(visiblePages({ present: false, level: 0, muted: false }).some((entry) => entry.id === "sound"), false);
  assert.equal(visiblePages({ present: true, level: 0, muted: false }).some((entry) => entry.id === "look"), true);
});

test("the updates line follows the update's state", () => {
  /** @type {import("../../contract.ts").Updates} */
  const base = { current: "20261120", available: "", state: "idle", message: "", checked: 0, server: "http://x/", channel: "stable", changes: [], previous: "" };
  /** @param {Partial<import("../../contract.ts").Updates>} patch */
  const withState = (patch) => ({ ...base, ...patch });
  assert.equal(updatesState(base), "Up to date");
  assert.equal(updatesState(withState({ available: "20261201" })), "Version 20261201 is available");
  assert.equal(updatesState(withState({ state: "checking" })), "Checking…");
  assert.equal(updatesState(withState({ state: "installing" })), "Installing…");
  assert.equal(updatesState(withState({ state: "installed", available: "20261201" })), "Version 20261201 is installed: restart to use it");
  assert.equal(updatesState(withState({ state: "error", message: "" })), "Could not check: unknown error");
  assert.equal(updatesState(withState({ state: "error", message: "offline" })), "Could not check: offline");
});

test("the updates line counts the changes when no carlos version is named", () => {
  /** @type {import("../../contract.ts").Updates} */
  const base = { current: "1", available: "", state: "idle", message: "", checked: 0, server: "", channel: "stable", changes: [], previous: "" };
  const changes = [
    { name: "carlos", from: "0.2.0-r2", to: "0.2.0-r3" },
    { name: "musl", from: "1.2.5-r0", to: "1.2.5-r1" },
  ];
  assert.equal(updatesState({ ...base, changes }), "2 updates are available");
  assert.equal(updatesState({ ...base, changes: [changes[0]] }), "1 update is available");
  assert.equal(updatesState({ ...base, available: "0.3.0", changes }), "Version 0.3.0 is available");
});

test("the security summary names the unlock", () => {
  assert.equal(securitySummary(null), "");
  assert.equal(securitySummary({ encrypted: false, unlock: "none" }), "Not encrypted");
  assert.equal(securitySummary({ encrypted: true, unlock: "tpm" }), "Encrypted · TPM");
  assert.equal(securitySummary({ encrypted: true, unlock: "tpm+pin" }), "Encrypted · PIN");
});

test("a list summary is built from what the page knows", () => {
  /** @type {Parameters<typeof summaryFor>[1]} */
  const state = {
    network: { interfaces: [{ name: "enp0s2", kind: "wired", state: "routable", mac: "", addresses: [], gateway: "", method: "" }], dns: [], online: true },
    display: { outputs: [{ name: "Virtual-1", description: "", current: { width: 1920, height: 1200, refresh: 60 }, modes: [], scale: 1 }] },
    brightness: { present: true, level: 60 },
    sound: { present: true, level: 40, muted: false },
    privacy: { blocking: true, hosts: 10, permissions: [] },
    security: { encrypted: true, unlock: "tpm" },
    updates: { current: "1", available: "", state: "idle", message: "", checked: 0, server: "", channel: "stable", changes: [], previous: "" },
    about: { name: "carlOS", version: "1", sealed: true, hostname: "", kernel: "", uptime: 0, memory: { total: 0, available: 0 }, storage: { total: 0, free: 0 } },
  };
  assert.equal(summaryFor("network", state), "Wired · connected");
  assert.equal(summaryFor("display", state), "brightness 60% · 1920×1200 · 100%");
  assert.equal(summaryFor("sound", state), "speaker · 40%");
  assert.equal(summaryFor("privacy", state), "Blocking · 10 hosts");
  assert.equal(summaryFor("security", state), "Encrypted · TPM");
  assert.equal(summaryFor("about", state), "carlOS 1 · sealed");
});
