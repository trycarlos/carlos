/** @file Tasks' project page: its open tasks, its done count and its lock screen row. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing, svg } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { timeOf } from "../lib/tasks.js";

/** @import { Task } from "../../../contract.ts" */

/** @typedef {{ id: string, name: string, color: string, lock: "titles" | "counts" | "hidden", open: number }} ProjectSummary */

/** @typedef {{ type: "toggle" | "lock", id: string }} ProjectEvent */

const checkIcon = () => svg`<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="M5 12.5l4.5 4.5L19 7"></path></svg>`;

class TasksProject extends View.props({
  project: /** @type {import("@lightstart/light/types").TypeDefinition<ProjectSummary | null>} */ (T.object({ attribute: false, defaultValue: null })),
  open: /** @type {import("@lightstart/light/types").TypeDefinition<Task[]>} */ (T.array({ defaultValue: [] })),
  doneCount: T.number({ defaultValue: 0 }),
}) {
  /** @param {Task} task */
  _box(task) {
    return html`
      <button slot="leading" type="button" class="tasks-box" aria-label=${task.done ? t("tasks.duties.boxDone") : t("tasks.duties.boxMark")} @click=${(/** @type {Event} */ event) => {
        event.stopPropagation();
        this.$emit("carlos-tasks-project", { type: "toggle", id: task.id });
      }}>${task.done ? checkIcon() : nothing}</button>
    `;
  }

  /** @param {Task} task */
  _meta(task) {
    const time = timeOf(task.time);
    return html`<span slot="trailing" class="tasks-tm">${time !== null ? html`<span>${time}</span>` : nothing}</span>`;
  }

  /** @param {Task} task */
  _row(task) {
    return html`<lc-list-row static class=${task.done ? "done" : ""} label=${task.title}>${this._box(task)}${this._meta(task)}</lc-list-row>`;
  }

  render() {
    const project = this.project;
    if (project === null) return nothing;
    return html`
      ${this.open.map((task) => this._row(task))}
      <lc-list-row static class="tasks-donerow" label=${t("tasks.project.done", { count: this.doneCount })}>
        <span slot="leading" class="tasks-doneicon">${checkIcon()}</span>
      </lc-list-row>
      <lc-list-row class="tasks-lockrow" label=${t("tasks.project.lockRow")} @select=${() => this.$emit("carlos-tasks-project", { type: "lock", id: project.id })}>
        <lc-icon slot="leading" name="os-lock"></lc-icon>
        <span slot="trailing" class="tasks-tm">${t("tasks.projects.lock." + project.lock)}<lc-icon name="os-chevron"></lc-icon></span>
      </lc-list-row>
    `;
  }
}

View.register("carlos-tasks-project", TasksProject);
