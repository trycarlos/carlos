/**
 * @file The Mustache home (design/mobile, "The mustache home"): the lock opened. The date's eyebrow
 * and the greeting where the lock's clock was; in the Lines layout, the lock's lines, each a door,
 * (while a song is loaded, its line is the lock's music block with its controls, and the weather
 * gives way), and under them the apps as words in blocks of ten, the next block's first column showing at the
 * screen's edge, swiped in and back; in the Words layout, every line and app a big light word, in
 * pages. A folder carlOS gives (design/studio) is one app whose mark is its apps' colours, and opens
 * in place of the blocks. The dock's four glyphs at the foot. Every colour comes from the theme carlOS gives.
 */
import View from "@lightstart/light";
import { applyTheme } from "@lightstart/light/theme";
import { lightThemeOf } from "@carlos/host";
import { html, key, nothing } from "@lightstart/light/html";
import home from "../controllers/home.js";
import { SELAWIK, fontFace } from "@carlos/ui/look/face.js";
import { NEXT, PAUSE, PLAY, PREVIOUS, songAt, timeLeft } from "@carlos/ui/look/music.js";
import { dateText, t } from "../lib/words.js";
import { BLOCK, WORDS, appBlocks, blocksOf, greeting, lineApp, lineWord } from "../lib/look.js";

/** @import { HomeApp } from "../controllers/home.js" */
/** @import { Line, Music } from "@carlos/host" */

class HomeFace extends View {
  _shownOnce = false;
  /** @type {import("@carlos/host").Theme | null} */
  _applied = null;

  updated() {
    const theme = home.theme.value;
    const insets = home.insets.value;
    const root = document.documentElement;
    if (theme !== this._applied) {
      this._applied = theme;
      applyTheme(lightThemeOf(theme));
    }
    root.style.setProperty("--font-family-base", theme.font);
    root.style.setProperty("--carlos-top", String(insets.top) + "px");
    root.style.setProperty("--carlos-bottom", String(insets.bottom) + "px");
    let style = document.getElementById("mh-font");
    if (style === null) {
      style = document.createElement("style");
      style.id = "mh-font";
      document.head.append(style);
    }
    const rule = SELAWIK + "\n" + fontFace(theme.font, theme.fontUrl);
    if (style.textContent !== rule) style.textContent = rule;
    if (home.ready.value && !this._shownOnce) {
      this._shownOnce = true;
      requestAnimationFrame(() => home.shown());
    }
  }

  /**
   * An app's mark, as the home's setting says: its colour with its glyph, its glyph in the ink, or
   * nothing; a colour carlOS says vanishes on the ground (the contrast rule) draws its glyph in the ink.
   * @param {HomeApp} app
   * @param {string} marks
   */
  mark(app, marks) {
    if (marks === "plain") return nothing;
    const mark = app.mark;
    if (Array.isArray(mark.tiles) && mark.tiles.length > 0)
      return html`<span class="mh-fold" aria-hidden="true">${mark.tiles.map((color) => html`<i style=${"background:" + color}></i>`)}</span>`;
    const letter = (mark.text.length > 0 ? mark.text : app.name.charAt(0)).slice(0, 2);
    const inner = mark.image.length > 0
      ? html`<img src=${mark.image} alt="" @error=${(/** @type {Event} */ event) => {
        const image = /** @type {HTMLImageElement} */ (event.currentTarget);
        const fallback = document.createElement("b");
        fallback.textContent = letter;
        image.replaceWith(fallback);
      }}>`
      : mark.glyph.length > 0
        ? html`<i style=${"-webkit-mask-image:url(\"" + mark.glyph + "\");mask-image:url(\"" + mark.glyph + "\")"}></i>`
        : html`<b>${letter}</b>`;
    if (marks === "glyph" || mark.on === "ink") return html`<span class="mh-glyph">${inner}</span>`;
    return html`<span class="mh-sq" style=${"background:" + mark.color + ";color:" + (mark.ink ? "#15171c" : "#ffffff")}>${inner}</span>`;
  }

  /** @param {HomeApp} app @param {string} marks */
  app(app, marks) {
    return html`<button type="button" class="mh-app" @click=${() => home.open(app.id)}>
      ${this.mark(app, marks)}<span class="mh-name">${app.name}${app.live.length > 0 ? html` <small>· ${app.live}</small>` : nothing}</span>
    </button>`;
  }

