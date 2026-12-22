import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import lock from "../src/controllers/lock.js";
import nativePlayer from "../src/controllers/native-player.js";
import power from "../src/controllers/power.js";
import system from "../src/controllers/system.js";
import windows from "../src/controllers/windows.js";
import { backend } from "../src/lib/backend/index.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;
/** @type {Record<string, unknown>} */
let originalCall = {};
/** @type {Array<{ command: string, ms: number | undefined }>} */
const commands = [];

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 5000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/** @param {Record<string, unknown>} value */
const emitPlayer = async (value) => {
  const emit = /** @type {(name: string, value: unknown) => Promise<void>} */ (/** @type {unknown} */ (backend().emit));
  await emit("nativePlayer", { state: "playing", position: 0, duration: 0, title: "", message: "", ...value });
};

/** @param {Record<string, unknown>} [value] */
const openPlayer = async (value = {}) => {
  await emitPlayer(value);
  await until(() => nativePlayer.opened.value);
};

describe("the native player's controller, on the demo backend", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    system.width.value = 390;
    lock.unlock();
    await until(() => !lock.locked.value);
    const handle = /** @type {{ call: Record<string, unknown> }} */ (/** @type {unknown} */ (backend()));
    originalCall = handle.call;
    handle.call = new Proxy(originalCall, {
      get(target, property) {
        if (property === "nativePlayerControl") {
          return async (/** @type {string} */ command, /** @type {number | undefined} */ ms) => {
            commands.push({ command, ms });
            const current = nativePlayer.state.peek();
            if (command === "close") await emitPlayer({ state: "closed", position: 0, duration: 0, title: "", message: "" });
            else if (command === "play") await emitPlayer({ ...current, state: "playing" });
            else if (command === "pause") await emitPlayer({ ...current, state: "paused" });
            else if (command === "seek" && ms !== undefined) await emitPlayer({ ...current, position: ms });
          };
        }
        return target[/** @type {string} */ (property)];
      },
    });
  });

  after(async () => {
    await nativePlayer.close();
    const handle = /** @type {{ call: Record<string, unknown> }} */ (/** @type {unknown} */ (backend()));
    handle.call = originalCall;
    power.hold(false, "call");
    power.screenOn.value = true;
    lock.unlock();
    await page?.stop();
    page = null;
  });

  it("takes its state from events, holds the screen while open, and releases only its own hold", async () => {
    assert.equal(power._holds.has("native-player"), false);
    await openPlayer({ state: "opening", title: "Clip" });
    assert.equal(nativePlayer.state.value.state, "opening");
    assert.equal(nativePlayer.opened.value, true);
    assert.equal(power._holds.has("native-player"), true, "the open player keeps the screen on");

    power.hold(true, "call");
    await emitPlayer({ state: "playing", position: 30000, duration: 120000, title: "Clip" });
    await until(() => nativePlayer.state.value.state === "playing");
    assert.equal(nativePlayer.state.value.position, 30000);
    assert.equal(power._holds.has("native-player"), true);

    await nativePlayer.close();
    await until(() => !nativePlayer.opened.value);
    assert.equal(nativePlayer.state.value.state, "closed");
    assert.equal(power._holds.has("native-player"), false);
    assert.equal(power._holds.has("call"), true, "the call still holds the screen");
    power.hold(false, "call");
    assert.equal(power._held, false);
  });

  it("closes when Back is pressed before anything else", async () => {
    windows.open("settings");
    await until(() => windows.front.value === "settings");
    await openPlayer({ state: "playing", title: "Clip" });
    windows.back();
    await until(() => !nativePlayer.opened.value);
    assert.equal(windows.front.value, "settings", "Back closed the player before the app");
    windows.close("settings");
  });

  it("pauses when the screen goes off", async () => {
    await openPlayer({ state: "playing", title: "Clip", duration: 120000 });
    const before = commands.length;
    power.screenOn.value = false;
    await until(() => nativePlayer.state.value.state === "paused");
    assert.ok(commands.slice(before).some((entry) => entry.command === "pause"));
    power.screenOn.value = true;
    await nativePlayer.close();
    await until(() => !nativePlayer.opened.value);
  });

  it("seeks within the media", async () => {
    await openPlayer({ state: "playing", title: "Clip", duration: 120000 });
    await nativePlayer.seek(60000);
    assert.equal(nativePlayer.state.value.position, 60000);
    await nativePlayer.seek(999999);
    await until(() => nativePlayer.state.value.position === 120000);
    await nativePlayer.close();
    await until(() => !nativePlayer.opened.value);
  });
});
