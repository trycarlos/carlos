// Builds the design system canvas, and writes the tokens: design/system/tokens.css (the canvases,
// Night), shell/app/src/styles/tokens.css (the shell's static properties: type, layout, motion) and
// packages/carlos-ui/theme/themes.js (every theme as data, which the shell applies at run time).
import { writeFileSync } from "node:fs";
import { css, shellCss, themesModule } from "./tokens.mjs";
import { layoutCanvas } from "@lightstart/design";
import { prerenderBoards } from "./prerender.mjs";
import directions from "./directions.mjs";

const tokensCss = css("night");
writeFileSync("tokens.css", tokensCss);
writeFileSync("tokens-day.css", css("day"));
writeFileSync("../../shell/app/src/styles/tokens.css", shellCss());
writeFileSync("../../packages/carlos-ui/theme/themes.js", themesModule());
// The boards get the full `css("night")`, Light's names included, so a tag needs no script to be
// dressed before the prerender runs.
const n = layoutCanvas(".", directions(tokensCss));
const prerendered = await prerenderBoards(".", { theme: "night" });
console.log(`${n} boards; tokens.css, tokens-day.css, shell/app/src/styles/tokens.css and packages/carlos-ui/theme/themes.js written${prerendered.length ? `; ${prerendered.length} prerendered` : ""}`);
