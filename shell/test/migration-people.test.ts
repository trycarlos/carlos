import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { defineApp } from "@lightstart/app";
import { openServedStore } from "@lightstart/app/serve";
import { models } from "@carlos/models/index.ts";
import { stores } from "@carlos/models/stores.ts";
import contactModel from "@carlos/models/contact.ts";
import personModel from "@carlos/models/person.ts";
import recordModel from "@carlos/models/record.ts";
import { People } from "../src/people.ts";

interface Store {
  root: string;
  home: string;
  dir: string;
}

/** A home with the state folder in it, and carlOS's models in memory, for one case. */
const withStore = async (run: (store: Store) => Promise<void>): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "os-people-migration-"));
  const models_ = await openServedStore({ app: defineApp({ name: "people-migration-test", host: "web", stores }), models, memoryOnly: true });
  try {
    const home = join(root, "home");
    const dir = join(home, ".local/share/carlos");
    mkdirSync(dir, { recursive: true });
    await run({ root, home, dir });
  } finally {
    for (const people of opened.splice(0)) people.close();
    await models_.close();
    rmSync(root, { recursive: true, force: true });
  }
};

/** People over the models, opened (migrated, read, watching). */
const opened: People[] = [];
const openPeople = async (dir: string, home: string): Promise<People> => {
  const people = new People({ dir, home, region: "BR" });
  opened.push(people);
  await people.open();
  return people;
};

/** A record's handles as stored. */
const handlesOf = (row: Record<string, unknown> | undefined): { kind: string; value: string; label: string }[] =>
  (row?.["handles"] as { kind: string; value: string; label: string }[]) ?? [];

describe("people migration", () => {
  it("migrates contact rows added before open into people and E.164 phone records once", async () => {
    await withStore(async ({ home, dir }) => {
      const saved = await contactModel.add({
        name: "Ana",
        numbers: [
          { number: "+55 21 5550-0110", kind: "mobile" },
          { number: "(21) 5550-0111", kind: "work" },
        ],
        favorite: true,
      });
      const id = String(saved["id"]);

      const people = await openPeople(dir, home);
      const person = await personModel.get(id);
      assert.equal(person?.["name"], "Ana");
      assert.equal(person?.["favorite"], true);
      const records = await recordModel.getAll({ where: { person: id } });
      assert.equal(records.length, 1);
      assert.equal(records[0]?.["source"], "phone");
      assert.equal(records[0]?.["sourceId"], id);
      assert.deepEqual(handlesOf(records[0]).map((handle) => handle.value), ["tel:+552155500110", "tel:+552155500111"]);
      assert.deepEqual(handlesOf(records[0]).map((handle) => handle.label), ["mobile", "work"]);
      assert.equal(people.contacts().length, 1);

      people.close();
      const again = await openPeople(dir, home);
      assert.equal((await personModel.getAll({})).length, 1);
      assert.equal((await recordModel.getAll({})).length, 1);
      assert.equal(again.contacts().length, 1);
      assert.equal(existsSync(join(dir, "people.migrated")), true);
    });
  });

  it("reads an old contacts.json and keeps it as a .bak", async () => {
    await withStore(async ({ home, dir }) => {
      writeFileSync(
        join(dir, "contacts.json"),
        JSON.stringify([{ id: "c1", name: "Old Ana", numbers: [{ number: "21 5550-0120", kind: "home" }], favorite: true }]),
      );
      await openPeople(dir, home);
      const person = await personModel.get("c1");
      assert.equal(person?.["name"], "Old Ana");
      assert.equal(person?.["favorite"], true);
      const records = await recordModel.getAll({ where: { person: "c1" } });
      assert.equal(records.length, 1);
      assert.equal(records[0]?.["source"], "phone");
      assert.deepEqual(handlesOf(records[0]).map((handle) => handle.value), ["tel:+552155500120"]);
      assert.deepEqual(handlesOf(records[0]).map((handle) => handle.label), ["home"]);
      assert.equal(existsSync(join(dir, "contacts.json")), false);
      assert.equal(existsSync(join(dir, "contacts.json.bak")), true);
      assert.equal(existsSync(join(dir, "people.migrated")), true);
    });
  });
});
