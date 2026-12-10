/**
 * @file Tasks: the projects, tasks and duties, models of the `device` store followed with
 * `liveRows`, and Today reckoned from them each minute (`@carlos/models/tasks-rules.ts`); plain adds
 * and edits go through the models, and toggling a task or a duty is one of carlOS's actions
 * (lib/actions.js). The rest is what the app shows: its view, the open project and the sheet.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, signal } from "@lightstart/light/signals";
import { act } from "../lib/actions.js";
import duty from "../models/duty.js";
import project from "../models/project.js";
import task from "../models/task.js";
import { todayItems } from "@carlos/models/tasks-rules.ts";
import clock from "./clock.js";
import { COLORS, nextOf, openCount, planCandidates, projectSummary, tasksOf, todayString, tomorrowString } from "../lib/tasks.js";
import windows from "./windows.js";

/** @import { Duty, Project, Task, TasksState, TodayItem } from "../../../contract.ts" */
/** @typedef {import("@lightstart/light/model/binder").LiveRows<Task>} TaskRows */

/** @typedef {"today" | "projects" | "duties" | "project"} TasksView */
/** @typedef {"add" | "plan" | "newProject" | "edit" | "delete" | "duty" | "lock"} SheetKind */
/** @typedef {"today" | "tomorrow" | "none"} AddWhen */

/**
 * The sheet an app bar command opens. Every field is present so a sheet can be patched by name.
 * @typedef {{
 *   kind: SheetKind,
 *   project: string | null,
 *   when: AddWhen,
 *   title: string,
 *   time: string,
 *   name: string,
 *   color: string,
 *   days: number[],
 *   projectId: string,
 * }} Sheet
 */

/**
 * @param {SheetKind} kind
 * @returns {Sheet}
 */
const emptySheet = (kind) => ({
  kind,
  project: null,
  when: "today",
  title: "",
  time: "",
  name: "",
  color: COLORS[0] ?? "#4f46e5",
  days: [0, 1, 2, 3, 4, 5, 6],
  projectId: "",
});

/**
 * @param {unknown} error
 * @returns {string}
 */
const messageOf = (error) => (error instanceof Error ? error.message : String(error));

