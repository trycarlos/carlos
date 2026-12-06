/** @file Tasks' Today content: the open items, then the done ones, each with its project. */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing, svg } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { timeOf } from "../lib/tasks.js";

/** @import { TodayItem } from "../../../contract.ts" */

/** @typedef {{ id: string, name: string, color: string, lock: "titles" | "counts" | "hidden", open: number }} ProjectSummary */

/** @typedef {{ type: "toggle", id: string }} TodayEvent */

const checkIcon = () => svg`<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="M5 12.5l4.5 4.5L19 7"></path></svg>`;

class TasksToday extends View.props({
  items: /** @type {import("@lightstart/light/types").TypeDefinition<TodayItem[]>} */ (T.array({ defaultValue: [] })),
  projects: /** @type {import("@lightstart/light/types").TypeDefinition<ProjectSummary[]>} */ (T.array({ defaultValue: [] })),
}) {
  /** @param {TodayItem} item */
  _box(item) {
    return html`
      <button slot="leading" type="button" class="tasks-box" aria-label=${item.done ? t("tasks.duties.boxDone") : t("tasks.duties.boxMark")} @click=${(/** @type {Event} */ event) => {
        event.stopPropagation();
        this.$emit("carlos-tasks-today", { type: "toggle", id: item.id });
      }}>${item.done ? checkIcon() : nothing}</button>
    `;
  }

  /** @param {TodayItem} item */
  _meta(item) {
    const time = timeOf(item.time);
    const project = typeof item.project === "string" ? this.projects.find((entry) => entry.id === item.project) : undefined;
    return html`
      <span slot="trailing" class="tasks-tm">
        ${item.kind === "duty" && time !== null ? html`<lc-icon name="os-repeat"></lc-icon>` : nothing}
        ${time !== null ? html`<span>${time}</span>` : project !== undefined ? html`<span class="tasks-dot" style=${"background:" + project.color}></span><span>${project.name}</span>` : nothing}
      </span>
    `;
  }

  /** @param {TodayItem} item */
  _row(item) {
    return html`<lc-list-row static class=${item.done ? "done" : ""} label=${item.title}>${this._box(item)}${this._meta(item)}</lc-list-row>`;
  }

  render() {
    const items = this.items;
    const open = items.filter((item) => !item.done);
    const done = items.filter((item) => item.done);
    return html`
      ${items.length === 0 ? html`<lc-empty-state description=${t("tasks.today.empty")}></lc-empty-state>` : nothing}
      ${open.map((item) => this._row(item))}
      ${done.length > 0 ? html`<div class="tasks-done">${t("tasks.today.done")}</div>${done.map((item) => this._row(item))}` : nothing}
    `;
  }
}

View.register("carlos-tasks-today", TasksToday);
