/**
 * @file The navigation bar's drawing: Windows Phone's order with carlOS's mark, Back (or the
 * keyboard's down arrow), Start and Search. Presentational: the view above it keeps the presses,
 * holds and swipe up through its own pointer mixin.
 */

import { defineComponent, translate } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";

/** @type {(key: string, english: string) => string} */
const word = (key, english) => translate("shell.navbar." + key) ?? english;

export default defineComponent({
  tag: "carlos-nav-bar",
  style: true,
  props: {
    keyboard: T.boolean({ defaultValue: false }),
  },
  events: {
    press: T.object({ id: T.string(), keyed: T.boolean() }),
  },

  /** @param {string} id @param {MouseEvent} event */
  _press(id, event) {
    this.$emit("press", { id, keyed: event.detail === 0 });
  },

  render() {
    const typing = this.keyboard === true;
    return html`
      <button type="button" part="carlos-nav-bar-back" data-nav="back" @click=${(/** @type {MouseEvent} */ event) => this._press("back", event)} aria-label=${typing ? word("closeKeyboard", "Close the keyboard") : word("back", "Back, hold for the switcher")}><lc-icon name=${typing ? "os-nav-down" : "os-nav-back"}></lc-icon></button>
      <button type="button" part="carlos-nav-bar-home" data-nav="home" @click=${(/** @type {MouseEvent} */ event) => this._press("home", event)} class="nav-home" aria-label=${word("home", "Start")}><lc-icon name="os-nav-mustache"></lc-icon></button>
      <button type="button" part="carlos-nav-bar-search" data-nav="search" @click=${(/** @type {MouseEvent} */ event) => this._press("search", event)} aria-label=${word("search", "Search")}><lc-icon name="os-search"></lc-icon></button>
    `;
  },
});

/**
 * Navigation bar
 *
 * @component
 * @tag carlos-nav-bar
 *
 * The phone's three navigation buttons, Back (the keyboard's down arrow while typing), Start and
 * Search. It only draws them; the view that owns it keeps the press, hold and swipe-up gestures,
 * so the buttons carry `data-nav` for it to read. A click made by a key (Enter or Space on a
 * focused button) is told apart in `press`, for the owner whose pointer mixin never saw it.
 *
 * @prop {boolean} keyboard Draw the Back button as the keyboard's down arrow.
 *
 * @event press {{ id: "back" | "home" | "search", keyed: boolean }} A button was clicked; `keyed` when a key clicked it.
 *
 * @part carlos-nav-bar-back - The Back button.
 * @part carlos-nav-bar-home - The Start button.
 * @part carlos-nav-bar-search - The Search button.
 */
