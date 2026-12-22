/**
 * @file Render the shell page to PNGs for a local visual check. It starts the real backend
 * headless, exactly as test/app.test.ts does, with fake Files data so it does not depend on the
 * Files implementation, then drives window.__shell over CDP and captures 1920x1200 screenshots.
 * Run from system/backend/: `node tools/shot.ts`; `node tools/shot.ts --phone` renders the Compact layout
 * at the phone's 360x800 (pixel ratio 3, touch) into /tmp/flat-shots-phone instead. SHOT_OUT names
 * another folder (for runs side by side).
 */
import "../test/desktop-isolation.ts";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { hostname, release, tmpdir, uptime } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ChromiumApp, str } from "../src/app.ts";
import type { About, Display, Duty, Entry, Listing, Network, Place, Privacy, Project, SecretKind, Storage, Task, TasksState, TodayItem, Updates } from "../contract.ts";
import { projects as designProjects, today as designToday } from "../../design/system/data.mjs";
import { pageDir } from "./page.ts";
import { NO_ROWS, serveDemoModels } from "./demo/serve-models.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const shell = join(here, "..");
const launcher = "/tmp/chromium-launch";
const phone = process.argv.includes("--phone");
const outDir = process.env.SHOT_OUT || (phone ? "/tmp/flat-shots-phone" : "/tmp/flat-shots");

// Tasks, seeded with the design's data: an in-memory store that answers the same state a change
// would, so the shots run against the app's real calls.
const COLORS = ["#4f46e5", "#0f766e", "#c2410c", "#475569", "#be185d", "#0369a1", "#4d7c0f", "#7c3aed"];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const dateText = (date: Date): string =>
  String(date.getFullYear()) + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");

const todayDate = (): string => dateText(new Date());

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};

