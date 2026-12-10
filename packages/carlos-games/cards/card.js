/**
 * @file `<games-card>`: one playing card at the width the table gives it. A face is a cream surface
 * with corner indices in the suit's colour, the standard pips of a number card, one large suit for
 * an ace and a clean geometric court card; a back is the game's colour with a fine lattice. Theme
 * colours are custom properties, so another card theme is a set of values.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { colourOf, glyphOf, labelOf, rankOf } from "./index.js";
import { pipFlipped, pipLayout } from "./pips.js";
import { CLASSIC_COURT_BOX, cardFaceUrl, cardTheme, classicFigureUrl } from "./themes.js";

/** @param {string} code @returns {import("@lightstart/light/html").TemplateResult} */
const corner = (code) => html`<span class="games-card-corner"><b>${labelOf(code)}</b><i>${glyphOf(code)}</i></span>`;

/** @param {string} code @returns {import("@lightstart/light/html").TemplateResult} */
const court = (code) => html`
  <span class="games-card-court">
    <i>${glyphOf(code)}</i>
    <b>${labelOf(code)}</b>
    <i class="turn">${glyphOf(code)}</i>
  </span>`;

/** @param {string} code @returns {import("@lightstart/light/html").TemplateResult} */
const pips = (code) => {
  const glyph = glyphOf(code);
  return html`
    <span class="games-card-pips">
      ${pipLayout(rankOf(code)).map((pip) => html`<i class=${pipFlipped(pip.y) ? "flip" : ""} style=${`left:${pip.x}%;top:${pip.y}%;`}>${glyph}</i>`)}
    </span>`;
};

/** @param {string} code @returns {import("@lightstart/light/html").TemplateResult} */
const centre = (code) => {
  const rank = rankOf(code);
  if (rank === 1) return html`<span class="games-card-ace">${glyphOf(code)}</span>`;
  if (rank > 10) return court(code);
  return pips(code);
};

export default defineComponent({
  tag: "games-card",
  props: {
    code: T.string({ defaultValue: "" }),
    down: T.boolean({ defaultValue: false }),
    theme: T.string({ defaultValue: "" }),
  },

  render() {
    const code = this.code;
    const theme = this.theme || cardTheme();
    if (this.down === true || code.length === 0)
      return html`<span class="games-card-back" part="back" data-theme=${theme}></span>`;
    const face = cardFaceUrl(code, theme);
    if (face !== null) {
      const figure = classicFigureUrl(code, theme);
      const box = CLASSIC_COURT_BOX;
      return html`
        <span class="games-card-face ${colourOf(code)}" part="face" data-theme=${theme}>
          <img class="games-card-image" src=${face} alt="" draggable="false" />
          ${figure === null
            ? ""
            : html`<img class="games-card-figure" src=${figure} alt="" draggable="false" style=${`left:${box.left}%;top:${box.top}%;width:${box.width}%;height:${box.height}%;`} />`}
        </span>`;
    }
    return html`
      <span class="games-card-face ${colourOf(code)}" part="face" data-theme=${theme}>
        ${corner(code)}
        ${centre(code)}
        <span class="games-card-corner turn"><b>${labelOf(code)}</b><i>${glyphOf(code)}</i></span>
      </span>`;
  },
});
