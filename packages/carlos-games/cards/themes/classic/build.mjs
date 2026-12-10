/**
 * @file Generates the 52 Classic faces (`AS.svg` … `KD.svg`) from this deck's own palette, suit
 * paths and rank glyphs, plus the three shared court figures (`court-J.svg`, `court-Q.svg`,
 * `court-K.svg`) cropped and recoloured from the CC0 originals in `source/`. Deterministic: running
 * it twice writes identical files.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isRed, labelOf, rankOf, suitOf } from "../../codes.js";
import { pipFlipped, pipLayout } from "../../pips.js";

const here = dirname(fileURLToPath(import.meta.url));

const PALETTE = {
  cream: "#f6efdf",
  ink: "#1e2228",
  outline: "#2b2622",
  red: "#a3243b",
  teal: "#2f6b6e",
  tealLight: "#5b9497",
  rust: "#9c3b2a",
  ochre: "#c8963a",
  frame: "#b8863a",
  flesh: "#f1dfc0",
};

const CARD_W = 250;
const CARD_H = 350;
const RADIUS = 12.5;
const FRAME = { x: 50, y: 54, w: 150, h: 242, rx: 7 };

const COURT_SOURCES = { 11: "JS", 12: "QS", 13: "KS" };
const COURT_LETTERS = { 11: "J", 12: "Q", 13: "K" };

const GLYPHS = {
  1: { w: 52, paths: ["M6 96 L26 4 L46 96", "M14 62 L38 62"] },
  2: { w: 52, paths: ["M6 24 Q6 4 26 4 Q46 4 46 24 Q46 40 29 54 L8 96 L48 96"] },
  3: { w: 50, paths: ["M6 22 Q6 4 25 4 Q44 4 44 20 Q44 34 27 40 Q46 44 46 68 Q46 96 25 96 Q6 96 6 80"] },
  4: { w: 54, paths: ["M39 4 L6 66 L50 66", "M39 4 L39 96"] },
  5: { w: 50, paths: ["M44 4 L12 4 L9 42 Q20 36 29 38 Q46 42 46 68 Q46 96 25 96 Q6 96 6 80"] },
  6: { w: 52, paths: ["M43 8 Q35 4 27 4 Q6 8 6 48 Q6 96 27 96 Q48 96 48 70 Q48 46 27 46 Q10 46 7 60"] },
  7: { w: 48, paths: ["M6 4 L44 4 L23 96", "M15 42 L38 42"] },
  8: {
    w: 50,
    paths: [
      "M25 2 Q8 2 8 20 Q8 37 25 41 Q44 45 44 20 Q44 2 25 2 Z",
      "M25 44 Q4 44 4 70 Q4 99 25 99 Q46 99 46 70 Q46 44 25 44 Z",
    ],
  },
  9: { w: 52, paths: ["M43 8 Q35 4 27 4 Q6 8 6 48 Q6 96 27 96 Q48 96 48 70 Q48 46 27 46 Q10 46 7 60"], turn: true },
  10: {
    w: 62,
    paths: [
      "M4 24 L15 8 L15 80",
      "M53 4 Q36 4 36 42 Q36 80 53 80 Q70 80 70 42 Q70 4 53 4 Z",
    ],
  },
  11: { w: 44, paths: ["M31 4 L31 70 Q31 96 17 96 Q4 96 4 80"] },
  12: {
    w: 52,
    paths: [
      "M26 4 Q6 4 6 40 Q6 76 26 76 Q46 76 46 40 Q46 4 26 4 Z",
      "M32 64 L50 94",
    ],
  },
  13: { w: 48, paths: ["M12 4 L12 96", "M44 4 L12 52", "M20 42 L46 96"] },
};

const SUITS = {
  S: "<path d='M50 5 C40 30 8 42 8 65 C8 82 25 88 37 75 C33 87 27 94 15 99 L85 99 C73 94 67 87 63 75 C75 88 92 82 92 65 C92 42 60 30 50 5 Z'/>",
  H: "<path d='M50 94 C24 72 6 52 6 32 C6 14 20 4 34 4 C43 4 48 9 50 16 C52 9 57 4 66 4 C80 4 94 14 94 32 C94 52 76 72 50 94 Z'/>",
  D: "<path d='M50 2 L96 50 L50 98 L4 50 Z'/>",
  C: "<circle cx='50' cy='27' r='21'/><circle cx='26' cy='60' r='21'/><circle cx='74' cy='60' r='21'/><path d='M40 96 Q40 72 50 62 Q60 72 60 96 Z'/>",
};

const SPADE_ORNAMENT = "M50 8 C41 31 13 42 13 63 C13 79 28 85 39 73 C35 85 30 92 19 97 L81 97 C70 92 65 85 61 73 C72 85 87 79 87 63 C87 42 59 31 50 8 Z";

const round = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return value;
  return String(Math.round(number));
};

const minifyPath = (data) => data.replace(/-?\d*\.?\d+(?:[eE][-+]?\d+)?/g, round).replace(/\s*,\s*/g, " ").replace(/\s+/g, " ").replace(/ (?=-)/g, "").trim();

const minifyPaths = (text) => text.replace(/\bd="([^"]*)"/g, (_, data) => `d="${minifyPath(data)}"`);

const recolour = (text) =>
  text
    .replace(/\b(fill|stroke)="white"/g, `$1="${PALETTE.cream}"`)
    .replace(/\b(fill|stroke)="black"/g, `$1="${PALETTE.ink}"`)
    .replace(/\b(fill|stroke)="red"/g, `$1="${PALETTE.rust}"`)
    .replace(/\b(fill|stroke)="#44F"/g, `$1="${PALETTE.teal}"`)
    .replace(/\b(fill|stroke)="#FC4"/g, `$1="${PALETTE.ochre}"`);

