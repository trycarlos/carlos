import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import { demoLocked, demoStores } from "./fixtures/demo-worker.js";
import manifest from "../.light/app.js";
import apps from "../src/controllers/apps.js";
import lock from "../src/controllers/lock.js";
import permissions from "../src/controllers/permissions.js";
import journal from "../src/controllers/journal.js";
import windows from "../src/controllers/windows.js";
import { act } from "../src/lib/actions.js";
import { windowId } from "../src/lib/installed.js";

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/**
 * @param {() => boolean} done
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (done, timeout = 3000) => {
  const end = Date.now() + timeout;
  while (!done()) {
    if (Date.now() >= end) throw new Error("the page did not get there in time");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

const base = {
  kind: /** @type {const} */ ("light"),
  description: "A Light app in a bundle.",
  icon: { name: "", url: "", file: "", text: "P", ink: false },
  color: "#4d5b70",
  categories: [],
  layouts: /** @type {("phone" | "desktop")[]} */ (["phone", "desktop"]),
  entry: "https://example.com/light-demo/",
  window: null,
  adapter: null,
  version: "1.0.0",
  lock: null,
  home: null,
  source: /** @type {const} */ ("catalogue"),
  tested: [],
};

/**
 * Install an app with the permissions it declares, then open its window in front.
 * @param {string} id
 * @param {string[]} uses
 * @returns {Promise<void>}
 */
const installAndOpen = async (id, uses) => {
  await act("apps.install", {
    app: /** @type {Record<string, unknown>} */ (/** @type {unknown} */ ({ ...base, id, name: id, uses })),
    choice: { granted: [], refused: [], start: false, notifications: false },
  });
  await until(() => apps.byId(id) !== null);
  windows.open(windowId(id), { name: id, width: 400, height: 800 });
  windows.focus(windowId(id));
};

