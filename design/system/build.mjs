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
// The boards are laid out with the short names as they were: their own output stays byte for byte
// the same until a board carries a live tag, which the prerender then dresses with the Light names.
const boardTokensCss = css("night", { light: false });
const n = layoutCanvas(".", directions(boardTokensCss));
const prerendered = await prerenderBoards(".", { theme: "night" });
console.log(`${n} boards; tokens.css, tokens-day.css, shell/app/src/styles/tokens.css and packages/carlos-ui/theme/themes.js written${prerendered.length ? `; ${prerendered.length} prerendered` : ""}`);
