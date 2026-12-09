import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import T from "@lightstart/light/types";
import { t } from "@lightstart/i18n";
import music from "../controllers/music.js";
import player from "../controllers/player.js";
import start from "../controllers/start.js";

/** @import { HomeTile } from "../lib/home.js" */

/** @param {number} seconds */
const timeText = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
};

/**
 * @param {string} icon
 * @param {string} className
 * @param {string} label
 * @param {() => void} action
 */
const control = (icon, className, label, action) => html`
  <button type="button" class=${"ctl " + className} aria-label=${label} @click=${(/** @type {Event} */ e) => { e.stopPropagation(); action(); }}><lc-icon name=${"os-" + (icon)}></lc-icon></button>`;

class PlayerTile extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<HomeTile | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  connected() {
    this.classList.add("tile", "player");
    this.dataset.role = "live";
    this.setAttribute("role", "button");
    this.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("button") !== null) return;
      start.launch("music");
    });
  }

  render() {
    const first = music.albums.value[0];
    const playingTrack = player.hasTrack.value && player.title.value.length > 0;
    const door = !playingTrack && first === undefined;
    const title = playingTrack ? player.title.value : first !== undefined ? first.name : t("home.tile.music");
    const artist = playingTrack ? player.artist.value : first !== undefined ? first.artist : "";
    const cover = playingTrack ? player.cover.value : first !== undefined ? music.coverOf(first) : "";
    const playing = playingTrack && player.playing.value;
    const position = playingTrack ? player.position.value : 0;
    const duration = playingTrack ? player.duration.value : first?.tracks[0]?.duration ?? 0;
    const times = duration > 0 ? t("home.tile.of", { position: timeText(position), duration: timeText(duration) }) : "";
    this.classList.toggle("door", door);
    this.style.setProperty("--carlos-tile", door ? "var(--color-app-music)" : "var(--color-magenta)");
    this.setAttribute("aria-label", door ? t("home.tile.music") : t("home.tile.nowPlaying", { title }));
    const percent = duration > 0 ? Math.max(0, Math.min(100, (position / duration) * 100)) : 0;
    return html`
      <carlos-tile class="player" .role=${"content"}>
        ${door ? nothing : html`<button slot="cover" type="button" class="cover" aria-label=${playing ? t("home.tile.pause") : t("home.tile.play")} style=${cover.length > 0 ? 'background-image:url("' + cover + '")' : ""}
          @click=${(/** @type {Event} */ e) => { e.stopPropagation(); void player.toggle(); }}><lc-icon name=${"os-" + (playing ? "pause" : "play")}></lc-icon></button>`}
        <div class="ptext"><span class="ptitle">${title}</span>${door ? nothing : html`<span class="partist">${[artist, times].filter((part) => part.length > 0).join(" · ")}</span>`}</div>
        ${door ? nothing : html`
          ${control("prev", "previous", t("home.tile.previous"), () => player.previous())}
          ${control("next", "next", t("home.tile.next"), () => player.next())}
          ${control("shuffle", "shuffle " + (player.shuffle.value ? "on" : "off"), t("home.tile.shuffle"), () => player.toggleShuffle())}
          <div class="pbar"><i style=${"width:" + percent + "%"}></i></div>`}
      </carlos-tile>
    `;
  }
}

View.register("carlos-tile-player", PlayerTile);
