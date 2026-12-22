/**
 * @file Today's work as arithmetic: the cards calls, conversations and tasks make, the order they
 * come in, their keys, the "why" a conversation waits, the line the lock and the home show, the
 * titles of finished rows and the seven days a row is kept. Nothing here touches a controller or
 * the page.
 */

import { t } from "@lightstart/i18n";

/**
 * @typedef {{ number: string, name: string, missed: boolean, direction: string, at: number }} CallRow
 * @typedef {{ number: string, name: string, unread: number, last: string, at: number }} ConversationRow
 * @typedef {{ number: string, text: string, at: number, mine: boolean }} MessageRow
 * @typedef {{ id: string, title: string, due: string | null, time: string | null, today: boolean, done: boolean, created: number }} TaskRow
 * @typedef {{ id: string, app: string, ref: string, title: string, due: string | null, note: string | null, route: string | null, done: boolean, created: number }} ContributedRow
 * @typedef {{ key: string, state: string, label: string, title: string, at: number, undo: string }} CardRow
 * @typedef {{ id: string, label: string, main: boolean, risk: "safe" | "confirm", input: boolean }} CardAction
 * @typedef {{ id: string, source: "calls" | "messages" | "tasks" | "contributed", label: string, title: string, text: string, at: number, why: string, prepared: string, actions: CardAction[], open: { app: string, route: string } }} TodayCard
 * @typedef {{ key: string, label: string, title: string, at: number, undo: boolean }} TodayDone
 */

export const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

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

/** @param {number} value @returns {string} */
const pad = (value) => String(value).padStart(2, "0");

/**
 * A local date as "YYYY-MM-DD".
 * @param {number} now
 * @returns {string}
 */
export const dayOf = (now) => {
  const date = new Date(now);
  return String(date.getFullYear()) + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
};

/**
 * The day a moment falls on, as "YYYY-MM-DD", from a date already written that way.
 * @param {string} day
 * @param {string} time
 * @returns {number}
 */
export const momentOf = (day, time) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  const clock = /^(\d{2}):(\d{2})$/.exec(time);
  if (match === null || clock === null) return 0;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(clock[1]), Number(clock[2])).getTime();
};

/**
 * The start of a day, local time.
 * @param {number} now
 * @returns {number}
 */
