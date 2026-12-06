/**
 * @file Tasks: the parent that composes its nav and side panes, its Today, projects, duties and one
 * project's page, its command bar and its sheets, and wires each to the tasks controller.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import tasks from "../controllers/tasks.js";
import { todayString } from "../lib/tasks.js";

/** @import { NavEvent } from "./carlos-tasks-nav.js" */
/** @import { SideEvent } from "./carlos-tasks-side.js" */
/** @import { TodayEvent } from "./carlos-tasks-today.js" */
/** @import { ProjectsEvent } from "./carlos-tasks-projects.js" */
/** @import { DutiesEvent } from "./carlos-tasks-duties.js" */
/** @import { ProjectEvent } from "./carlos-tasks-project.js" */
/** @import { SheetEvent } from "./carlos-tasks-sheet.js" */

/** @typedef {{ id: string, name: string, color: string, lock: "titles" | "counts" | "hidden", open: number }} ProjectSummary */

class TasksApp extends View {
  connected() {
    tasks.attach();
    return null;
  }

  disconnected() {
    tasks.detach();
    return null;
  }

  commandItems() {
    const view = tasks.view.value;
    if (view === "today")
      return [
        { id: "add", icon: "os-plus", short: t("tasks.command.add"), long: t("tasks.command.add"), primary: true },
        { id: "plan", icon: "os-list", short: t("tasks.command.plan"), long: t("tasks.command.plan") },
      ];

    if (view === "projects")
      return [{ id: "new-project", icon: "os-plus", short: t("tasks.command.newProject"), long: t("tasks.command.newProject"), primary: true }];

    if (view === "duties")
      return [{ id: "add-duty", icon: "os-plus", short: t("tasks.command.addDuty"), long: t("tasks.command.addDuty"), primary: true }];

    const id = tasks.currentProject.value;
    if (view === "project" && id !== null)
      return [
        { id: "add", icon: "os-plus", short: t("tasks.command.add"), long: t("tasks.command.add"), primary: true },
        { id: "edit", icon: "os-settings", short: t("tasks.command.edit"), long: t("tasks.command.edit") },
      ];

    return [];
  }

  /** @param {CustomEvent<{ id: string }>} event */
  command(event) {
    const id = event.detail.id;
    if (id === "add") tasks.openAddSheet(tasks.view.value === "project" ? tasks.currentProject.value : null);
    else if (id === "plan") tasks.openPlanSheet();
    else if (id === "new-project") tasks.openProjectSheet();
    else if (id === "add-duty") tasks.openDutySheet();
    else if (id === "edit" && tasks.currentProject.value !== null) tasks.openEditSheet(tasks.currentProject.value);
  }

  /** @param {NavEvent} detail */
  _onNav(detail) {
    if (detail.type === "view" && detail.view !== undefined) tasks.setView(/** @type {"today" | "projects" | "duties"} */ (detail.view));
    else if (detail.type === "project" && detail.id !== undefined) tasks.showProject(detail.id);
  }

  /** @param {SideEvent} detail */
  _onSide(detail) {
    tasks.showProject(detail.id);
  }

  /** @param {TodayEvent} detail */
  _onToday(detail) {
    tasks.toggle(detail.id);
  }

  /** @param {ProjectsEvent} detail */
  _onProjects(detail) {
    tasks.showProject(detail.id);
  }

  /** @param {DutiesEvent} detail */
  _onDuties(detail) {
    tasks.toggle(detail.id);
  }

  /** @param {ProjectEvent} detail */
  _onProject(detail) {
    if (detail.type === "toggle") tasks.toggle(detail.id);
    else if (detail.type === "lock") tasks.openLockSheet(detail.id);
  }

  /** @param {SheetEvent} detail */
  _onSheet(detail) {
    if (detail.type === "field" && detail.patch !== undefined) tasks.setSheet(detail.patch);
    else if (detail.type === "toggle-day" && detail.day !== undefined) tasks.toggleDay(detail.day);
    else if (detail.type === "close") tasks.closeSheet();
    else if (detail.type === "submit-add") void tasks.submitAdd();
    else if (detail.type === "submit-project") void tasks.submitProject();
    else if (detail.type === "submit-duty") void tasks.submitDuty();
    else if (detail.type === "plan-task" && detail.id !== undefined) void tasks.planTask(detail.id);
    else if (detail.type === "delete-project" && detail.id !== undefined) tasks.openDeleteSheet(detail.id);
    else if (detail.type === "back-edit" && detail.id !== undefined) tasks.openEditSheet(detail.id);
    else if (detail.type === "confirm-delete") void tasks.confirmDelete();
    else if (detail.type === "lock" && detail.lock !== undefined) void tasks.setLock(detail.lock);
  }

