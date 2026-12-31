import { html } from "@lightstart/light/html";
import { defineComponent } from "@lightstart/light";
import { open } from "../../../uri.js";
import delivery from "../controllers/delivery.js";
import { CATEGORIES } from "../drills/index.js";

const CATEGORY_OPTIONS = CATEGORIES.filter((c) => c.id !== "my-scripts");

const wordsPerSecond = 2.4;

/** @param {string} value */
const decode = (value) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export default defineComponent({
  tag: "delivery-script-editor",
  props: {
    id: "",
    uri: "",
    scriptId: "",
    title: "",
    category: "talking-head",
    script: "",
    targetDurationSec: 30,
    saving: false,
    error: "",
  },

  connected() {
    return this._load();
  },

  /** @param {{ changedProps: Map<string, unknown> }} args */
  updated({ changedProps }) {
    if (changedProps.has("id")) return this._load();
  },

  async _load() {
    if (!this.id || this.id === "new") {
      this.scriptId = "";
      return;
    }
    const row = await delivery.getScript(decode(this.id));
    if (row) {
      this.scriptId = row.id;
      this.title = row.title;
      this.category = row.category;
      this.script = row.script;
      this.targetDurationSec = row.targetDurationSec || 30;
    }
  },

  suggestedDuration() {
    const words = this.script.split(/\s+/).filter(Boolean).length;
    return Math.max(Math.round(words / wordsPerSecond), 5);
  },

  /** @param {Event} e */
  async onImportFile(e) {
    const file = /** @type {HTMLInputElement} */ (e.target).files?.[0];
    /** @type {HTMLInputElement} */ (e.target).value = "";
    if (!file) return;
    const text = await file.text();
    this.script = text.replace(/^---[\s\S]*?---\s*/, "").trim();
    if (!this.title) this.title = file.name.replace(/\.(md|txt)$/i, "");
  },

  async save() {
    this.error = "";
    if (!this.title.trim()) {
      this.error = "Give the script a title.";
      return;
    }
    if (!this.script.trim()) {
      this.error = "Write or paste the script first.";
      return;
    }
    this.saving = true;
    try {
      const scriptId = this.scriptId || `scr_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const saved = await delivery.saveScript({
        id: scriptId,
        title: this.title.trim(),
        category: this.category,
        script: this.script.trim(),
        targetDurationSec: this.targetDurationSec || this.suggestedDuration(),
        notes: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      this.scriptId = saved.id;
      open(`delivery://drill/script:${saved.id}`);
    } catch (err) {
      this.error = err instanceof Error ? err.message : String(err);
    }
    this.saving = false;
  },

  async deleteScript() {
    if (!this.scriptId) return;
    await delivery.deleteScript(this.scriptId);
    open("delivery://scripts");
  },

  render() {
    return html`
      <div class="dl-place">
        <div class="dl-scroll">
          <header class="dl-review-head">
            <div>
              <h1 class="dl-h1">${this.scriptId ? "Edit script" : "New script"}</h1>
              <p class="dl-quiet">Write it the way you would say it out loud.</p>
            </div>
            <label class="dl-action ghost file">
              <input type="file" accept=".md,.txt,text/plain" class="dl-hidden" @change=${(/** @type {Event} */ e) => this.onImportFile(e)} />
              Import .md or .txt
            </label>
          </header>

          <section class="dl-panel dl-stack">
            <label class="dl-field">
              <span class="dl-label">Title</span>
              <input class="dl-input" placeholder="Title" .value=${this.title} @input=${(/** @type {Event} */ e) => (this.title = /** @type {HTMLInputElement} */ (e.target).value)} />
            </label>

            <div class="dl-row wrap">
              <label class="dl-field">
                <span class="dl-label">Category</span>
                <select class="dl-input" .value=${this.category} @change=${(/** @type {Event} */ e) => (this.category = /** @type {HTMLSelectElement} */ (e.target).value)}>
                  ${CATEGORY_OPTIONS.map((c) => html`<option value=${c.id} ?selected=${this.category === c.id}>${c.label}</option>`)}
                </select>
              </label>
              <label class="dl-field">
                <span class="dl-label">Target seconds</span>
                <input type="number" min="5" max="600" class="dl-input narrow" .value=${String(this.targetDurationSec)}
                  @input=${(/** @type {Event} */ e) => (this.targetDurationSec = +/** @type {HTMLInputElement} */ (e.target).value || 0)} />
              </label>
              <span class="dl-quiet">spoken length ≈ ${this.suggestedDuration()}s</span>
            </div>

            <textarea class="dl-textarea" placeholder="Write the script the way you would say it out loud."
              .value=${this.script} @input=${(/** @type {Event} */ e) => (this.script = /** @type {HTMLTextAreaElement} */ (e.target).value)}></textarea>

            ${this.error ? html`<p class="dl-error" role="alert">${this.error}</p>` : null}

            <div class="dl-row">
              <button type="button" class="dl-action primary" ?disabled=${this.saving} @click=${() => this.save()}>
                ${this.saving ? "Saving…" : "Save and practice"}
              </button>
              ${this.scriptId
                ? html`<button type="button" class="dl-action danger" @click=${() => this.deleteScript()}>Delete</button>`
                : null}
            </div>
          </section>
        </div>
      </div>
    `;
  },
});
