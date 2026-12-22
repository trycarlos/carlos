/**
 * @file Today: the work the phone's own data makes ready, one card per missed call, conversation
 * waiting and task due, each finished in a tap or two. The cards, their order, keys and words are
 * `lib/today.js`; this keeps the rows, the questions a risky action asks, and the finished rows a
 * reload keeps. It also puts the Ready line on the lock and the home.
 */
import { Controller } from "@lightstart/light/controller/class";
import { liveRows } from "@lightstart/light/model/binder";
import { computed, effect, signal } from "@lightstart/light/signals";
import { act } from "../lib/actions.js";
import { buildCards, contributedIdOf, finishedTitle, finishedUndo, keyParts, prunable, readyLine, taskIdOf, todayFinished } from "../lib/today.js";
import apps from "./apps.js";
import clock from "./clock.js";
import hostApi from "./host-api.js";
import call from "../models/call.js";
import card from "../models/card.js";
import conversation from "../models/conversation.js";
import message from "../models/message.js";
import task from "../models/task.js";
import contributed from "../models/contributed.js";

/** @typedef {{ id: string, source: "calls" | "messages" | "tasks" | "contributed", label: string, title: string, text: string, at: number, why: string, prepared: string, actions: { id: string, label: string, main: boolean, risk: "safe" | "confirm", input: boolean }[], open: { app: string, route: string } }} TodayCard */
/** @typedef {{ key: string, label: string, title: string, at: number, undo: boolean }} TodayDone */
/** @typedef {{ card: string, action: string, input: string }} Asking */

/** @param {string} number @returns {string} */
const digits = (number) => number.replace(/[^0-9]/g, "");

