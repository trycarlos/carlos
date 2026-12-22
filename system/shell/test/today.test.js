import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SEVEN_DAYS,
  buildCards,
  callCards,
  callKey,
  contributedCards,
  contributedIdOf,
  contributedKey,
  conversationCards,
  conversationKey,
  dayOf,
  firstLine,
  keyParts,
  prunable,
  readyLine,
  taskCards,
  taskIdOf,
  taskKey,
  todayFinished,
} from "../src/lib/today.js";

const now = new Date(2026, 11, 13, 12, 0).getTime();
/** @param {number} count @returns {number} */
const hours = (count) => count * 60 * 60 * 1000;

/**
 * @param {Partial<import("../src/lib/today.js").CallRow>} patch
 * @returns {import("../src/lib/today.js").CallRow}
 */
const call = (patch) => ({ number: "+55 11 90000-0001", name: "", missed: true, direction: "in", at: now - hours(3), ...patch });

/**
 * @param {Partial<import("../src/lib/today.js").ConversationRow>} patch
 * @returns {import("../src/lib/today.js").ConversationRow}
 */
const conversation = (patch) => ({ number: "+55 11 90000-0001", name: "", unread: 1, last: "", at: now - hours(1), ...patch });

/**
 * @param {Partial<import("../src/lib/today.js").MessageRow>} patch
 * @returns {import("../src/lib/today.js").MessageRow}
 */
const message = (patch) => ({ number: "+55 11 90000-0001", text: "", at: now - hours(1), mine: false, ...patch });

/**
 * @param {Partial<import("../src/lib/today.js").TaskRow>} patch
 * @returns {import("../src/lib/today.js").TaskRow}
 */
const task = (patch) => ({ id: "t1", title: "Task", due: null, time: null, today: false, done: false, created: 0, ...patch });

/**
 * @param {Partial<import("../src/lib/today.js").ContributedRow>} patch
 * @returns {import("../src/lib/today.js").ContributedRow}
 */
const contributed = (patch) => ({ id: "c1", app: "posts", ref: "p1", title: "Post", due: dayOf(now), note: null, route: null, done: false, created: 0, ...patch });