const buildFakeTasks = (): {
  tasks: () => TasksState;
  addTask: (input: Record<string, unknown>) => TasksState;
  addTaskFromText: (text: unknown, project: unknown) => TasksState;
  updateTask: (id: unknown, patch: Record<string, unknown>) => TasksState;
  toggleTask: (id: unknown) => TasksState;
  deleteTask: (id: unknown) => TasksState;
  addProject: (input: Record<string, unknown>) => TasksState;
  updateProject: (id: unknown, patch: Record<string, unknown>) => TasksState;
  deleteProject: (id: unknown) => TasksState;
  addDuty: (input: Record<string, unknown>) => TasksState;
  updateDuty: (id: unknown, patch: Record<string, unknown>) => TasksState;
  toggleDuty: (id: unknown) => TasksState;
  deleteDuty: (id: unknown) => TasksState;
} => {
  let serial = 0;
  let clock = 0;
  const nextId = (prefix: string): string => prefix + String(++serial);
  const stamp = (): number => 1764000000000 + ++clock;
  const today = todayDate();

  const projects: Project[] = designProjects.map((project) => ({
    id: project.id,
    name: project.name,
    color: project.color,
    lock: project.lock as Project["lock"],
    created: stamp(),
  }));
  const tasks: Task[] = [];
  const duties: Duty[] = [];

  const seedTask = (title: string, project: string | null, extra: Partial<Task> = {}): Task => {
    const task: Task = { id: nextId("task-"), title, project, due: null, time: null, today: false, done: false, doneAt: null, created: stamp(), ...extra };
    tasks.push(task);
    return task;
  };

  seedTask("Lock screen on the phone", "carlos", { due: today, today: true, done: true, doneAt: stamp() });
  seedTask("Tasks: the app and Today on Start", "carlos");
  seedTask("Store: install a web app", "carlos");
  seedTask("Borderless window, no Esc notice", "carlos");
  seedTask("Calls: the dialer", "carlos");
  for (const title of [
    "The icons the Flat set has",
    "A phone's Back out of an app",
    "Messages as rows",
    "The lock's counts",
    "The battery, gone",
    "A sheet's grip",
    "Search the web",
    "Files' places",
    "A sealed image",
    "Duty reminders",
    "The weather on the date tile",
  ]) {
    seedTask(title, "carlos", { done: true, doneAt: stamp() });
  }
  seedTask("Guide: your own session", "guides");
  seedTask("The store's shelves", "guides");
  seedTask("An adapter for WhatsApp", "guides");
  seedTask("Book the flat", "lisbon", { due: today, today: true });
  seedTask("Flights to Lisbon", "lisbon");
  seedTask("Pack the bags", "lisbon");
  seedTask("Tell Ana the dates", "lisbon");
  seedTask("Find a cafe for work", "lisbon");
  seedTask("Send the receipts to Ana", "taxes", { due: today, today: true });
  seedTask("The accountant's form", "taxes");
  seedTask("Dentist", null, { time: "16:00", due: today, today: true });

  const dutyDefs: Array<{ title: string; time: string | null; days: number[]; streak: number; doneToday: boolean }> = [
    { title: "Run 5 km", time: "07:00", days: ALL_DAYS, streak: 12, doneToday: true },
    { title: "Standup", time: "10:00", days: [1, 2, 3, 4, 5], streak: 31, doneToday: true },
    { title: "Inbox to zero", time: null, days: ALL_DAYS, streak: 4, doneToday: false },
    { title: "Read 30 minutes", time: "21:00", days: ALL_DAYS, streak: 9, doneToday: false },
    { title: "Water the plants", time: null, days: [1, 4], streak: 6, doneToday: false },
  ];
  for (const duty of dutyDefs) {
    duties.push({
      id: nextId("duty-"),
      title: duty.title,
      days: [...duty.days],
      time: duty.time,
      doneOn: duty.doneToday ? today : null,
      streak: duty.streak,
      created: stamp(),
    });
  }

  const todayOrder: Array<{ kind: "task" | "duty"; id: string }> = [];
  for (const entry of designToday) {
    if (entry.duty === true) {
      const duty = duties.find((item) => item.title === entry.title);
      if (duty !== undefined) todayOrder.push({ kind: "duty", id: duty.id });
    } else {
      const task = tasks.find((item) => item.title === entry.title && (entry.p === undefined || item.project === entry.p));
      if (task !== undefined) todayOrder.push({ kind: "task", id: task.id });
    }
  }

  const dueToday = (task: Task): boolean => task.today || task.due === today || (task.due !== null && task.due < today && !task.done);

  const state = (): TasksState => {
    const current = todayDate();
    const items: TodayItem[] = [];
    const seen = new Set<string>();
    for (const entry of todayOrder) {
      const key = entry.kind + ":" + entry.id;
      if (seen.has(key)) continue;
      if (entry.kind === "duty") {
        const duty = duties.find((item) => item.id === entry.id);
        if (duty === undefined) continue;
        seen.add(key);
        items.push({ kind: "duty", id: duty.id, title: duty.title, time: duty.time, done: duty.doneOn === current, project: null });
      } else {
        const task = tasks.find((item) => item.id === entry.id);
        if (task === undefined) continue;
        seen.add(key);
        items.push({ kind: "task", id: task.id, title: task.title, time: task.time, done: task.done, project: task.project });
      }
    }
    for (const task of tasks) {
      const key = "task:" + task.id;
      if (seen.has(key) || !dueToday(task)) continue;
      seen.add(key);
      items.push({ kind: "task", id: task.id, title: task.title, time: task.time, done: task.done, project: task.project });
    }
    const done = items.filter((item) => item.done).length;
    return {
      projects: projects.map((project) => ({ ...project })),
      tasks: tasks.map((task) => ({ ...task })),
      duties: duties.map((duty) => ({ ...duty, days: [...duty.days] })),
      today: items,
      done,
      total: items.length,
    };
  };

  const validProject = (value: unknown): string | null =>
    typeof value === "string" && projects.some((project) => project.id === value) ? value : null;
  const textOf = (value: unknown, limit: number): string => (typeof value === "string" ? value.trim().slice(0, limit) : "");
  const timeOf = (value: unknown): string | null => (typeof value === "string" && /^\d{2}:\d{2}$/.test(value) ? value : null);
  const dueOf = (value: unknown): string | null => (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null);
  const lockOf = (value: unknown): Project["lock"] => (value === "titles" || value === "counts" || value === "hidden" ? value : "titles");
  const daysOf = (value: unknown): number[] =>
    Array.isArray(value) ? [...new Set(value.filter((day): day is number => typeof day === "number" && day >= 0 && day <= 6))].sort((left, right) => left - right) : [...ALL_DAYS];

  const addTask = (input: Record<string, unknown>): TasksState => {
    const title = textOf(input["title"], 200);
    if (title.length === 0) return state();
    const task: Task = {
      id: nextId("task-"),
      title,
      project: validProject(input["project"]),
      due: dueOf(input["due"]),
      time: timeOf(input["time"]),
      today: input["today"] === true,
      done: false,
      doneAt: null,
      created: stamp(),
    };
    tasks.push(task);
    return state();
  };

  const addTaskFromText = (text: unknown, project: unknown): TasksState => {
    const parsed = textOf(text, 200);
    return addTask({ title: parsed, project: validProject(project), due: today, today: true });
  };

  const updateTask = (id: unknown, patch: Record<string, unknown>): TasksState => {
    const task = tasks.find((item) => item.id === id);
    if (task === undefined) return state();
    if ("title" in patch) {
      const title = textOf(patch["title"], 200);
      if (title.length > 0) task.title = title;
    }
    if ("project" in patch) task.project = validProject(patch["project"]);
    if ("due" in patch) task.due = dueOf(patch["due"]);
    if ("time" in patch) task.time = timeOf(patch["time"]);
    if ("today" in patch && typeof patch["today"] === "boolean") task.today = patch["today"];
    return state();
  };

  const toggleTask = (id: unknown): TasksState => {
    const task = tasks.find((item) => item.id === id);
    if (task === undefined) return state();
    task.done = !task.done;
    task.doneAt = task.done ? stamp() : null;
    return state();
  };

  const deleteTask = (id: unknown): TasksState => {
    const index = tasks.findIndex((item) => item.id === id);
    if (index >= 0) tasks.splice(index, 1);
    return state();
  };

  const addProject = (input: Record<string, unknown>): TasksState => {
    const name = textOf(input["name"], 60);
    if (name.length === 0) return state();
    const color = typeof input["color"] === "string" && /^#[0-9a-f]{6}$/i.test(input["color"]) ? input["color"] : COLORS[projects.length % COLORS.length] ?? COLORS[0];
    projects.push({ id: nextId("project-"), name, color, lock: lockOf(input["lock"]), created: stamp() });
    return state();
  };

  const updateProject = (id: unknown, patch: Record<string, unknown>): TasksState => {
    const project = projects.find((item) => item.id === id);
    if (project === undefined) return state();
    if ("name" in patch) {
      const name = textOf(patch["name"], 60);
      if (name.length > 0) project.name = name;
    }
    if ("color" in patch && typeof patch["color"] === "string" && /^#[0-9a-f]{6}$/i.test(patch["color"])) project.color = patch["color"].toLowerCase();
    if ("lock" in patch) project.lock = lockOf(patch["lock"]);
    return state();
  };

  const deleteProject = (id: unknown): TasksState => {
    const index = projects.findIndex((item) => item.id === id);
    if (index >= 0) projects.splice(index, 1);
    for (const task of tasks) if (task.project === id) task.project = null;
    return state();
  };

  const addDuty = (input: Record<string, unknown>): TasksState => {
    const title = textOf(input["title"], 200);
    if (title.length === 0) return state();
    duties.push({ id: nextId("duty-"), title, days: daysOf(input["days"]), time: timeOf(input["time"]), doneOn: null, streak: 0, created: stamp() });
    return state();
  };

  const updateDuty = (id: unknown, patch: Record<string, unknown>): TasksState => {
    const duty = duties.find((item) => item.id === id);
    if (duty === undefined) return state();
    if ("title" in patch) {
      const title = textOf(patch["title"], 200);
      if (title.length > 0) duty.title = title;
    }
    if ("days" in patch) duty.days = daysOf(patch["days"]);
    if ("time" in patch) duty.time = timeOf(patch["time"]);
    return state();
  };

  const toggleDuty = (id: unknown): TasksState => {
    const duty = duties.find((item) => item.id === id);
    if (duty === undefined) return state();
    const current = todayDate();
    if (duty.doneOn === current) {
      duty.doneOn = null;
      duty.streak = Math.max(0, duty.streak - 1);
    } else {
      duty.doneOn = current;
      duty.streak += 1;
    }
    return state();
  };

  const deleteDuty = (id: unknown): TasksState => {
    const index = duties.findIndex((item) => item.id === id);
    if (index >= 0) duties.splice(index, 1);
    return state();
  };

  return {
    tasks: state,
    addTask,
    addTaskFromText,
    updateTask,
    toggleTask,
    deleteTask,
    addProject,
    updateProject,
    deleteProject,
    addDuty,
    updateDuty,
    toggleDuty,
    deleteDuty,
  };
};

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => Promise<boolean>, ms: number): Promise<boolean> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await delay(100);
  }
  return false;
};

