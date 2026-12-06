/** @file Tasks' sheets: adding a task, planning the day, a new or edited project, deleting one, a duty, and the lock screen. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { weekdayShort } from "../lib/locale.js";
import { COLORS } from "../lib/tasks.js";

/** @import { Task } from "../../../contract.ts" */

/** @import { Sheet } from "../controllers/tasks.js" */

/** @typedef {{ id: string, name: string, color: string, lock: "titles" | "counts" | "hidden", open: number }} ProjectSummary */
/** @typedef {{ id: string | null, name: string, color: string | null }} Chip */

/**
 * What the sheet asks the app to do: patch its fields, toggle a day, close, submit, or move between
 * the edit and delete sheets, and set a project's lock.
 * @typedef {{
 *   type: "field" | "toggle-day" | "close" | "submit-add" | "submit-project" | "submit-duty" | "plan-task" | "delete-project" | "back-edit" | "confirm-delete" | "lock",
 *   patch?: Partial<Sheet>,
 *   day?: number,
 *   id?: string,
 *   lock?: "titles" | "counts" | "hidden",
 * }} SheetEvent
 */

/**
 * @param {Event} event
 * @returns {string}
 */
const inputValue = (event) => event instanceof CustomEvent && typeof event.detail?.value === "string" ? event.detail.value : event.target instanceof HTMLInputElement ? event.target.value : "";

