import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import games from "../src/controllers/games.js";
import host from "../src/controllers/host-api.js";
import lock from "../src/controllers/lock.js";
import start from "../src/controllers/start.js";
import store from "../src/controllers/store.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

const opened = () => {
  if (page === null) throw new Error("the page is not open");
  return page;
};

/**
 * @param {() => boolean} done
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (done, timeout = 6000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @returns {import("../src/lib/frame.js").FrameElement} */
const fakeFrame = () => /** @type {import("../src/lib/frame.js").FrameElement} */ (/** @type {unknown} */ ({}));

describe("Games in its own window, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.width.value = 390;
    lock.unlock();
    await opened().settle();
  });

  after(async () => {
    await page?.stop();
  });

  it("is listed as an app and opens its own window, brought forward on the next open", async () => {
    assert.equal(apps.list.value.some((entry) => entry.app === "games" && entry.name === "Games"), true);
    assert.equal(windows.open("games"), true);
    await opened().settle();
    assert.equal(windows.focused.value, "games");
    assert.equal(windows.list.value.find((win) => win.id === "games")?.title, "Games");
    await opened().find('.fwin[data-app="games"] carlos-app-games');
    windows.minimize("games");
    start.launch("games");
    await opened().settle();
    assert.equal(windows.focused.value, "games");
  });

  it("lists Solitaire in Play", async () => {
    windows.open("games");
    games.setPlace("play");
    await opened().settle();
    await until(() => apps.installed.value.some((entry) => entry.id === "solitaire"));
    await until(() => games.playGames.value.some((entry) => entry.id === "solitaire"));
    await opened().find('.fwin[data-app="games"] .games-tile[data-game-id="solitaire"]', { timeout: 5000 });
  });

  it("keeps at most one preview frame in Discover", async () => {
    windows.open("games");
    games.setPlace("discover");
    await until(() => store.catalogue.value !== null);
    await opened().settle();
    await until(() => document.querySelector('.fwin[data-app="games"] .games-card[data-game-id="solitaire"]') !== null);
    games.setPreview("solitaire");
    await opened().settle();
    await until(() => document.querySelectorAll('.fwin[data-app="games"] .games-preview-view').length === 1);
    assert.ok(games.preview.value === "solitaire" || games.preview.value === "minesweeper", "the card in view plays");
    games.setPlace("play");
    await opened().settle();
    await until(() => document.querySelectorAll('.fwin[data-app="games"] .games-preview-view').length === 0);
  });

  it("refuses a preview session's games.save and tile.set, and answers app.info with preview", async () => {
    const record = /** @type {import("../../contract.ts").Installed} */ (/** @type {unknown} */ ({
      id: "preview-demo",
      kind: "light",
      name: "Preview Demo",
      description: "",
      icon: { name: "", url: "", file: "", text: "P", ink: false },
      color: "#4d5b70",
      categories: ["Play"],
      layouts: ["phone", "desktop"],
      entry: "https://example.com/preview-demo/",
      window: null,
      adapter: null,
      uses: ["games:saves", "tile"],
      version: "1.0.0",
      api: 3,
      lock: null,
      home: null,
      source: "catalogue",
      tested: [],
      granted: ["games:saves", "tile"],
      refused: [],
      start: false,
      notifications: false,
      addedAt: 0,
      updatedAt: 0,
    }));
    /** @type {Array<Record<string, unknown>>} */
    const sent = [];
    const session = host.open(record, fakeFrame(), "https://example.com/", (message) => sent.push(/** @type {Record<string, unknown>} */ (message)), false, true);
    /** @param {string} id @param {string} name @param {unknown[]} args */
    const ask = (id, name, args) => host.accept(record.id, session.token + JSON.stringify({ kind: "request", id, name, payload: args }));
    /** @param {string} id */
    const answer = (id) => sent.find((message) => message.id === id && message.kind === "response");
    try {
      ask("r1", "app.info", []);
      await until(() => answer("r1") !== undefined);
      assert.equal(/** @type {Record<string, unknown>} */ (answer("r1")?.value).preview, true);

      ask("r2", "games.save", [{ won: 1 }]);
      await until(() => answer("r2") !== undefined);
      assert.equal(answer("r2")?.ok, false);
      assert.equal(/** @type {Record<string, unknown>} */ (answer("r2")?.error).message, "not in a preview");

      ask("r3", "tile.set", [{ text: "Won" }]);
      await until(() => answer("r3") !== undefined);
      assert.equal(answer("r3")?.ok, false);
      assert.equal(/** @type {Record<string, unknown>} */ (answer("r3")?.error).message, "not in a preview");
    } finally {
      host.forget(record.id);
    }
  });
});
