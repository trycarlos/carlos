import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import notes from "../controllers/notes.js";

class NotesList extends View.props({
  selected: T.string({ defaultValue: "" }),
}) {
  /**
   * When a note last changed: today's time, else its date.
   * @param {number} updated
   * @returns {string}
   */
  when(updated) {
    const date = new Date(updated);
    const now = new Date();
    if (date.toDateString() === now.toDateString())
      return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  render() {
    const rows = notes.rows.value;
    return html`
      <div class="list">
        ${rows.length === 0
          ? html`<lc-empty-state title="No notes yet." description="Tap New to write one."></lc-empty-state>`
          : rows.map(
              (row) => html`
                <lc-list-row
                  href=${`/note/${row.id}`}
                  label=${notes.titleOf(row)}
                  hint=${this.when(row.updated)}
                  ?flat=${!notes.compact.value}
                  ?selected=${row.id === this.selected}
                ></lc-list-row>
              `,
            )}
      </div>
    `;
  }
}

View.register("notes-list", NotesList);
