/**
 * @file The preview route: a replay from the bundle or a shared link plays itself in a loop on the
 * board, with no input and no clock. A replay that does not validate says so calmly; a real one
 * offers to deal the same game.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { navigation } from "@lightstart/light/navigation";
import { t } from "@lightstart/i18n";
import { boardSize } from "../lib/layout.js";
import { fromBase64, validate } from "../lib/replay.js";
import solitaire from "../controllers/solitaire.js";

/** @import { Replay } from "../lib/replay.js" */

const BASE64 = /^[A-Za-z0-9_-]+={0,2}$/;

class SolitairePreview extends View.props({ replay: T.string({ defaultValue: "" }) }) {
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
    solitaire.stopPreview();
    if (this._resize !== null) window.removeEventListener("resize", this._resize);
  }

  /** @returns {void} */
  size() {
    const size = boardSize(this.clientWidth || window.innerWidth || 390, this.clientHeight || window.innerHeight || 844);
    this.style.setProperty("--card-w", `${size.card.toFixed(2)}px`);
    this.style.setProperty("--card-h", `${size.cardHeight.toFixed(2)}px`);
    this.style.setProperty("--fan-down", `${size.fanDown.toFixed(2)}px`);
    this.style.setProperty("--fan-up", `${size.fanUp.toFixed(2)}px`);
    this.style.setProperty("--board-pad", `${size.pad}px`);
    this.style.setProperty("--board-gap", `${size.gap}px`);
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
    solitaire.startPreview(valid);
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
  playDeal() {
    if (this._replay === null) return;
    solitaire.playDeal(this._replay.seed, this._replay.settings.draw);
    navigation.go("/");
  }

  render() {
    if (this.status.value === "invalid") return this.message(t("solitaire.previewInvalid"));
    if (this.status.value === "loading") return this.message(t("solitaire.previewLoading"));
    return html`
      <main class="app preview">
        <header class="topbar">
          <span class="brand">${t("solitaire.previewTitle")}</span>
          <div class="score">
            <span class="moves"><b>${solitaire.moves.value}</b> ${t("solitaire.movesLabel")}</span>
          </div>
          <div class="tools">
            <button type="button" @click=${() => this.playDeal()}>${t("solitaire.playDeal")}</button>
          </div>
        </header>
        <section class="table"><solitaire-board></solitaire-board><solitaire-cascade></solitaire-cascade></section>
      </main>
    `;
  }

  /** @param {string} text @returns {import("@lightstart/light/html").TemplateResult} */
  message(text) {
    return html`
      <main class="app preview">
        <div class="preview-message">
          <p>${text}</p>
          ${this.status.value === "invalid" ? html`<button type="button" @click=${() => navigation.go("/")}>${t("solitaire.playAgain")}</button>` : nothing}
        </div>
      </main>
    `;
  }
}

View.register("solitaire-preview", SolitairePreview);
