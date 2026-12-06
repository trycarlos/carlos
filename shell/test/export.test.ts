import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Export, decryptArchive, encryptArchive, isEncrypted, tarOf, untar } from "../src/export.ts";

const withRoot = async (run: (root: string) => void | Promise<void>): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "carlos-export-"));
  try {
    await run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

const store = (root: string, model: string, text: string): void => {
  const dir = join(root, "state", "db");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, model + ".jsonl"), text);
};

describe("the export", () => {
  it("writes the models' files, and neither the browser profile nor the home folders", async () => {
    await withRoot(async (root) => {
      const state = join(root, "state");
      store(root, "task", '{"id":"t1","title":"Milk"}\n');
      store(root, "contact", '{"id":"c1","name":"Ada"}\n');
      store(root, "setting", '{"id":"device","blocking":false}\n');
      store(root, "installed", '{"id":"app","name":"Maps"}\n');
      mkdirSync(join(state, "profile"), { recursive: true });
      writeFileSync(join(state, "profile", "Cookies"), "a site's login\n");
      mkdirSync(join(root, "Pictures"), { recursive: true });
      writeFileSync(join(root, "Pictures", "IMG_1.jpg"), "a photo\n");

      const exporter = new Export({ stateDir: state, downloads: join(root, "Downloads"), now: () => new Date("2026-12-06T12:00:00.000Z") });
      const name = exporter.save("");
      assert.equal(name, "carlos-export-2026-12-06.tar");
      const entries = untar(readFileSync(join(root, "Downloads", name)));
      assert.deepEqual(entries.map((entry) => entry.name).sort(), [
        "db/contact.jsonl",
        "db/installed.jsonl",
        "db/setting.jsonl",
        "db/task.jsonl",
      ]);
      assert.equal(entries.find((entry) => entry.name === "db/task.jsonl")?.data.toString("utf8"), '{"id":"t1","title":"Milk"}\n');
      assert.equal(entries.some((entry) => entry.name.includes("profile") || entry.name.includes("Pictures")), false);
    });
  });

  it("encrypts with a passphrase and reads it back", async () => {
    await withRoot(async (root) => {
      const state = join(root, "state");
      store(root, "message", '{"id":"m1","text":"hello"}\n');
      const exporter = new Export({ stateDir: state, downloads: join(root, "Downloads"), now: () => new Date("2026-12-06T12:00:00.000Z") });
      const name = exporter.save("a secret");
      assert.equal(name, "carlos-export-2026-12-06.tar.enc");
      const raw = readFileSync(join(root, "Downloads", name));
      assert.equal(isEncrypted(raw), true);
      assert.equal(raw.includes(Buffer.from("hello")), false, "the message is not in the clear");
      assert.equal(untar(decryptArchive(raw, "a secret"))[0]?.data.toString("utf8"), '{"id":"m1","text":"hello"}\n');
    });
  });

  it("restores the stores, replacing the ones on the phone", async () => {
    await withRoot(async (root) => {
      const state = join(root, "state");
      store(root, "task", '{"id":"old","title":"Old"}\n');
      store(root, "track", '{"id":"gone","title":"Old song"}\n');
      mkdirSync(join(root, "Downloads"), { recursive: true });
      const archive = tarOf([
        { name: "db/task.jsonl", data: Buffer.from('{"id":"new","title":"New"}\n') },
        { name: "db/setting.jsonl", data: Buffer.from('{"id":"device","onboarded":true}\n') },
      ]);
      writeFileSync(join(root, "Downloads", "carlos-export-2026-12-06.tar"), archive);

      let restarted = 0;
      const exporter = new Export({ stateDir: state, downloads: join(root, "Downloads"), restart: () => Promise.resolve((restarted++, true)) });
      assert.equal(await exporter.restore("carlos-export-2026-12-06.tar", ""), true);
      assert.equal(readFileSync(join(state, "db", "task.jsonl"), "utf8"), '{"id":"new","title":"New"}\n');
      assert.equal(readFileSync(join(state, "db", "setting.jsonl"), "utf8"), '{"id":"device","onboarded":true}\n');
      assert.equal(existsSync(join(state, "db", "track.jsonl")), false, "a store the export does not hold is removed");
      assert.equal(restarted, 1);
    });
  });

  it("refuses an archive with a path carlOS does not keep, before changing anything", async () => {
    await withRoot(async (root) => {
      const state = join(root, "state");
      store(root, "task", '{"id":"keep","title":"Keep"}\n');
      mkdirSync(join(root, "Downloads"), { recursive: true });
      const archive = tarOf([
        { name: "db/task.jsonl", data: Buffer.from('{"id":"new"}\n') },
        { name: "db/../secret.jsonl", data: Buffer.from("secret\n") },
      ]);
      writeFileSync(join(root, "Downloads", "carlos-export-bad.tar"), archive);
      const exporter = new Export({ stateDir: state, downloads: join(root, "Downloads"), restart: () => Promise.resolve(true) });
      await assert.rejects(exporter.restore("carlos-export-bad.tar", ""), /does not keep/);
      assert.equal(readFileSync(join(state, "db", "task.jsonl"), "utf8"), '{"id":"keep","title":"Keep"}\n');
    });
  });

  it("refuses a file name with a folder, and a wrong passphrase", async () => {
    await withRoot(async (root) => {
      const state = join(root, "state");
      mkdirSync(join(root, "Downloads"), { recursive: true });
      const exporter = new Export({ stateDir: state, downloads: join(root, "Downloads"), restart: () => Promise.resolve(true) });
      await assert.rejects(exporter.restore("../carlos-export-2026-12-06.tar", ""), /not a carlOS export/);

      const archive = encryptArchive(tarOf([{ name: "db/task.jsonl", data: Buffer.from("{}\n") }]), "right");
      writeFileSync(join(root, "Downloads", "carlos-export-2026-12-06.tar.enc"), archive);
      await assert.rejects(exporter.restore("carlos-export-2026-12-06.tar.enc", "wrong"), /passphrase is wrong/);
    });
  });
});