const glyph = (rank) => {
  const shape = GLYPHS[rank];
  const stroke = rank === 10 ? 15 : 17;
  const body = shape.paths.map((data) => `<path d="${data}"/>`).join("");
  const turn = shape.turn === true ? ` transform="rotate(180 ${shape.w / 2} 50)"` : "";
  return `<g fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"${turn}>${body}</g>`;
};

const index = (code) => {
  const rank = rankOf(code);
  const suit = suitOf(code);
  const colour = isRed(suit) ? PALETTE.red : PALETTE.ink;
  const shape = GLYPHS[rank];
  const scale = 0.5;
  const gap = 6;
  const rankTop = 10;
  const suitSize = 32;
  const suitY = rankTop + 100 * scale + gap + suitSize / 2;
  const centre = 32;
  const left = centre - (shape.w * scale) / 2;
  return `<g fill="${colour}" stroke="${colour}"><use href="#rank" transform="translate(${left} ${rankTop}) scale(${scale})"/><use href="#pip" transform="translate(${centre} ${suitY}) scale(${suitSize / 100}) translate(-50 -50)"/></g>`;
};

const pip = (x, y, size, flipped) => {
  const turn = flipped ? " rotate(180)" : "";
  return `<use href="#pip" transform="translate(${x} ${y})${turn} scale(${size / 100}) translate(-50 -50)"/>`;
};

const cardOutline = `<rect x="0.75" y="0.75" width="248.5" height="348.5" rx="${RADIUS}" fill="${PALETTE.cream}" stroke="${PALETTE.outline}" stroke-width="1.5"/>`;

const figure = (rank) => {
  const source = readFileSync(join(here, "source", COURT_SOURCES[rank] + ".svg"), "utf8");
  const symbols = source
    .match(/<symbol\b[^>]*>[\s\S]*?<\/symbol>/g)
    ?.filter((symbol) => /id="[A-Z]+[1-6]"/.test(symbol))
    .map((symbol) => minifyPaths(recolour(symbol)))
    .join("");
  const uses = source.match(/<use\b[^>]*width="164\.8"[^>]*>\s*<\/use>/g)?.join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="164.8" height="260.8"` +
    ` viewBox="-82.4 -130.4 164.8 260.8" preserveAspectRatio="none">` +
    `<defs>${symbols}</defs>${uses}</svg>\n`
  );
};

const courtFrame = (code) => {
  const rank = rankOf(code);
  const suit = suitOf(code);
  const colour = isRed(suit) ? PALETTE.red : PALETTE.ink;
  const inset = 18;
  const frame = `<rect x="${FRAME.x}" y="${FRAME.y}" width="${FRAME.w}" height="${FRAME.h}" rx="${FRAME.rx}" fill="none" stroke="${PALETTE.frame}" stroke-width="3"/>`;
  const pips =
    `<g fill="${colour}">` +
    pip(FRAME.x + inset, FRAME.y + inset, 22, false) +
    pip(FRAME.x + FRAME.w - inset, FRAME.y + FRAME.h - inset, 22, true) +
    `</g>`;
  return frame + pips;
};

const aceSpade = () => {
  const at = "translate(125 175) scale(1.28) translate(-50 -50)";
  return (
    `<g transform="${at}"><path fill="${PALETTE.ink}" d="${SPADE_ORNAMENT}"/>` +
    `<path fill="none" stroke="${PALETTE.cream}" stroke-width="2" d="${SPADE_ORNAMENT}" transform="scale(0.66) translate(25.8 25.8)"/>` +
    `</g>`
  );
};

const face = (code) => {
  const suit = suitOf(code);
  const rank = rankOf(code);
  const colour = isRed(suit) ? PALETTE.red : PALETTE.ink;
  const defs = `<defs><g id="rank">${glyph(rank)}</g><g id="pip">${SUITS[suit]}</g></defs>`;
  const parts = [defs, cardOutline];
  if (rank > 10) parts.push(courtFrame(code));
  if (rank === 1) {
    parts.push(suit === "S" ? aceSpade() : `<g fill="${colour}">${pip(125, 175, 112.5, false)}</g>`);
  } else if (rank <= 10) {
    parts.push(
      `<g fill="${colour}">` +
        pipLayout(rank)
          .map((mark) => pip((mark.x / 100) * CARD_W, (mark.y / 100) * CARD_H, 45, pipFlipped(mark.y)))
          .join("") +
        `</g>`,
    );
  }
  parts.push(index(code));
  parts.push(`<g transform="rotate(180 ${CARD_W / 2} ${CARD_H / 2})">${index(code)}</g>`);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}"` +
    ` viewBox="0 0 ${CARD_W} ${CARD_H}">${parts.join("")}</svg>\n`
  );
};

const cards = [];
for (const suit of ["S", "H", "D", "C"]) {
  for (let rank = 1; rank <= 13; rank += 1) {
    const code = suit + String(rank).padStart(2, "0");
    const file = labelOf(code) + suit + ".svg";
    const svg = face(code);
    writeFileSync(join(here, file), svg);
    cards.push({ file, bytes: Buffer.byteLength(svg) });
  }
}

const figures = [];
for (const rank of [11, 12, 13]) {
  const file = "court-" + COURT_LETTERS[rank] + ".svg";
  const svg = figure(rank);
  writeFileSync(join(here, file), svg);
  figures.push({ file, bytes: Buffer.byteLength(svg) });
}

const total = [...cards, ...figures].reduce((sum, file) => sum + file.bytes, 0);
process.stdout.write(
  `classic: ${cards.length} faces and ${figures.length} figures, ${(total / 1024).toFixed(1)} KB\n`,
);
