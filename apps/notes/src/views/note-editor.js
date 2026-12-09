import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { signal } from "@lightstart/light/signals";
import { navigate } from "@lightstart/app/web";
import notes from "../controllers/notes.js";
import notesState from "../controllers/notes-state.js";

class NoteEditor extends View.props({ id: "" }) {
  confirming = signal(false);
  /** @type {string} */
  _placed = "";
  /** @type {HTMLTextAreaElement | null} */
  _watched = null;

  firstUpdated() {
    this._restore();
  }

  updated() {
    this._restore();
  }

  /** @returns {HTMLTextAreaElement | null} */
  _field() {
    const field = this.$(".note-text textarea");
    return field instanceof HTMLTextAreaElement ? field : null;
  }

  /** @param {number} [tries] @returns {void} */
  _restore(tries = 20) {
    const field = this._field();
    if (field === null) {
      if (tries > 0 && this.$(".note-text") !== null) requestAnimationFrame(() => this._restore(tries - 1));
      return;
    }
    if (this._watched !== field) {
      this._watched = field;
      field.addEventListener("scroll", () => this._keep());
    }
    if (this._placed === this.id) return;
    const place = notesState.placeFor(this.id);
    if (place === null) return;
    this._placed = this.id;
    requestAnimationFrame(() => {
      if (!this.isConnected) return;
      if (place.focused) {
        field.focus({ preventScroll: true });
        field.setSelectionRange(place.caret, place.caret);
      }
      field.scrollTop = place.scroll;
    });
  }

  /** @returns {void} */
  _keep() {
    const field = this._field();
    if (field === null) return;
    notesState.setPlace(this.id, { scroll: field.scrollTop, focused: document.activeElement === field, caret: field.selectionStart });
  }

  /**
   * Save as the person types.
   * @param {CustomEvent<{ value: string }>} event
   */
  input(event) {
    notesState.setDraft(this.id, event.detail.value);
    void notes.save(this.id, event.detail.value);
  }

  /**
   * Ask before deleting: open the sheet, and close it again on Cancel or the scrim.
   * @param {boolean} open
   */
  confirm(open) {
    this.confirming.value = open;
  }

  async remove() {
    this.confirming.value = false;
    notesState.clearDraft();
    await notes.remove(this.id);
    navigate("/");
  }

  render() {
    const ready = notes.ready.value;
    const note = notes.find(this.id);
    const confirming = this.confirming.value;
    if (note === null)
      return html`<lc-empty-state title=${ready ? "This note is not here." : "Loading…"}></lc-empty-state>`;
    const text = notesState.draftFor(this.id) ?? note.text;
    void notesState.placeId;
    return html`
      <div class="editor">
        <lc-textarea
          class="note-text"
          aria-label="Note"
          placeholder="Write a note…"
          resize="none"
          .value=${text}
          @input=${(event) => this.input(/** @type {CustomEvent<{ value: string }>} */ (/** @type {unknown} */ (event)))}
          @focusin=${() => this._keep()}
          @focusout=${() => this._keep()}
          @keyup=${() => this._keep()}
          @click=${() => this._keep()}
        ></lc-textarea>
        <div class="editor-actions">
          <button class="delete" @click=${() => this.confirm(true)}>Delete</button>
        </div>
        <carlos-sheet
          ?open=${confirming}
          title="Delete note?"
          caption=${notes.titleOf(note)}
          grip
          @close=${() => this.confirm(false)}
        >
          <p class="sheet-text">This note will be gone for good.</p>
          <div slot="actions" class="sheet-actions">
            <button class="cancel" @click=${() => this.confirm(false)}>Cancel</button>
            <button class="confirm-delete" @click=${() => this.remove()}>Delete</button>
          </div>
        </carlos-sheet>
      </div>
    `;
  }
}

View.register("note-editor", NoteEditor);
