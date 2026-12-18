import test from "node:test";
import assert from "node:assert/strict";
import {
  LOCK_CHOICES,
  SCREEN_OFF_CHOICES,
  SLEEP_AFTER_CHOICES,
  carlosPackage,
  choiceLabel,
  clampLevel,
  convertsAhead,
  convertsOnOpen,
  usesNativePlayback,
  formatCount,
  formatUptime,
  gigabytes,
  otherUpdates,
  pageAvailable,
  pageFromRoute,
  pinError,
  relativeTime,
  restartNeeded,
  securitySummary,
  shownLine,
  signalShown,
  stateWords,
  summaryFor,
  updateNotes,
  updatesPhase,
  updateVersion,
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

test("sleep after offers 30 seconds, a minute, five, fifteen, or never", () => {
  assert.deepEqual(SLEEP_AFTER_CHOICES.map((choice) => choice[0]), [30, 60, 300, 900, 0]);
  assert.equal(choiceLabel(SLEEP_AFTER_CHOICES, 30, "fallback"), "30 seconds");
  assert.equal(choiceLabel(SLEEP_AFTER_CHOICES, 0, "fallback"), "Never");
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

test("a PIN is four to twelve digits and both boxes match", () => {
  assert.equal(pinError("1234", "1234"), "");
  assert.equal(pinError("", ""), "");
  assert.equal(pinError("1234", "1235"), "The two PINs differ.");
  assert.equal(pinError("12", "12"), "A PIN is 4 to 12 digits.");
  assert.equal(pinError("12ab", "12ab"), "A PIN is 4 to 12 digits.");
  assert.equal(pinError("1234567890123", "1234567890123"), "A PIN is 4 to 12 digits.");
});

test("a Settings route names a registered page, and video choices default to on", () => {
  assert.equal(pageFromRoute("/videos"), "videos");
  assert.equal(pageFromRoute("/privacy"), "privacy");
  assert.equal(pageFromRoute("/not-a-page"), null);
  assert.equal(pageFromRoute("videos"), null);
  assert.equal(convertsOnOpen(null), true);
  assert.equal(convertsOnOpen({}), true);
  assert.equal(convertsOnOpen({ convertOnOpen: false }), false);
  assert.equal(convertsAhead(null), true);
  assert.equal(convertsAhead({}), true);
  assert.equal(convertsAhead({ convertAhead: false }), false);
});

test("Sound is shown only when a speaker is present, and Look always", () => {
  assert.equal(pageAvailable("sound", null), false);
  assert.equal(pageAvailable("sound", { present: true, level: 1, muted: false }), true);
  assert.equal(visiblePages({ present: false, level: 0, muted: false }).some((entry) => entry.id === "sound"), false);
  assert.equal(visiblePages({ present: true, level: 0, muted: false }).some((entry) => entry.id === "look"), true);
  assert.equal(pageAvailable("bluetooth", null, false), false);
  assert.equal(pageAvailable("bluetooth", null, true), true);
  assert.equal(visiblePages({ present: true, level: 0, muted: false }, undefined, false).some((entry) => entry.id === "bluetooth"), false);
});

test("the updates line follows the update's state", () => {
  /** @type {import("../../backend/contract.ts").Updates} */
  const base = { current: "20261120", available: "", state: "idle", message: "", checked: 0, server: "http://x/", channel: "stable", changes: [], previous: "" };
  /** @param {Partial<import("../../backend/contract.ts").Updates>} patch */
  const withState = (patch) => ({ ...base, ...patch });
  assert.equal(updatesState(base), "carlOS 20261120 · Up to date", "the version it runs, and that it is up to date");
  assert.equal(updatesState({ ...base, current: "" }), "Up to date");
  assert.equal(updatesState(withState({ available: "0.3.2" })), "carlOS 0.3.2 available");
  assert.equal(updatesState(withState({ available: "0.3.2-r0" })), "carlOS 0.3.2 available");
  assert.equal(updatesState(withState({ state: "checking" })), "Checking…");
  assert.equal(updatesState(withState({ state: "installing" })), "Installing…");
  assert.equal(updatesState(withState({ state: "installed", available: "0.3.2" })), "Restart to finish");
  assert.equal(updatesState(withState({ state: "error", message: "offline" })), "Couldn't check");
});

test("the updates line counts the changes when no carlos version is named", () => {
  /** @type {import("../../backend/contract.ts").Updates} */
  const base = { current: "1", available: "", state: "idle", message: "", checked: 0, server: "", channel: "stable", changes: [], previous: "" };
  const changes = [
    { name: "carlos", from: "0.2.0-r2", to: "0.2.0-r3" },
    { name: "musl", from: "1.2.5-r0", to: "1.2.5-r1" },
  ];
  assert.equal(updatesState({ ...base, changes }), "2 updates available");
  assert.equal(updatesState({ ...base, changes: [changes[0]] }), "1 update available");
  assert.equal(updatesState({ ...base, available: "0.3.0", changes }), "carlOS 0.3.0 available");
});

test("a version hides the r0 package release and keeps any other", () => {
  assert.equal(updateVersion("0.3.2-r0"), "0.3.2");
  assert.equal(updateVersion("0.3.2-r1"), "0.3.2-r1");
  assert.equal(updateVersion("0.3.2"), "0.3.2");
});

test("carlOS's own packages are folded into its update, the rest listed", () => {
  assert.equal(carlosPackage("carlos"), true);
  assert.equal(carlosPackage("carlos-ui"), true);
  assert.equal(carlosPackage("postmarketos-ui-carlos"), true);
  assert.equal(carlosPackage("musl"), false);
  const changes = [
    { name: "carlos", from: "0.3.1-r0", to: "0.3.2-r0" },
    { name: "carlos-ui", from: "1", to: "2" },
    { name: "musl", from: "1.2.5-r0", to: "1.2.5-r1" },
    { name: "linux-postmarketos", from: "6.12", to: "6.13" },
  ];
  assert.deepEqual(otherUpdates(changes).map((change) => change.name), ["musl", "linux-postmarketos"]);
});

test("a restart is needed only for what the session uses", () => {
  assert.equal(restartNeeded([{ name: "musl" }, { name: "carlos" }]), false);
  assert.equal(restartNeeded([{ name: "chromium" }]), true);
  assert.equal(restartNeeded([{ name: "mesa-vulkan" }]), true);
  assert.equal(restartNeeded([{ name: "linux-postmarketos-qcom" }]), true);
  assert.equal(restartNeeded([{ name: "linux-firmware-qcom" }]), true);
  assert.equal(restartNeeded([{ name: "firmware-qcom" }]), true);
  assert.equal(restartNeeded([]), false);
  assert.equal(restartNeeded(undefined), false);
});

test("the Updates page chooses its hero from the state and the changes", () => {
  /** @type {import("../../backend/contract.ts").Updates} */
  const base = { current: "1", available: "", state: "idle", message: "", checked: 0, server: "", channel: "stable", changes: [], previous: "" };
  /** @param {Partial<import("../../backend/contract.ts").Updates>} patch */
  const withState = (patch) => ({ ...base, ...patch });
  const system = [{ name: "musl", from: "1.2.5-r0", to: "1.2.5-r1" }];
  const session = [{ name: "chromium", from: "1", to: "2" }];
  assert.equal(updatesPhase(base), "upToDate");
  assert.equal(updatesPhase(withState({ state: "checking" })), "checking");
  assert.equal(updatesPhase(withState({ state: "installing" })), "installing");
  assert.equal(updatesPhase(withState({ state: "error" })), "error");
  assert.equal(updatesPhase(withState({ available: "2" })), "available");
  assert.equal(updatesPhase(withState({ changes: system })), "system", "changes with no carlOS version are offered");
  assert.equal(updatesPhase(withState({ changes: [{ name: "carlos", from: "1", to: "2" }] })), "upToDate", "carlOS's own package is not a system update");
  assert.equal(updatesPhase(withState({ state: "installed", available: "2" })), "restart");
  assert.equal(updatesPhase(withState({ state: "installed", changes: session })), "restart", "a session package waits for a restart");
  assert.equal(updatesPhase(withState({ state: "installed", changes: system })), "upToDate", "only other packages need no restart");
});

test("release notes become plain blocks without their first title", () => {
  const notes = "# carlOS 0.3.2\n\n## Faster\n\nA quicker shell.\nand a calmer home.\n\n- One\n- Two\n";
  assert.deepEqual(updateNotes(notes), [
    { kind: "heading", text: "Faster" },
    { kind: "paragraph", text: "A quicker shell. and a calmer home." },
    { kind: "list", items: ["One", "Two"] },
  ]);
  assert.deepEqual(updateNotes(""), []);
});

test("the security summary names the unlock", () => {
  assert.equal(securitySummary(null), "");
  assert.equal(securitySummary({ encrypted: false, unlock: "none" }), "Not encrypted");
  assert.equal(securitySummary({ encrypted: true, unlock: "tpm" }), "Encrypted");
  assert.equal(securitySummary({ encrypted: true, unlock: "tpm+pin" }), "Encrypted");
});

test("a list summary is built from what the page knows", () => {
  /** @type {Parameters<typeof summaryFor>[1]} */
  const state = {
    network: { interfaces: [{ name: "enp0s2", kind: "wired", state: "routable", mac: "", addresses: [], gateway: "", method: "" }], dns: [], online: true },
    bluetooth: null,
    hotspot: null,
    display: { outputs: [{ name: "Virtual-1", description: "", current: { width: 1920, height: 1200, refresh: 60 }, modes: [], scale: 1 }] },
    brightness: { present: true, level: 60 },
    sound: { present: true, level: 40, muted: false },
    privacy: { blocking: true, hosts: 10 },
    security: { encrypted: true, unlock: "tpm" },
    updates: { current: "1", available: "", state: "idle", message: "", checked: 0, server: "", channel: "stable", changes: [], previous: "" },
    about: { name: "carlOS", version: "1", sealed: true, hostname: "", kernel: "", uptime: 0, memory: { total: 0, available: 0 }, storage: { total: 0, free: 0 } },
  };
  assert.equal(summaryFor("network", state), "Wired · connected");
  assert.equal(summaryFor("display", state), "brightness 60% · 1920×1200 · 100%");
  assert.equal(summaryFor("sound", state), "speaker · 40%");
  assert.equal(summaryFor("privacy", state), "Blocking · 10 hosts");
  assert.equal(summaryFor("security", state), "Encrypted");
  assert.equal(summaryFor("about", state), "carlOS 1 · sealed");
});

test("native playback requires explicit opt-in and ignores conversion settings", () => {
  assert.equal(usesNativePlayback(null), false);
  assert.equal(usesNativePlayback({ convertOnOpen: true }), false);
  assert.equal(usesNativePlayback({ nativePlayback: "true" }), false);
  assert.equal(usesNativePlayback({ nativePlayback: true, convertAhead: false }), true);
});
