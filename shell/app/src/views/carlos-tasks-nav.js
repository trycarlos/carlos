/** @file Tasks' desktop nav pane: Today, Projects and Duties, then each project. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @typedef {{ id: string, name: string, color: string, lock: "titles" | "counts" | "hidden", open: number }} ProjectSummary */

/**
 * What the nav asks for: a place to show, or a project to open.
 * @typedef {{ type: "view" | "project", view?: string, id?: string }} NavEvent
 */
class TasksNav extends View.props({
  view: T.string({ defaultValue: "today" }),
  currentProject: T.string({ defaultValue: "" }),
  projects: /** @type {import("@lightstart/light/types").TypeDefinition<ProjectSummary[]>} */ (T.array({ defaultValue: [] })),
}) {
  /**
   * @param {import("@lightstart/light/html").TemplateValue} glyph
   * @param {string} label
   * @param {boolean} selected
   * @param {() => void} action
   */
  _item(glyph, label, selected, action) {
    return html`<button type="button" class=${"tasks-navitem" + (selected ? " on" : "")} @click=${action}>${glyph}<span>${label}</span></button>`;
  }

  render() {
    const view = this.view;
    return html`
      ${this._item(html`<lc-icon name="os-sun"></lc-icon>`, t("tasks.nav.today"), view === "today", () => this.$emit("carlos-tasks-nav", { type: "view", view: "today" }))}
      ${this._item(html`<lc-icon name="os-list"></lc-icon>`, t("tasks.nav.projects"), view === "projects", () => this.$emit("carlos-tasks-nav", { type: "view", view: "projects" }))}
      ${this._item(html`<lc-icon name="os-repeat"></lc-icon>`, t("tasks.nav.duties"), view === "duties", () => this.$emit("carlos-tasks-nav", { type: "view", view: "duties" }))}
      <div class="tasks-navlabel">${t("tasks.nav.projectsLabel")}</div>
      ${this.projects.map((project) => html`
        <button type="button" class=${"tasks-navitem tasks-navproject" + (view === "project" && this.currentProject === project.id ? " on" : "")} @click=${() => this.$emit("carlos-tasks-nav", { type: "project", id: project.id })}>
          <span class="tasks-dot" style=${"background:" + project.color}></span>
          <span class="tasks-grow">${project.name}</span>
          <span class="tasks-caption">${project.open}</span>
        </button>
      `)}
    `;
  }
}

View.register("carlos-tasks-nav", TasksNav);
