import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { defineApp } from "@lightstart/app";
import { openServedStore } from "@lightstart/app/serve";
import { models } from "@carlos/models/index.ts";
import { stores } from "@carlos/models/stores.ts";
import linkModel from "@carlos/models/link.ts";
import personModel from "@carlos/models/person.ts";
import recordModel from "@carlos/models/record.ts";
import { People, type RecordInput } from "../src/people.ts";
import { parseVCards } from "../src/vcard.ts";
import { carlosActions, type Keepers } from "../src/actions.ts";

interface Store {
  root: string;
  home: string;
  dir: string;
}

/** A home with the state folder in it, and carlOS's models in memory, for one case. */
const withStore = async (run: (store: Store) => Promise<void>): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "os-people-"));
  const models_ = await openServedStore({ app: defineApp({ name: "people-test", host: "web", stores }), models, memoryOnly: true });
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

const vcard = (home: string, name: string, lines: string[]): string => {
  const path = join(home, name);
  writeFileSync(path, lines.join("\r\n"));
  return path;
};

/** A record's handles as stored. */
const handlesOf = (row: Record<string, unknown> | undefined): { kind: string; value: string; label: string }[] =>
  (row?.["handles"] as { kind: string; value: string; label: string }[]) ?? [];

describe("people", () => {
  it("saves an app's card into its own source and links it", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const card = await people.saveFromApp("chat", { id: "friend-1", name: "Ana", tels: ["+55 21 5550-0110"], emails: ["ana@example.com"] });
      assert.equal(card.source, "app:chat");
      assert.equal(card.sourceId, "friend-1");
      assert.ok(card.person.length > 0);
      const person = await personModel.get(card.person);
      assert.equal(person?.["name"], "Ana");
      const again = await people.saveFromApp("chat", { id: "friend-1", name: "Ana Maria", tels: ["+55 21 5550-0110"], emails: [] });
      assert.equal(again.id, card.id);
      assert.equal(again.name, "Ana Maria");
      assert.equal((await recordModel.getAll({ where: { source: "app:chat" } })).length, 1);
    });
  });

  it("creates a person and its phone record", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const person = await people.create({
        name: "Ana",
        handles: [{ kind: "tel", value: "+55 21 5550-0110", label: "mobile" }],
        emails: [{ value: "ana@example.com" }],
      });
      assert.equal(person.name, "Ana");
      assert.equal((await personModel.getAll({})).length, 1);
      const records = await recordModel.getAll({});
      assert.equal(records.length, 1);
      assert.equal(records[0]?.["source"], "phone");
      assert.equal(records[0]?.["person"], person.id);
      assert.deepEqual(handlesOf(records[0]), [{ kind: "tel", value: "tel:+552155500110", label: "mobile" }]);
      assert.deepEqual(records[0]?.["emails"], [{ value: "ana@example.com", label: "" }]);
    });
  });

  it("updates the phone record and the person's name", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const person = await people.create({ name: "Ana", handles: [{ kind: "tel", value: "+55 21 5550-0110", label: "mobile" }] });
      const updated = await people.update(person.id, {
        name: "Ana Lima",
        handles: [{ kind: "tel", value: "+55 21 5550-0111", label: "work" }],
        favorite: true,
      });
      assert.equal(updated?.name, "Ana Lima");
      assert.equal(updated?.favorite, true);
      const records = await recordModel.getAll({ where: { person: person.id } });
      assert.equal(records.length, 1);
      assert.equal(records[0]?.["name"], "Ana Lima");
      assert.deepEqual(handlesOf(records[0]), [{ kind: "tel", value: "tel:+552155500111", label: "work" }]);
      assert.equal((await personModel.get(person.id))?.["favorite"], true);
    });
  });

  it("removes the phone record but leaves another source's record unlinked", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const person = await people.create({ name: "Ana", handles: [{ kind: "tel", value: "+55 21 5550-0110" }] });
      const other = await recordModel.add({ source: "vcf", sourceId: "u1", person: person.id, name: "Ana" });
      await people.remove(person.id);
      assert.equal(await personModel.get(person.id), null);
      const left = await recordModel.getAll({});
      assert.equal(left.length, 1);
      assert.equal(left[0]?.["id"], String(other["id"]));
      assert.equal(left[0]?.["source"], "vcf");
      assert.equal(left[0]?.["person"], "");
    });
  });

  it("auto-links a vcf number written in its national form", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const person = await people.create({ name: "Ana", handles: [{ kind: "tel", value: "+55 21 5550-0110", label: "mobile" }] });
      vcard(home, "ana.vcf", ["BEGIN:VCARD", "VERSION:3.0", "UID:card-1", "FN:Ana", "TEL;TYPE=CELL:(21) 5550-0110", "END:VCARD", ""]);
      const answer = await people.importVcf("ana.vcf");
      assert.equal(answer.added, 0);
      assert.equal((await personModel.getAll({})).length, 1);
      const records = await recordModel.getAll({ where: { source: "vcf" } });
      assert.equal(records.length, 1);
      assert.equal(records[0]?.["person"], person.id);
    });
  });

  it("auto-links by email case-insensitively", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const person = await people.create({ name: "Ana", emails: [{ value: "Ana@Example.com" }] });
      vcard(home, "mail.vcf", ["BEGIN:VCARD", "VERSION:3.0", "UID:card-2", "FN:Ana", "EMAIL:ana@example.com", "END:VCARD", ""]);
      const answer = await people.importVcf("mail.vcf");
      assert.equal(answer.added, 0);
      assert.equal((await personModel.getAll({})).length, 1);
      const records = await recordModel.getAll({ where: { source: "vcf" } });
      assert.equal(records.length, 1);
      assert.equal(records[0]?.["person"], person.id);
    });
  });

  it("unlinks a record with an apart link, and a re-import leaves it apart", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const person = await people.create({ name: "Ana", handles: [{ kind: "tel", value: "+55 21 5550-0110", label: "mobile" }] });
      vcard(home, "ana.vcf", ["BEGIN:VCARD", "VERSION:3.0", "UID:card-1", "FN:Ana", "TEL;TYPE=CELL:+55 21 5550-0110", "END:VCARD", ""]);
      await people.importVcf("ana.vcf");
      const record = (await recordModel.getAll({ where: { source: "vcf" } }))[0];
      const own = await people.unlink(person.id, String(record?.["id"]));
      assert.notEqual(own?.id, person.id);
      const apart = await linkModel.getAll({ where: { record: String(record?.["id"]), person: person.id } });
      assert.equal(apart.length, 1);
      assert.equal(apart[0]?.["kind"], "apart");
      assert.equal((await personModel.getAll({})).length, 2);
      await people.importVcf("ana.vcf");
      assert.equal((await personModel.getAll({})).length, 2);
      assert.equal((await recordModel.get(String(record?.["id"])))?.["person"], own?.id);
    });
  });

  it("merges B into A on link", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const a = await people.create({ name: "A", handles: [{ kind: "tel", value: "+55 21 5550-0110" }] });
      const b = await people.create({ name: "B", handles: [{ kind: "tel", value: "+55 21 5550-0111" }] });
      const merged = await people.link(a.id, b.id);
      assert.equal(merged?.id, a.id);
      assert.equal(await personModel.get(b.id), null);
      assert.equal((await personModel.getAll({})).length, 1);
      assert.equal((await recordModel.getAll({ where: { person: a.id } })).length, 2);
    });
  });

  it("imports a vcf by handle, counts the added people, and adds nothing the second time", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      await people.create({ name: "Alice", handles: [{ kind: "tel", value: "+55 21 5550-0110", label: "mobile" }] });
      vcard(home, "merge.vcf", [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "UID:alice-1",
        "FN:Alice",
        "TEL;TYPE=CELL:(21) 5550-0110",
        "TEL;TYPE=WORK:+55 21 5550-0111",
        "END:VCARD",
        "BEGIN:VCARD",
        "VERSION:3.0",
        "UID:bob-1",
        "FN:Bob",
        "TEL;TYPE=CELL:+55 21 5550-0112",
        "END:VCARD",
        "",
      ]);
      const first = await people.importVcf("merge.vcf");
      assert.equal(first.added, 1);
      assert.equal(first.contacts.length, 2);
      assert.equal(first.contacts.find((contact) => contact.name === "Alice")?.numbers.length, 2);
      const again = await people.importVcf("merge.vcf");
      assert.equal(again.added, 0);
      assert.equal(again.contacts.length, 2);
      assert.equal(again.contacts.find((contact) => contact.name === "Alice")?.numbers.length, 2);
    });
  });

  it("exports a vCard that parseVCards reads back", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const person = await people.create({
        name: "Ana Lima",
        handles: [
          { kind: "tel", value: "+55 21 5550-0110", label: "mobile" },
          { kind: "tel", value: "+55 21 5550-0111", label: "work" },
        ],
        emails: [{ value: "ana@example.com", label: "home" }],
      });
      const cards = parseVCards(await people.exportVcf(person.id));
      assert.equal(cards.length, 1);
      assert.equal(cards[0]?.name, "Ana Lima");
      assert.deepEqual(cards[0]?.tels.map((tel) => tel.value), ["+552155500110", "+552155500111"]);
      assert.deepEqual(cards[0]?.emails.map((email) => email.value), ["ana@example.com"]);
    });
  });

  it("syncs a source: adds, updates by source id, and removes what it no longer pulls", async () => {
    await withStore(async ({ home, dir }) => {
      let pulled: RecordInput[] = [
        { sourceId: "x", name: "Xavier", handles: [{ kind: "tel", value: "+55 21 5550-0130", label: "mobile" }] },
      ];
      const people = await openPeople(dir, home);
      people.addSource({ id: "test", pull: async () => pulled });
      assert.deepEqual(await people.syncSource("test"), { added: 1, removed: 0 });
      let rows = await recordModel.getAll({ where: { source: "test" } });
      assert.equal(rows.length, 1);
      assert.equal(rows[0]?.["sourceId"], "x");
      assert.equal(rows[0]?.["name"], "Xavier");

      pulled = [{ sourceId: "x", name: "Xavier Silva", handles: [{ kind: "tel", value: "+55 21 5550-0130", label: "mobile" }] }];
      assert.deepEqual(await people.syncSource("test"), { added: 0, removed: 0 });
      rows = await recordModel.getAll({ where: { source: "test" } });
      assert.equal(rows.length, 1);
      assert.equal(rows[0]?.["name"], "Xavier Silva");
      assert.equal((await personModel.getAll({})).length, 1);
      assert.equal((await personModel.getAll({}))[0]?.["name"], "Xavier Silva");

      pulled = [];
      assert.deepEqual(await people.syncSource("test"), { added: 0, removed: 1 });
      assert.equal((await recordModel.getAll({ where: { source: "test" } })).length, 0);
      assert.equal((await personModel.getAll({})).length, 0);
    });
  });

  it("imports the SIM's phonebook into the sim source and links it by number", async () => {
    await withStore(async ({ home, dir }) => {
      const answer = [
        "token t1",
        "ADN 1 41:4E:41:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:07:91:55:12:55:05:10:46:FF:FF:FF:FF:FF:FF",
      ].join("\n");
      const people = new People({ dir, home, region: "BR", simPhonebook: async () => answer });
      opened.push(people);
      await people.open();
      assert.deepEqual(await people.importSim(), { added: 1 });
      const rows = await recordModel.getAll({ where: { source: "sim" } });
      assert.equal(rows.length, 1);
      assert.equal(rows[0]?.["sourceId"], "ADN:1");
      assert.equal(rows[0]?.["name"], "ANA");
      assert.deepEqual(handlesOf(rows[0]), [{ kind: "tel", value: "tel:+552155500164", label: "tel" }]);
      assert.deepEqual(await people.importSim(), { added: 0 }, "a second import upserts the same record");
      assert.equal((await personModel.getAll({})).length, 1);
    });
  });

  it("says why the SIM could not be read", async () => {
    await withStore(async ({ home, dir }) => {
      const people = new People({ dir, home, region: "BR", simPhonebook: async () => "token t\nerror no-sim\n" });
      opened.push(people);
      await people.open();
      await assert.rejects(people.importSim(), /no-sim/);
    });
  });

  it("keeps at most one person as Me, and sets a favourite", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const a = await people.create({ name: "A" });
      const b = await people.create({ name: "B" });
      await people.setMe(a.id);
      let rows = await personModel.getAll({});
      assert.equal(rows.filter((row) => row["me"] === true).length, 1);
      assert.equal((await personModel.get(a.id))?.["me"], true);
      await people.setMe(b.id);
      rows = await personModel.getAll({});
      assert.equal(rows.filter((row) => row["me"] === true).length, 1);
      assert.equal((await personModel.get(a.id))?.["me"], false);
      assert.equal((await personModel.get(b.id))?.["me"], true);
      const favorite = await people.setFavorite(a.id, true);
      assert.equal(favorite?.favorite, true);
      assert.equal((await personModel.get(a.id))?.["favorite"], true);
    });
  });

  it("looks a number up in any national or international spelling and forgets an old name", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const person = await people.create({
        name: "Ana",
        handles: [{ kind: "tel", value: "+55 21 5550-0110", label: "mobile" }],
        emails: [{ value: "ana@example.com" }],
      });
      assert.equal((await people.lookup("+5521555500110"))?.person, person.id);
      assert.equal((await people.lookup("021 5550-0110"))?.person, person.id);
      assert.equal((await people.lookup("(21) 5550-0110"))?.person, person.id);
      assert.equal((await people.lookup("21 5550-0110"))?.person, person.id);
      assert.equal((await people.lookup("ANA@example.com"))?.person, person.id);
      assert.equal(await people.lookup("+55 21 5550-0199"), null);
      await people.update(person.id, { name: "Ana Lima" });
      assert.equal((await people.lookup("+5521555500110"))?.name, "Ana Lima");
    });
  });

  it("answers the people actions: create, update, favourite, Me, link, unlink, export and remove", async () => {
    await withStore(async ({ home, dir }) => {
      const people = await openPeople(dir, home);
      const actions = carlosActions({
        people,
        contacts: { import: (path: string) => people.importVcf(path) },
      } as unknown as Keepers);
      const made = (await actions["people.create"]({
        name: "Ana",
        tels: [{ value: "+55 21 5550-0110", label: "mobile" }],
        emails: [{ value: "ana@example.com", label: "home" }],
        birthday: "",
        notes: "",
        favorite: false,
      })) as { id: string };
      assert.equal((await personModel.get(made.id))?.["name"], "Ana");
      assert.deepEqual(handlesOf((await recordModel.getAll({ where: { person: made.id } }))[0]), [
        { kind: "tel", value: "tel:+552155500110", label: "mobile" },
      ]);

      await actions["people.favorite"]({ id: made.id, on: true });
      assert.equal((await personModel.get(made.id))?.["favorite"], true);
      await actions["people.update"]({ id: made.id, name: "Ana Lima" });
      assert.equal((await personModel.get(made.id))?.["name"], "Ana Lima");
      await actions["people.setMe"]({ id: made.id });
      assert.equal((await personModel.get(made.id))?.["me"], true);

      const exported = (await actions["people.export"]({ id: made.id })) as { vcard: string };
      assert.match(exported.vcard, /FN:Ana Lima/);

      const other = await people.create({ name: "Bea" });
      const linked = (await actions["people.link"]({ a: made.id, b: other.id })) as { id: string };
      assert.equal(linked.id, made.id);
      assert.equal(await personModel.get(other.id), null);

      const record = (await recordModel.getAll({ where: { person: made.id } }))[0];
      await actions["people.unlink"]({ person: made.id, record: String(record?.["id"]) });
      const split = await recordModel.getAll({});
      assert.equal(split.filter((row) => String(row["person"]) !== String(made.id)).length, 1);

      await actions["people.remove"]({ id: made.id });
      assert.equal(await personModel.get(made.id), null);
    });
  });
});
