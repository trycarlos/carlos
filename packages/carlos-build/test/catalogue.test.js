import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { CatalogueError, appOf, validateLight, writeCatalogue } from "../lib/catalogue.js";

const data = {
  API_FLOOR: 1,
  API_LEVEL: 8,
  knownUses: new Set(["notifications", "terminal", "camera"]),
  privileged: new Set(["terminal"]),
  systemApps: new Set(["terminal"]),
  folders: new Set(["studio"]),
  needs: new Set(["camera", "modem", "touch", "keyboard"]),
};

const site = (overrides = {}) => ({
  id: "hello",
  kind: "site",
  name: "Hello",
  description: "A site.",
  entry: "https://example.com/",
  ...overrides,
});

test("a site record is normalized with its defaults and source", () => {
  const record = appOf(site({ uses: ["notifications", "bad id"], api: 2 }), "/tmp/apps/hello/app.json", false, data);
  assert.equal(record.id, "hello");
  assert.equal(record.source, "catalogue");
  assert.deepEqual(record.uses, ["notifications"]);
  assert.deepEqual(record.layouts, ["phone", "desktop"]);
  assert.equal(record.filesHash, "");
  assert.equal("api" in record, false);
  assert.equal(record.color, "");
});

test("a bad record is refused naming the field", () => {
  assert.throws(
    () => appOf(site({ id: "Bad_ID" }), "/tmp/apps/hello/app.json", false, data),
    (error) => error instanceof CatalogueError && error.message === "Bad_ID: id",
  );
  assert.throws(
    () => appOf(site({ uses: ["midi"] }), "/tmp/apps/hello/app.json", false, data),
    /hello: uses midi/,
  );
  assert.throws(
    () => appOf(site({ kind: "light", version: "1", entry: "bundle/", api: 9 }), "/tmp/apps/hello/app.json", false, data),
    /hello: api/,
  );
  assert.throws(
    () => appOf(site({ uses: ["terminal"] }), "/tmp/apps/hello/app.json", false, data),
    /hello: uses terminal/,
  );
  assert.throws(
    () => appOf(site({ system: true }), "/tmp/apps/hello/app.json", false, data),
    /hello: system/,
  );
});

