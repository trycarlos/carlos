import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { latestBuild, openBuilt } from "@lightstart/app/web/test";

const project = fileURLToPath(new URL("..", import.meta.url));
const cli = createRequire(import.meta.url).resolve("@lightstart/cli/bin/light.js");

let buildDir = "";

before(async () => {
  const built = spawnSync(process.execPath, ["--no-warnings", cli, "build"], { cwd: project, encoding: "utf8" });
  assert.equal(built.status, 0, built.stderr || built.stdout);
  buildDir = await latestBuild(project);
});

describe("the look's controls on the built page", () => {
  it("open their menu on a click and take a choice from it", async () => {
    const page = await openBuilt(buildDir, "/");
    try {
      await page.click('[data-picker="theme"]');
      const open = await page.evaluate(() => document.querySelector("lc-dropdown.menu-theme")?.hasAttribute("open") ?? false);
      assert.equal(open, true, "the prerendered page's trigger opens its menu");
      await page.click('lc-dropdown.menu-theme [role="menuitem"]:nth-child(3)');
      const read = () => page.evaluate(() => ({
        label: document.querySelector('[data-picker="theme"]')?.textContent?.trim() ?? "",
        open: document.querySelector("lc-dropdown.menu-theme")?.hasAttribute("open") ?? true,
      }));
      let after = await read();
      for (let tries = 0; after.label !== "Night" && tries < 50; tries++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        after = await read();
      }
      assert.deepEqual(after, { label: "Night", open: false });
    } finally {
      await page.close();
    }
  });
});
