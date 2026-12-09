/**
 * @file What Music is holding that is not the route: where the collection was scrolled. It is a
 * prop bound to the `resume` adapter, so an app carlOS puts to sleep comes back with its collection
 * where it was. The route carries the rest, and `media.now` tells the app on waking what plays.
 */
import { defineController } from "@lightstart/light/controller";

export const musicState = defineController({
  name: "music-state",

  props: {
    scroll: 0,
  },

  sync: { scroll: "resume" },

  /** @param {number} top */
  setScroll(top) {
    this.scroll = top;
  },
});

export default musicState;
