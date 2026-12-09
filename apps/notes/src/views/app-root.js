import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { currentRoute, navigate } from "@lightstart/app/web";
import notes from "../controllers/notes.js";

class AppRoot extends View {
  firstUpdated() {
    this._syncSize();
  }

  updated() {
    this._syncSize();
  }

  _syncSize() {
    if (typeof document === "undefined") return;
    const size = notes.compact.value ? "compact" : "expanded";
    if (document.documentElement.dataset.size !== size) document.documentElement.dataset.size = size;
  }

  async newNote() {
    const id = await notes.create();
    navigate(`/note/${id}`);
  }

  render() {
    const route = currentRoute.value;
    const editing = route?.name === "note";
    const selected = editing ? route?.params.id ?? "" : "";
    if (!notes.compact.value)
      return html`
        <main class="app wide">
          <aside class="list-pane">
            <header class="list-head">
              <a class="list-title" href="/"><h1>Notes</h1></a>
              <button class="new-note" aria-label="New note" @click=${() => this.newNote()}>New</button>
            </header>
            <notes-list .selected=${selected}></notes-list>
          </aside>
          <section class="detail-pane">
            ${editing
              ? html`<app-container></app-container>`
              : html`<lc-empty-state title="No note open." description="Pick a note from the list, or press New to write one."></lc-empty-state>`}
          </section>
        </main>
      `;
    return html`
      <main class="app">
        <header class="topbar">
          ${editing
            ? html`<button class="bar-button back" aria-label="Back" @click=${() => navigate("/")}>Back</button>`
            : html`<span class="bar-spacer"></span>`}
          <h1>${editing ? "Note" : "Notes"}</h1>
          <button class="bar-button" aria-label="New note" @click=${() => this.newNote()}>New</button>
        </header>
        <section class="content"><app-container></app-container></section>
      </main>
    `;
  }
}

View.register("app-root", AppRoot);
