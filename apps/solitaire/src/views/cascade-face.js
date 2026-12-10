/**
 * @file One card drawn to an offscreen canvas the way the table's own face looks, for the win
 * cascade to copy each frame: the face colour, a thin border, the turned corners and the centre
 * pip or court letter, using the page's font and colours.
 */
import { colourOf, glyphOf, labelOf, rankOf } from "../lib/cards.js";

/** @typedef {{ face: string, ink: string, red: string, family: string }} Palette */

/** @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} width @param {number} height @param {number} radius @returns {void} */
const roundedRect = (ctx, x, y, width, height, radius) => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
};

/**
 * `code`'s face as an offscreen canvas at `width` by `height`, crisp at `dpr`.
 * @param {string} code
 * @param {number} width
 * @param {number} height
 * @param {number} dpr
 * @param {Palette} palette
 * @returns {HTMLCanvasElement}
 */
export const renderFace = (code, width, height, dpr, palette) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = canvas.getContext("2d");
  if (ctx === null) return canvas;
  ctx.scale(dpr, dpr);
  const ink = colourOf(code) === "red" ? palette.red : palette.ink;
  const rank = labelOf(code);
  const glyph = glyphOf(code);
  const rankSize = height * 0.21;
  const glyphSize = height * 0.17;

  roundedRect(ctx, 0.5, 0.5, width - 1, height - 1, Math.min(2, width * 0.03));
  ctx.fillStyle = palette.face;
  ctx.fill();
  ctx.lineWidth = Math.max(0.75, height * 0.006);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.18)";
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = `700 ${rankSize}px ${palette.family}`;
  ctx.fillText(rank, width * 0.16, height * 0.035);
  ctx.font = `700 ${glyphSize}px ${palette.family}`;
  ctx.fillText(glyph, width * 0.16, height * 0.035 + rankSize * 0.92);

  ctx.save();
  ctx.translate(width * 0.84, height * 0.965);
  ctx.rotate(Math.PI);
  ctx.font = `700 ${rankSize}px ${palette.family}`;
  ctx.fillText(rank, 0, 0);
  ctx.font = `700 ${glyphSize}px ${palette.family}`;
  ctx.fillText(glyph, 0, rankSize * 0.92);
  ctx.restore();

  if (rankOf(code) > 10) {
    const side = height * 0.44;
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, height * 0.018);
    ctx.strokeRect((width - side) / 2, (height - side) / 2, side, side);
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    ctx.font = `300 ${height * 0.4}px ${palette.family}`;
    ctx.textBaseline = "middle";
    ctx.fillText(rank, width / 2, height / 2 + height * 0.01);
  } else {
    ctx.fillStyle = ink;
    ctx.font = `400 ${height * 0.46}px ${palette.family}`;
    ctx.textBaseline = "middle";
    ctx.fillText(glyph, width / 2, height / 2);
  }
  return canvas;
};
