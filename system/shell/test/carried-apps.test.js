import assert from "node:assert/strict";
import { test } from "node:test";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const publicDir = fileURLToPath(new URL("../public/", import.meta.url));
const appsDir = fileURLToPath(new URL("../../../apps/", import.meta.url));
const catalogueText = await readFile(join(publicDir, "demo/catalogue.json"), "utf8");
const catalogue = /** @type {{ apps?: Array<{ id: string, kind: string, version: string }> }} */ (JSON.parse(catalogueText));

test("every Light app in the demo catalogue is carried in public/apps at its version", async () => {
  const apps = (catalogue.apps ?? []).filter((app) => app.kind === "light");
  assert.ok(apps.length > 0, "the catalogue lists Light apps");
  for (const app of apps) {
    const dir = join(publicDir, "apps", app.id);
    const page = await readFile(join(dir, "index.html"), "utf8").catch(() => null);
    assert.ok(page !== null, `public/apps/${app.id}/index.html is missing`);
    const recordText = await readFile(join(dir, "app.json"), "utf8").catch(() => null);
    assert.ok(recordText !== null, `public/apps/${app.id}/app.json is missing`);
    const record = /** @type {{ id: string, version: string }} */ (JSON.parse(recordText));
    assert.equal(record.id, app.id);
    assert.equal(record.version, app.version, `public/apps/${app.id}/app.json does not match the catalogue's version`);
  }
});

const CARRIED_AREAS = ["apps", "locks", "homes", "keyboards"];

test("every carried folder under public matches the version of its source app", async () => {
  let checked = 0;
  for (const area of CARRIED_AREAS) {
    const entries = await readdir(join(publicDir, area), { withFileTypes: true }).catch(() => []);
    const ids = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
    for (const id of ids) {
      const recordText = await readFile(join(publicDir, area, id, "app.json"), "utf8").catch(() => null);
      assert.ok(recordText !== null, `public/${area}/${id}/app.json is missing`);
      const sourceText = await readFile(join(appsDir, id, "app.json"), "utf8").catch(() => null);
      assert.ok(sourceText !== null, `apps/${id}/app.json is missing`);
      const record = /** @type {{ id: string, version: string }} */ (JSON.parse(recordText));
      const source = /** @type {{ id: string, version: string }} */ (JSON.parse(sourceText));
      assert.equal(record.id, id);
      assert.equal(source.id, id);
      checked += 1;
      assert.equal(record.version, source.version, `public/${area}/${id} is ${record.version}, but apps/${id} is ${source.version}`);
    }
  }
  assert.ok(checked > 0, "the shell carries at least one package");
});
