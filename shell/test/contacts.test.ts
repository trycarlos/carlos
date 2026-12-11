import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { defineApp } from "@lightstart/app";
import { openServedStore } from "@lightstart/app/serve";
import { models } from "@carlos/models/index.ts";
import { stores } from "@carlos/models/stores.ts";
import contactModel from "@carlos/models/contact.ts";
import { Contacts } from "../src/contacts.ts";
import type { Contact } from "../contract.ts";

interface Store {
  root: string;
  home: string;
  dir: string;
}

/** A home with the state folder in it, and carlOS's models in memory, for one case. */
const withStore = async (run: (store: Store) => Promise<void>): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "os-contacts-"));
  const models_ = await openServedStore({ app: defineApp({ name: "contacts-test", host: "web", stores }), models, memoryOnly: true });
  try {
    const home = join(root, "home");
    const dir = join(home, ".local/share/carlos");
    mkdirSync(dir, { recursive: true });
    await run({ root, home, dir });
  } finally {
    for (const contacts of open.splice(0)) contacts.close();
    await models_.close();
    rmSync(root, { recursive: true, force: true });
  }
};

/** Contacts over the models, opened (the old file brought in, the rows read). */
const open: Contacts[] = [];
const opened = async (dir: string, home: string): Promise<Contacts> => {
  const contacts = new Contacts({ dir, home });
  open.push(contacts);
  await contacts.open();
  return contacts;
};

const vcard = (home: string, name: string, text: string): string => {
  const path = join(home, name);
  writeFileSync(path, text);
  return path;
};

/** The contact rows as the model keeps them. */
const stored = async (): Promise<Contact[]> => {
  const people: Contact[] = [];
  for (const row of await contactModel.getAll({})) {
    people.push({
      id: String(row["id"]),
      name: String(row["name"]),
      numbers: row["numbers"] as Contact["numbers"],
      favorite: row["favorite"] === true,
    });
  }
  return people;
};

