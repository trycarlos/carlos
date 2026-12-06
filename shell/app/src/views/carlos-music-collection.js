/** @file Music's collection: the album grid and the mini player under it. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @import { MusicAlbum } from "../../../contract.ts" */

/** @typedef {{ type: "album", albumId: string } | { type: "now" }} CollectionEvent */

class AlbumGrid extends View.props({
  albums: /** @type {import("@lightstart/light/types").TypeDefinition<MusicAlbum[]>} */ (T.array({ defaultValue: [] })),
  covers: /** @type {import("@lightstart/light/types").TypeDefinition<Map<string, string>>} */ (T.object({ attribute: false, defaultValue: new Map() })),
  loading: T.boolean({ defaultValue: false }),
  hasTrack: T.boolean({ defaultValue: false }),
  cover: T.string({ defaultValue: "" }),
  title: T.string({ defaultValue: "" }),
  artist: T.string({ defaultValue: "" }),
  playing: T.boolean({ defaultValue: false }),
}) {
  /** @param {string} albumId @returns {string} */
  _cover(albumId) {
    return this.covers.get(albumId) ?? "";
  }

  /** @param {string} albumId @returns {string} */
  _coverStyle(albumId) {
    const data = this._cover(albumId);
    return data.length === 0 ? "" : 'background-image:url("' + data + '")';
  }

  /** @param {{ type: "now" }} detail */
  _onMini(detail) {
    this.$emit("carlos-music-collection", detail);
  }

  render() {
    const albums = this.albums;
    return html`<div class="music-collection">
      ${albums.length === 0 ? html`<lc-empty-state description=${this.loading ? t("music.empty.loading") : t("music.empty.none")}></lc-empty-state>` : nothing}
      <div class="music-grid" data-cascade>
        ${albums.map((album) => {
          const cover = this._cover(album.id);
          return key(album.id, html`<button type="button" class="music-album" data-album=${album.id} @click=${() => this.$emit("carlos-music-collection", { type: "album", albumId: album.id })}>
            <span class=${"music-album-cover" + (cover.length === 0 ? " empty" : "")} style=${this._coverStyle(album.id)}>
              ${cover.length === 0 ? html`<lc-icon name="os-music" size="48"></lc-icon>` : nothing}
            </span>
            <span class="music-album-name">${album.name}</span>
            <span class="music-album-artist">${album.artist}</span>
          </button>`);
        })}
      </div>
      <carlos-music-mini .hasTrack=${this.hasTrack} .cover=${this.cover} .title=${this.title} .artist=${this.artist} .playing=${this.playing}
        @carlos-music-mini=${(/** @type {CustomEvent<{ type: "now" }>} */ event) => this._onMini(event.detail)}></carlos-music-mini>
    </div>`;
  }
}

View.register("carlos-music-collection", AlbumGrid);
