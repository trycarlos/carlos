/**
 * @file The labelled lines a lock screen draws: messages, the next task, the weather, what is
 * playing and the battery, each only when it has something to say and filtered by the person's
 * privacy choices.
 */

/** @import { TasksState } from "../../../contract.ts" */
/** @import { Weather } from "./weather.js" */

/**
 * @typedef {{ messages: "count" | "names", task: "title" | "count", weather: boolean, music: boolean }} LockPrivacy
 * @typedef {{ kind: "messages" | "next" | "weather" | "playing" | "battery", label: string, text: string, detail: string }} LockLine
 * @typedef {{ count: number, senders: string[] }} LockMessages
 * @typedef {{ level: number, charging: boolean, low: boolean }} LockBattery
 * @typedef {{
 *   messages: LockMessages,
 *   tasks: TasksState,
 *   weather: Weather | null,
 *   playing: { title: string, artist: string } | null,
 *   battery: LockBattery | null,
 *   privacy: LockPrivacy,
 * }} LockLinesInput
 */

import { t } from "@lightstart/i18n";
import { lockToday } from "./lock.js";

/**
 * A dictionary word, or the English it ships with when the page has no dictionary yet.
 * @param {string} key
 * @param {string} english
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
const word = (key, english, params = {}) => {
  const text = t(key, params);
  return text === key ? english : text;
};

/** The English the shell wrote before a dictionary answered. @type {Readonly<Record<string, string>>} */
const SKY = Object.freeze({ sun: "clear", cloud: "cloudy", rain: "rain", snow: "snow", storm: "storm" });

/** @type {TasksState} */
const EMPTY = { projects: [], tasks: [], duties: [], today: [], done: 0, total: 0 };

/**
 * @param {number} value
 * @returns {number}
 */
const whole = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

/**
 * @param {LockLinesInput} input
 * @returns {LockLine[]}
 */
export const lockLines = (input) => {
  const privacy = input.privacy;
  const messages = input.messages;
  const state = input.tasks ?? EMPTY;
  const count = whole(messages.count);
  const total = whole(state.total);
  const done = Math.min(whole(state.done), total);
  const remaining = Math.max(0, total - done);
  const nextItem = Array.isArray(state.today) ? (state.today.find((item) => !item.done) ?? null) : null;
  const today = lockToday(state);
  const weather = input.weather;
  const playing = input.playing;
  const battery = input.battery;

  /** @type {LockLine[]} */
  const lines = [];

  if (count > 0) {
    const named = privacy.messages === "names";
    lines.push({
      kind: "messages",
      label: word("lock.lines.messages", "Messages"),
      text: named ? messages.senders.join(", ") : word("lock.lines.new", count + " new", { count }),
      detail: named ? word("lock.lines.new", count + " new", { count }) : "",
    });
  }

  if (privacy.task === "count") {
    if (remaining > 0) lines.push({ kind: "next", label: word("lock.lines.next", "Next"), text: word("lock.lines.left", remaining + " left", { count: remaining }), detail: nextItem?.time ?? "" });
  } else if (today !== null && today.next !== null)
    lines.push({ kind: "next", label: word("lock.lines.next", "Next"), text: today.next.title, detail: nextItem?.time ?? "" });

  if (privacy.weather && weather !== null)
    lines.push({
      kind: "weather",
      label: word("lock.lines.weather", "Weather"),
      text: String(Math.round(weather.temp)) + "\u00b0 " + word("lock.lines.sky." + weather.icon, SKY[weather.icon] ?? weather.icon),
      detail: weather.place,
    });

  if (privacy.music && playing !== null)
    lines.push({ kind: "playing", label: word("lock.lines.playing", "Playing"), text: playing.title, detail: playing.artist });

  if (battery !== null && (battery.charging || battery.low))
    lines.push({
      kind: "battery",
      label: word("lock.lines.battery", "Battery"),
      text: whole(battery.level) + "%",
      detail: battery.charging ? word("lock.lines.charging", "charging") : word("lock.lines.low", "low"),
    });

  return lines;
};
