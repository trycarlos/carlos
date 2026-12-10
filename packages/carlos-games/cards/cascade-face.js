/**
 * @file One card drawn to an offscreen canvas the way `<games-card>` looks, for the win cascade to
 * copy each frame: the cream face, a hairline border, the corner indices, the standard pips, one
 * large suit for an ace and the court card's inner frame, using the page's font and colours.
 */

import { colourOf, glyphOf, labelOf, rankOf } from "./index.js";
import { pipFlipped, pipLayout } from "./pips.js";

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

/** @param {string} ink @param {string} red @param {string} colour @returns {string} */
const inkOf = (ink, red, colour) => (colour === "red" ? red : ink);

/** @param {CanvasRenderingContext2D} ctx @param {string} text @param {number} x @param {number} y @param {string} font @returns {void} */
const drawText = (ctx, text, x, y, font) => {
  ctx.font = font;
  ctx.fillText(text, x, y);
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
  const colour = colourOf(code);
  const ink = inkOf(palette.ink, palette.red, colour);
  const rank = labelOf(code);
  const glyph = glyphOf(code);
  const cornerSize = height * 0.2;
  const glyphSize = height * 0.135;
  const radius = Math.min(4, Math.max(2, width * 0.035));

  roundedRect(ctx, 0.5, 0.5, width - 1, height - 1, radius);
  ctx.fillStyle = palette.face;
  ctx.fill();
  ctx.lineWidth = Math.max(0.75, height * 0.006);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.16)";
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  drawText(ctx, rank, width * 0.17, height * 0.05, `600 ${cornerSize}px ${palette.family}`);
  drawText(ctx, glyph, width * 0.17, height * 0.05 + cornerSize * 0.92, `600 ${glyphSize}px ${palette.family}`);

  ctx.save();
  ctx.translate(width * 0.83, height * 0.95);
  ctx.rotate(Math.PI);
  drawText(ctx, rank, 0, 0, `600 ${cornerSize}px ${palette.family}`);
  drawText(ctx, glyph, 0, cornerSize * 0.92, `600 ${glyphSize}px ${palette.family}`);
  ctx.restore();

  const cardRank = rankOf(code);
  if (cardRank === 1) {
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawText(ctx, glyph, width / 2, height / 2, `400 ${height * 0.46}px ${palette.family}`);
  } else if (cardRank > 10) {
    const side = height * 0.46;
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, height * 0.014);
    ctx.strokeRect((width - side) / 2, (height - side) / 2, side, side);
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawText(ctx, glyph, width / 2, height * 0.3, `400 ${height * 0.12}px ${palette.family}`);
    drawText(ctx, rank, width / 2, height / 2, `300 ${height * 0.34}px ${palette.family}`);
    ctx.save();
    ctx.translate(width / 2, height * 0.7);
    ctx.rotate(Math.PI);
    drawText(ctx, glyph, 0, 0, `400 ${height * 0.12}px ${palette.family}`);
    ctx.restore();
  } else {
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const size = height * 0.17;
    for (const pip of pipLayout(cardRank)) {
      const x = (pip.x / 100) * width;
      const y = (pip.y / 100) * height;
      ctx.save();
      ctx.translate(x, y);
      if (pipFlipped(pip.y)) ctx.rotate(Math.PI);
      drawText(ctx, glyph, 0, 0, `400 ${size}px ${palette.family}`);
      ctx.restore();
    }
  }
  return canvas;
};
