import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateThemeVariables } from "@lightstart/light/theme/tokens";
import { appColorIn, contrast, derive, distance, hexColor, lightThemeOf, markOn, markTone, packageThemeOf, themeOf } from "../theme/theme.js";
import { DEFAULT_THEME, THEMES } from "../theme/themes.js";

describe("the themes", () => {
  it("start on Cobalt, and an unknown id is Cobalt", () => {
    assert.equal(DEFAULT_THEME, "cobalt");
    assert.equal(themeOf(undefined).id, "cobalt");
    assert.equal(themeOf("neon").id, "cobalt");
    assert.equal(themeOf("palette").roles.ground, "#0abfbc");
  });

  it("each keep their text readable: text and dim text 4.5:1, faint text and the accent 3:1, text on the accent 4.5:1 (Night's and Day's hand-tuned faint grey and blue accent aside)", () => {
    for (const theme of Object.values(THEMES)) {
      const roles = theme.roles;
      assert.ok(contrast(roles.text, roles.ground) >= 4.5, theme.id + " text");
      assert.ok(contrast(roles.text2, roles.ground) >= 4.5, theme.id + " text2");
      if (theme.id !== "day") assert.ok(contrast(roles.text3, roles.ground) >= 3, theme.id + " text3");
      assert.ok(contrast(roles.accent, roles.ground) >= 3, theme.id + " accent");
      if (theme.id !== "night" && theme.id !== "day") assert.ok(contrast(roles.onAccent, roles.accent) >= 4.5, theme.id + " on the accent");
    }
  });

  it("derive in the page exactly as the design system does", () => {
    for (const theme of Object.values(THEMES)) {
      if (theme.id === "night" || theme.id === "day") continue;
      assert.deepEqual(derive(theme), theme.roles, theme.id);
    }
  });

  it("let the address bar try a ground and an ink, deriving every role again", () => {
    const tried = themeOf("cobalt", { ground: "112233", ink: "ffffff" });
    assert.equal(tried.roles.ground, "#112233");
    assert.equal(tried.roles.text, "#ffffff");
    assert.equal(tried.scheme, "dark");
    assert.ok(contrast(tried.roles.text2, tried.roles.ground) >= 4.5);
    assert.equal(themeOf("cobalt", { ground: "f4f4f4", ink: "111111" }).scheme, "light");
  });

  it("become a Light theme, its roles and app palette under Light's names", () => {
    const vars = generateThemeVariables(lightThemeOf(THEMES.palette));
    assert.equal(vars["--canvas-background"], "#0abfbc");
    assert.equal(vars["--color-on-primary"], THEMES.palette.roles.onAccent);
    assert.equal(vars["--color-cobalt"], "#0abfbc", "Palette recolours the tiles");
    assert.equal(vars["--color-app-browser"], "#0abfbc", "an app's tile follows its palette colour");
    assert.equal(vars["--text-color"], THEMES.palette.roles.text);
  });

  it("give a lock screen or a home its few colours, the app palette and the lock's typeface", () => {
    const given = packageThemeOf(THEMES.cobalt, { font: "Selawik", fontUrl: "" });
    assert.equal(given.ground, "#2457c5");
    assert.equal(given.ink, "#f3ead8");
    assert.equal(given.inkDim, THEMES.cobalt.roles.text2);
    assert.equal(given.font, "Selawik");
  });
});

describe("the second colour", () => {
  const styles = /** @type {const} */ (["calm", "bold"]);

  it("keeps every layer readable on every preset in both styles", () => {
    for (const theme of Object.values(THEMES)) {
      for (const style of styles) {
        const roles = themeOf(theme.id, { layers: style }).roles;
        const name = theme.id + " " + style;
        assert.ok(contrast(roles.layerText, roles.layer) >= 4.5, name + " layerText");
        assert.ok(contrast(roles.layerText2, roles.layer) >= 4.5, name + " layerText2");
        assert.ok(contrast(roles.layerPrimary, roles.layer) >= 3, name + " layerPrimary");
        assert.ok(contrast(roles.onLayerPrimary, roles.layerPrimary) >= 4.5, name + " onLayerPrimary");
      }
    }
  });

  it("is warm espresso on Cobalt Calm, cream on Cobalt Bold, and Night's accent on Night Bold", () => {
    assert.equal(themeOf("cobalt").roles.layer, "#2a2320");
    assert.equal(themeOf("cobalt", { layers: "bold" }).roles.layer, "#f3ead8");
    assert.equal(themeOf("night", { layers: "bold" }).roles.layer, THEMES.night.accent);
    assert.equal(themeOf("palette").roles.layer, "#fbf7ef", "a light ground's Calm layer is paper");
  });

  it("becomes Light's layer variables under their exact names", () => {
    const vars = generateThemeVariables(lightThemeOf(themeOf("cobalt", { layers: "bold" })));
    for (const name of ["--color-layer", "--color-layer-text", "--color-layer-text-secondary", "--color-layer-quiet", "--color-layer-primary", "--color-on-layer-primary"]) {
      assert.equal(typeof vars[name], "string", name);
    }
    assert.equal(vars["--color-layer"], "#f3ead8");
  });
});

describe("the contrast rule for marks", () => {
  it("draws a colour that vanishes on the ground as a glyph in the ink", () => {
    assert.equal(markOn("#0050ef", THEMES.cobalt.roles.ground), "ink", "the Browser on Cobalt");
    assert.equal(markOn("#0abfbc", THEMES.palette.roles.ground), "ink", "teal on teal");
    assert.equal(markOn("#f0a30a", THEMES.cobalt.roles.ground), "square", "Files stands clear");
    assert.equal(markOn("#d80073", THEMES.cobalt.roles.ground), "square", "Music's magenta is as dark as cobalt but its hue stands clear");
    assert.equal(markOn("#0b0e14", THEMES.night.roles.ground), "ink", "Terminal on Night");
    assert.equal(markOn("var(--color-teal)", THEMES.cobalt.roles.ground), "square", "a colour it cannot read keeps its square");
  });

  it("gives a mark that vanishes a square in a tone of the ground, told apart on every preset", () => {
    for (const theme of Object.values(THEMES)) {
      const { ground, text } = theme.roles;
      const tone = markTone(ground, text);
      const [a, b] = [hexColor(tone), hexColor(ground)];
      assert.ok(a !== null && b !== null, theme.id);
      assert.ok(distance(a, b) >= 30, theme.id + ": " + tone + " on " + ground);
    }
  });

  it("measures how far apart colours look, hue included", () => {
    assert.equal(Math.round(distance("#ffffff", "#ffffff")), 0);
    assert.ok(distance("#000000", "#ffffff") > 99);
  });

  it("maps an app's palette colour to the theme's own", () => {
    assert.equal(appColorIn("#0050ef", THEMES.palette), "#0abfbc");
    assert.equal(appColorIn("#0050EF", THEMES.cobalt), "#0050ef");
    assert.equal(appColorIn("#123456", THEMES.palette), "#123456");
  });
});
