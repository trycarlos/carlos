/**
 * @file What Photos is holding that is not the route: where the grid was scrolled and which sheet
 * the viewer has open. Both are props bound to the `resume` adapter, so an app carlOS puts to sleep
 * comes back with its grid where it was and its sheet still open.
 */
import { defineController } from "@lightstart/light/controller";

export const photosState = defineController({
  name: "photos-state",

  props: {
    scroll: 0,
    sheet: "",
  },

  sync: { scroll: "resume", sheet: "resume" },

  /** @param {number} top */
  setScroll(top) {
    this.scroll = top;
  },

  /** @param {string} kind */
  openSheet(kind) {
    this.sheet = kind;
  },

  closeSheet() {
    this.sheet = "";
  },
});

export default photosState;
