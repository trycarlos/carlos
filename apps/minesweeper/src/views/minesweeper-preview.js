/**
 * @file The preview route: a replay from the bundle or a shared link plays itself in a loop on the
 * board, with no input and no clock. A replay that does not validate says so calmly; a real one
 * offers to play the same board.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { navigation } from "@lightstart/light/navigation";
import { t } from "@lightstart/i18n";
import { boardMetrics } from "../lib/layout.js";
import { LEVELS, levelOf } from "../lib/minesweeper.js";
import { fromBase64, validate } from "../lib/replay.js";
import minesweeper from "../controllers/minesweeper.js";

/** @import { Replay } from "../lib/replay.js" */

const BASE64 = /^[A-Za-z0-9_-]+={0,2}$/;

class MinesweeperPreview extends View.props({ replay: T.string({ defaultValue: "" }) }) {
  status = signal("loading");
  /** @type {Replay | null} */
  _replay = null;
  /** @type {(() => void) | null} */
  _resize = null;

  firstUpdated() {
    this._resize = () => this.size();
    window.addEventListener("resize", this._resize);
    this.size();
    void this.load();
  }

  disconnected() {
    minesweeper.stopPreview();
    if (this._resize !== null) window.removeEventListener("resize", this._resize);
  }

  /** @returns {void} */
  size() {
    const width = this.clientWidth || window.innerWidth || 390;
    const height = this.clientHeight || window.innerHeight || 844;
    const size = boardMetrics(width, height, levelOf(minesweeper.level.value));
    this.style.setProperty("--ms-cell", `${size.cell.toFixed(2)}px`);
    this.style.setProperty("--ms-gap", `${size.gap}px`);
    this.style.setProperty("--ms-pad", `${size.pad}px`);
  }

  /** @returns {Promise<void>} */
  async load() {
    const value = this.replay.trim();
    const replay = value.length === 0 ? null : await this.read(value);
    const result = replay === null ? null : validate(replay);
    if (replay === null || result === null || !result.ok) {
      this.status.value = "invalid";
      return;
    }
    const valid = /** @type {Replay} */ (replay);
    this._replay = valid;
    this.status.value = "ready";
    minesweeper.startPreview(valid);
    this.size();
  }

  /** @param {string} value @returns {Promise<unknown>} */
  async read(value) {
    if (BASE64.test(value) && !value.toLowerCase().endsWith(".json")) return fromBase64(value);
    try {
      const response = await fetch(value);
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  /** @returns {void} */
  playBoard() {
    if (this._replay === null) return;
    minesweeper.playBoard(
      this._replay.seed,
      this._replay.settings.level,
      this._replay.settings.questions,
      this._replay.settings.attempt ?? 0,
      this._replay.settings.guess === true,
    );
    navigation.go("/");
  }

  render() {
    if (this.status.value === "invalid") return this.message(t("minesweeper.previewInvalid"));
    if (this.status.value === "loading") return this.message(t("minesweeper.previewLoading"));
    const level = this._replay === null ? LEVELS.beginner : levelOf(this._replay.settings.level);
    return html`
      <main class="app preview">
        <header class="topbar">
          <span class="brand">${t("minesweeper.previewTitle")}</span>
          <div class="score">
            <span class="level">${t("minesweeper." + level.id)}</span>
          </div>
          <div class="tools">
            <button type="button" @click=${() => this.playBoard()}>${t("minesweeper.playBoard")}</button>
          </div>
        </header>
        <section class="table">
          <div class="board-scroll">
            <div class="board-panel"><minesweeper-board></minesweeper-board></div>
          </div>
        </section>
      </main>
    `;
  }

  /** @param {string} text @returns {import("@lightstart/light/html").TemplateResult} */
  message(text) {
    return html`
      <main class="app preview">
        <div class="preview-message">
          <p>${text}</p>
          ${this.status.value === "invalid" ? html`<button type="button" @click=${() => navigation.go("/")}>${t("minesweeper.playAgain")}</button>` : nothing}
        </div>
      </main>
    `;
  }
}

View.register("minesweeper-preview", MinesweeperPreview);
