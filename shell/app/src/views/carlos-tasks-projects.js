/** @file Tasks' projects content: one row per project, with its open count, its next task and its lock. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { nextOf } from "../lib/tasks.js";

/** @import { Task } from "../../../contract.ts" */

/** @typedef {{ id: string, name: string, color: string, lock: "titles" | "counts" | "hidden", open: number }} ProjectSummary */

/** @typedef {{ type: "select", id: string }} ProjectsEvent */

class TasksProjects extends View.props({
  projects: /** @type {import("@lightstart/light/types").TypeDefinition<ProjectSummary[]>} */ (T.array({ defaultValue: [] })),
  tasks: /** @type {import("@lightstart/light/types").TypeDefinition<Task[]>} */ (T.array({ defaultValue: [] })),
}) {
  /** @param {ProjectSummary} project */
  _row(project) {
    const next = nextOf(this.tasks, project.id);
    return html`
      <lc-list-row class="tasks-prow" label=${project.name} hint=${next.length > 0 ? t("tasks.projects.next", { title: next }) : t("tasks.projects.nothingOpen")} @select=${() => this.$emit("carlos-tasks-projects", { type: "select", id: project.id })}>
        <span slot="leading" class="tasks-psq" style=${"background:" + project.color}>${project.open}</span>
        <span slot="trailing" class="tasks-projlock"><lc-icon name="os-lock"></lc-icon><span>${t("tasks.projects.lock." + project.lock)}</span></span>
      </lc-list-row>
    `;
  }

  render() {
    return html`
      ${this.projects.length === 0 ? html`<lc-empty-state description=${t("tasks.projects.empty")}></lc-empty-state>` : nothing}
      ${this.projects.map((project) => this._row(project))}
    `;
  }
}

View.register("carlos-tasks-projects", TasksProjects);
