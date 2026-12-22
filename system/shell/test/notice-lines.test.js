import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lockNoticeLines, noticeLines } from "../src/lib/notice-lines.js";

/** @param {Partial<import("../src/controllers/notifications.js").Notice>} patch */
const notice = (patch) => ({ id: "n", app: "chats", appName: "Chats", title: "Ana", text: "hello", onOpen: null, actions: [], record: null, answer: false, ...patch });

describe("the notifications that wait, as lines of the home", () => {
  it("has one line for each app, with the newest and how many more", () => {
    const lines = noticeLines([notice({}), notice({ app: "notes", appName: "Notes", title: "", text: "Buy bread" }), notice({ title: "Bia" })], () => true);
    assert.deepEqual(lines, [
      { app: "chats", appName: "Chats", label: "Chats", text: "Ana: hello · +1", notice: true },
      { app: "notes", appName: "Notes", label: "Notes", text: "Buy bread", notice: true },
    ]);
  });

  it("leaves out Messages, an answer to the person, and an app that cannot be opened", () => {
    assert.deepEqual(noticeLines([notice({ app: "messages" }), notice({ answer: true }), notice({ app: "gone" })], (app) => app !== "gone"), []);
  });

  it("stops at three apps", () => {
    assert.equal(noticeLines(["a", "b", "c", "d"].map((app) => notice({ app })), () => true).length, 3);
  });
});

describe("the notifications that wait, as lines of the lock", () => {
  const waiting = [notice({}), notice({ title: "Bia" }), notice({ app: "notes", appName: "Notes", title: "", text: "Buy bread" })];

  it("names who the newest is from when the person lets it, never what it says", () => {
    assert.deepEqual(lockNoticeLines(waiting, () => true, true).map((line) => line.label + " " + line.text), ["Chats Ana · 2 new", "Notes 1 new"]);
  });

  it("says only how many otherwise", () => {
    assert.deepEqual(lockNoticeLines(waiting, () => true, false).map((line) => line.text), ["2 new", "1 new"]);
    assert.equal(lockNoticeLines(waiting, () => true, true).some((line) => "notice" in line), false);
  });
});
