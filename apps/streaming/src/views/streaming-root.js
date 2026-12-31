/**
 * @file Streaming's frame: the eyebrow and pivots on a phone (and on a medium window), the nav
 * pane on the desktop with the providers in their colours, and the resume bar when there is a
 * film to continue.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { currentRoute, navigate } from "@lightstart/app/web";
import streaming from "../controllers/streaming.ts";
import { filmPath, playPath, providerMark } from "../lib/films.ts";
import { formatClock, formatLength, progressFraction } from "../lib/playback.ts";
import { filmArt, progressLine } from "./parts.js";

const PLACES = ["for-you", "films", "shorts", "providers", "search"];
const DESKTOP_PLACES = ["for-you", "films", "shorts", "search"];

/** @param {string} place @returns {string} */
const pathOf = (place) => {
  if (place === "films") return "/films";
  if (place === "shorts") return "/shorts";
  if (place === "providers") return "/providers";
  if (place === "search") return "/search";
  return "/";
};

/** @param {string} place @returns {string} */
const labelOf = (place) => {
  if (place === "for-you") return t("streaming.pivots.forYou");
  if (place === "films") return t("streaming.pivots.films");
  if (place === "shorts") return t("streaming.pivots.shorts");
  if (place === "providers") return t("streaming.pivots.providers");
  return t("streaming.pivots.search");
};

/** @param {string} place @returns {string} */
const iconOf = (place) => {
  if (place === "for-you") return "house";
  if (place === "films") return "film";
  if (place === "shorts") return "clapperboard";
  return "search";
};

/** @param {string} path @returns {string} */
const placeOfPath = (path) => {
  if (path === "/films" || path.startsWith("/film/")) return "films";
  if (path === "/shorts") return "shorts";
  if (path === "/providers") return "providers";
  if (path === "/search") return "search";
  return "for-you";
};

/** @typedef {{ providerId: string, filmId: string }} ProgressKey */
/** @typedef {{ id: string, title: string, year: string | null, poster: string, minutes: number | null }} ResumeFilm */

class StreamingRoot extends View {
  static icons = ["house", "film", "clapperboard", "search", "play", "rotate-ccw", "skip-forward", "volume-2", "tv", "plus"];

  /** @type {import("@lightstart/light/signals").Signal<ResumeFilm | null>} */
  continueFilm = signal(/** @type {ResumeFilm | null} */ (null));
  /** @type {string} */
  _detailKey = "";
  /** @type {string} */
  _routeKey = "";

  firstUpdated() {
    this._syncSize();
    this._routeKey = currentRoute.value?.path ?? "/";
    void this._loadContinueFilm();
  }

  updated() {
    this._syncSize();
    const path = currentRoute.value?.path ?? "/";
    if (path !== this._routeKey) {
      this._routeKey = path;
      if (streaming.ready.value) void streaming.refreshProgress();
    }
    void this._loadContinueFilm();
  }

  _syncSize() {
    if (typeof document === "undefined") return;
    const size = streaming.desktop.value ? "expanded" : "compact";
    if (document.documentElement.dataset.size !== size) document.documentElement.dataset.size = size;
  }

  async _loadContinueFilm() {
    const entry = streaming.latestContinue.value;
    const key = entry === null ? "" : entry.providerId + ":" + entry.filmId;
    if (key === this._detailKey) return;
    this._detailKey = key;
    if (entry === null) {
      this.continueFilm.value = null;
      return;
    }
    try {
      const details = await streaming.film(entry.providerId, entry.filmId);
      this.continueFilm.value = {
        id: details.id,
        title: details.title,
        year: details.year,
        poster: details.poster,
        minutes: details.minutes,
      };
    } catch {
      this.continueFilm.value = {
        id: entry.filmId,
        title: entry.title,
        year: null,
        poster: entry.poster,
        minutes: entry.duration > 0 ? Math.round(entry.duration / 60) : null,
      };
    }
  }

  /** @param {string} place */
  _go(place) {
    navigate(pathOf(place));
  }

  /** @param {string} providerId @param {string} filmId */
  /**
   * @param {string} providerId
   * @param {string} filmId
   */
  _open(providerId, filmId) {
    navigate(filmPath(providerId, filmId));
  }

  async _resumeNext() {
    const entry = streaming.latestContinue.value;
    if (entry === null) return;
    const next = await streaming.nextFilmFor(entry.filmId);
    if (next !== null) navigate(filmPath(entry.providerId, next.film.id));
  }

