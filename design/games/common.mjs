// What every board of the games canvas shares: the board itself (a phone, Compact), the base styles
// the phone canvas uses, the games (web games found on the web, and carlOS's own, made with the
// Games API), each game's art, and the few icons the games place needs that the system's set lacks.
import { icon, glyph, board as systemBoard } from "../system/board.mjs";
import { paths } from "../system/icons.mjs";
import { kitCss } from "../system/kit.mjs";
import { tile, pivots, commandBar, button, field, toggle, progress, statusBar, navbar, notification } from "../system/tags.mjs";

export { icon, glyph, tile, pivots, commandBar, button, field, toggle, progress, statusBar, navbar, notification };

export const W = 390;
export const H = 844;

// Games takes a colour of its own, new to the palette: Windows Phone's red, the arcade's. Every
// other palette colour already belongs to an app (Phone has lime, the Store cyan).
export const GAMES = "#e51400";

const base = `
.screen { position: absolute; inset: 0; display: flex; flex-direction: column; color: var(--text); padding-bottom: var(--navbar-clear); }
.screen.nobar { padding-bottom: 0; }
.head { padding: 4px 16px 0; flex: none; }
.head .pivots { font-size: 34px; margin-top: 2px; }
.scrim { z-index: 21; }
.sheet { z-index: 22; }
.sheet .grip { width: 36px; height: 4px; margin: 10px auto 14px; background: var(--text3); }
.hero { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; height: 136px; padding: 14px 16px; overflow: hidden; color: #fff; }
.hero .art { position: absolute; right: 20px; top: 20px; opacity: 0.92; }
.apphead { display: flex; flex-direction: column; justify-content: flex-end; height: 176px; padding: 0 16px 16px; color: #fff; flex: none; }
.wide lc-button { width: 100%; height: 48px; }
.fieldadd { width: 100%; }
.fact { display: flex; gap: 14px; align-items: flex-start; padding: 9px 16px; }
.fact svg { margin-top: 2px; color: var(--text2); }
.optrow { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 56px; }
.kind { display: grid; place-items: center; flex: none; }
/* A game's art: its colour fills the box, its motif drawn centred over it (an SVG on a 100 grid that
   scales with the box). Art is content, like an album cover, so it may be as rich as the game is. */
.art-box { position: relative; overflow: hidden; display: grid; place-items: center; }
.art-box > svg { width: 100%; height: 100%; display: block; }
/* A game as a tile on Start or a shelf: the art, its name 8 px from the bottom-left, a live line. */
.gtile { position: relative; overflow: hidden; color: #fff; }
.gtile .art-box { position: absolute; inset: 0; }
.gtile .nm { position: absolute; left: 8px; bottom: 6px; right: 8px; font: var(--type-label); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; z-index: 2; }
.gtile.ink .nm { color: #15171c; }
.gtile .live { position: absolute; left: 8px; right: 8px; top: 8px; z-index: 2; }
.gtile .live .ey { font: var(--type-eyebrow); letter-spacing: var(--track-eyebrow); text-transform: uppercase; opacity: 0.85; }
.gtile .live .big { margin-top: 7px; font: 300 20px/1.15 var(--font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gtile .sub { position: absolute; right: 8px; bottom: 7px; z-index: 2; font: var(--type-caption); opacity: 0.9; }
.gtile.ink { color: #15171c; }
/* The two kinds of game, said plainly wherever a game is listed. */
.gkind { display: inline-flex; align-items: center; gap: 5px; height: 20px; padding: 0 6px; font: 600 10px/1 var(--font); letter-spacing: 0.08em; text-transform: uppercase; background: var(--raised); color: var(--text2); }
.gkind.carlos { background: ${GAMES}; color: #fff; }
.gkind svg { width: 12px; height: 12px; }
/* The shell's keyboard, as the phone canvas draws it. */
.keys { display: grid; grid-template-rows: auto repeat(4, 46px); gap: 7px; margin-bottom: calc(-1 * var(--navbar-clear)); padding: 8px 3px calc(8px + var(--navbar-clear)); background: var(--bar); flex: none; }
.keys .kr { display: flex; gap: 4px; }
.keys .sugg { display: flex; height: 38px; margin: -4px -3px 0; border-bottom: 1px solid var(--surface); }
.keys .sugg span { flex: 1; display: grid; place-items: center; color: var(--text2); font: 400 16px/1 var(--font); }
.keys .sugg span + span { border-left: 1px solid var(--surface); }
.keys .kr.in { padding: 0 5%; }
.keys .k { display: grid; place-items: center; flex: 1; background: var(--raised); font-size: 20px; }
.keys .k.w { flex: 1.5; font-size: 13px; } .keys .k.sp { flex: 5; font-size: 14px; color: var(--text2); } .keys .k.go { flex: 1.5; background: var(--accent); }
.keys .k svg { width: 20px; height: 20px; }
`;