  /** @param {Music} music @param {Date} now @param {"en" | "pt"} language */
  music(music, now, language) {
    const at = songAt(music, now.getTime());
    const share = music.duration > 0 ? Math.min(100, (at / music.duration) * 100) : 0;
    return html`
      <dt>${music.playing ? t(language, "playing") : t(language, "paused")}</dt>
      <dd class="mh-music">
        <button type="button" class="mh-line" @click=${() => home.open("music")}>${music.title}${music.artist.length > 0 ? html` <small>· ${music.artist}</small>` : nothing}</button>
        ${music.duration > 0 ? html`<div class="mh-progress"><span class="line"><i style=${"width:" + share.toFixed(1) + "%"}></i></span><span>${timeLeft(at, music.duration)}</span></div>` : nothing}
        <div class="mh-controls">
          <button type="button" aria-label=${t(language, "previous")} @click=${() => void home.control("previous")}>${PREVIOUS}</button>
          <button type="button" class="pp" aria-label=${music.playing ? t(language, "pause") : t(language, "play")} @click=${() => void home.control("toggle")}>${music.playing ? PAUSE : PLAY}</button>
          <button type="button" aria-label=${t(language, "next")} @click=${() => void home.control("next")}>${NEXT}</button>
        </div>
      </dd>`;
  }

  /**
   * The song as one plain line while the workout takes the grown block, one tap opening Music, so
   * the apps' first row keeps its place.
   * @param {Music} music
   * @param {"en" | "pt"} language
   */
  musicLine(music, language) {
    return html`<dt>${music.playing ? t(language, "playing") : t(language, "paused")}</dt><dd>
      <button type="button" class="mh-line" @click=${() => home.open("music")}>${music.title}${music.artist.length > 0 ? html` <small>· ${music.artist}</small>` : nothing}</button>
    </dd>`;
  }

  /** @param {import("@carlos/host").LiveLine} line */
  liveLine(line) {
    const action = line.action;
    return html`<dt>${line.label}</dt><dd class="mh-live">
      <button type="button" class="mh-line mh-live-open" @click=${() => (line.notice === true ? home.openLine(line.app) : home.open(line.app))}>${line.text}</button>
      ${action === undefined ? nothing : html`<button type="button" class="mh-live-action" aria-label=${line.appName + ": " + action.label}
        @click=${() => void home.liveAction(line.app, action.id)}>${action.label}</button>`}
    </dd>`;
  }

  /**
   * The workout block, last and nearest the thumb: its title, the first figure large, the rest as
   * one caption, and Pause (Resume) and Lap.
   * @param {import("@carlos/host").WorkoutBox} workout
   * @param {"en" | "pt"} language
   */
  workout(workout, language) {
    const first = workout.figures[0];
    const rest = workout.figures.slice(1).map((figure) => figure.value).join(" · ");
    const paused = workout.state === "paused";
    return html`<dt>${paused ? t(language, "paused") : t(language, "running")}</dt><dd class="mh-workout">
      <button type="button" class="mh-line mh-workout-title" @click=${() => home.open(workout.app)}>${workout.title}</button>
      ${first === undefined ? nothing : html`<div class="mh-workout-figure">${first.value}</div>`}
      ${rest.length === 0 ? nothing : html`<div class="mh-workout-caption">${rest}</div>`}
      <div class="mh-controls mh-workout-controls">
        <button type="button" class="mh-workout-action" @click=${() => void home.workoutControl(paused ? "resume" : "pause")}>${paused ? t(language, "resume") : t(language, "pause")}</button>
        <button type="button" class="mh-workout-action" @click=${() => void home.workoutControl("lap")}>${t(language, "lap")}</button>
      </div>
    </dd>`;
  }

  /** @param {Line[]} lines @param {Music | null} music @param {import("@carlos/host").WorkoutBox | null} workout @param {import("@carlos/host").LiveLine[]} live @param {Date} now @param {"en" | "pt"} language */
  glance(lines, music, workout, live, now, language) {
    const shown = lines.filter((line) => !(music !== null && (line.kind === "playing" || line.kind === "weather")) && !(workout !== null && line.kind === "weather"));
    return html`<dl class="mh-glance">
      ${shown.map((line) => {
        const app = lineApp(line.kind);
        const words = html`${line.text}${line.detail.length > 0 ? html` <small>· ${line.detail}</small>` : nothing}`;
        return html`<dt>${line.label}</dt><dd>${app.length > 0 ? html`<button type="button" class="mh-line" @click=${() => home.open(app)}>${words}</button>` : html`<span class="mh-line">${words}</span>`}</dd>`;
      })}
      ${live.map((line) => this.liveLine(line))}
      ${music === null ? nothing : workout === null ? this.music(music, now, language) : this.musicLine(music, language)}
      ${workout === null ? nothing : this.workout(workout, language)}
    </dl>`;
  }