const parentOf = (path: string): string => {
  const at = path.lastIndexOf("/");
  return at < 0 ? "" : path.slice(0, at);
};

const childOf = (path: string): string => {
  const at = path.lastIndexOf("/");
  return at < 0 ? path : path.slice(at + 1);
};

const minutesAgo = (minutes: number): number => Date.now() - minutes * 60000;

const file = (name: string, size: number, type: string, minutes: number): Entry => ({
  name,
  kind: "file",
  size,
  modified: minutesAgo(minutes),
  type,
});

const folder = (name: string, minutes: number): Entry => ({
  name,
  kind: "folder",
  size: 0,
  modified: minutesAgo(minutes),
  type: "Folder",
});

const buildFakeFiles = (): {
  places: Place[];
  listings: Map<string, Listing>;
  storage: Storage;
  makeDir: (path: string) => Listing;
  rename: (path: string, name: string) => Listing;
  remove: (path: string) => Listing;
  listDir: (path: string) => Listing;
} => {
  const places: Place[] = [
    { id: "home", name: "Home", path: "" },
    { id: "downloads", name: "Downloads", path: "Downloads" },
    { id: "documents", name: "Documents", path: "Documents" },
    { id: "music", name: "Music", path: "Music" },
    { id: "pictures", name: "Pictures", path: "Pictures" },
  ];
  const downloads: Entry[] = [
    folder("images", 18 * 60 + 40),
    folder("papers", 10 * 1440 + 120),
    file("os-sealed-20261121.qcow2", 604 * 1024 * 1024, "Disk image", 42),
    file("nixpkgs-master.zip", 101 * 1024 * 1024, "ZIP archive", 56),
    file("light-0.3.0.tgz", 2.1 * 1024 * 1024, "Tar archive", 228),
    file("Invoice 2026-11.pdf", 184 * 1024, "PDF document", 1200),
    file("Screenshot 2026-11-21 at 10.44.png", 1.7 * 1024 * 1024, "PNG image", 236),
    file("Weightless.flac", 48 * 1024 * 1024, "FLAC audio", 2 * 1440 + 260),
    file("notes.md", 6 * 1024, "Markdown", 3 * 1440 + 300),
    file("chromium-policies.json", 2 * 1024, "JSON", 4 * 1440 + 420),
    file("ubuntu-26.04-desktop-arm64.iso", 5.8 * 1024 * 1024 * 1024, "Disk image", 6 * 1440 + 600),
    file("talk-slides.pdf", 3.2 * 1024 * 1024, "PDF document", 8 * 1440 + 660),
  ];
  const listings = new Map<string, Listing>();
  listings.set("Downloads", { path: "Downloads", entries: downloads });
  listings.set("", {
    path: "",
    entries: [
      folder("Downloads", 42),
      folder("Documents", 900),
      folder("Music", 1400),
      folder("Pictures", 1600),
      file("notes.md", 6 * 1024, "Markdown", 3 * 1440),
    ],
  });
  listings.set("Documents", {
    path: "Documents",
    entries: [
      file("Invoice 2026-11.pdf", 184 * 1024, "PDF document", 1200),
      file("talk-slides.pdf", 3.2 * 1024 * 1024, "PDF document", 8 * 1440),
    ],
  });
  listings.set("Music", { path: "Music", entries: [file("Weightless.flac", 48 * 1024 * 1024, "FLAC audio", 2 * 1440)] });
  listings.set("Pictures", { path: "Pictures", entries: [file("Screenshot 2026-11-21 at 10.44.png", 1.7 * 1024 * 1024, "PNG image", 236)] });

  const listDir = (path: string): Listing => {
    const listing = listings.get(path);
    if (listing === undefined) throw new Error("no such folder");
    return listing;
  };
  const makeDir = (path: string): Listing => {
    const parent = parentOf(path);
    const listing = listDir(parent);
    if (!listing.entries.some((entry) => entry.name === childOf(path))) listing.entries.push(folder(childOf(path), 0));
    listings.set(path, { path, entries: [] });
    return listing;
  };
  const rename = (path: string, name: string): Listing => {
    const parent = parentOf(path);
    const listing = listDir(parent);
    const entry = listing.entries.find((item) => item.name === childOf(path));
    if (entry !== undefined) entry.name = name;
    return listing;
  };
  const remove = (path: string): Listing => {
    const parent = parentOf(path);
    const listing = listDir(parent);
    listing.entries = listing.entries.filter((item) => item.name !== childOf(path));
    listings.delete(path);
    return listing;
  };

  return { places, listings, storage: { total: 30 * 1024 * 1024 * 1024, free: 22.6 * 1024 * 1024 * 1024 }, makeDir, rename, remove, listDir };
};