  _resumeBar() {
    const entry = streaming.latestContinue.value;
    if (entry === null) return nothing;
    const provider = streaming.providerById(entry.providerId);
    const providerName = provider === null ? entry.providerId : provider.name;
    const detail = this.continueFilm.value;
    const film = detail !== null && detail.id === entry.filmId
      ? detail
      : { id: entry.filmId, title: entry.title, year: null, poster: entry.poster, minutes: entry.duration > 0 ? Math.round(entry.duration / 60) : null };
    const length = formatLength(film.minutes);
    return html`<div class="st-resume">
      <button type="button" class="st-resume-art" aria-label=${t("streaming.resume.open", { title: film.title })} @click=${() => this._open(entry.providerId, entry.filmId)}>
        ${filmArt(film, { width: 56, height: 56 })}
      </button>
      <div class="st-resume-text">
        <button type="button" class="st-resume-title" @click=${() => this._open(entry.providerId, entry.filmId)}>${film.title}</button>
        <div class="st-caption">${providerName}</div>
      </div>
      <div class="st-resume-mid">
        <div class="st-resume-btns">
          <button type="button" class="st-resume-btn" aria-label=${t("streaming.resume.back10")} @click=${() => navigate(playPath(entry.providerId, entry.filmId))}><lc-icon name="rotate-ccw" size="22"></lc-icon></button>
          <button type="button" class="st-resume-play" aria-label=${t("streaming.resume.play", { title: film.title })} @click=${() => navigate(playPath(entry.providerId, entry.filmId))}><lc-icon name="play" size="22"></lc-icon></button>
          <button type="button" class="st-resume-btn" aria-label=${t("streaming.resume.next")} @click=${() => void this._resumeNext()}><lc-icon name="skip-forward" size="22"></lc-icon></button>
        </div>
        <div class="st-resume-line">
          <span>${formatClock(entry.position)}</span>
          ${progressLine(progressFraction(entry.position, entry.duration))}
          <span>${length.length > 0 ? length : formatClock(entry.duration)}</span>
        </div>
      </div>
      <div class="st-resume-end"><lc-icon name="volume-2" size="20"></lc-icon><lc-icon name="tv" size="20"></lc-icon></div>
    </div>`;
  }

  render() {
    const route = currentRoute.value;
    const path = route?.path ?? "/";
    const place = placeOfPath(path);
    if (!streaming.desktop.value) {
      const options = PLACES.map((id) => ({ value: id, label: labelOf(id) }));
      const showHeader = path !== "/search" && !path.startsWith("/film/");
      return html`<main class="st-app">
        ${showHeader
          ? html`<header class="st-head">
              <div class="st-eyebrow">${t("streaming.eyebrow")}</div>
              <lc-segmented class="pivots st-pivots" block scrollable aria-label=${t("streaming.pivots.places")}
                .options=${options} .value=${place}
                @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => this._go(event.detail.value)}></lc-segmented>
            </header>`
          : nothing}
        <div class="st-scroll"><app-container></app-container></div>
      </main>`;
    }
    const sections = [{
      items: DESKTOP_PLACES.map((id) => ({ id, icon: iconOf(id), text: labelOf(id), on: id === place })),
    }];
    const providers = streaming.providerList();
    return html`<main class=${"st-app st-desktop" + (streaming.latestContinue.value !== null ? " st-has-resume" : "")}>
      <aside class="st-side">
        <div class="st-side-eyebrow">${t("streaming.eyebrow")}</div>
        <carlos-nav-pane class="st-nav" .sections=${sections}
          @navigate=${(/** @type {CustomEvent<{ id: string }>} */ event) => this._go(event.detail.id)}>
          <div class="st-side-grp">${t("streaming.pivots.providers")}</div>
          ${providers.map((provider) => {
            const mark = providerMark(provider.id);
            return html`<button type="button" class=${"st-side-provider" + (path === "/providers" ? " on" : "")} aria-label=${t("streaming.home.openProvider", { name: provider.name })} @click=${() => navigate("/films")}>
              <i style=${"background:" + mark.background}></i><span>${provider.name}</span>
            </button>`;
          })}
          <button type="button" class=${"st-side-provider" + (path === "/providers" ? " on" : "")} @click=${() => navigate("/providers")}>
            <i class="st-side-add-mark" aria-hidden="true"><lc-icon name="plus" size="14"></lc-icon></i><span>${t("streaming.home.addProvider")}</span>
          </button>
        </carlos-nav-pane>
      </aside>
      <section class="st-main"><app-container></app-container></section>
      ${this._resumeBar()}
    </main>`;
  }
}

View.register("streaming-root", StreamingRoot);