export const startOfDay = (now) => {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

/**
 * A clock in the day's local time, "HH:MM".
 * @param {number} at
 * @returns {string}
 */
export const clockOf = (at) => {
  const date = new Date(at);
  return pad(date.getHours()) + ":" + pad(date.getMinutes());
};

/**
 * A message's first line, trimmed.
 * @param {string} text
 * @returns {string}
 */
export const firstLine = (text) => (text.split("\n")[0] ?? "").trim();

/**
 * A row's digits, for telling two spellings of a number apart.
 * @param {string} number
 * @returns {string}
 */
const digitsOf = (number) => number.replace(/[^0-9]/g, "");

/**
 * The key a number's rows are grouped by.
 * @param {string} number
 * @returns {string}
 */
const numberKey = (number) => digitsOf(number) || number.trim();

/**
 * Who a row names: its name when it has one, else the number.
 * @param {{ number: string, name?: string }} row
 * @returns {string}
 */
const personOf = (row) => (typeof row.name === "string" && row.name.trim().length > 0 ? row.name.trim() : row.number);

/** @param {string} number @param {number} at @returns {string} */
export const callKey = (number, at) => "call:" + number + ":" + String(at);

/** @param {string} number @param {number} at @returns {string} */
export const conversationKey = (number, at) => "conversation:" + number + ":" + String(at);

/** @param {string} id @param {string} day @returns {string} */
export const taskKey = (id, day) => "task:" + id + ":" + day;

/** @param {string} id @param {string} day @returns {string} */
export const contributedKey = (id, day) => "contributed:" + id + ":" + day;

/**
 * The parts of a card's key: what made it, the row it names and the moment it carries.
 * @param {string} key
 * @returns {{ source: string, id: string, at: number }}
 */
export const keyParts = (key) => {
  const [source = "", ...rest] = key.split(":");
  const last = rest[rest.length - 1] ?? "";
  return { source, id: rest.slice(0, Math.max(0, rest.length - 1)).join(":"), at: Number(last) || 0 };
};

/**
 * The task id a task card's key names.
 * @param {string} key
 * @returns {string}
 */
export const taskIdOf = (key) => {
  const rest = key.startsWith("task:") ? key.slice(5) : key;
  const cut = rest.lastIndexOf(":");
  return cut < 0 ? rest : rest.slice(0, cut);
};

/**
 * The contributed row id a contributed card's key names.
 * @param {string} key
 * @returns {string}
 */
export const contributedIdOf = (key) => {
  const rest = key.startsWith("contributed:") ? key.slice(12) : key;
  const cut = rest.lastIndexOf(":");
  return cut < 0 ? rest : rest.slice(0, cut);
};

/**
 * The day a contributed task's due names, from an ISO date or date-time.
 * @param {string | null} due
 * @returns {string | null}
 */
export const contributedDay = (due) => {
  if (typeof due !== "string") return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(due);
  return match === null ? null : match[1] ?? null;
};

/**
 * A call's title: who called, and how many times.
 * @param {string} name
 * @param {number} count
 * @returns {string}
 */
const callTitle = (name, count) => {
  if (count === 2) return word("today.call.twice", name + " called twice", { name, count });
  if (count > 2) return word("today.call.times", name + " called " + String(count) + " times", { name, count });
  return word("today.call.one", name + " called", { name, count });
};

/**
 * The cards a call log makes: one per number whose latest call was missed, counting the missed
 * calls since the last call answered or placed.
 * @param {readonly CallRow[]} calls
 * @returns {TodayCard[]}
 */
export const callCards = (calls) => {
  /** @type {Map<string, CallRow[]>} */
  const groups = new Map();
  for (const call of calls) {
    const key = numberKey(call.number);
    const group = groups.get(key);
    if (group === undefined) groups.set(key, [call]);
    else group.push(call);
  }
  /** @type {TodayCard[]} */
  const cards = [];
  for (const group of groups.values()) {
    const sorted = [...group].sort((left, right) => left.at - right.at);
    const latest = sorted[sorted.length - 1];
    if (latest === undefined || !latest.missed) continue;
    let count = 0;
    for (let at = sorted.length - 1; at >= 0 && sorted[at]?.missed === true; at -= 1) count += 1;
    const name = personOf(sorted.find((entry) => entry.name.trim().length > 0) ?? latest);
    cards.push({
      id: callKey(latest.number, latest.at),
      source: "calls",
      label: word("today.label.phone", "Phone"),
      title: callTitle(name, count),
      text: "",
      at: latest.at,
      why: "",
      prepared: "",
      actions: [
        { id: "call", label: word("today.action.callBack", "Call back"), main: true, risk: "confirm", input: false },
        { id: "message", label: word("today.action.message", "Message"), main: false, risk: "safe", input: false },
      ],
      open: { app: "phone", route: "" },
    });
  }
  return cards;
};

/**
 * The last message of each conversation, by the number they share.
 * @param {readonly MessageRow[]} messages
 * @returns {Map<string, MessageRow>}
 */
const lastMessages = (messages) => {
  /** @type {Map<string, MessageRow>} */
  const last = new Map();
  for (const message of messages) {
    const key = numberKey(message.number);
    const kept = last.get(key);
    if (kept === undefined || message.at > kept.at) last.set(key, message);
  }
  return last;
};

/**
 * Why a conversation is on top: it has waited more than eight hours.
 * @param {number} at
 * @param {number} now
 * @returns {string}
 */
const waitingWhy = (at, now) => {
  if (!(now - at > 8 * 60 * 60 * 1000)) return "";
  if (dayOf(at) === dayOf(now)) return word("today.why.waiting", "Waiting since " + clockOf(at), { time: clockOf(at) });
  return word("today.why.yesterday", "Waiting since yesterday");
};

/**
 * The cards conversations make: one whose unread count is above zero and whose last message is
 * theirs.
 * @param {readonly ConversationRow[]} conversations
 * @param {readonly MessageRow[]} messages
 * @param {number} now
 * @returns {TodayCard[]}
 */
export const conversationCards = (conversations, messages, now) => {
  const last = lastMessages(messages);
  /** @type {TodayCard[]} */
  const cards = [];
  for (const conversation of conversations) {
    if (!(conversation.unread > 0)) continue;
    const newest = last.get(numberKey(conversation.number));
    const text = newest === undefined ? conversation.last : newest.text;
    const at = newest === undefined ? conversation.at : newest.at;
    const mine = newest === undefined ? false : newest.mine;
    if (mine) continue;
    cards.push({
      id: conversationKey(conversation.number, at),
      source: "messages",
      label: word("today.label.messages", "Messages"),
      title: personOf(conversation),
      text: firstLine(text),
      at,
      why: waitingWhy(at, now),
      prepared: "",
      actions: [
        { id: "reply", label: word("today.action.reply", "Reply"), main: true, risk: "confirm", input: true },
        { id: "read", label: word("today.action.read", "Read"), main: false, risk: "safe", input: false },
      ],
      open: { app: "messages", route: "/c/" + encodeURIComponent(conversation.number) },
    });
  }
  return cards;
};

/**
 * Whether a task belongs on Today: asked for today, due today, or overdue and open.
 * @param {TaskRow} task
 * @param {string} today
 * @returns {boolean}
 */
const onToday = (task, today) => task.today || task.due === today || (task.due !== null && task.due < today && !task.done);

/**
 * The cards tasks make: open tasks due or planned for today, and open overdue ones.
 * @param {readonly TaskRow[]} tasks
 * @param {number} now
 * @returns {TodayCard[]}
 */
export const taskCards = (tasks, now) => {
  const today = dayOf(now);
  const items = tasks.filter((task) => !task.done && onToday(task, today));
  items.sort((left, right) => {
    if (left.time === null && right.time !== null) return -1;
    if (left.time !== null && right.time === null) return 1;
    if (left.time !== null && right.time !== null && left.time !== right.time) return left.time < right.time ? -1 : 1;
    return left.created - right.created;
  });
  return items.map((task) => {
    const day = task.due ?? today;
    const overdue = task.due !== null && task.due < today;
    return {
      id: taskKey(task.id, day),
      source: "tasks",
      label: word("today.label.tasks", "Tasks"),
      title: task.title,
      text: overdue ? word("today.text.overdue", "Overdue since " + day, { date: day }) : word("today.text.dueToday", "Due today"),
      at: task.time === null ? startOfDay(momentOf(day, "00:00") || now) : momentOf(day, task.time),
      why: "",
      prepared: "",
      actions: [{ id: "done", label: word("today.action.markDone", "Mark as done"), main: true, risk: "safe", input: false }],
      open: { app: "tasks", route: "" },
    };
  });
};

/**
 * The cards apps' contributed tasks make: open ones due today or overdue.
 * @param {readonly ContributedRow[]} rows
 * @param {number} now
 * @param {(app: string) => string} nameOf
 * @returns {TodayCard[]}
 */
export const contributedCards = (rows, now, nameOf) => {
  const today = dayOf(now);
  /** @type {TodayCard[]} */
  const cards = [];
  for (const row of rows) {
    if (row.done) continue;
    const day = contributedDay(row.due);
    if (day === null || day > today) continue;
    const at = day === today && row.due !== null && row.due.length > 10 ? Date.parse(row.due) : startOfDay(momentOf(day, "00:00") || now);
    cards.push({
      id: contributedKey(row.id, day),
      source: "contributed",
      label: nameOf(row.app),
      title: row.title,
      text: day < today ? word("today.text.overdue", "Overdue since " + day, { date: day }) : word("today.text.dueToday", "Due today"),
      at: Number.isFinite(at) ? at : now,
      why: "",
      prepared: row.note ?? "",
      actions: [{ id: "done", label: word("today.action.markDone", "Mark as done"), main: true, risk: "safe", input: false }],
      open: { app: row.app, route: row.route ?? "" },
    });
  }
  return cards.sort((left, right) => left.at - right.at);
};

/**
 * Every ready card, ordered: the newest messages and calls first, then tasks by their time.
 * @param {{ calls?: readonly CallRow[], conversations?: readonly ConversationRow[], messages?: readonly MessageRow[], tasks?: readonly TaskRow[], contributed?: readonly ContributedRow[], appName?: (app: string) => string, rows?: readonly CardRow[], now: number }} input
 * @returns {TodayCard[]}
 */
export const buildCards = (input) => {
  const hidden = new Set((input.rows ?? []).map((row) => row.key));
  const first = [...conversationCards(input.conversations ?? [], input.messages ?? [], input.now), ...callCards(input.calls ?? [])]
    .filter((card) => !hidden.has(card.id))
    .sort((left, right) => right.at - left.at);
  const nameOf = input.appName ?? ((app) => app);
  const last = [...taskCards(input.tasks ?? [], input.now), ...contributedCards(input.contributed ?? [], input.now, nameOf)]
    .filter((card) => !hidden.has(card.id))
    .sort((left, right) => left.at - right.at);
  return [...first, ...last];
};

/**
 * Today's finished and dismissed rows, newest first.
 * @param {readonly CardRow[]} rows
 * @param {number} now
 * @returns {TodayDone[]}
 */
export const todayFinished = (rows, now) => {
  const start = startOfDay(now);
  return rows
    .filter((row) => row.at >= start)
    .sort((left, right) => right.at - left.at)
    .map((row) => ({ key: row.key, label: row.label, title: row.title, at: row.at, undo: row.undo.length > 0 }));
};

/**
 * The rows older than seven days, which Today drops when it loads.
 * @param {readonly CardRow[]} rows
 * @param {number} now
 * @returns {CardRow[]}
 */
export const prunable = (rows, now) => rows.filter((row) => now - row.at > SEVEN_DAYS);

/**
 * What a finished card says it did.
 * @param {TodayCard} card
 * @param {string} actionId
 * @param {string} [name]
 * @returns {string}
 */
export const finishedTitle = (card, actionId, name = "") => {
  if (card.source === "calls") return word("today.done.calledBack", "Called " + name + " back", { name });
  if (card.source === "messages")
    return actionId === "read"
      ? word("today.done.read", "Read " + name, { name })
      : word("today.done.replied", "Replied to " + name, { name });
  return card.title;
};

/**
 * The action that reverses a finished card, or "" when there is none.
 * @param {TodayCard} card
 * @returns {string}
 */
export const finishedUndo = (card) => (card.source === "tasks" ? "tasks.toggle" : "");

/**
 * The Ready line the lock and the home show: how many things wait, and of what kinds. It has no
 * action of its own: on the home a tap on the line opens Today.
 * @param {readonly TodayCard[]} cards
 * @returns {{ label: string, text: string, action: null } | null}
 */
export const readyLine = (cards) => {
  if (cards.length === 0) return null;
  const count = cards.length;
  const counted = t("today.live.count", { count });
  const things = counted === "today.live.count" ? (count === 1 ? "1 thing" : String(count) + " things") : counted;
  /** @type {string[]} */
  const kinds = [];
  if (cards.some((card) => card.source === "messages")) kinds.push(word("today.live.kind.messages", "messages"));
  if (cards.some((card) => card.source === "calls")) kinds.push(word("today.live.kind.calls", "a call"));
  if (cards.some((card) => card.source === "tasks" || card.source === "contributed")) kinds.push(word("today.live.kind.tasks", "a task"));
  return {
    label: word("today.live.label", "Ready"),
    text: things + " \u00b7 " + kinds.join(", "),
    action: null,
  };
};
