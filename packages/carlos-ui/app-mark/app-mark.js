/**
 * @file An app's mark: the coloured square its record names, with its picture, its icon, its
 * letters or its name's first letter drawn on it, sized by `--carlos-app-mark-size` and its
 * inside by `--carlos-app-mark-glyph-size`; `bare` draws the mark alone for a caller that is
 * already the app's colour (a store tile or the browser's new-tab tile). A caller that puts the
 * app's own class on the mark (the shell's built-in doors) keeps its stylesheet's tile.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { markOf } from "./mark.js";

/** @import { AppRecord } from "./mark.js" */

export default defineComponent({
  tag: "carlos-app-mark",
  style: true,
  props: {
    app: /** @type {import("@lightstart/light/types").TypeDefinition<AppRecord | null>} */ (T.object({ attribute: false, defaultValue: null })),
    bare: T.boolean({ defaultValue: false }),
  },

  render() {
    const app = this.app;
    if (app === null) return nothing;
    const mark = markOf(app);
    const themed = this.classList.contains("app-icon") && this.classList.contains(app.id ?? "");
    this.toggleAttribute("data-bare", this.bare === true);
    this.toggleAttribute("data-ink", this.bare !== true && mark.ink);
    this.style.display = this.bare === true ? "contents" : "";
    if (this.bare === true || themed) this.style.removeProperty("--carlos-app-mark-color");
    else this.style.setProperty("--carlos-app-mark-color", mark.color);
    if (mark.image.length > 0) return html`<img class="store-glyph-img" part="carlos-app-mark-image" src=${mark.image} alt="" />`;
    if (mark.glyph.length > 0) return html`<lc-icon class="store-glyph-img" part="carlos-app-mark-glyph" name=${"os-" + mark.glyph}></lc-icon>`;
    return html`<span class="store-glyph-text" part="carlos-app-mark-text">${mark.text}</span>`;
  },
});

/**
 * App mark
 *
 * @component
 * @tag carlos-app-mark
 *
 * An app's mark: the app's colour fills a square, and its picture, the icon its record names, its
 * letters or its name's first letter sits inside it. `bare` draws only that inside, for a caller
 * that is already the app's colour, and an `app-icon` class lets the caller's own tile keep its
 * stylesheet's paint.
 *
 * @prop {AppRecord | null} app The app whose mark is drawn; null draws nothing.
 * @prop {boolean} bare Draw the picture, glyph or letters alone, without the square.
 *
 * @part carlos-app-mark-image - The app's picture.
 * @part carlos-app-mark-glyph - The theme icon on the app's colour.
 * @part carlos-app-mark-text - The letters or the name's first letter.
 *
 * @cssprop --carlos-app-mark-size - The square's size, 56px when not given.
 * @cssprop --carlos-app-mark-glyph-size - The picture, glyph or text's size, half the square by default.
 * @cssprop --carlos-app-mark-color - The square's colour, set from the app's record.
 */