class Tasks extends Controller {
  /** @type {TaskRows} */
  taskRows = /** @type {TaskRows} */ (/** @type {unknown} */ (liveRows(this, task, () => ({ order: "created" }))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<Project>} */
  projectRows = /** @type {import("@lightstart/light/model/binder").LiveRows<Project>} */ (/** @type {unknown} */ (liveRows(this, project, () => ({ order: "created" }))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<Duty>} */
  dutyRows = /** @type {import("@lightstart/light/model/binder").LiveRows<Duty>} */ (/** @type {unknown} */ (liveRows(this, duty, () => ({ order: "created" }))));
  /** @type {import("@lightstart/light/signals").Signal<TasksView>} */
  view = signal(/** @type {TasksView} */ ("today"));
  /** @type {import("@lightstart/light/signals").Signal<string | null>} */
  currentProject = signal(/** @type {string | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<Sheet | null>} */
  sheet = signal(/** @type {Sheet | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  sheetError = signal("");

  active = false;

  /** Today's list (a duty due today, a task asked for or due today, or overdue and open), read again each minute. @type {import("@lightstart/light/signals").Computed<TodayItem[]>} */
  today = computed(() => /** @type {TodayItem[]} */ (todayItems(this.taskRows.value, this.dutyRows.value, clock.now.value.getTime())));
  tasks = computed(() => this.taskRows.value);
  duties = computed(() => this.dutyRows.value);
  done = computed(() => this.today.value.filter((row) => row.done).length);
  total = computed(() => this.today.value.length);
  projects = computed(() => this.projectRows.value.map((entry) => projectSummary(entry, this.taskRows.value)));
  /** The whole of Tasks in the backend's shape, for the lock's and the home's lines. @type {import("@lightstart/light/signals").Computed<TasksState>} */
  state = computed(() => ({ projects: this.projectRows.value, tasks: this.taskRows.value, duties: this.dutyRows.value, today: this.today.value, done: this.done.value, total: this.total.value }));

  constructor() {
    super("tasks");
  }

  connected() {
    this.$own(windows.onBack("tasks", () => this.back()));
    this.$own(windows.onHome("tasks", () => this.home()));
    return null;
  }

  home() {
    this.sheet.value = null;
    this.sheetError.value = "";
    this.view.value = "today";
    this.currentProject.value = null;
  }

  /**
   * @returns {boolean}
   */
  back() {
    if (!this.active) return false;
    if (this.sheet.value !== null) {
      this.closeSheet();
      return true;
    }
    if (this.view.value === "project") {
      this.view.value = "projects";
      this.currentProject.value = null;
      return true;
    }
    return false;
  }

  attach() {
    if (this.active) return;
    this.active = true;
    void this.taskRows.refresh();
  }

  detach() {
    this.active = false;
    this.sheet.value = null;
    this.sheetError.value = "";
    this.view.value = "today";
    this.currentProject.value = null;
  }

  /** @param {TasksView} next */
  setView(next) {
    this.view.value = next;
    if (next !== "project") this.currentProject.value = null;
  }

  /**
   * Opens Tasks at a project, bringing the window forward when it is already open.
   * @param {string} projectId
   */
  openProject(projectId) {
    this.showProject(projectId);
    windows.open("tasks");
  }

  /** @param {string} projectId */
  showProject(projectId) {
    this.view.value = "project";
    this.currentProject.value = projectId;
  }

  /** @param {string} id */
  projectById(id) {
    return this.projectRows.value.find((entry) => entry.id === id) ?? null;
  }

  /** @param {string} id */
  tasksOf(id) {
    return tasksOf(this.taskRows.value, id);
  }

  /** @param {string} id */
  openCount(id) {
    return openCount(this.taskRows.value, id);
  }

  /** @param {string} id */
  nextOf(id) {
    return nextOf(this.taskRows.value, id);
  }

  planCandidates() {
    return planCandidates(this.taskRows.value, todayString());
  }

  /**
   * Toggles a row of Today, which can be a task or a duty.
   * @param {string} itemId
   */
  toggle(itemId) {
    const item = this.today.value.find((entry) => entry.id === itemId);
    if (item === undefined) return;
    void act(item.kind === "duty" ? "tasks.toggleDuty" : "tasks.toggle", { id: itemId }).catch(() => undefined);
  }

  /**
   * Adds a task for today, as Start's quick add does.
   * @param {string} title
   * @param {string | null} [projectId]
   * @returns {Promise<void>}
   */
  async add(title, projectId = null) {
    const clean = title.trim();
    if (clean.length === 0) return;
    try {
      await task.add({ title: clean, project: projectId, due: todayString(), today: true });
    } catch {}
  }

  /** @param {string} id */
  toggleTask(id) {
    void act("tasks.toggle", { id }).catch(() => undefined);
  }

  /** @param {string} id */
  toggleDuty(id) {
    void act("tasks.toggleDuty", { id }).catch(() => undefined);
  }

  /** @param {Sheet} sheet */
  openSheet(sheet) {
    this.sheetError.value = "";
    this.sheet.value = sheet;
  }

  closeSheet() {
    this.sheet.value = null;
    this.sheetError.value = "";
  }

  /** @param {Partial<Sheet>} patch */
  setSheet(patch) {
    const sheet = this.sheet.value;
    if (sheet !== null) this.sheet.value = { ...sheet, ...patch };
  }

  /** @param {number} day */
  toggleDay(day) {
    const sheet = this.sheet.value;
    if (sheet === null) return;
    const days = sheet.days.includes(day) ? sheet.days.filter((value) => value !== day) : [...sheet.days, day].sort((left, right) => left - right);
    this.sheet.value = { ...sheet, days };
  }

  /** @param {string | null} [projectId] */
  openAddSheet(projectId = null) {
    this.openSheet({ ...emptySheet("add"), project: projectId });
  }

  openPlanSheet() {
    this.openSheet(emptySheet("plan"));
  }

  openProjectSheet() {
    this.openSheet(emptySheet("newProject"));
  }

  /** @param {string} projectId */
  openEditSheet(projectId) {
    const project = this.projectById(projectId);
    if (project === null) return;
    this.openSheet({ ...emptySheet("edit"), projectId, name: project.name, color: project.color });
  }

  /** @param {string} projectId */
  openDeleteSheet(projectId) {
    this.openSheet({ ...emptySheet("delete"), projectId });
  }

  openDutySheet() {
    this.openSheet(emptySheet("duty"));
  }

  /** @param {string} projectId */
  openLockSheet(projectId) {
    this.openSheet({ ...emptySheet("lock"), projectId });
  }

  async submitAdd() {
    const sheet = this.sheet.value;
    if (sheet === null) return;
    const title = sheet.title.trim();
    if (title.length === 0) return;
    const input = {
      title,
      project: sheet.project,
      time: sheet.time.trim().length > 0 ? sheet.time.trim() : null,
      due: sheet.when === "today" ? todayString() : sheet.when === "tomorrow" ? tomorrowString() : null,
      today: sheet.when === "today",
    };
    try {
      await task.add(input);
      this.closeSheet();
    } catch (error) {
      this.sheetError.value = messageOf(error);
    }
  }

  async submitProject() {
    const sheet = this.sheet.value;
    if (sheet === null) return;
    const name = sheet.name.trim();
    if (name.length === 0) return;
    try {
      if (sheet.kind === "edit") await project.edit(sheet.projectId, { name, color: sheet.color });
      else await project.add({ name, color: sheet.color });
      this.closeSheet();
    } catch (error) {
      this.sheetError.value = messageOf(error);
    }
  }

  async submitDuty() {
    const sheet = this.sheet.value;
    if (sheet === null) return;
    const title = sheet.title.trim();
    if (title.length === 0) return;
    const input = { title, days: [...sheet.days].sort((left, right) => left - right), time: sheet.time.trim().length > 0 ? sheet.time.trim() : null };
    try {
      await duty.add(input);
      this.closeSheet();
    } catch (error) {
      this.sheetError.value = messageOf(error);
    }
  }

  /** @param {string} id */
  async planTask(id) {
    try {
      await task.edit(id, { today: true });
    } catch (error) {
      this.sheetError.value = messageOf(error);
    }
  }

  async confirmDelete() {
    const sheet = this.sheet.value;
    if (sheet === null) return;
    const id = sheet.projectId;
    try {
      await project.remove(id);
      this.closeSheet();
      if (this.currentProject.value === id) {
        this.view.value = "projects";
        this.currentProject.value = null;
      }
    } catch (error) {
      this.sheetError.value = messageOf(error);
    }
  }

  /** @param {"titles" | "counts" | "hidden"} lock */
  async setLock(lock) {
    const sheet = this.sheet.value;
    if (sheet === null) return;
    try {
      await project.edit(sheet.projectId, { lock });
      this.closeSheet();
    } catch (error) {
      this.sheetError.value = messageOf(error);
    }
  }
}

export default new Tasks();