  /** @param {HomeApp[][]} blocks @param {string} marks @param {"en" | "pt"} language */
  blocks(blocks, marks, language) {
    return html`<div class="mh-pages" aria-label=${t(language, "apps")}>
      ${blocks.map((block, index) => key(index, html`<div class="mh-block">${block.map((app) => this.app(app, marks))}</div>`))}
    </div>`;
  }

  /**
   * A folder open in place of the blocks: its name, which goes back, how many it holds, and its
   * apps one to a row so each says what it has to say in full.
   * @param {HomeApp} folder @param {string} marks @param {"en" | "pt"} language
   */
  folder(folder, marks, language) {
    const inside = folder.apps ?? [];
    return html`<div class="mh-folder" aria-label=${folder.name}>
      <button type="button" class="mh-folder-head" @click=${() => home.closeFolder()}><span class="mh-back" aria-hidden="true"></span>${folder.name} <small>· ${t(language, "folderApps", { count: inside.length })}</small></button>
      ${inside.map((app) => this.app(app, marks))}
    </div>`;
  }

  /** @param {Line[]} lines @param {HomeApp[]} pinned @param {HomeApp[]} others @param {"en" | "pt"} language */
  words(lines, pinned, others, language) {
    const items = [
      ...lines.map((line) => lineWord(line, language)).filter((item) => item.app.length > 0),
      ...pinned.map((app) => ({ word: app.name, caption: app.live, app: app.id })),
    ];
    const rest = others.map((app) => ({ word: app.name, caption: app.live, app: app.id }));
    return html`<div class="mh-pages words" aria-label=${t(language, "apps")}>
      ${blocksOf(items, rest, WORDS).map((page, index) => key(index, html`<div class="mh-block">
        ${page.map((item) => html`<button type="button" class="mh-word" @click=${() => home.open(item.app)}><span>${item.word}</span>${item.caption.length > 0 ? html`<small>${item.caption}</small>` : nothing}</button>`)}
      </div>`))}
    </div>`;
  }

  /** @param {HomeApp[]} dock */
  dock(dock) {
    return html`<div class="mh-dock">
      ${dock.map((app) => html`<button type="button" aria-label=${app.live.length > 0 ? app.name + ", " + app.live : app.name} @click=${() => home.open(app.id)}>
        ${app.mark.glyph.length > 0 ? html`<i style=${"-webkit-mask-image:url(\"" + app.mark.glyph + "\");mask-image:url(\"" + app.mark.glyph + "\")"}></i>` : html`<b>${app.mark.text}</b>`}
        ${app.live.length > 0 ? html`<span>${app.live.split(" ")[0]}</span>` : nothing}
      </button>`)}
    </div>`;
  }

  render() {
    const now = home.now.value;
    const language = home.language.value;
    const options = home.options.value;
    const layout = options.layout === "words" ? "words" : "lines";
    const marks = options.marks === "glyph" || options.marks === "plain" ? options.marks : "square";
    const apps = home.apps.value;
    const lines = home.lines.value;
    const folder = home.openFolder();
    return html`
      <div class=${"mh " + layout + (home.ready.value ? " ready" : "")}>
        <div class="mh-face">
          <div class="mh-date">${dateText(now, language)}</div>
          <div class="mh-hi">${greeting(now, home.name.value, language)}</div>
          ${layout === "words"
            ? (folder !== null ? this.words([], folder.apps ?? [], [], language) : this.words(lines, apps.pinned, apps.others, language))
            : html`${this.glance(lines, home.music.value, home.workout.value, home.live.value, now, language)}${folder !== null ? this.folder(folder, marks, language) : this.blocks(appBlocks(apps.pinned, apps.others, BLOCK), marks, language)}`}
        </div>
        ${this.dock(apps.dock)}
      </div>
    `;
  }
}

View.register("home-face", HomeFace);
