/**
 * @file What the Glance lock screen draws: the person, today, the projects, the hub's squares with
 * their marks, the weather and the wallpaper, filtered by the person's privacy choices.
 */

/** @import { CallLogEntry, Installed, TasksState } from "../../../contract.ts" */
/** @import { HubSummary } from "./hub.js" */
/** @import { Weather } from "./weather.js" */
/** @import { LockPrivacy } from "./lock-lines.js" */

import { HUB_MESSAGES, hubApp } from "./catalog.js";
import { lockProjects, lockToday } from "./lock.js";
import { inkOn, markOf } from "./mark.js";

/**
 * @typedef {{ image: string, glyph: string, text: string, color: string, ink: boolean }} GlanceMark
 * @typedef {{ done: number, total: number, next: { title: string, time: string, project: { name: string, color: string } | null } | null }} GlanceToday
 * @typedef {{ name: string, color: string, open: number, next: string | null }} GlanceProject
 * @typedef {{
 *   person: { name: string, picture: string | null },
 *   today: GlanceToday | null,
 *   projects: GlanceProject[],
 *   hub: { total: number, apps: { count: number, mark: GlanceMark }[] },
 *   calls: { count: number, latest: string },
 *   weather: { temp: number, icon: string, place: string } | null,
 *   wallpaper: string,
 * }} LockGlance
 * @typedef {{
 *   person: { name: string, picture: string | null },
 *   tasks: TasksState,
 *   weather: Weather | null,
 *   hub: HubSummary,
 *   calls?: readonly CallLogEntry[],
 *   callsSeenAt?: number,
 *   installed: readonly Installed[],
 *   wallpaper: string,
 *   privacy: LockPrivacy,
 *   icons?: string,
 * }} LockGlanceInput
 */

/** @type {TasksState} */
const EMPTY = { projects: [], tasks: [], duties: [], today: [], done: 0, total: 0 };

/**
 * @param {string} id
 * @param {readonly Installed[]} installed
 * @param {string} icons where the shell's icons are served, ending in "/"
 * @returns {GlanceMark}
 */
const markFor = (id, installed, icons) => {
  const entry = hubApp(id, installed);
  if (entry === null) return { image: "", glyph: "", text: "?", color: "#4d5b70", ink: false };
  if (entry === HUB_MESSAGES)
    return { image: "", glyph: icons + "os-app-messages.svg", text: "", color: HUB_MESSAGES.color, ink: inkOn(HUB_MESSAGES.color) };
  const mark = markOf(/** @type {Installed} */ (entry));
  const glyph = mark.glyph.length > 0 ? icons + "os-" + mark.glyph + ".svg" : "";
  const text = mark.image.length === 0 && glyph.length === 0 ? mark.text : "";
  return { image: mark.image, glyph, text, color: mark.color, ink: mark.ink };
};

/**
 * @param {LockGlanceInput} input
 * @returns {LockGlance}
 */
export const lockGlance = (input) => {
  const state = input.tasks ?? EMPTY;
  const hub = input.hub;
  const nextItem = Array.isArray(state.today) ? (state.today.find((item) => !item.done) ?? null) : null;
  const todayInfo = lockToday(state);
  const today =
    todayInfo === null
      ? null
      : {
          done: todayInfo.done,
          total: todayInfo.total,
          next:
            input.privacy.task === "title" && todayInfo.next !== null
              ? { title: todayInfo.next.title, time: nextItem?.time ?? "", project: todayInfo.next.project }
              : null,
        };
  const weather = input.weather;
  const seenAt = input.callsSeenAt ?? 0;
  /** @type {CallLogEntry | null} */
  let missed = null;
  let missedCount = 0;
  for (const entry of input.calls ?? []) {
    if (!entry.missed || entry.at <= seenAt) continue;
    missedCount += 1;
    if (missed === null || entry.at > missed.at) missed = entry;
  }
  const latestCall = missed === null ? "" : input.privacy.messages === "names" ? (missed.name.length > 0 ? missed.name : missed.number) : missed.number;

  return {
    person: { name: input.person.name, picture: input.person.picture },
    today,
    projects: lockProjects(state).map((project) => ({
      name: project.name,
      color: project.color,
      open: project.open,
      next: project.next,
    })),
    hub: {
      total: hub.total,
      apps: hub.apps.map((app) => ({ count: app.count, mark: markFor(app.id, input.installed, input.icons ?? "/.carlos/icons/") })),
    },
    calls: { count: missedCount, latest: latestCall },
    weather:
      input.privacy.weather && weather !== null
        ? { temp: weather.temp, icon: weather.icon, place: weather.place }
        : null,
    wallpaper: input.wallpaper,
  };
};