describe("today's cards", () => {
  it("makes one card for a number's missed calls, and none once a later call came", () => {
    const calls = [
      call({ name: "Bruno", at: now - hours(4) }),
      call({ name: "Bruno", at: now - hours(3) }),
      call({ number: "+55 11 90000-0002", name: "Ana", at: now - hours(6) }),
      call({ number: "+55 11 90000-0002", name: "Ana", missed: false, direction: "out", at: now - hours(5) }),
    ];
    const cards = callCards(calls);
    assert.equal(cards.length, 1);
    assert.equal(cards[0]?.title, "Bruno called twice");
    assert.equal(cards[0]?.id, callKey("+55 11 90000-0001", now - hours(3)));
    assert.equal(cards[0]?.label, "Phone");
    assert.equal(cards[0]?.at, now - hours(3));
    assert.deepEqual(cards[0]?.actions.map((action) => action.id), ["call", "message"]);
    assert.equal(cards[0]?.actions[0]?.risk, "confirm");
    assert.equal(cards[0]?.actions[1]?.risk, "safe");
  });

  it("counts the missed calls since the last one answered or placed", () => {
    const calls = [
      call({ at: now - hours(6) }),
      call({ missed: false, direction: "out", at: now - hours(5) }),
      call({ at: now - hours(1) }),
    ];
    const cards = callCards(calls);
    assert.equal(cards.length, 1);
    assert.equal(cards[0]?.title, "+55 11 90000-0001 called");
  });

  it("shows a conversation whose last message is theirs, and hides one whose last is mine", () => {
    const conversations = [
      conversation({ number: "+1", name: "Ana", unread: 2, at: now - hours(9) }),
      conversation({ number: "+2", name: "Bruno", unread: 1, at: now - hours(1) }),
    ];
    const messages = [
      message({ number: "+1", text: "Hello\nthere", at: now - hours(9), mine: false }),
      message({ number: "+2", text: "Mine", at: now - hours(1), mine: true }),
    ];
    const cards = conversationCards(conversations, messages, now);
    assert.equal(cards.length, 1);
    assert.equal(cards[0]?.title, "Ana");
    assert.equal(cards[0]?.text, "Hello");
    assert.equal(cards[0]?.at, now - hours(9));
    assert.equal(cards[0]?.id, conversationKey("+1", now - hours(9)));
    assert.equal(cards[0]?.open.route, "/c/%2B1");
    assert.deepEqual(cards[0]?.actions.map((action) => action.id), ["reply", "read"]);
    assert.equal(cards[0]?.actions[0]?.input, true);
  });

  it("gives a conversation waiting more than eight hours its why", () => {
    const sameDay = conversationCards([conversation({ number: "+1", unread: 1, at: now - hours(9) })], [message({ number: "+1", at: now - hours(9) })], now);
    assert.equal(sameDay[0]?.why, "Waiting since 03:00");
    const yesterday = conversationCards([conversation({ number: "+1", unread: 1, at: now - hours(20) })], [message({ number: "+1", at: now - hours(20) })], now);
    assert.equal(yesterday[0]?.why, "Waiting since yesterday");
    const fresh = conversationCards([conversation({ number: "+1", unread: 1, at: now - hours(1) })], [message({ number: "+1", at: now - hours(1) })], now);
    assert.equal(fresh[0]?.why, "");
  });

  it("makes cards for open tasks due today or overdue, and none for done or tomorrow", () => {
    const tasks = [
      task({ id: "a", title: "Due", due: dayOf(now), time: "09:00", created: 1 }),
      task({ id: "b", title: "Overdue", due: "2026-12-10", created: 2 }),
      task({ id: "c", title: "Done", due: dayOf(now), done: true, created: 3 }),
      task({ id: "d", title: "Tomorrow", due: "2026-12-14", created: 4 }),
    ];
    const cards = taskCards(tasks, now);
    assert.deepEqual(cards.map((card) => card.title), ["Overdue", "Due"]);
    assert.equal(cards[0]?.text, "Overdue since 2026-12-10");
    assert.equal(cards[1]?.text, "Due today");
    assert.equal(cards[0]?.id, taskKey("b", "2026-12-10"));
    assert.equal(cards[1]?.id, taskKey("a", dayOf(now)));
    assert.equal(cards[1]?.actions[0]?.risk, "safe");
  });

  it("makes cards for apps' contributed tasks due today or overdue, opened at their app", () => {
    const rows = [
      contributed({ id: "c1", title: "Post due", due: dayOf(now), route: "/posts/1", note: "Send it" }),
      contributed({ id: "c2", title: "Overdue", due: "2026-12-10", app: "deals" }),
      contributed({ id: "c3", title: "Done", done: true }),
      contributed({ id: "c4", title: "Tomorrow", due: "2026-12-14T15:30:00Z" }),
    ];
    const cards = contributedCards(rows, now, (app) => (app === "posts" ? "Posts" : "Deals"));
    assert.deepEqual(cards.map((card) => card.title), ["Overdue", "Post due"]);
    assert.equal(cards[0]?.label, "Deals");
    assert.equal(cards[1]?.label, "Posts");
    assert.equal(cards[1]?.id, contributedKey("c1", dayOf(now)));
    assert.equal(cards[1]?.open.app, "posts");
    assert.equal(cards[1]?.open.route, "/posts/1");
    assert.equal(cards[1]?.prepared, "Send it");
    assert.equal(contributedIdOf(cards[1]?.id ?? ""), "c1");
  });

  it("orders messages and calls newest first, then tasks by time", () => {
    const cards = buildCards({
      calls: [call({ number: "+1", name: "Call", at: now - hours(3) })],
      conversations: [conversation({ number: "+2", name: "Message", at: now - hours(1) })],
      messages: [message({ number: "+2", at: now - hours(1) })],
      tasks: [task({ id: "t1", title: "Task", due: dayOf(now), time: "09:00" })],
      now,
    });
    assert.deepEqual(cards.map((card) => card.source), ["messages", "calls", "tasks"]);
  });

  it("matches the keys its sources make", () => {
    assert.equal(callKey("+1", 5), "call:+1:5");
    assert.equal(conversationKey("+1", 5), "conversation:+1:5");
    assert.equal(taskKey("t1", "2026-12-13"), "task:t1:2026-12-13");
    assert.deepEqual(keyParts("task:t1:2026-12-13"), { source: "task", id: "t1", at: 0 });
    assert.deepEqual(keyParts("call:+1:5"), { source: "call", id: "+1", at: 5 });
    assert.equal(taskIdOf("task:t1:2026-12-13"), "t1");
  });

  it("keeps first lines and the day of a moment", () => {
    assert.equal(firstLine("  a line  \nsecond"), "a line");
    assert.equal(dayOf(now), "2026-12-13");
  });

  it("hides a card whose key a row has", () => {
    const cards = buildCards({
      calls: [call({ at: now - hours(3) })],
      rows: [{ key: callKey("+55 11 90000-0001", now - hours(3)), state: "done", label: "Phone", title: "Called back", at: now, undo: "" }],
      now,
    });
    assert.equal(cards.length, 0);
  });

  it("keeps a finished row for today and prunes rows older than seven days", () => {
    const rows = [
      { key: "a", state: "done", label: "Phone", title: "Called back", at: now - hours(1), undo: "" },
      { key: "b", state: "dismissed", label: "Tasks", title: "Task", at: now - hours(2), undo: "" },
      { key: "old", state: "done", label: "Phone", title: "Old", at: now - SEVEN_DAYS - 1, undo: "" },
      { key: "week", state: "done", label: "Phone", title: "Week", at: now - SEVEN_DAYS + hours(1), undo: "tasks.toggle" },
    ];
    assert.deepEqual(todayFinished(rows, now).map((row) => row.key), ["a", "b"]);
    assert.deepEqual(prunable(rows, now).map((row) => row.key), ["old"]);
  });

  it("writes the Ready line with a count and the kinds present", () => {
    const cards = buildCards({
      conversations: [conversation({ number: "+2", name: "Message", at: now - hours(1) })],
      messages: [message({ number: "+2", at: now - hours(1) })],
      calls: [call({ number: "+1", at: now - hours(3) })],
      tasks: [task({ id: "t1", title: "Task", due: dayOf(now) })],
      now,
    });
    assert.deepEqual(readyLine(cards), { label: "Ready", text: "3 things \u00b7 messages, a call, a task", action: null });
    assert.equal(readyLine([]), null);
  });
});
