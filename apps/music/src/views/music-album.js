/**
 * @file Music's album: its cover, name and artist, and its tracks in track order. A track plays the
 * album from that point, as a queue, and goes to now playing.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, key, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import music from "../controllers/music.js";
import { albumIdFromParam, timeText, yearText } from "../lib/music.js";

const AlbumProps = View.props({
  id: T.string({ defaultValue: "" }),
});

class MusicAlbum extends AlbumProps {
  render() {
    const id = albumIdFromParam(this.id);
    const album = music.albumFor(id);
    const cover = album === null ? "" : music.coverFor(album.id);
    const year = album === null ? "" : yearText(album.year);
    return html`<div class="music-app">
      <div class="music-main">
        <div class="music-head">
          <button type="button" class="music-back" aria-label=${t("music.back")} @click=${() => music.goBack()}>
            <lc-icon name="chevron-left" size="20"></lc-icon>
          </button>
          <div class="music-eyebrow">${t("music.eyebrow")}</div>
        </div>
        <div class="music-scroll">
          ${album === null
            ? nothing
            : html`<div class="music-album-head">
                <span class=${"music-cover small" + (cover.length === 0 ? " empty" : "")} style=${cover.length === 0 ? "" : 'background-image:url("' + cover + '")'}>
                  ${cover.length === 0 ? html`<lc-icon name="music" size="48"></lc-icon>` : nothing}
                </span>
                <div class="music-album-title">${album.name}</div>
                <div class="music-album-by">${album.artist + (year.length > 0 ? " · " + year : "")}</div>
              </div>
              <div class="music-tracks">
                ${album.tracks.map((track, index) => key(track.id, html`<button type="button" class="music-track" data-track=${track.id} @click=${() => music.playTrack(album.id, index)}>
                  <span class="music-track-index">${String(index + 1)}</span>
                  <span class="music-track-title">${track.title}</span>
                  <span class="music-track-time">${timeText(track.duration)}</span>
                </button>`))}
              </div>`}
        </div>
      </div>
    </div>`;
  }
}

View.register("music-album", MusicAlbum);