class Today extends Controller {
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../../../backend/contract.ts").CallLogEntry>} */
  callRows = /** @type {import("@lightstart/light/model/binder").LiveRows<import("../../../backend/contract.ts").CallLogEntry>} */ (/** @type {unknown} */ (liveRows(this, call, () => ({}))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/conversation.js").ConversationRow>} */
  conversationRows = /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/conversation.js").ConversationRow>} */ (/** @type {unknown} */ (liveRows(this, conversation, () => ({}))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/message.js").MessageRow>} */
  messageRows = /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/message.js").MessageRow>} */ (/** @type {unknown} */ (liveRows(this, message, () => ({}))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../../../backend/contract.ts").Task>} */
  taskRows = /** @type {import("@lightstart/light/model/binder").LiveRows<import("../../../backend/contract.ts").Task>} */ (/** @type {unknown} */ (liveRows(this, task, () => ({}))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/contributed.js").Contributed>} */
  contributedRows = /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/contributed.js").Contributed>} */ (/** @type {unknown} */ (liveRows(this, contributed, () => ({}))));
  /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/card.js").CardRow>} */
  cardRows = /** @type {import("@lightstart/light/model/binder").LiveRows<import("../models/card.js").CardRow>} */ (/** @type {unknown} */ (liveRows(this, card, () => ({}))));

  /** The ready cards, ordered messages and calls newest first, then tasks by time. @type {import("@lightstart/light/signals").Computed<TodayCard[]>} */
  cards = computed(() => buildCards({
    calls: this.callRows.value,
    conversations: this.conversationRows.value,
    messages: this.messageRows.value,
    tasks: this.taskRows.value,
    contributed: this.contributedRows.value,
    appName: (id) => apps.byId(id)?.name ?? id,
    rows: this.cardRows.value,
    now: clock.now.value.getTime(),
  }));
  /** Today's finished and dismissed rows, newest first. @type {import("@lightstart/light/signals").Computed<TodayDone[]>} */
  finished = computed(() => todayFinished(this.cardRows.value, clock.now.value.getTime()));
  count = computed(() => this.cards.value.length);
  /** The confirm being asked in a card, or null. @type {import("@lightstart/light/signals").Signal<Asking | null>} */
  asking = signal(/** @type {Asking | null} */ (null));

  constructor() {
    super("today");
  }

  connected() {
    void this._prune();
    const live = effect(() => {
      hostApi.setShellLive("today", readyLine(this.cards.value));
    });
    this.$own(() => live.dispose());
    return null;
  }

  /** Open Today itself. */
  open() {
    void apps.launch("today");
  }

  /**
   * Runs a card's action: a safe one now, a confirm one once the person says yes.
   * @param {string} cardId
   * @param {string} actionId
   * @param {string} [input]
   */
  act(cardId, actionId, input = "") {
    const found = this.cards.value.find((entry) => entry.id === cardId);
    if (found === undefined) return;
    const action = found.actions.find((entry) => entry.id === actionId);
    if (action === undefined) return;
    if (action.risk === "confirm") {
      this.asking.value = { card: cardId, action: actionId, input };
      return;
    }
    void this._run(found, action, input);
  }

  /** Runs what `asking` holds, then clears it. */
  confirm() {
    const asking = this.asking.value;
    if (asking === null) return;
    this.asking.value = null;
    const found = this.cards.value.find((entry) => entry.id === asking.card);
    if (found === undefined) return;
    const action = found.actions.find((entry) => entry.id === asking.action);
    if (action === undefined) return;
    void this._run(found, action, asking.input);
  }

  /** Clears the question without doing anything. */
  cancel() {
    this.asking.value = null;
  }

  /**
   * Reverses a finished row that has an undo, and removes the row.
   * @param {string} key
   */
  async undo(key) {
    const row = this.cardRows.value.find((entry) => entry.key === key);
    if (row === undefined || row.undo.length === 0) return;
    try {
      if (row.undo === "tasks.toggle") await act("tasks.toggle", { id: taskIdOf(key) });
      await card.remove(row.key);
    } catch {}
  }

  /**
   * Hides a card without acting on it, and keeps that choice across a reload.
   * @param {string} cardId
   */
  async dismiss(cardId) {
    const found = this.cards.value.find((entry) => entry.id === cardId);
    if (found === undefined) return;
    await this._remember(found, "dismissed", found.title, "");
  }

  /**
   * Opens the card's own app at its place.
   * @param {string} cardId
   */
  openCard(cardId) {
    const found = this.cards.value.find((entry) => entry.id === cardId);
    if (found === undefined) return;
    const { app, route } = found.open;
    if (route.length > 0 && apps.open(app, route)) return;
    void apps.launch(app);
  }

  /**
   * @param {TodayCard} found
   * @param {{ id: string }} action
   * @param {string} input
   * @returns {Promise<void>}
   */
  async _run(found, action, input) {
    if (found.source === "calls") {
      if (action.id === "message") {
        this._openMessages(found);
        return;
      }
      if (action.id !== "call") return;
      const number = keyParts(found.id).id;
      try {
        await act("calls.place", { handle: number });
        await this._remember(found, "done", finishedTitle(found, action.id, this._nameOf(found)), finishedUndo(found));
      } catch {}
      return;
    }
    if (found.source === "messages") {
      const number = keyParts(found.id).id;
      if (action.id === "reply") {
        try {
          const answer = await act("messages.send", { number, text: input });
          if (answer.ok === true) await this._remember(found, "done", finishedTitle(found, action.id, this._nameOf(found)), finishedUndo(found));
        } catch {}
        return;
      }
      if (action.id === "read") {
        try {
          await act("messages.read", { number });
          await this._remember(found, "done", finishedTitle(found, action.id, this._nameOf(found)), finishedUndo(found));
        } catch {}
      }
      return;
    }
    if (found.source === "tasks" && action.id === "done") {
      try {
        await act("tasks.toggle", { id: taskIdOf(found.id) });
        await this._remember(found, "done", finishedTitle(found, action.id), finishedUndo(found));
      } catch {}
    }
    if (found.source === "contributed" && action.id === "done") {
      try {
        await contributed.edit(contributedIdOf(found.id), { done: true });
        await this._remember(found, "done", finishedTitle(found, action.id), finishedUndo(found));
      } catch {}
    }
  }

  /** @param {TodayCard} found */
  _openMessages(found) {
    const route = found.open.route;
    if (route.length > 0 && apps.open("messages", route)) return;
    void apps.launch("messages");
  }

  /**
   * @param {TodayCard} found
   * @returns {string}
   */
  _nameOf(found) {
    const number = keyParts(found.id).id;
    if (found.source === "calls") {
      const row = this.callRows.value.find((entry) => digits(entry.number) === digits(number));
      return row !== undefined && row.name.trim().length > 0 ? row.name.trim() : number;
    }
    if (found.source === "messages") {
      const row = this.conversationRows.value.find((entry) => digits(entry.number) === digits(number));
      return row !== undefined && row.name.trim().length > 0 ? row.name.trim() : number;
    }
    return "";
  }

  /**
   * @param {TodayCard} found
   * @param {"done" | "dismissed"} state
   * @param {string} title
   * @param {string} undo
   * @returns {Promise<void>}
   */
  async _remember(found, state, title, undo) {
    const key = found.id;
    const row = { key, state, label: found.label, title, at: Date.now(), undo };
    try {
      if (await card.exists({ id: key })) await card.edit(key, row);
      else await card.add({ id: key, ...row });
    } catch {}
  }

  /** Drops the card rows older than seven days, when Today loads. */
  async _prune() {
    try {
      for (const row of prunable(await card.getAll({}), Date.now())) await card.remove(row.key);
    } catch {}
  }
}

const today = new Today();

export default today;
