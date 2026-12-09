/**
 * @file A card's face, as the table draws it: the corner rank and suit, and the centre pip or the
 * letter of a court card. Square, solid, readable at phone size; no pictures.
 */
import { html } from "@lightstart/light/html";
import { colourOf, glyphOf, labelOf, rankOf } from "../lib/cards.js";

/** @param {string} code @returns {import("@lightstart/light/html").TemplateResult} */
export const faceOf = (code) => {
  const rank = labelOf(code);
  const glyph = glyphOf(code);
  return html`
    <span class="corner"><b>${rank}</b><i>${glyph}</i></span>
    ${rankOf(code) > 10 ? html`<span class="court">${rank}</span>` : html`<span class="pip">${glyph}</span>`}
    <span class="corner turn"><b>${rank}</b><i>${glyph}</i></span>
  `;
};

/**
 * The same face as markup, for the floating layer a drag fills without a render.
 * @param {string} code
 * @param {string} [extra]
 * @returns {string}
 */
export const faceHtml = (code, extra = "") => {
  const rank = labelOf(code);
  const glyph = glyphOf(code);
  const centre = rankOf(code) > 10 ? `<span class="court">${rank}</span>` : `<span class="pip">${glyph}</span>`;
  return `<div class="card up ${colourOf(code)} ${extra}"><span class="corner"><b>${rank}</b><i>${glyph}</i></span>${centre}<span class="corner turn"><b>${rank}</b><i>${glyph}</i></span></div>`;
};
