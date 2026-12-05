// What a board owns: the document, the fonts, the reset and the small type and layout utilities.
// The components themselves are the shell's own tags, written by tags.mjs. Every board is one HTML
// document; `boardCss` styles the page's ground and its words with the tokens' custom properties.
import { readFileSync } from "node:fs";
import { icon, glyph } from "./icons.mjs";
import * as tags from "./tags.mjs";

export { icon, glyph };

const covers = readFileSync(new URL("./covers.css", import.meta.url), "utf8");

export const impl = {
  tile: "packages/carlos-ui/tile, lc-tile-grid",
  appIcon: "packages/carlos-ui/app-mark, lc-icon",
  window: "packages/carlos-ui/window",
  taskbar: "packages/carlos-ui/taskbar",
  navPane: "packages/carlos-ui/nav-pane",
  commandBar: "packages/carlos-ui/command-bar",
  listRow: "lc-list-row, carlos-app-files rows",
};

export const boardCss = `
@font-face { font-family: "Selawik"; src: url("../assets/fonts/selawkl.ttf"); font-weight: 300; }
@font-face { font-family: "Selawik"; src: url("../assets/fonts/selawksl.ttf"); font-weight: 350; }
@font-face { font-family: "Selawik"; src: url("../assets/fonts/selawk.ttf"); font-weight: 400; }
@font-face { font-family: "Selawik"; src: url("../assets/fonts/selawksb.ttf"); font-weight: 600; }
@font-face { font-family: "Selawik"; src: url("../assets/fonts/selawkb.ttf"); font-weight: 700; }
${covers}
* { box-sizing: border-box; }
html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; }
body { background: var(--ground); color: var(--text); font: var(--type-body); -webkit-font-smoothing: antialiased; }
.wall { background: linear-gradient(rgba(6, 8, 18, 0.25), rgba(6, 8, 18, 0.45)), url("../assets/wallpaper.png") center / cover; }
.wall.dawn { background-image: linear-gradient(rgba(255, 255, 255, 0), rgba(255, 255, 255, 0)), url("../assets/wallpaper-dawn.png"); }
.fill { position: absolute; inset: 0; }
.col { display: flex; flex-direction: column; }
.row { display: flex; align-items: center; }
.grow { flex: 1; min-width: 0; min-height: 0; }
.clip { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.display { font: var(--type-display); letter-spacing: var(--track-display); }
.headline { font: var(--type-headline); letter-spacing: var(--track-headline); }
.title { font: var(--type-title); }
.label { font: var(--type-label); }
.caption { font: var(--type-caption); color: var(--text2); }
.eyebrow { font: var(--type-eyebrow); letter-spacing: var(--track-eyebrow); text-transform: uppercase; color: var(--text2); }
.t2 { color: var(--text2); } .t3 { color: var(--text3); }
`;

// What a file is: its kind's colour and icon, the same in every list.
export const kinds = {
  folder: ["amber", "folder"], disk: ["cobalt", "disk"], archive: ["violet", "archive"], pdf: ["crimson", "doc"],
  image: ["emerald", "image"], audio: ["magenta", "music"], text: ["steel", "notes"], iso: ["teal", "disk"],
};

/** A board: one HTML document at its size, the tokens, the board's own CSS and the tags' helpers. */
export const board = ({ title, tokensCss, body, bodyClass = "", css = "" }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>
${tokensCss}
${boardCss}
${tags.rowsCss}
${css}
</style>
</head>
<body class="${bodyClass}">
${body}
</body>
</html>
`;