describe("the permission broker", () => {
  before(async () => {
    page = await openPage(manifest, { args: { backend: "demo", setup: "skip", boot: "fast", tiles: "dark" }, stores: demoStores() });
    lock.unlock();
  });

  after(async () => {
    await page?.stop();
  });

  it("prompts for a declared asked permission and keeps While using the app", async () => {
    await installAndOpen("perm-allow", ["microphone"]);
    const answer = permissions.request({ app: "perm-allow", permission: "microphone" });
    await until(() => permissions.prompt.value !== null);
    assert.equal(permissions.prompt.value?.who, "perm-allow");
    assert.equal(permissions.prompt.value?.permission.id, "microphone");
    await permissions.answer("allow");
    assert.equal(await answer, true);
    await until(() => apps.byId("perm-allow")?.granted.includes("microphone") === true);
    assert.equal(await permissions.request({ app: "perm-allow", permission: "microphone" }), true);
    assert.equal(permissions.prompt.value, null);
  });

  it("does not keep Only this time, and forgets it when the window closes", async () => {
    await installAndOpen("perm-once", ["camera"]);
    const answer = permissions.request({ app: "perm-once", permission: "camera" });
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("once");
    assert.equal(await answer, true);
    assert.equal(apps.byId("perm-once")?.granted.includes("camera"), false);
    assert.equal(await permissions.request({ app: "perm-once", permission: "camera" }), true);
    assert.equal(permissions.prompt.value, null);

    windows.close(windowId("perm-once"));
    await new Promise((resolve) => setTimeout(resolve, 40));
    windows.open(windowId("perm-once"), { name: "perm-once", width: 400, height: 800 });
    windows.focus(windowId("perm-once"));
    const again = permissions.request({ app: "perm-once", permission: "camera" });
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("dismiss");
    assert.equal(await again, false);
  });

  it("keeps Don't allow and refuses quietly next time", async () => {
    await installAndOpen("perm-refuse", ["location"]);
    const answer = permissions.request({ app: "perm-refuse", permission: "location" });
    await until(() => permissions.prompt.value !== null);
    await permissions.answer("refuse");
    assert.equal(await answer, false);
    await until(() => apps.byId("perm-refuse")?.refused.includes("location") === true);
    assert.equal(await permissions.request({ app: "perm-refuse", permission: "location" }), false);
    assert.equal(permissions.prompt.value, null);
  });

  it("refuses an undeclared permission without a prompt", async () => {
    await installAndOpen("perm-undeclared", ["camera"]);
    assert.equal(await permissions.request({ app: "perm-undeclared", permission: "microphone" }), false);
    assert.equal(permissions.prompt.value, null);
  });

  it("queues prompts and shows them one after the other", async () => {
    await installAndOpen("perm-queue", ["microphone", "camera"]);
    const first = permissions.request({ app: "perm-queue", permission: "microphone" });
    const second = permissions.request({ app: "perm-queue", permission: "camera" });
    await until(() => permissions.prompt.value !== null);
    assert.equal(permissions.prompt.value?.permission.id, "microphone");
    await permissions.answer("allow");
    assert.equal(await first, true);
    await until(() => permissions.prompt.value?.permission.id === "camera");
    await permissions.answer("allow");
    assert.equal(await second, true);
  });

  it("dismisses an open prompt and refuses its queue when the lock comes up", async () => {
    await installAndOpen("perm-lock", ["camera"]);
    const answer = permissions.request({ app: "perm-lock", permission: "camera" });
    await until(() => permissions.prompt.value !== null);
    await demoLocked(true);
    await until(() => permissions.prompt.value === null);
    assert.equal(await answer, false);
    lock.unlock();
  });

  it("journals an allow only when the verdict changes, and always asks, refusals and Settings changes", async () => {
    await installAndOpen("perm-journal", ["microphone", "camera"]);
    /** @type {string[]} */
    const lines = [];
    const original = journal.write.bind(journal);
    journal.write = (/** @type {string} */ _level, /** @type {string} */ text) => {
      lines.push(text);
    };
    try {
      const ask = permissions.request({ app: "perm-journal", permission: "microphone" });
      await until(() => permissions.prompt.value !== null);
      await permissions.answer("allow");
      assert.equal(await ask, true);
      await until(() => apps.byId("perm-journal")?.granted.includes("microphone") === true);
      assert.equal(lines.filter((line) => line.includes("permission perm-journal microphone asked")).length, 1);

      assert.equal(await permissions.request({ app: "perm-journal", permission: "microphone" }), true);
      assert.equal(await permissions.request({ app: "perm-journal", permission: "microphone" }), true);
      assert.equal(
        lines.filter((line) => line.includes("permission perm-journal microphone allowed")).length,
        1,
        "a repeated allow is not journaled again",
      );

      const refused = permissions.request({ app: "perm-journal", permission: "camera" });
      await until(() => permissions.prompt.value !== null);
      await permissions.answer("refuse");
      assert.equal(await refused, false);
      await until(() => apps.byId("perm-journal")?.refused.includes("camera") === true);
      assert.equal(lines.filter((line) => line.includes("permission perm-journal camera asked")).length, 1);
      assert.equal(await permissions.request({ app: "perm-journal", permission: "camera" }), false);
      assert.equal(await permissions.request({ app: "perm-journal", permission: "camera" }), false);
      assert.equal(
        lines.filter((line) => line.includes("permission perm-journal camera refused")).length,
        2,
        "every refusal is journaled",
      );

      await permissions.set("app:perm-journal", "camera", "allow");
      await permissions.set("app:perm-journal", "camera", "allow");
      assert.equal(
        lines.filter((line) => line.includes("permission perm-journal camera allowed (changed in Settings)")).length,
        2,
        "every Settings change is journaled",
      );
    } finally {
      journal.write = original;
    }
  });

  it("remembers the latest uses, newest first, at most 50, and drops the day-old ones when read", () => {
    for (let i = 0; i < 55; i++) permissions.started("app:r" + i, "r" + i, "microphone");
    const recent = permissions.recent.value;
    assert.equal(recent.length, 50);
    assert.equal(recent[0].key, "app:r54");
    assert.equal(recent.some((entry) => entry.key === "app:r4"), false);
    assert.equal(permissions.recent.value[0].permission, "microphone");
    assert.equal(typeof permissions.recent.value[0].at, "number");

    permissions._recent.value = [
      { key: "app:old", who: "old", permission: "camera", at: Date.now() - 25 * 60 * 60 * 1000 },
      { key: "app:new", who: "new", permission: "camera", at: Date.now() - 1000 },
    ];
    assert.deepEqual(permissions.recent.value.map((entry) => entry.key), ["app:new"]);
  });
});
