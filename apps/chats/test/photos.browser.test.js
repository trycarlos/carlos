import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import sync from "../src/controllers/sync.js";
import { aChat, aMessage, fakeEngine } from "./fake-engine.js";

const pause = (ms = 0) => new Promise((next) => setTimeout(next, ms));

describe("a chat's photos", () => {
  it("asks for the ones on screen only, and the others as they come into view", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      const style = document.createElement("style");
      style.textContent = "lc-message-list [part~=lc-message-list-viewport] { height: 600px; overflow-y: auto; } .chats-photo { width: 260px; }";
      document.head.append(style);
      await page.shows("Beach trip");
      const { engine, state } = fakeEngine();
      const asked = /** @type {string[]} */ ([]);
      const dot = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='200' height='300'/>");
      engine.preview = async (id) => {
        asked.push(id);
        return dot;
      };
      state.chats = [aChat({ id: "ana", name: "Album" })];
      state.messages = Array.from({ length: 30 }, (_, i) => aMessage("ana", i + 1, { kind: "image", text: "" }));
      state.start();
      await sync.connect(engine);
      await page.shows("Album");
      document.querySelector("lc-conversation-row button")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      for (let i = 0; i < 100 && document.querySelectorAll(".chats-photo img").length === 0; i += 1) await pause(20);
      await pause(500);
      const first = asked.length;
      assert.ok(first > 0 && first < 30, `${first} asked at once`);
      assert.ok(asked.includes("ana-30"), "the newest is on screen");
      const list = document.querySelector("lc-message-list");
      const scroller = list?.querySelector("[part~=lc-message-list-viewport]");
      assert.ok(scroller);
      scroller.scrollTop = 0;
      await pause(500);
      assert.ok(asked.includes("ana-1"), `the first is asked once it is on screen: ${asked.join(" ")}`);
      assert.equal(new Set(asked).size, asked.length, "none is asked twice");
    } finally {
      await page.stop();
    }
  });
});
