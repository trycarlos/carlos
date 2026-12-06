import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { defineApp } from "@lightstart/app";
import { openServedStore } from "@lightstart/app/serve";
import { models } from "@carlos/models/index.ts";
import settingModel from "@carlos/models/setting.ts";
import { stores } from "@carlos/models/stores.ts";
import { Reset, SETTINGS_ID, eraseMarker } from "../src/reset.ts";

const withRoot = async (run: (root: string) => void | Promise<void>): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "carlos-reset-"));
  try {
    await run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

const openModels = async (): Promise<{ close: () => Promise<void> }> => {
  const store = await openServedStore({ app: defineApp({ name: "reset-test", host: "web", stores }), models, memoryOnly: true });
  return { close: () => store.close() };
};

describe("Settings' reset", () => {
  it("puts the setting row back to its defaults, keeping onboarding and the name", async () => {
    await withRoot(async (root) => {
      const modelsOpen = await openModels();
      try {
        const state = join(root, "share-carlos");
        mkdirSync(state, { recursive: true });
        writeFileSync(join(state, "me.json"), JSON.stringify({ name: "Ada", picture: null }));
        await settingModel.add({ id: SETTINGS_ID, onboarded: true, blocking: false, screenOffSeconds: 300, theme: "crimson" });

        const reset = new Reset({ stateHome: join(root, "state-carlos"), restart: () => Promise.resolve(true) });
        assert.equal(await reset.resetSettings(), true);

        const row = await settingModel.get(SETTINGS_ID);
        assert.equal(row?.["onboarded"], true, "setup is not run again");
        assert.equal(row?.["blocking"], true, "blocking is back on");
        assert.equal(row?.["screenOffSeconds"], 60, "the screen's default is back");
        assert.equal(row?.["theme"], "", "the look's default is back");
        assert.equal(JSON.parse(readFileSync(join(state, "me.json"), "utf8")).name, "Ada", "the name is a different file and stays");
      } finally {
        await modelsOpen.close();
      }
    });
  });

  it("writes the erase marker with the parts asked for and ends the session", async () => {
    await withRoot(async (root) => {
      let ended = 0;
      const reset = new Reset({ stateHome: join(root, "state-carlos"), restart: () => Promise.resolve((ended++, true)) });
      assert.equal(await reset.erase(false), true);
      assert.equal(readFileSync(join(root, "state-carlos", "erase"), "utf8"), "state\n");
      assert.equal(await reset.erase(true), true);
      assert.equal(readFileSync(join(root, "state-carlos", "erase"), "utf8"), "state\nfiles\n");
      assert.equal(ended, 2);
    });
  });

  it("names the parts one to a line", () => {
    assert.equal(eraseMarker({ files: false }), "state\n");
    assert.equal(eraseMarker({ files: true }), "state\nfiles\n");
  });
});