  /** @param {"today" | "projects" | "duties" | "project"} view */
  _head(view) {
    const rootView = view === "today" || view === "projects" || view === "duties";
    return html`
      <div class="tasks-head" ?hidden=${!rootView}>
        ${rootView ? html`
          <div class="tasks-eyebrow">${t("tasks.eyebrow")}</div>
          <lc-segmented class="pivots tasks-pivots" block label=${t("tasks.viewLabel")}
            .options=${[{ value: "today", label: t("tasks.view.today") }, { value: "projects", label: t("tasks.view.projects") }, { value: "duties", label: t("tasks.view.duties") }]}
            value=${view}
            @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => tasks.setView(/** @type {"today" | "projects" | "duties"} */ (event.detail.value))}></lc-segmented>
        ` : nothing}
      </div>
    `;
  }

  /** @param {ProjectSummary | null} project @param {number} open @param {number} done */
  _phead(project, open, done) {
    if (project === null) return html`<div class="tasks-phead" ?hidden=${true}></div>`;
    return html`
      <div class="tasks-phead" style=${"background:" + project.color}>
        <div class="tasks-phead-eyebrow">${t("tasks.project.eyebrow")}</div>
        <div class="tasks-phead-name">${project.name}</div>
        <div class="tasks-phead-caption">${t("tasks.project.caption", { open, done })}</div>
      </div>
    `;
  }

  _progress() {
    const total = tasks.total.value;
    const done = tasks.done.value;
    return html`
      <span class="tasks-bar"><i style=${"width:" + (total > 0 ? Math.round((done / total) * 100) : 0) + "%"}></i></span>
      <span>${t("tasks.progress", { done, total })}</span>
    `;
  }

  render() {
    const view = tasks.view.value;
    const projects = tasks.projects.value;
    const taskRows = tasks.tasks.value;
    const sheet = tasks.sheet.value;
    const id = tasks.currentProject.value;
    const project = view === "project" && id !== null ? projects.find((entry) => entry.id === id) ?? null : null;
    const projectTasks = project === null ? [] : tasks.tasksOf(project.id);
    const openTasks = projectTasks.filter((task) => !task.done);
    const doneCount = projectTasks.length - openTasks.length;
    const candidates = sheet !== null && sheet.kind === "plan" ? tasks.planCandidates() : [];
    return html`
      <div class="tasks-app" data-view=${view}>
        <carlos-command-bar .items=${this.commandItems()} @command=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.command(event)}></carlos-command-bar>
        <div class="tasks-body">
          <div class="tasks-nav">
            <carlos-tasks-nav .view=${view} .currentProject=${id ?? ""} .projects=${projects}
              @carlos-tasks-nav=${(/** @type {CustomEvent<NavEvent>} */ event) => this._onNav(event.detail)}></carlos-tasks-nav>
          </div>
          <div class="tasks-main">
            ${this._head(view)}
            ${this._phead(project, openTasks.length, doneCount)}
            <div class="tasks-title" ?hidden=${view !== "today"}>${t("tasks.heading.today")}</div>
            <div class="tasks-progress" ?hidden=${view !== "today"}>${this._progress()}</div>
            <div class="tasks-content" data-cascade>
              ${view === "today"
                ? html`<carlos-tasks-today .items=${tasks.today.value} .projects=${projects}
                    @carlos-tasks-today=${(/** @type {CustomEvent<TodayEvent>} */ event) => this._onToday(event.detail)}></carlos-tasks-today>`
                : nothing}
              ${view === "projects"
                ? html`<carlos-tasks-projects .projects=${projects} .tasks=${taskRows}
                    @carlos-tasks-projects=${(/** @type {CustomEvent<ProjectsEvent>} */ event) => this._onProjects(event.detail)}></carlos-tasks-projects>`
                : nothing}
              ${view === "duties"
                ? html`<carlos-tasks-duties .duties=${tasks.duties.value} .today=${todayString()}
                    @carlos-tasks-duties=${(/** @type {CustomEvent<DutiesEvent>} */ event) => this._onDuties(event.detail)}></carlos-tasks-duties>`
                : nothing}
              ${view === "project"
                ? html`<carlos-tasks-project .project=${project} .open=${openTasks} .doneCount=${doneCount}
                    @carlos-tasks-project=${(/** @type {CustomEvent<ProjectEvent>} */ event) => this._onProject(event.detail)}></carlos-tasks-project>`
                : nothing}
            </div>
          </div>
          <aside class="tasks-side">
            <carlos-tasks-side .projects=${projects} .tasks=${taskRows}
              @carlos-tasks-side=${(/** @type {CustomEvent<SideEvent>} */ event) => this._onSide(event.detail)}></carlos-tasks-side>
          </aside>
        </div>
        ${sheet === null
          ? nothing
          : html`<carlos-tasks-sheet .sheet=${sheet} .projects=${projects} .candidates=${candidates} .error=${tasks.sheetError.value}
              @carlos-tasks-sheet=${(/** @type {CustomEvent<SheetEvent>} */ event) => this._onSheet(event.detail)}></carlos-tasks-sheet>`}
      </div>
    `;
  }
}

View.register("carlos-app-tasks", TasksApp);
