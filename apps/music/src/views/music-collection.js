/**
 * @file Music's collection: the album grid, the empty state when there are none, and the mini
 * player under it that opens now playing. The scroll position lives in the resume-bound prop so a
 * collection that comes back is where the person left it.
 */
import View from "@lightstart/light";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import music from "../controllers/music.js";
import musicState from "../controllers/music-state.js";

class MusicCollection extends View {
  firstUpdated() {
    this._restore();
  }

  updated() {
    this._restore();
  }

  _restore() {
    const scroll = this.$(".music-scroll");
    if (!(scroll instanceof HTMLElement) || scroll.scrollTop === musicState.scroll) return;
    requestAnimationFrame(() => {
      if (!this.isConnected) return;
      const current = this.$(".music-scroll");
      if (current instanceof HTMLElement) current.scrollTop = musicState.scroll;
    });
  }

  /** @param {Event} event */
  _onScroll(event) {
    const scroll = event.currentTarget;
    if (scroll instanceof HTMLElement) musicState.setScroll(scroll.scrollTop);
  }

  render() {
    const albums = music.albums.value;
    const covers = music.covers.value;
    const now = music.now.value;
    return html`<div class="music-app">
      <div class="music-main">
        <div class="music-head">
          <div class="music-eyebrow">${t("music.eyebrow")}</div>
        </div>
        <div class="music-scroll" @scroll=${(/** @type {Event} */ event) => this._onScroll(event)}>
          ${albums.length === 0
            ? html`<lc-empty-state description=${music.loading.value ? t("music.empty.loading") : t("music.empty.none")}></lc-empty-state>`
            : html`<div class="music-grid">
                ${albums.map((album) => {
                  const cover = covers.get(album.id) ?? "";
                  return key(album.id, html`<button type="button" class="music-album" data-album=${album.id} aria-label=${album.name} @click=${() => music.openAlbum(album.id)}>
                    <span class=${"music-album-cover" + (cover.length === 0 ? " empty" : "")} style=${cover.length === 0 ? "" : 'background-image:url("' + cover + '")'}>
                      ${cover.length === 0 ? html`<lc-icon name="music" size="48"></lc-icon>` : nothing}
                    </span>
                    <span class="music-album-name">${album.name}</span>
                    <span class="music-album-artist">${album.artist}</span>
                  </button>`);
                })}
              </div>`}
          ${now === null
            ? nothing
            : html`<button type="button" class="music-mini" @click=${() => music.openNow()}>
                <span class=${"music-mini-cover" + (now.cover.length === 0 ? " empty" : "")} style=${now.cover.length === 0 ? "" : 'background-image:url("' + now.cover + '")'}>
                  ${now.cover.length === 0 ? html`<lc-icon name="music" size="48"></lc-icon>` : nothing}
                </span>
                <span class="music-mini-text">
                  <span class="music-mini-title">${now.title}</span>
                  <span class="music-mini-artist">${now.artist}</span>
                </span>
                <span class="music-mini-play"><lc-icon name=${now.playing ? "pause" : "play"} size="22"></lc-icon></span>
              </button>`}
        </div>
      </div>
    </div>`;
  }
}

View.register("music-collection", MusicCollection);