const buildFakeSettings = (): {
  network: () => Network;
  display: () => Display;
  setScale: (output: string, scale: number) => Display;
  setMode: (output: string, width: number, height: number) => Display;
  privacy: () => Privacy;
  setBlocking: (on: boolean) => Privacy;
  updates: () => Updates;
  checkUpdates: () => Updates;
  installUpdate: () => Updates;
  restart: () => boolean;
  about: () => About;
} => {
  const network: Network = {
    interfaces: [
      {
        name: "enp0s2",
        kind: "wired",
        state: "routable",
        mac: "52:54:00:12:34:56",
        addresses: ["10.0.2.15/24"],
        gateway: "10.0.2.2",
        method: "DHCP",
      },
    ],
    dns: ["10.0.2.3"],
    online: true,
  };
  let display: Display = {
    outputs: [
      {
        name: "Virtual-1",
        description: "Red Hat, Inc. QEMU Monitor",
        current: { width: 1920, height: 1200, refresh: 60 },
        modes: [
          { width: 1920, height: 1200, refresh: 60 },
          { width: 1280, height: 800, refresh: 60 },
          { width: 1024, height: 768, refresh: 60 },
        ],
        scale: 1,
      },
    ],
  };
  let privacy: Privacy = {
    blocking: true,
    hosts: 80412,
    permissions: [
      { name: "Location", setting: "ask", note: "Asks each time" },
      { name: "Camera and microphone", setting: "ask", note: "Asks each time" },
      { name: "Notifications", setting: "block", note: "Never asked: sites are refused" },
      { name: "Pop-ups", setting: "allow", note: "Opened as tabs" },
    ],
  };
  let updates: Updates = {
    current: "20261120",
    available: "",
    state: "idle",
    message: "",
    checked: minutesAgo(5),
    server: "http://10.0.2.2:8000/",
  };
  const about: About = {
    name: "carlOS",
    version: "20261120",
    sealed: true,
    hostname: hostname(),
    kernel: release(),
    uptime: uptime(),
    memory: { total: 4 * 1024 * 1024 * 1024, available: 2.5 * 1024 * 1024 * 1024 },
    storage: { total: 30 * 1024 * 1024 * 1024, free: 22.6 * 1024 * 1024 * 1024 },
  };

  return {
    network: () => network,
    display: () => display,
    setScale: (output, scale) => {
      display = { outputs: display.outputs.map((entry) => (entry.name === output ? { ...entry, scale } : entry)) };
      return display;
    },
    setMode: (output, width, height) => {
      display = {
        outputs: display.outputs.map((entry) => {
          if (entry.name !== output) return entry;
          const mode = entry.modes.find((candidate) => candidate.width === width && candidate.height === height) || entry.current;
          return { ...entry, current: mode };
        }),
      };
      return display;
    },
    privacy: () => privacy,
    setBlocking: (on) => {
      privacy = { ...privacy, blocking: on };
      return privacy;
    },
    updates: () => updates,
    checkUpdates: () => {
      updates = { ...updates, state: "checking", message: "" };
      return updates;
    },
    installUpdate: () => {
      updates = { ...updates, state: "installing", message: "" };
      return updates;
    },
    restart: () => true,
    about: () => about,
  };
};

const pageHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>NixOS/nixpkgs</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #ffffff; color: #1f2328; font: 14px/1.5 "Noto Sans", sans-serif; }
  .top { display: flex; align-items: center; gap: 22px; height: 60px; padding: 0 30px; background: #24292f; color: #fff; font-size: 14px; }
  .top .mark { width: 30px; height: 30px; border-radius: 50%; background: #fff; color: #24292f; display: grid; place-items: center; font-weight: 700; }
  .repo { display: flex; align-items: center; gap: 10px; padding: 22px 34px; font-size: 20px; }
  .repo .owner { color: #0969da; }
  .repo .slash { color: #8c959f; }
  .repo .name { font-weight: 600; }
  .repo .tag { margin-left: 8px; padding: 1px 8px; border-radius: 20px; border: 1px solid #d0d7de; color: #57606a; font-size: 12px; font-weight: 400; }
  .tabs { display: flex; gap: 28px; padding: 0 34px; border-bottom: 1px solid #d0d7de; color: #57606a; }
  .tabs .on { padding: 10px 0; color: #24292f; border-bottom: 2px solid #fd8c73; font-weight: 600; }
  .tabs span { padding: 10px 0; }
  .main { display: grid; grid-template-columns: 1fr 290px; gap: 34px; padding: 24px 34px 60px; }
  .bar { display: flex; align-items: center; gap: 14px; margin-bottom: 16px; }
  .btn { padding: 5px 12px; border: 1px solid #d0d7de; border-radius: 6px; background: #f6f8fa; font-size: 13px; }
  .btn.green { background: #2da44e; border-color: #2da44e; color: #fff; }
  .commit { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border: 1px solid #d0d7de; border-radius: 6px; background: #f6f8fa; margin-bottom: 16px; font-size: 13px; color: #57606a; }
  .files { border: 1px solid #d0d7de; border-radius: 6px; overflow: hidden; }
  .frow { display: grid; grid-template-columns: 1fr 260px 110px; gap: 12px; padding: 10px 16px; font-size: 13px; border-top: 1px solid #eaeef2; }
  .frow:first-child { border-top: 0; }
  .frow .n { color: #0969da; }
  .frow .m { color: #57606a; }
  .side h3 { margin: 0 0 10px; font-size: 15px; }
  .side p { margin: 0 0 14px; color: #57606a; font-size: 13px; }
  .pill { display: inline-block; margin: 0 6px 6px 0; padding: 2px 9px; border-radius: 20px; background: #ddf4ff; color: #0969da; font-size: 12px; }
</style></head>
<body>
  <div class="top"><span class="mark">N</span><span>Products</span><span>Developers</span><span>Businesses</span><span>Resources</span><span>Pricing</span></div>
  <div class="repo"><span class="owner">NixOS</span><span class="slash">/</span><span class="name">nixpkgs</span><span class="tag">Public</span></div>
  <div class="tabs"><span class="on">Code</span><span>Issues 5k+</span><span>Pull requests 5k+</span><span>Actions</span><span>Projects</span><span>Wiki</span><span>Security</span><span>Insights</span></div>
  <div class="main">
    <div>
      <div class="bar"><span class="btn">master</span><span class="btn">303 Branches</span><span class="btn">81 Tags</span><span style="flex:1"></span><span class="btn green">Code</span></div>
      <div class="commit"><b>adamcstephens</b> squeuezlite: 2.0.0.1612 -&gt; 2.0.0.1613 (#591052) &nbsp;·&nbsp; 43dc5dc · 18 minutes ago &nbsp;·&nbsp; 1,125,833 Commits</div>
      <div class="files">
        <div class="frow"><span class="n">.devcontainer</span><span class="m">.devcontainer: update devcontainer image version to 5-li...</span><span class="m">8 months ago</span></div>
        <div class="frow"><span class="n">.github</span><span class="m">.github: Bump korthout/backport-action from 4.7.1 to 5.0...</span><span class="m">2 hours ago</span></div>
        <div class="frow"><span class="n">ci</span><span class="m">ci/OWNERS: add Brave browser maintainers to Brave pac...</span><span class="m">yesterday</span></div>
        <div class="frow"><span class="n">doc</span><span class="m">doc: correct Swift documentation on using macro plugins...</span><span class="m">13 hours ago</span></div>
        <div class="frow"><span class="n">lib</span><span class="m">lib.licenses: add typ0</span><span class="m">2 days ago</span></div>
        <div class="frow"><span class="n">maintainers</span><span class="m">never-idle: init at 0.2.4 (#590786)</span><span class="m">3 hours ago</span></div>
        <div class="frow"><span class="n">modules</span><span class="m">lib/services: make the portable service module self-contai...</span><span class="m">3 months ago</span></div>
        <div class="frow"><span class="n">nixos</span><span class="m">wyoming-piper: 2.5.2 -&gt; 2.5.4; wyoming-faster-whisper: 3....</span><span class="m">1 hour ago</span></div>
        <div class="frow"><span class="n">pkgs</span><span class="m">squeuezlite: 2.0.0.1612 -&gt; 2.0.0.1613 (#591052)</span><span class="m">18 minutes ago</span></div>
        <div class="frow"><span class="n">.editorconfig</span><span class="m">fetchGit: fix single-file torrents (#497402)</span><span class="m">3 months ago</span></div>
      </div>
    </div>
    <aside class="side">
      <h3>About</h3>
      <p>Nix Packages collection &amp; NixOS</p>
      <div><span class="pill">hacktoberfest</span><span class="pill">linux</span><span class="pill">nix</span><span class="pill">nixos</span></div>
      <h3 style="margin-top:22px">Releases</h3>
      <p>81 tags</p>
      <h3>Contributors</h3>
      <p>11,007</p>
    </aside>
  </div>
</body></html>`;

const main = async (): Promise<void> => {
  mkdirSync(outDir, { recursive: true });
  const built = spawnSync("cc", ["-O2", "-o", launcher, new URL("../../native/chromium-launch/launch.c", import.meta.url).pathname], { encoding: "utf8" });
  if (built.status !== 0) throw new Error("could not build chromium-launch: " + built.stderr);

  const server = createServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(pageHtml);
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (address === null || typeof address === "string") throw new Error("the page server did not bind");
  const pageUrl = "http://127.0.0.1:" + String(address.port) + "/page";

  const root = mkdtempSync(join(tmpdir(), "carlos-shell-idle-"));
  const userDataDir = join(root, "profile");
  const fake = buildFakeFiles();
  const fakeSettings = buildFakeSettings();
  const app = new ChromiumApp({
    web: pageDir(),
    light: join(shell, "light", "packages", "light"),
    launcher,
    chromium: "/usr/bin/chromium",
    userDataDir,
    flags: ["--headless=new", "--no-proxy-server", phone ? "--window-size=360,800" : "--window-size=1920,1200"],
    iwa: true,
  });
  app.handle("systemInfo", () => Promise.resolve({ hostname: hostname(), uptime: uptime(), kernel: release() }));
  const profile = readFileSync(join(shell, "..", "..", "design", "assets", "profile.jpg"));
  app.handle("me", () => Promise.resolve({ name: "Alan", picture: "data:image/jpeg;base64," + profile.toString("base64") }));
  app.handle("secretKind", () => Promise.resolve({ kind: "pin", min: 4, max: 12 } satisfies SecretKind));
  app.handle("unlock", (args: unknown[]) => Promise.resolve({ ok: str(args, 0) === "2468", wait: 0 }));
  const fakeTasks = buildFakeTasks();
  const fakeNow = Date.now();
  app.handle("messagesAvailable", () => Promise.resolve(true));
  const taskRows = fakeTasks.tasks();
  const rows = {
    ...NO_ROWS,
    projects: taskRows.projects.map((entry) => ({ ...entry })),
    tasks: taskRows.tasks.map((entry) => ({ ...entry })),
    duties: taskRows.duties.map((entry) => ({ ...entry })),
    conversations: [
      { id: "+15551230001", number: "+15551230001", last: "Are we still on for coffee at 4?", at: fakeNow - 120000, unread: 2 },
      { id: "+15551230002", number: "+15551230002", last: "Sent the photos from Saturday", at: fakeNow - 3600000, unread: 0 },
    ],
    messages: [
      { id: "a", number: "+15551230001", text: "Morning! Are we still on for coffee today?", at: fakeNow - 600000, mine: false, state: "received", read: true },
      { id: "b", number: "+15551230001", text: "Yes, 4 at the usual place?", at: fakeNow - 300000, mine: true, state: "sent", read: true },
    ],
  };
  app.handle("gpuInfo", () => app.gpuInfo());
  app.handle("places", () => Promise.resolve(fake.places));
  app.handle("listDir", (args: unknown[]) => {
    try {
      return Promise.resolve(fake.listDir(str(args, 0)));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("makeDir", (args: unknown[]) => {
    try {
      return Promise.resolve(fake.makeDir(str(args, 0)));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("rename", (args: unknown[]) => {
    try {
      return Promise.resolve(fake.rename(str(args, 0), str(args, 1)));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("remove", (args: unknown[]) => {
    try {
      return Promise.resolve(fake.remove(str(args, 0)));
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
  app.handle("storage", () => Promise.resolve(fake.storage));

  app.handle("haptic", () => Promise.resolve(false));
  let fakeWifiNetworks = {
    present: true,
    on: true,
    networks: [
      { ssid: "Home", signal: 92, secure: true, active: true, known: true },
      { ssid: "Office", signal: 74, secure: true, active: false, known: true },
    ],
  };
  app.handle("wifiNetworks", () => Promise.resolve(fakeWifiNetworks));
  app.handle("joinWifi", (args: unknown[]) => {
    const ssid = str(args, 0);
    const password = str(args, 1);
    const network = fakeWifiNetworks.networks.find((entry) => entry.ssid === ssid);
    if (network === undefined) return Promise.resolve({ ok: false, error: "Network not found" });
    if (network.secure && !network.known && password.length === 0) return Promise.resolve({ ok: false, error: "Password required" });
    fakeWifiNetworks = {
      present: true,
      on: true,
      networks: fakeWifiNetworks.networks.map((entry) =>
        entry.ssid === ssid ? { ...entry, active: true, known: true } : { ...entry, active: false },
      ),
    };
    return Promise.resolve({ ok: true, error: "" });
  });
  app.handle("display", () => Promise.resolve(fakeSettings.display()));
  app.handle("setScale", (args: unknown[]) => {
    const scale = typeof args[1] === "number" ? args[1] : Number(args[1]);
    return Promise.resolve(fakeSettings.setScale(str(args, 0), scale));
  });
  app.handle("setMode", (args: unknown[]) => {
    const width = typeof args[1] === "number" ? args[1] : Number(args[1]);
    const height = typeof args[2] === "number" ? args[2] : Number(args[2]);
    return Promise.resolve(fakeSettings.setMode(str(args, 0), width, height));
  });
  app.handle("updates", () => Promise.resolve(fakeSettings.updates()));
  app.handle("checkUpdates", () => Promise.resolve(fakeSettings.checkUpdates()));
  app.handle("installUpdate", () => Promise.resolve(fakeSettings.installUpdate()));
  app.handle("restart", () => Promise.resolve(fakeSettings.restart()));
  app.handle("about", () => Promise.resolve(fakeSettings.about()));

  let resolveReady: (() => void) | null = null;
  const ready = new Promise<void>((resolve) => {
    resolveReady = resolve;
  });
  app.onConnect = () => {
    if (resolveReady !== null) resolveReady();
  };
  await serveDemoModels(app, rows);
  app.start();

  const typeOf = (value: unknown): string => (typeof value === "string" ? value : "");

  // CPU seconds burnt by Chromium's whole process tree over a window, read from /proc (Linux).
  const cpuSeconds = (): number => {
    const rows = new Map<number, { ppid: number; ticks: number }>();
    for (const name of readdirSync("/proc")) {
      if (!/^\d+$/.test(name)) continue;
      try {
        const stat = readFileSync("/proc/" + name + "/stat", "utf8");
        const close = stat.lastIndexOf(")");
        const fields = stat.slice(close + 2).split(" ");
        rows.set(Number(name), { ppid: Number(fields[1]), ticks: Number(fields[11]) + Number(fields[12]) });
      } catch {
        void 0;
      }
    }
    const roots = new Set<number>();
    if (app.child !== null && app.child.pid !== undefined) roots.add(app.child.pid);
    const children = new Map<number, number[]>();
    for (const [pid, row] of rows) {
      const list = children.get(row.ppid);
      if (list === undefined) children.set(row.ppid, [pid]);
      else list.push(pid);
    }
    const stack = [...roots];
    let ticks = 0;
    while (stack.length > 0) {
      const pid = stack.pop();
      if (pid === undefined) continue;
      const row = rows.get(pid);
      if (row !== undefined) ticks += row.ticks;
      stack.push(...(children.get(pid) ?? []));
    }
    return ticks / 100;
  };

  const sample = async (label: string): Promise<void> => {
    const cdp = app.cdp;
    const sessionId = app.sessionId;
    if (cdp === null || sessionId === null) throw new Error("the page is not attached");
    await cdp.send("Performance.enable", {}, sessionId);
    const read = async (): Promise<Record<string, number>> => {
      const result = await cdp.send("Performance.getMetrics", {}, sessionId);
      const list = Array.isArray(result["metrics"]) ? (result["metrics"] as { name: string; value: number }[]) : [];
      const out: Record<string, number> = {};
      for (const metric of list) out[metric.name] = metric.value;
      return out;
    };
    const animations = (await app.evaluate(`JSON.stringify(document.getAnimations().filter((a) => a.playState === "running").map((a) => ({ name: a.animationName || (a.effect && a.effect.getKeyframes ? a.effect.getKeyframes().length + " keyframes" : ""), target: a.effect && a.effect.target ? a.effect.target.tagName + "." + String(a.effect.target.className) : "?" })))`)) as string;
    const before = await read();
    const cpuBefore = cpuSeconds();
    await delay(30000);
    const cpuAfter = cpuSeconds();
    const after = await read();
    await app.evaluate("(() => { window.__frames = 0; const tick = () => { window.__frames += 1; window.__raf = requestAnimationFrame(tick); }; window.__raf = requestAnimationFrame(tick); })()");
    await delay(5000);
    const frames = (await app.evaluate("window.__frames")) as number;
    await app.evaluate("cancelAnimationFrame(window.__raf)");
    const names = ["TaskDuration", "ScriptDuration", "LayoutCount", "RecalcStyleCount", "LayoutDuration", "RecalcStyleDuration", "TaskDuration"];
    const parts = names.map((name) => name + "=" + (after[name] ?? 0).toFixed(3) + "+" + ((after[name] ?? 0) - (before[name] ?? 0)).toFixed(3));
    process.stdout.write("[" + label + "] " + parts.join(" ") + " cpu30s=" + (cpuAfter - cpuBefore).toFixed(2) + "s frames5s=" + String(frames) + "\n  animations=" + String(animations) + "\n");

    const targets = await cdp.send("Target.getTargets", {});
    const infos = Array.isArray(targets["targetInfos"]) ? (targets["targetInfos"] as Record<string, unknown>[]) : [];
    for (const info of infos) {
      if (typeOf(info["type"]) !== "page" && typeOf(info["type"]) !== "webview" && typeOf(info["type"]) !== "iframe") continue;
      const id = typeOf(info["targetId"]);
      if (id.length === 0) continue;
      let attached: Record<string, unknown>;
      try {
        attached = await cdp.send("Target.attachToTarget", { targetId: id, flatten: true });
      } catch {
        continue;
      }
      const inner = typeOf(attached["sessionId"]);
      if (inner.length === 0) continue;
      try {
        await cdp.send("Performance.enable", {}, inner);
        const tBefore = await cdp.send("Performance.getMetrics", {}, inner);
        await delay(10000);
        const tAfter = await cdp.send("Performance.getMetrics", {}, inner);
        const toMap = (value: Record<string, unknown>): Record<string, number> => {
          const m = Array.isArray(value["metrics"]) ? (value["metrics"] as { name: string; value: number }[]) : [];
          const map: Record<string, number> = {};
          for (const metric of m) map[metric.name] = metric.value;
          return map;
        };
        const a = toMap(tBefore);
        const b = toMap(tAfter);
        process.stdout.write("  target " + typeOf(info["type"]) + " " + typeOf(info["url"]).slice(0, 70) + " TaskDuration+" + ((b["TaskDuration"] ?? 0) - (a["TaskDuration"] ?? 0)).toFixed(3) + " ScriptDuration+" + ((b["ScriptDuration"] ?? 0) - (a["ScriptDuration"] ?? 0)).toFixed(3) + " Layout+" + ((b["LayoutCount"] ?? 0) - (a["LayoutCount"] ?? 0)) + "\n");
      } catch (error) {
        process.stdout.write("  target " + typeOf(info["type"]) + " unreadable: " + String(error) + "\n");
      } finally {
        try {
          await cdp.send("Target.detachFromTarget", { sessionId: inner });
        } catch {
          void 0;
        }
      }
    }
  };

  try {
    await Promise.race([ready, delay(120000).then(() => Promise.reject(new Error("the shell page never became ready")))]);
    const cdp = app.cdp;
    const sessionId = app.sessionId;
    if (cdp === null || sessionId === null) throw new Error("the page is not attached");
    if (phone) {
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 3, mobile: true }, sessionId);
      await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 10 }, sessionId);
    } else {
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1200, deviceScaleFactor: 1, mobile: false }, sessionId);
    }

    const browserUp = await waitFor(async () => (await app.evaluate("typeof window.__browser")) === "object", 30000);
    if (!browserUp) throw new Error("the browser app never came up");

    for (let i = 0; i < 3; i += 1) {
      await app.evaluate("window.__browser.openTab(" + JSON.stringify(pageUrl + "?tab=" + String(i)) + ")");
    }
    const loaded = await waitFor(async () => {
      const src = await app.evaluate("(() => { const frame = window.__browser.active(); return frame ? frame.src : ''; })()");
      return typeof src === "string" && src.includes("tab=2");
    }, 30000);
    if (!loaded) throw new Error("the browser never loaded the test page");
    await delay(1600);

    await app.evaluate("window.__shell.unlock()");
    await delay(300);
    await app.evaluate("window.__shell.home()");
    await delay(800);
    await app.evaluate("window.__shell.lock()");
    await delay(1000);
    await sample("lock");
    await app.evaluate("window.__shell.unlock()");
    await delay(300);
    await app.evaluate("window.__shell.home()");
    await delay(1000);
    await sample("home");
    await app.evaluate("window.__shell.open('browser')");
    await delay(1500);
    await sample("browser");
  } finally {
    app.quit();
    await delay(1200);
    if (app.child !== null && app.child.exitCode === null) app.child.kill("SIGKILL");
    server.close();
    rmSync(root, { recursive: true, force: true });
  }
};

main().catch((error: unknown) => {
  process.stderr.write("idle-probe: " + (error instanceof Error ? error.stack ?? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