test("a Light app's companion page is validated and its script must be in the bundle", () => {
  const root = mkdtempSync(join(tmpdir(), "carlos-catalogue-page-"));
  try {
    const app = join(root, "apps", "notes");
    mkdirSync(join(app, "bundle"), { recursive: true });
    const html = "<!doctype html>\n";
    const script = "page.send('hi');\n";
    writeFileSync(join(app, "bundle", "index.html"), html);
    writeFileSync(join(app, "bundle", "page.js"), script);
    writeFileSync(
      join(app, "bundle", "files.json"),
      JSON.stringify({
        version: "1.0.0",
        files: [
          { path: "index.html", size: Buffer.byteLength(html) },
          { path: "page.js", size: Buffer.byteLength(script) },
        ],
      }),
    );
    const manifest = join(app, "app.json");
    const light = (overrides = {}) =>
      site({ id: "notes", kind: "light", name: "Notes", entry: "bundle/", version: "1.0.0", ...overrides });
    const page = { entry: "https://example.com/start", script: "page.js", hosts: ["example.com", "*.cdn.example.com"], opens: "/chat/{tag}" };
    const record = appOf(light({ page }), manifest, true, data);
    assert.deepEqual(record.page, page);
    const noOpens = { entry: "https://example.com/start", script: "page.js", hosts: ["example.com"] };
    const withoutOpens = appOf(light({ page: noOpens }), manifest, true, data);
    assert.deepEqual(withoutOpens.page, noOpens);
    assert.equal("opens" in (withoutOpens.page ?? {}), false);

    const badPages = [
      null,
      "page",
      {},
      { entry: "http://example.com/", script: "page.js", hosts: ["example.com"] },
      { entry: "https://example.com/" + "a".repeat(300), script: "page.js", hosts: ["example.com"] },
      { entry: "https://example.com/", script: "../page.js", hosts: ["example.com"] },
      { entry: "https://example.com/", script: "/page.js", hosts: ["example.com"] },
      { entry: "https://example.com/", script: "dir\\page.js", hosts: ["example.com"] },
      { entry: "https://example.com/", script: "page.txt", hosts: ["example.com"] },
      { entry: "https://example.com/", script: "a//page.js", hosts: ["example.com"] },
      { entry: "https://example.com/", script: "page.js", hosts: [] },
      { entry: "https://example.com/", script: "page.js", hosts: Array.from({ length: 21 }, () => "example.com") },
      { entry: "https://example.com/", script: "page.js", hosts: ["Example.com"] },
      { entry: "https://example.com/", script: "page.js", hosts: ["bad_host.com"] },
      { entry: "https://example.com/", script: "page.js", hosts: ["*.example.com"] },
      { entry: "https://example.com/", script: "page.js", hosts: ["other.com"] },
      { entry: "https://example.com/", script: "page.js", hosts: ["a".repeat(254)] },
      { entry: "https://example.com/", script: "page.js", hosts: "example.com" },
      { ...page, opens: "" },
      { ...page, opens: "/chat/" + "a".repeat(200) + "{tag}" },
      { ...page, opens: "chat/{tag}" },
      { ...page, opens: "//chat/{tag}" },
      { ...page, opens: "/chat" },
      { ...page, opens: "/{tag}/{tag}" },
      { ...page, opens: "/chat/{tag}/../x" },
      { ...page, opens: "/chat/{tag}?x=1" },
      { ...page, opens: "/chat/ {tag}" },
      { ...page, opens: null },
      { ...page, opens: 7 },
    ];
    for (const candidate of badPages) {
      assert.throws(
        () => appOf(light({ page: candidate }), manifest, true, data),
        (error) => error instanceof CatalogueError && error.message.includes(": page"),
      );
    }
    assert.throws(
      () => appOf(site({ page }), manifest, true, data),
      (error) => error instanceof CatalogueError && error.message.includes(": page"),
      "a page on another kind is refused",
    );
    assert.throws(
      () => appOf(light({ page: { ...page, script: "missing.js" } }), manifest, true, data),
      (error) => error instanceof CatalogueError && error.message.includes(": page"),
      "a script not listed in files.json is refused",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("validateLight checks and rewrites files.json", () => {
  const root = mkdtempSync(join(tmpdir(), "carlos-catalogue-"));
  try {
    const app = join(root, "apps", "hello");
    mkdirSync(join(app, "bundle"), { recursive: true });
    writeFileSync(join(app, "bundle", "index.html"), "<!doctype html>\n");
    writeFileSync(join(app, "bundle", "app.js"), "console.log(1);\n");
    const digest = createHash("sha256").update("<!doctype html>\n").digest("hex");
    writeFileSync(
      join(app, "bundle", "files.json"),
      JSON.stringify(
        {
          version: "1.0.0",
          files: [
            { path: "app.js", size: 16 },
            { path: "index.html", size: 16, sha256: digest },
          ],
        },
        null,
        2,
      ) + "\n",
    );
    const manifest = join(app, "app.json");
    const record = { id: "hello", version: "1.0.0", entry: "bundle/" };
    const result = validateLight(record, manifest, true);
    assert.deepEqual(result.listed.map((file) => file.path), ["app.js", "index.html"]);
    assert.equal(result.listed[0].sha256, createHash("sha256").update("console.log(1);\n").digest("hex"));
    assert.deepEqual(JSON.parse(readFileSync(join(app, "bundle", "files.json"), "utf8")), {
      version: "1.0.0",
      files: result.listed,
    });

    const broken = join(root, "broken");
    mkdirSync(join(broken, "bundle"), { recursive: true });
    writeFileSync(join(broken, "bundle", "index.html"), "<!doctype html>\n");
    writeFileSync(join(broken, "bundle", "app.js"), "console.log(1);\n");
    const listing = JSON.parse(readFileSync(join(app, "bundle", "files.json"), "utf8"));
    listing.files[0].size = 1;
    writeFileSync(join(broken, "bundle", "files.json"), JSON.stringify(listing));
    assert.throws(
      () => validateLight(record, join(broken, "app.json"), false),
      (error) => error instanceof CatalogueError && error.message === "hello: files.json size of app.js",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("writeCatalogue writes the JSON, table and demo copy", () => {
  const root = mkdtempSync(join(tmpdir(), "carlos-repo-"));
  try {
    mkdirSync(join(root, "apps", "hello"), { recursive: true });
    mkdirSync(join(root, "system", "shell", "public", "demo"), { recursive: true });
    writeFileSync(join(root, "apps", "hello", "app.json"), JSON.stringify(site()));
    writeFileSync(
      join(root, "apps", "README.md"),
      "# Apps\n\n<!-- CATALOGUE:START -->\nold\n<!-- CATALOGUE:END -->\n",
    );
    mkdirSync(join(root, "apps", "later"), { recursive: true });
    writeFileSync(join(root, "apps", "later", "app.json"), JSON.stringify(site({ id: "later", listed: false })));
    const count = writeCatalogue(root, data);
    assert.equal(count, 1);
    const catalogue = readFileSync(join(root, "apps", "catalogue.json"), "utf8");
    assert.equal(catalogue, readFileSync(join(root, "system", "shell", "public", "demo", "catalogue.json"), "utf8"));
    assert.equal(JSON.parse(catalogue).apps[0].id, "hello");
    assert.match(readFileSync(join(root, "apps", "README.md"), "utf8"), /\| \[Hello\]\(hello\/\) \| A site\. \| site \|/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
