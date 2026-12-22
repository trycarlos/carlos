import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeFeatures } from "../engine/chromium/features.ts";

test("the session's features join the shell's instead of replacing them", () => {
  const merged = mergeFeatures(["IsolatedWebApps", "IsolatedWebAppDevMode"], ["--ozone-platform=wayland", "--enable-features=OverlayScrollbar,IsolatedWebApps"]);
  assert.equal(merged.features, "--enable-features=IsolatedWebApps,IsolatedWebAppDevMode,OverlayScrollbar");
  assert.deepEqual(merged.rest, ["--ozone-platform=wayland"]);
});

test("without session features the shell's stay as they were", () => {
  const merged = mergeFeatures(["IsolatedWebApps"], []);
  assert.equal(merged.features, "--enable-features=IsolatedWebApps");
  assert.deepEqual(merged.rest, []);
});

test("the session's disabled features join the shell's", () => {
  const merged = mergeFeatures(["IsolatedWebApps"], ["--disable-features=Translate,AimEnabled", "--no-sandbox"], ["AimEnabled"]);
  assert.equal(merged.disabled, "--disable-features=AimEnabled,Translate");
  assert.deepEqual(merged.rest, ["--no-sandbox"]);
});

test("no disabled features is no flag", () => {
  assert.equal(mergeFeatures(["IsolatedWebApps"], []).disabled, "");
});
