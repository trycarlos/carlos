/**
 * @file What Notes holds that is not in the model yet: the text of the editor's draft, keyed by
 * the note it belongs to, and where the editor was: its scroll, whether it had the focus and the
 * caret. They are props bound to the `resume` adapter, so an app carlOS puts to sleep comes back
 * with the words the person had typed but not yet saved, the caret where it was.
 */
import { defineController } from "@lightstart/light/controller";

export const notesState = defineController({
  name: "notes-state",

  props: {
    draft: "",
    draftId: "",
    placeId: "",
    scroll: 0,
    focused: false,
    caret: 0,
  },

  sync: { draft: "resume", draftId: "resume", placeId: "resume", scroll: "resume", focused: "resume", caret: "resume" },

  /**
   * Keep the editor's text for `id` across sleep.
   * @param {string} id
   * @param {string} text
   */
  setDraft(id, text) {
    this.draftId = id;
    this.draft = text;
  },

  clearDraft() {
    this.draft = "";
    this.draftId = "";
    this.placeId = "";
    this.scroll = 0;
    this.focused = false;
    this.caret = 0;
  },

  /**
   * Keep where the editor of `id` is: its scroll, its focus and its caret.
   * @param {string} id
   * @param {{ scroll: number, focused: boolean, caret: number }} place
   */
  setPlace(id, place) {
    this.placeId = id;
    this.scroll = place.scroll;
    this.focused = place.focused;
    this.caret = place.caret;
  },

  /**
   * Where the editor of `id` was, else null.
   * @param {string} id
   * @returns {{ scroll: number, focused: boolean, caret: number } | null}
   */
  placeFor(id) {
    return this.placeId === id ? { scroll: this.scroll, focused: this.focused, caret: this.caret } : null;
  },

  /**
   * The draft's text when it belongs to `id`, else null.
   * @param {string} id
   * @returns {string | null}
   */
  draftFor(id) {
    return this.draftId === id ? this.draft : null;
  },
});

export default notesState;