class TasksSheet extends View.props({
  sheet: /** @type {import("@lightstart/light/types").TypeDefinition<Sheet | null>} */ (T.object({ attribute: false, defaultValue: null })),
  projects: /** @type {import("@lightstart/light/types").TypeDefinition<ProjectSummary[]>} */ (T.array({ defaultValue: [] })),
  candidates: /** @type {import("@lightstart/light/types").TypeDefinition<Task[]>} */ (T.array({ defaultValue: [] })),
  error: T.string({ defaultValue: "" }),
}) {
  /** @param {string} id */
  _project(id) {
    return this.projects.find((entry) => entry.id === id);
  }

  _title() {
    const sheet = this.sheet;
    if (sheet === null) return "";
    if (sheet.kind === "add") return t("tasks.sheet.addTitle");
    if (sheet.kind === "plan") return t("tasks.sheet.planTitle");
    if (sheet.kind === "newProject") return t("tasks.sheet.newProjectTitle");
    if (sheet.kind === "edit") return t("tasks.sheet.editProjectTitle");
    if (sheet.kind === "delete") {
      const project = this._project(sheet.projectId);
      return t("tasks.sheet.deleteProjectTitle", { name: project === undefined ? "" : project.name });
    }
    if (sheet.kind === "duty") return t("tasks.sheet.addDutyTitle");
    return t("tasks.sheet.lockTitle");
  }

  _caption() {
    const sheet = this.sheet;
    if (sheet === null) return "";
    if (sheet.kind === "plan") return t("tasks.sheet.planCaption");
    if (sheet.kind === "delete") return t("tasks.sheet.deleteCaption");
    if (sheet.kind === "lock") return t("tasks.sheet.lockCaption");
    return "";
  }

  _error() {
    return this.error.length > 0 ? html`<div class="tasks-error">${this.error}</div>` : nothing;
  }

  /**
   * @param {Chip[]} entries
   * @param {string | null} selected
   * @param {(id: string | null) => void} action
   */
  _chips(entries, selected, action) {
    return entries.map((entry) => html`
      <button type="button" class=${"tasks-chip" + (entry.id === selected ? " on" : "")} aria-label=${entry.name} @click=${() => action(entry.id)}>
        ${entry.color !== null ? html`<span class="tasks-dot" style=${"background:" + entry.color}></span>` : nothing}
        <span>${entry.name}</span>
      </button>
    `);
  }

  /**
   * @param {{ label: string, action: () => void } | null} cancel
   * @param {{ label: string, action: () => void, danger?: boolean }} confirm
   */
  _actions(cancel, confirm) {
    return html`
      <div slot="actions" class="tasks-actions">
        ${cancel !== null ? html`<button type="button" class="tasks-btn" aria-label=${cancel.label} @click=${cancel.action}><span>${cancel.label}</span></button>` : nothing}
        <button type="button" class=${"tasks-btn" + (confirm.danger === true ? " danger" : " primary")} aria-label=${confirm.label} @click=${confirm.action}><span>${confirm.label}</span></button>
      </div>
    `;
  }

  _addBody() {
    const sheet = this.sheet;
    if (sheet === null) return nothing;
    const whens = /** @type {Array<["today" | "tomorrow" | "none", string]>} */ ([["today", t("tasks.sheet.today")], ["tomorrow", t("tasks.sheet.tomorrow")], ["none", t("tasks.sheet.noDate")]]);
    const projects = [{ id: /** @type {string | null} */ (null), name: t("tasks.sheet.inbox"), color: /** @type {string | null} */ (null) }, ...this.projects.map((project) => ({ id: /** @type {string | null} */ (project.id), name: project.name, color: /** @type {string | null} */ (project.color) }))];
    return html`
      <lc-input class="tasks-field" type="text" autocomplete="off" spellcheck="false" placeholder=${t("tasks.sheet.titlePlaceholder")} aria-label=${t("tasks.sheet.titlePlaceholder")} .value=${sheet.title} @input=${(/** @type {Event} */ event) => this.$emit("carlos-tasks-sheet", { type: "field", patch: { title: inputValue(event) } })}></lc-input>
      <lc-input class="tasks-field" type="text" autocomplete="off" spellcheck="false" placeholder=${t("tasks.sheet.timePlaceholder")} aria-label=${t("tasks.sheet.timeLabel")} .value=${sheet.time} @input=${(/** @type {Event} */ event) => this.$emit("carlos-tasks-sheet", { type: "field", patch: { time: inputValue(event) } })}></lc-input>
      <div class="tasks-eyebrow">${t("tasks.sheet.when")}</div>
      <div class="tasks-chips">
        ${whens.map(([id, label]) => html`<button type="button" class=${"tasks-chip" + (sheet.when === id ? " on" : "")} aria-label=${label} @click=${() => this.$emit("carlos-tasks-sheet", { type: "field", patch: { when: id } })}><span>${label}</span></button>`)}
      </div>
      <div class="tasks-eyebrow">${t("tasks.sheet.project")}</div>
      <div class="tasks-chips">${this._chips(projects, sheet.project, (id) => this.$emit("carlos-tasks-sheet", { type: "field", patch: { project: typeof id === "string" ? id : null } }))}</div>
      ${this._error()}
    `;
  }

  _planBody() {
    return html`
      ${this.candidates.length === 0
        ? html`<lc-empty-state description=${t("tasks.sheet.nothingToPlan")}></lc-empty-state>`
        : this.candidates.map((task) => {
            const project = task.project !== null ? this._project(task.project) : undefined;
            return html`
              <lc-list-row class="tasks-planrow" label=${task.title} hint=${project === undefined ? t("tasks.sheet.inbox") : project.name} @select=${() => this.$emit("carlos-tasks-sheet", { type: "plan-task", id: task.id })}>
                <span slot="leading" class="tasks-dot" style=${"background:" + (project === undefined ? "var(--text-muted)" : project.color)}></span>
              </lc-list-row>
            `;
          })}
    `;
  }

  _projectBody() {
    const sheet = this.sheet;
    if (sheet === null) return nothing;
    return html`
      <lc-input class="tasks-field" type="text" autocomplete="off" spellcheck="false" placeholder=${t("tasks.sheet.namePlaceholder")} aria-label=${t("tasks.sheet.nameLabel")} .value=${sheet.name} @input=${(/** @type {Event} */ event) => this.$emit("carlos-tasks-sheet", { type: "field", patch: { name: inputValue(event) } })}></lc-input>
      <div class="tasks-chips">
        ${COLORS.map((value) => html`<button type="button" class=${"tasks-swatch" + (value.toLowerCase() === sheet.color.toLowerCase() ? " on" : "")} aria-label=${value} style=${"background:" + value} @click=${() => this.$emit("carlos-tasks-sheet", { type: "field", patch: { color: value } })}></button>`)}
      </div>
      ${this._error()}
    `;
  }

  _dutyBody() {
    const sheet = this.sheet;
    if (sheet === null) return nothing;
    return html`
      <lc-input class="tasks-field" type="text" autocomplete="off" spellcheck="false" placeholder=${t("tasks.sheet.titlePlaceholder")} aria-label=${t("tasks.sheet.titlePlaceholder")} .value=${sheet.title} @input=${(/** @type {Event} */ event) => this.$emit("carlos-tasks-sheet", { type: "field", patch: { title: inputValue(event) } })}></lc-input>
      <lc-input class="tasks-field" type="text" autocomplete="off" spellcheck="false" placeholder=${t("tasks.sheet.timePlaceholder")} aria-label=${t("tasks.sheet.timeLabel")} .value=${sheet.time} @input=${(/** @type {Event} */ event) => this.$emit("carlos-tasks-sheet", { type: "field", patch: { time: inputValue(event) } })}></lc-input>
      <div class="tasks-eyebrow">${t("tasks.sheet.days")}</div>
      <div class="tasks-chips">
        ${[0, 1, 2, 3, 4, 5, 6].map((day) => { const label = weekdayShort(day); return html`<button type="button" class=${"tasks-chip" + (sheet.days.includes(day) ? " on" : "")} aria-label=${label} @click=${() => this.$emit("carlos-tasks-sheet", { type: "toggle-day", day })}><span>${label}</span></button>`; })}
      </div>
      ${this._error()}
    `;
  }

  _lockBody() {
    const sheet = this.sheet;
    if (sheet === null) return nothing;
    const project = this._project(sheet.projectId);
    const choices = /** @type {Array<["titles" | "counts" | "hidden", string, string]>} */ ([
      ["titles", t("tasks.sheet.lockChoices.titles.title"), t("tasks.sheet.lockChoices.titles.caption")],
      ["counts", t("tasks.sheet.lockChoices.counts.title"), t("tasks.sheet.lockChoices.counts.caption")],
      ["hidden", t("tasks.sheet.lockChoices.hidden.title"), t("tasks.sheet.lockChoices.hidden.caption")],
    ]);
    return html`
      ${choices.map(([id, title, caption]) => html`
        <lc-list-row class="tasks-optrow" label=${title} hint=${caption} @select=${() => this.$emit("carlos-tasks-sheet", { type: "lock", lock: id })}>
          <span slot="trailing" class=${"tasks-radio" + (project !== undefined && project.lock === id ? " on" : "")}></span>
        </lc-list-row>
      `)}
    `;
  }

  _body() {
    const sheet = this.sheet;
    if (sheet === null) return nothing;
    if (sheet.kind === "add") return this._addBody();
    if (sheet.kind === "plan") return this._planBody();
    if (sheet.kind === "newProject" || sheet.kind === "edit") return this._projectBody();
    if (sheet.kind === "delete") return nothing;
    if (sheet.kind === "duty") return this._dutyBody();
    return this._lockBody();
  }

  _footer() {
    const sheet = this.sheet;
    if (sheet === null) return nothing;
    if (sheet.kind === "add")
      return this._actions({ label: t("tasks.sheet.cancel"), action: () => this.$emit("carlos-tasks-sheet", { type: "close" }) }, { label: t("tasks.sheet.add"), action: () => this.$emit("carlos-tasks-sheet", { type: "submit-add" }) });
    if (sheet.kind === "newProject")
      return this._actions(
        { label: t("tasks.sheet.cancel"), action: () => this.$emit("carlos-tasks-sheet", { type: "close" }) },
        { label: t("tasks.sheet.addProject"), action: () => this.$emit("carlos-tasks-sheet", { type: "submit-project" }) },
      );
    if (sheet.kind === "edit")
      return html`
        ${this._actions(
          { label: t("tasks.sheet.cancel"), action: () => this.$emit("carlos-tasks-sheet", { type: "close" }) },
          { label: t("tasks.sheet.save"), action: () => this.$emit("carlos-tasks-sheet", { type: "submit-project" }) },
        )}
        <div slot="actions" class="tasks-actions"><button type="button" class="tasks-btn danger" aria-label=${t("tasks.sheet.delete")} @click=${() => this.$emit("carlos-tasks-sheet", { type: "delete-project", id: sheet.projectId })}><span>${t("tasks.sheet.delete")}</span></button></div>
      `;
    if (sheet.kind === "delete")
      return this._actions(
        { label: t("tasks.sheet.cancel"), action: () => this.$emit("carlos-tasks-sheet", { type: "back-edit", id: sheet.projectId }) },
        { label: t("tasks.sheet.delete"), action: () => this.$emit("carlos-tasks-sheet", { type: "confirm-delete" }), danger: true },
      );
    if (sheet.kind === "duty")
      return this._actions({ label: t("tasks.sheet.cancel"), action: () => this.$emit("carlos-tasks-sheet", { type: "close" }) }, { label: t("tasks.sheet.addDuty"), action: () => this.$emit("carlos-tasks-sheet", { type: "submit-duty" }) });
    return nothing;
  }

  render() {
    if (this.sheet === null) return nothing;
    return html`
      <carlos-sheet ?open=${true} ?grip=${true} title=${this._title()} caption=${this._caption()} @close=${() => this.$emit("carlos-tasks-sheet", { type: "close" })}>
        ${this._body()}
        ${this._footer()}
      </carlos-sheet>
    `;
  }
}

View.register("carlos-tasks-sheet", TasksSheet);