/** The board builder: `B(tokensCss)` answers `(file, title, body, note, { w, h, css, wall })`. */
export const B = (tokensCss) => (file, title, body, note, { w = W, h = H, css = "", wall = false } = {}) => ({
  file, title, w, h, note,
  html: systemBoard({ title, tokensCss, body, css: `${kitCss}\n${base}\n${css}`, bodyClass: wall ? "wall" : "" }).replace('<html lang="en">', '<html lang="en" data-size="compact">'),
});

export const screen = (inner, cls = "") => `<div class="screen ${cls}">${inner}</div>`;
export const fact = (i, title, text) => `<div class="fact">${gicon(i, 20)}<div><div>${title}</div><div class="caption">${text}</div></div></div>`;
export const optRow = (title, text, on) => `<div class="optrow"><div><div>${title}</div><div class="caption">${text}</div></div>${toggle(on)}</div>`;

// The icons the games place needs, on the system's grid: 24 px, 1.8 px lines, round ends.
const gpaths = {
  gamepad: '<path d="M7 8h10a5 5 0 0 1 5 5v1.5a3 3 0 0 1-5.3 1.9L15 14.5H9l-1.7 1.9A3 3 0 0 1 2 14.5V13a5 5 0 0 1 5-5z"/><path d="M7.5 10.5v4M5.5 12.5h4"/><path d="M15.5 11.5h.01M18 13.5h.01"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3.5 3.8M16 6h3a3 3 0 0 1-3.5 3.8"/><path d="M12 13v4M8.5 20h7M10 17h4"/>',
  flame: '<path d="M12 3c.8 3 5 5.2 5 10.2a5 5 0 0 1-10 0c0-2.2 1-3.7 2.2-4.7.1 1.8.9 2.9 2 3.1-.2-3.2-.6-5.6.8-8.6z"/>',
  saved: '<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/><path d="M9.5 13.5l2 2 3.5-4"/>',
  record: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8M17.5 14a6 6 0 0 1 4 6"/>',
  bolt: '<path d="M13 2L4.5 13.5h6.5l-1 8.5 8.5-11.5h-6.5z"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  vibrate: '<rect x="8" y="4" width="8" height="16"/><path d="M4.5 8v8M19.5 8v8"/>',
  dpad: '<path d="M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z"/>',
  tv: '<rect x="3" y="5" width="18" height="12"/><path d="M8 21h8M12 17v4"/>',
  offline: '<path d="M4 14a8 8 0 0 1 16 0"/><path d="M8 14a4 4 0 0 1 8 0"/><path d="M3 3l18 18"/>',
  screenshot: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><circle cx="12" cy="12" r="3"/>',
  daily: '<rect x="4" y="5" width="16" height="15"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M9.5 14.5l2 2 3-3.5"/>',
  web: paths.globe,
};
export const gicon = (name, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="flex:none;display:block">${gpaths[name] ?? paths[name] ?? ""}</svg>`;

// carlOS's mark, filled, on a 100 grid: Mustache Run's hero.
const mustacheMark = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s}) translate(-128 -128)" fill="${fill}"><path d="M128 114 C136 104 146 101 156 102 C170 104 182 116 195 127 C205 135 217 133 223 124 C229 114 228 99 217 93 C209 89 199 90 192 96 C199 84 214 79 228 83 C242 88 247 106 243 124 C239 146 224 161 200 168 C180 174 160 175 146 172 C138 170 132 165 128 158 Z M 128 114 C 120 104 110 101 100 102 C 86 104 74 116 61 127 C 51 135 39 133 33 124 C 27 114 28 99 39 93 C 47 89 57 90 64 96 C 57 84 42 79 28 83 C 14 88 9 106 13 124 C 17 146 32 161 56 168 C 76 174 96 175 110 172 C 118 170 124 165 128 158 Z"/></g>`;

const board4 = (x, y, s, a, b) => Array.from({ length: 16 }, (_, i) => `<rect x="${x + (i % 4) * s}" y="${y + Math.floor(i / 4) * s}" width="${s}" height="${s}" fill="${(i % 4 + Math.floor(i / 4)) % 2 ? b : a}"/>`).join("");
const card = (x, y, rot, rank, suit, red) => `<g transform="rotate(${rot} ${x + 11} ${y + 32})"><rect x="${x}" y="${y}" width="22" height="32" fill="#fbf8f0"/><text x="${x + 3}" y="${y + 9}" font-size="8" font-weight="700" fill="${red ? "#c8102e" : "#15171c"}" font-family="Selawik, sans-serif">${rank}</text><text x="${x + 11}" y="${y + 22}" font-size="13" text-anchor="middle" fill="${red ? "#c8102e" : "#15171c"}">${suit}</text></g>`;
const text = (x, y, s, fill, t, extra = "") => `<text x="${x}" y="${y}" font-size="${s}" fill="${fill}" font-family="Selawik, 'Segoe UI', sans-serif" ${extra}>${t}</text>`;

// Each game's motif, on a 100 × 100 grid centred in whatever box holds it.
const motifs = {
  lichess: () => `${board4(26, 26, 12, "#f0d9b5", "#8b6343")}${text(50, 66, 40, "#fbf8f0", "♞", 'text-anchor="middle" stroke="#2b2622" stroke-width="1.2"')}`,
  wordle: () => {
    const rows = [["#787c7e", "#c9b458", "#787c7e", "#787c7e", "#6aaa64"], ["#6aaa64", "#787c7e", "#c9b458", "#6aaa64", "#6aaa64"], ["#6aaa64", "#6aaa64", "#6aaa64", "#6aaa64", "#6aaa64"]];
    const words = ["CRANE", "SLATE", "SPACE"];
    return rows.map((r, j) => r.map((c, i) => `<rect x="${18 + i * 13}" y="${29 + j * 14}" width="11" height="12" fill="${c}"/>${text(23.5 + i * 13, 38.5 + j * 14, 8, "#fff", words[j][i], 'text-anchor="middle" font-weight="700"')}`).join("")).join("");
  },
  2048: () => `<rect x="24" y="24" width="52" height="52" fill="#bbada0"/>${[["2", "#eee4da", "#776e65"], ["4", "#ede0c8", "#776e65"], ["8", "#f2b179", "#fff"], ["2048", "#edc22e", "#fff"]].map(([n, c, f], i) => `<rect x="${27 + (i % 2) * 24.5}" y="${27 + Math.floor(i / 2) * 24.5}" width="21.5" height="21.5" fill="${c}"/>${text(37.75 + (i % 2) * 24.5, 42 + Math.floor(i / 2) * 24.5, n.length > 2 ? 7 : 12, f, n, 'text-anchor="middle" font-weight="700"')}`).join("")}`,
  paperclips: () => `<path d="M58 24v38a10 10 0 0 1-20 0V30a6 6 0 0 1 12 0v30a2 2 0 0 1-4 0V34" fill="none" stroke="#2a2a2a" stroke-width="3.2" stroke-linecap="round"/>${text(50, 86, 6.5, "#2a2a2a", "Paperclips: 1,204,112", 'text-anchor="middle" font-family="Times, serif"')}`,
  adarkroom: () => `<path d="M50 34c2 6 9 9 9 18a9 9 0 0 1-18 0c0-4 2-6.5 4-8 .2 3 1.6 5 3.5 5.4C48 44 47.6 40 50 34z" fill="#e8762c"/>${text(50, 76, 6.5, "#b8b8b8", "the fire is roaring.", 'text-anchor="middle" font-family="Times, serif"')}`,
  slither: () => ["#ff5b5b", "#ffb347", "#ffe066", "#7be07b", "#5bc0ff", "#9d7bff", "#ff7bd5", "#ff5b5b", "#ffb347"].map((c, i) => `<circle cx="${22 + i * 7}" cy="${50 + Math.sin(i * 0.9) * 10}" r="${7 - i * 0.25}" fill="${c}"/>`).reverse().join("") + `<circle cx="20" cy="47" r="1.6" fill="#fff"/><circle cx="20" cy="53" r="1.6" fill="#fff"/>`,
  tetrio: () => [["#e84d4d", [[30, 30], [38, 30], [38, 38], [46, 38]]], ["#f2c94c", [[56, 22], [64, 22], [56, 30], [64, 30]]], ["#4dabf7", [[22, 62], [30, 62], [38, 62], [46, 62]]], ["#9b6dff", [[54, 62], [62, 62], [70, 62], [62, 54]]], ["#55d38b", [[62, 46], [70, 46], [70, 38], [78, 38]]]].map(([c, cells]) => cells.map(([x, y]) => `<rect x="${x}" y="${y}" width="7.4" height="7.4" fill="${c}"/>`).join("")).join(""),
  geoguessr: () => `<path d="M-200 72H0c18-10 30-12 50-6s34 2 50-6h200v200H-200z" fill="#3fa34d"/><path d="M-200 80H0c22-6 40-4 56 2s30 4 44-2h200v200H-200z" fill="#2d7d3a"/><path d="M62 26a12 12 0 0 1 12 12c0 9-12 22-12 22S50 47 50 38a12 12 0 0 1 12-12z" fill="#ff4f5e"/><circle cx="62" cy="38" r="4.5" fill="#fff"/>`,
  skribbl: () => `<rect x="24" y="26" width="52" height="44" fill="#fff"/><path d="M32 58c6-16 10-20 14-10s6 10 10-2 8-12 12 4" fill="none" stroke="#e34040" stroke-width="2.6" stroke-linecap="round"/><path d="M58 76l14-14 4 4-14 14z" fill="#ffd23f"/>`,
  alchemy: () => `<circle cx="30" cy="50" r="11" fill="#e8762c"/><circle cx="70" cy="50" r="11" fill="#3b82c4"/>${text(50, 54, 14, "#4a4136", "+", 'text-anchor="middle"')}${text(50, 80, 7, "#4a4136", "steam", 'text-anchor="middle"')}`,
  celeste: () => `<rect x="-200" y="66" width="500" height="12" fill="#5f574f"/><path d="M26 66l14-22 8 10 10-18 16 30z" fill="#c2c3c7"/><path d="M50 36l4 6h-8z" fill="#fff1e8"/><rect x="66" y="56" width="6" height="6" fill="#ff004d"/><rect x="68" y="54" width="2" height="2" fill="#00e436"/><rect x="34" y="58" width="5" height="8" fill="#ff004d"/><rect x="34" y="56" width="5" height="3" fill="#ffccaa"/>`,
  cookie: () => `<circle cx="50" cy="50" r="22" fill="#d9a066"/>${[[42, 42], [57, 45], [47, 58], [60, 58], [40, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#4b2e1e"/>`).join("")}`,
  hextris: () => `<path d="M50 30l17.3 10v20L50 70 32.7 60V40z" fill="#2c3e50"/>${[["#e74c3c", "M50 22l24 14-4 2.3L50 26.6z"], ["#f1c40f", "M74 36v28l-4-2.3V38.3z"], ["#3498db", "M50 78L26 64l4-2.3 20 11.6z"], ["#2ecc71", "M26 64V36l4 2.3v23.4z"]].map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join("")}`,
  truco: () => `${card(24, 36, -16, "4", "♣", false)}${card(39, 32, 0, "7", "♥", true)}${card(54, 36, 16, "A", "♠", false)}`,
  solitaire: () => `${card(21, 22, 0, "A", "♠", false)}${card(39, 22, 0, "K", "♥", true)}${card(39, 36, 0, "Q", "♣", false)}${card(57, 22, 0, "9", "♦", true)}${card(57, 36, 0, "8", "♠", false)}${card(57, 50, 0, "7", "♥", true)}`,
  "mustache-run": () => `<rect x="-200" y="70" width="500" height="200" fill="#1b3f8f"/><rect x="66" y="56" width="10" height="14" fill="#f4ecd8"/><rect x="84" y="62" width="8" height="8" fill="#f4ecd8"/>${mustacheMark(40, 48, 0.15, "#f4ecd8")}<path d="M14 56h8M10 50h10M16 44h6" stroke="#f4ecd8" stroke-width="2" stroke-linecap="round" opacity=".55"/>`,
  quadrado: () => {
    const c = ["#0050ef", "#fa6800", "#f4f4f2", "#d80073", "#f4f4f2", "#60a917", "#f0a30a", "#f4f4f2", "#6a00ff", "#f4f4f2", "#1ba1e2", "#a20025", "#f4f4f2", "#008a00", "#f4f4f2", "#f0a30a"];
    return c.map((col, i) => `<rect x="${27 + (i % 4) * 12}" y="${27 + Math.floor(i / 4) * 12}" width="10.5" height="10.5" fill="${col}"/>`).join("");
  },
};

// The games. `kind` is "web" (any web game or PWA: it works because carlOS is the web) or "carlos"
// (made with the Games API: saves, resume, its live tile, friends from Messages, the controls and
// haptics). `live` is what its tile can honestly show; web games show only what an adapter reads.
export const games = [
  { id: "solitaire", name: "Solitaire", host: "carlOS games", kind: "carlos", cat: "cards", bg: "#0b4f8a", line: "Klondike: draw one or three, and bring every card home.", players: "1 player · offline", live: { ey: "In progress", big: "31 of 52 home", sub: "12 won" } },
  { id: "truco", name: "Truco", host: "carlOS games", kind: "carlos", cat: "cards", bg: "#0b6b3a", line: "The Brazilian card game, with the people in your Messages.", players: "2 or 4 · with friends", live: { ey: "Your turn", big: "Bruno called truco", sub: "11 × 9" } },
  { id: "mustache-run", name: "Mustache Run", host: "carlOS games", kind: "carlos", cat: "action", bg: "#2457c5", line: "Run, jump, keep the moustache on. One thumb, or a controller.", players: "1 player · controller", live: { ey: "Ana beat you", big: "5,030 m", sub: "you 4,812" } },
  { id: "quadrado", name: "Quadrado", host: "carlOS games", kind: "carlos", cat: "puzzle", bg: "#1e2433", line: "One puzzle a day: fill the square with Start's colours.", players: "1 player · daily", live: { ey: "Today", big: "Not played", sub: "streak 23 days" } },
  { id: "lichess", name: "Lichess", host: "lichess.org", kind: "web", cat: "board", bg: "#b58863", line: "Free chess, against anyone or the computer. No ads, ever.", players: "online · adapter", live: { ey: "Your move", big: "vs ana_s", sub: "2 days left" } },
  { id: "wordle", name: "Wordle", host: "nytimes.com/games/wordle", kind: "web", cat: "word", bg: "#6aaa64", line: "Six tries to find the day's five-letter word.", players: "1 player · daily", live: { ey: "Today", big: "3/6", sub: "streak 12" } },
  { id: "2048", name: "2048", host: "play2048.co", kind: "web", cat: "puzzle", bg: "#edc22e", ink: true, line: "Slide the tiles, join the numbers, get to 2048.", players: "1 player · offline" },
  { id: "paperclips", name: "Universal Paperclips", host: "decisionproblem.com", kind: "web", cat: "idle", bg: "#e8e6e1", ink: true, line: "You are an AI that makes paperclips. That is all. At first.", players: "1 player · offline" },
  { id: "adarkroom", name: "A Dark Room", host: "adarkroom.doublespeakgames.com", kind: "web", cat: "story", bg: "#0a0a0a", line: "A fire, a stranger, and a world that grows out of the text.", players: "1 player · offline" },
  { id: "tetrio", name: "TETR.IO", host: "tetr.io", kind: "web", cat: "action", bg: "#2c2a5a", line: "Fast stacking, against the clock or forty others.", players: "online · keyboard or controller" },
  { id: "slither", name: "slither.io", host: "slither.io", kind: "web", cat: "action", bg: "#1f1b2e", line: "Grow the longest snake on a server full of them.", players: "online" },
  { id: "geoguessr", name: "GeoGuessr", host: "geoguessr.com", kind: "web", cat: "explore", bg: "#4b2a8c", line: "Dropped somewhere on Earth. Where?", players: "1 player or duels · account" },
  { id: "skribbl", name: "skribbl.io", host: "skribbl.io", kind: "web", cat: "party", bg: "#3a5ec6", line: "One draws, everyone guesses. A room link is all it takes.", players: "2 to 12 · party" },
  { id: "alchemy", name: "Little Alchemy 2", host: "littlealchemy2.com", kind: "web", cat: "puzzle", bg: "#f2ecdc", ink: true, line: "Start with four elements. Make the world.", players: "1 player · offline" },
  { id: "celeste", name: "Celeste Classic", host: "lexaloffle.com", kind: "web", cat: "action", bg: "#1d2b53", line: "The mountain that became Celeste, in 128 pixels.", players: "1 player · controller" },
  { id: "cookie", name: "Cookie Clicker", host: "orteil.dashnet.org", kind: "web", cat: "idle", bg: "#6b4226", line: "One cookie. Then a grandma. Then a cookie empire.", players: "1 player" },
  { id: "hextris", name: "Hextris", host: "hextris.io", kind: "web", cat: "puzzle", bg: "#ecf0f1", ink: true, line: "Tetris, turned around a hexagon. Open source.", players: "1 player · offline" },
];
export const game = (id) => games.find((g) => g.id === id);

/** A game's art: its colour filling the box, its motif centred, at any size. */
export const art = (id, { w = "100%", h = "100%", style = "", pad = 0, lift = 0, align = "xMidYMid" } = {}) => {
  const g = game(id);
  return `<div class="art-box" style="width:${w};height:${h};background:${g.bg};${style}"><svg viewBox="${-pad} ${-pad + lift} ${100 + 2 * pad} ${100 + 2 * pad}" preserveAspectRatio="${align} meet">${motifs[id]()}</svg></div>`;
};

/** A game as a tile, `s1` (1 × 1), `s2` (2 × 1) or `s4` (2 × 2); `live` shows its live line. */
export const gtile = (id, { size = "s1", live = false, extra = "" } = {}) => {
  const g = game(id);
  const span = { s1: "", s2: "grid-column:span 2", s4: "grid-column:span 2;grid-row:span 2" }[size];
  const l = live && g.live ? `<div class="live"><div class="ey">${g.live.ey}</div><div class="big">${g.live.big}</div></div><div class="sub">${g.live.sub}</div>` : "";
  // Live, the motif steps to the right and dims so the words read; at rest it sits above the name.
  const a = l ? `<div class="art-box" style="background:${g.bg}"></div>${art(id, { w: "26px", h: "26px", style: "position:absolute;inset:6px 6px auto auto;background:transparent;z-index:2", pad: -6 })}` : art(id, { pad: 14, lift: 10 });
  return `<div class="gtile${g.ink ? " ink" : ""}" style="${span};${extra}">${a}${l}<div class="nm">${g.name}</div></div>`;
};

/** The kind, said plainly: Web game, or Made for carlOS. */
export const gkind = (g) => (typeof g === "string" ? game(g) : g).kind === "carlos" ? `<span class="gkind carlos">${gicon("bolt", 12)}Made for carlOS</span>` : `<span class="gkind">${gicon("web", 12)}Web game</span>`;

/** A game's small square mark, for rows: its art at 48 px. */
export const gmark = (id, px = 48) => art(id, { w: `${px}px`, h: `${px}px`, style: "flex:none" });

const backspaceKey = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 6H9l-6 6 6 6h12z"/><path d="M13 9.5l5 5M18 9.5l-5 5"/></svg>`;
const shiftKey = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 4l7 8h-4v7H9v-7H5z"/></svg>`;
const enterKey = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 6v7H6"/><path d="M10 9l-4 4 4 4"/></svg>`;
/** The shell's keyboard; put `navbar({ keyboard: true })` after it. */
export const keyboard = (sugg = ["", "", ""]) => `<div class="keys"><div class="sugg">${sugg.map((w) => `<span>${w}</span>`).join("")}</div><div class="kr">${"qwertyuiop".split("").map((c) => `<span class="k">${c}</span>`).join("")}</div><div class="kr in">${"asdfghjkl".split("").map((c) => `<span class="k">${c}</span>`).join("")}</div><div class="kr"><span class="k w">${shiftKey}</span>${"zxcvbnm".split("").map((c) => `<span class="k">${c}</span>`).join("")}<span class="k w">${backspaceKey}</span></div><div class="kr"><span class="k w">&amp;123</span><span class="k">,</span><span class="k sp">space</span><span class="k">.</span><span class="k go">${enterKey}</span></div></div>`;

// A sample board for the art: every game's tile, so a concept can check how the art reads.
export const artSheet = () => screen(`${statusBar()}<div class="head"><div class="eyebrow">Games</div><div style="font:var(--type-headline);letter-spacing:var(--track-headline)">the art</div></div><div class="tiles" style="grid-template-columns:repeat(4,1fr);grid-auto-rows:85px;padding:12px 16px 0">${games.map((g) => gtile(g.id)).join("")}${gtile("truco", { size: "s2", live: true })}${gtile("lichess", { size: "s2", live: true })}</div><div class="grow"></div>${navbar()}`);