describe("contacts", () => {
  it("reads a vCard 2.1 with QUOTED-PRINTABLE UTF-8 and a bare TEL type", async () => {
    await withStore(async ({ home, dir }) => {
      const text = [
        "BEGIN:VCARD",
        "VERSION:2.1",
        "N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Silva;Jos=C3=A9;;;",
        "FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Jos=C3=A9 Silva",
        "TEL;CELL:+55 21 5550-0101",
        "TEL;HOME;VOICE:+55 21 5550-0102",
        "END:VCARD",
        "",
      ].join("\r\n");
      vcard(home, "old.vcf", text);
      const contacts = await opened(dir, home);
      const answer = await contacts.import("old.vcf");
      assert.equal(answer.added, 1);
      assert.equal(answer.contacts[0]?.name, "José Silva");
      assert.deepEqual(answer.contacts[0]?.numbers, [
        { number: "+552155500101", kind: "mobile" },
        { number: "+552155500102", kind: "home" },
      ]);
    });
  });

  it("unfolds a vCard 3.0 line and maps TYPE=CELL and TYPE=WORK", async () => {
    await withStore(async ({ home, dir }) => {
      const text = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "FN:Ana ",
        " Maria",
        "TEL;TYPE=CELL,VOICE:+55 21 5550-0103",
        "TEL;TYPE=WORK:+55 21 5550-0104",
        "END:VCARD",
        "",
      ].join("\r\n");
      vcard(home, "three.vcf", text);
      const contacts = await opened(dir, home);
      await contacts.import("three.vcf");
      assert.equal((await stored())[0]?.name, "Ana Maria");
      assert.deepEqual(
        (await stored())[0]?.numbers.map((number) => number.kind),
        ["mobile", "work"],
      );
    });
  });

  it("takes the name from N when a vCard 4.0 has no FN", async () => {
    await withStore(async ({ home, dir }) => {
      const text = [
        "BEGIN:VCARD",
        "VERSION:4.0",
        "N:Silva;Joao;;;",
        "TEL;type=home:+55 21 5550-0105",
        "END:VCARD",
        "",
      ].join("\r\n");
      vcard(home, "four.vcf", text);
      const contacts = await opened(dir, home);
      await contacts.import("four.vcf");
      assert.equal((await stored())[0]?.name, "Joao Silva");
      assert.equal((await stored())[0]?.numbers[0]?.kind, "home");
    });
  });

  it("merges a card's new numbers into the contact with the same number", async () => {
    await withStore(async ({ home, dir }) => {
      const contacts = await opened(dir, home);
      await contactModel.add({ name: "Alice", numbers: [{ number: "+55 21 5550-0110", kind: "mobile" }], favorite: false });
      const text = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "FN:alice",
        "TEL;TYPE=CELL:21 5550-0110",
        "TEL;TYPE=WORK:+55 21 5550-0111",
        "END:VCARD",
        "BEGIN:VCARD",
        "VERSION:3.0",
        "FN:Bob",
        "TEL;TYPE=CELL:+55 21 5550-0112",
        "END:VCARD",
        "",
      ].join("\r\n");
      vcard(home, "merge.vcf", text);
      const answer = await contacts.import("merge.vcf");
      assert.equal(answer.added, 1);
      assert.equal(answer.contacts.length, 2);
      const alice = answer.contacts.find((entry) => entry.name === "Alice");
      assert.equal(alice?.numbers.length, 2);
      assert.equal(alice?.numbers[1]?.kind, "work");
      const again = await contacts.import("merge.vcf");
      assert.equal(again.added, 0);
      assert.equal(again.contacts.find((entry) => entry.name === "Alice")?.numbers.length, 2);
    });
  });

  it("refuses a file outside the home, without .vcf, missing or over 5 MB", async () => {
    await withStore(async ({ root, home, dir }) => {
      const contacts = await opened(dir, home);
      writeFileSync(join(root, "outside.vcf"), "BEGIN:VCARD\r\nFN:Out\r\nTEL:+552155500120\r\nEND:VCARD\r\n");
      assert.deepEqual(await contacts.import("../outside.vcf"), { added: 0, contacts: [] });
      assert.deepEqual(await contacts.import(join(root, "outside.vcf")), { added: 0, contacts: [] });
      vcard(home, "notes.txt", "BEGIN:VCARD\r\nFN:Text\r\nEND:VCARD\r\n");
      assert.deepEqual(await contacts.import("notes.txt"), { added: 0, contacts: [] });
      assert.deepEqual(await contacts.import("missing.vcf"), { added: 0, contacts: [] });
      writeFileSync(join(home, "big.vcf"), Buffer.alloc(5 * 1024 * 1024 + 1, 65));
      assert.deepEqual(await contacts.import("big.vcf"), { added: 0, contacts: [] });
    });
  });

  it("matches numbers by their digits, including the last eight", async () => {
    await withStore(async ({ home, dir }) => {
      await contactModel.add({ name: "Mae", numbers: [{ number: "+55 21 5550-0142", kind: "mobile" }], favorite: false });
      await contactModel.add({ name: "Short", numbers: [{ number: "1234", kind: "home" }], favorite: false });
      const contacts = await opened(dir, home);
      assert.equal(contacts.nameFor("21 5550-0142"), "Mae");
      assert.equal(contacts.nameFor("+552155500142"), "Mae");
      assert.equal(contacts.nameFor("+55 21 5550-0199"), "");
      assert.equal(contacts.nameFor("56781234"), "");
      assert.equal(contacts.nameFor("1234"), "Short");
    });
  });

  it("keeps its rows in the model: changes and deletes, read back by another Contacts", async () => {
    await withStore(async ({ home, dir }) => {
      const added = await contactModel.add({ name: "Carol", numbers: [{ number: "+55 21 5550-0130", kind: "mobile" }], favorite: true });
      const id = String(added["id"]);
      assert.match(id, /^[a-z0-9]+$/);

      const second = await opened(dir, home);
      assert.equal(second.nameFor("+55 21 5550-0130"), "Carol");
      await contactModel.edit(id, { name: "Carol Lima", numbers: [{ number: "+55 21 5550-0131", kind: "work" }], favorite: true });
      assert.equal((await stored())[0]?.name, "Carol Lima");

      const third = await opened(dir, home);
      assert.equal(third.nameFor("+55 21 5550-0131"), "Carol Lima");
      await contactModel.remove(id);
      assert.deepEqual(await contactModel.getAll({}), []);
    });
  });
});
