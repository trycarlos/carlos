import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateThemeVariables } from "@lightstart/light/theme/tokens";
import { isSystemTheme, lightSystemThemeOf } from "../theme/follow.js";
import { systemThemeOf, themeOf } from "../theme/theme.js";

describe("following carlOS's system theme", () => {
  it("mirrors the resolved theme, the second colour's roles included", () => {
    const bold = themeOf("cobalt", { layers: "bold" });
    const value = systemThemeOf(bold);
    assert.equal(value.id, "cobalt");
    assert.equal(value.scheme, "dark");
    assert.equal(value.roles.layer, bold.roles.layer);
    assert.equal(value.roles.layerText, bold.roles.layerText);
    assert.equal(value.roles.layerPrimary, bold.roles.layerPrimary);
    assert.equal(value.apps.cobalt, bold.apps.cobalt);
  });

  it("becomes the same Light theme object the shell applies", () => {
    const value = systemThemeOf(themeOf("palette"));
    const vars = generateThemeVariables(lightSystemThemeOf(value));
    assert.equal(vars["--canvas-background"], "#0abfbc");
    assert.equal(vars["--color-primary"], themeOf("palette").roles.accent);
    assert.equal(vars["--color-layer"], themeOf("palette").roles.layer);
  });

  it("recognises a system theme and refuses anything else", () => {
    assert.equal(isSystemTheme(systemThemeOf(themeOf("night"))), true);
    assert.equal(isSystemTheme(null), false);
    assert.equal(isSystemTheme({ scheme: "sepia", roles: {} }), false);
    assert.equal(isSystemTheme({ scheme: "dark", roles: null }), false);
  });
});
