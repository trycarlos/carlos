/**
 * @file Music: the parent that composes the nav pane, the pivots, now playing and the collection,
 * wires each to the music controller, and slides the page when a pivot changes.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { withSwipeThreshold } from "@lightstart/components/mixins/swipe-threshold.js";
import music from "../controllers/music.js";
import player from "../controllers/player.js";
import windows from "../controllers/windows.js";
import system from "../controllers/system.js";
import { PLACES } from "../lib/music.js";

/** @import { NowEvent } from "./carlos-music-now-playing.js" */
/** @import { CollectionEvent } from "./carlos-music-collection.js" */

const MusicBase = View.createClass("carlos-app-music", {
  mixins: [withSwipeThreshold({ axis: "x", threshold: 60, ratio: 1.5, enabled: "_swipeEnabled", ignore: "input, textarea, .no-swipe, .music-progress" })],
});

class MusicApp extends MusicBase {
  static $methodHooks = true;
  static $trackRender = true;

  _place = "";
  _previousPlace = "";

  get _swipeEnabled() {
    return system.size.value === "compact";
  }

  /** @param {number} direction */
  onSwipe(direction) {
    const at = PLACES.findIndex((place) => place.id === music.place.value);
    const next = PLACES[at + (direction < 0 ? 1 : -1)];
    if (next !== undefined) music.setPlace(/** @type {"now" | "collection"} */ (next.id));
  }

  connected() {
    this.$own(windows.onBack("music", () => music.back()));
    return null;
  }

  willUpdate() {
    this._previousPlace = this._place;
    this._place = music.place.value;
  }

  updated() {
    if (this._previousPlace === "" || this._previousPlace === this._place) return;
    if (document.documentElement.dataset.size !== "compact") return;
    const from = PLACES.findIndex((place) => place.id === this._previousPlace);
    const to = PLACES.findIndex((place) => place.id === this._place);
    this._slide(this.$(".music-page"), this.$(".music-pivots"), to - from);
  }

  /**
   * @param {Element | null} page
   * @param {Element | null} head
   * @param {number} direction
   */
  _slide(page, head, direction) {
    if (direction === 0) return;
    const shift = 56 * Math.sign(direction);
    const timing = /** @type {KeyframeAnimationOptions} */ ({ duration: 260, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "backwards" });
    page?.animate([{ transform: "translateX(" + String(shift) + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], timing);
    head?.animate([{ transform: "translateX(" + String(shift / 2) + "px)" }, { transform: "none" }], timing);
  }

  /** @param {NowEvent} detail */
  _onNow(detail) {
    if (detail.type === "seek") {
      player.seek(detail.ratio);
      return;
    }
    if (detail.action === "shuffle") player.toggleShuffle();
    else if (detail.action === "repeat") player.toggleRepeat();
    else if (detail.action === "previous") player.previous();
    else if (detail.action === "next") player.next();
    else void player.toggle();
  }

  /** @param {CollectionEvent} detail */
  _onCollection(detail) {
    if (detail.type === "album") music.selectAlbum(detail.albumId, true);
    else music.setPlace("now");
  }

  render() {
    const place = music.place.value;
    const labelOf = (/** @type {"now" | "collection"} */ id) => t("music.place." + id);
    return html`<div class="music-app" data-place=${place}>
      <aside class="music-nav">
        <div class="music-eyebrow">${t("music.eyebrow")}</div>
        <div class="music-nav-list">
          ${PLACES.map((item) => html`<button type="button" data-place=${item.id} class=${item.id === place ? "on" : ""} @click=${() => music.setPlace(/** @type {"now" | "collection"} */ (item.id))}>
            <lc-icon name=${"os-" + (item.id === "now" ? "volume" : "gridview")} size="20"></lc-icon>
            <span>${labelOf(/** @type {"now" | "collection"} */ (item.id))}</span>
          </button>`)}
        </div>
      </aside>
      <main class="music-main">
        <div class="music-head">
          <div class="music-eyebrow">${t("music.eyebrow")}</div>
          <lc-segmented class="pivots music-pivots" block scrollable label=${t("music.placeLabel")}
            .options=${PLACES.map((item) => ({ value: item.id, label: labelOf(/** @type {"now" | "collection"} */ (item.id)) }))}
            value=${place}
            @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => music.setPlace(/** @type {"now" | "collection"} */ (event.detail.value))}></lc-segmented>
        </div>
        <div class="music-page" data-cascade>
          ${place === "now" ? html`<carlos-music-now-playing .hasTrack=${player.hasTrack.value} .cover=${player.cover.value}
            .title=${player.title.value} .artist=${player.artist.value} .year=${player.year.value}
            .position=${player.position.value} .duration=${player.duration.value} .playing=${player.playing.value}
            .shuffle=${player.shuffle.value} .repeat=${player.repeat.value}
            @carlos-music-now-playing=${(/** @type {CustomEvent<NowEvent>} */ event) => this._onNow(event.detail)}></carlos-music-now-playing>` : html`<carlos-music-collection
            .albums=${music.albums.value} .covers=${music.covers.value} .loading=${music.loading.value}
            .hasTrack=${player.hasTrack.value} .cover=${player.cover.value} .title=${player.title.value}
            .artist=${player.artist.value} .playing=${player.playing.value}
            @carlos-music-collection=${(/** @type {CustomEvent<CollectionEvent>} */ event) => this._onCollection(event.detail)}></carlos-music-collection>`}
        </div>
      </main>
    </div>`;
  }
}

View.register("carlos-app-music", MusicApp);
