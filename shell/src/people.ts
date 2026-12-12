/**
 * @file People: the persons the apps show, made of records from sources and linked by the handles
 * they share. The phone's own source is written here; a `.vcf` import and any added source keep
 * their records as they came, and a source's sync upserts and removes its records without touching
 * another source's. A `contact`-shaped view is kept in step for Phone's page until it reads the new
 * models, and a lookup names who is calling or writing. Numbers and message text are never logged.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { isAbsolute, join, resolve, sep } from "node:path";
import type { Contact, ContactNumber } from "../contract.ts";
import { readJson } from "../host/json-file.ts";
import { onChange } from "@lightstart/light/model";
import type { ModelChanged, Row } from "@lightstart/light/model/types.ts";
import contactModel from "@carlos/models/contact.ts";
import linkModel from "@carlos/models/link.ts";
import personModel from "@carlos/models/person.ts";
import type { PersonRow } from "@carlos/models/person.ts";
import recordModel from "@carlos/models/record.ts";
import settingModel from "@carlos/models/setting.ts";
import { matchNumbers, telHandle } from "@carlos/models/phone-number.ts";
import { sameNumber } from "@carlos/models/rules.ts";
import { parseVCards, writeVCard, type CardInput } from "./vcard.ts";
import { decodeAdn, parseSimPhonebook } from "./sim-phonebook.ts";

/** The largest vCard file this will read. */
const MAX_VCARD = 5 * 1024 * 1024;

/** A handle a source keeps: how to reach a person, its value in the system's grammar. */
export interface HandleInput {
  kind?: string;
  value: string;
  label?: string;
}

/** A mail address a source keeps. */
export interface EmailInput {
  value: string;
  label?: string;
}

/** A handle as stored on a record. */
export interface Handle {
  kind: string;
  value: string;
  label: string;
}

/** An email as stored on a record. */
export interface Email {
  value: string;
  label: string;
}

/** What a source's `pull` answers: one card, before the system links it. */
export interface RecordInput {
  sourceId?: string;
  source?: string;
  name?: string;
  handles?: (HandleInput | string)[];
  emails?: (EmailInput | string)[];
  picture?: string;
  birthday?: string;
  notes?: string;
  etag?: string;
  updatedAt?: number;
}

/** The phone's own card as People writes it. */
export interface ContactInput {
  id?: string;
  name?: string;
  handles?: (HandleInput | string)[];
  emails?: (EmailInput | string)[];
  picture?: string;
  birthday?: string;
  notes?: string;
  favorite?: boolean;
}

/** A source of records: a `.vcf`, a CardDAV account, or an app's own people. */
export interface PersonSource {
  id: string;
  pull(): Promise<RecordInput[]>;
}

/** Who a handle belongs to, as another service names them. */
export interface Lookup {
  person: string;
  name: string;
  picture: string;
}

export interface PeopleOptions {
  /** The state folder: the marker, the old files and the shards' books live here. */
  dir: string;
  /** The home a `.vcf` is read under. */
  home: string;
  /** The region for national numbers: an ISO code, or a getter (the Settings row's `pt-BR` too). */
  region?: string | (() => string | Promise<string>);
  clock?: () => number;
  /** How the SIM's phonebook text is read; carlos-root's answer file when absent. */
  simPhonebook?: () => Promise<string>;
  /** Where carlos-root's requests are left, and what it answers about the SIM. */
  requestsDir?: string;
  simAnswerFile?: string;
  /** How long to wait for carlos-root's SIM answer, and how to wait. */
  simTimeoutMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

interface RecordCard {
  id: string;
  source: string;
  sourceId: string;
  person: string;
  name: string;
  handles: Handle[];
  emails: Email[];
  picture: string;
  birthday: string;
  notes: string;
  etag: string;
  updatedAt: number;
}

interface Snapshot {
  persons: PersonRow[];
  records: RecordCard[];
}

const stringOf = (value: unknown): string => (typeof value === "string" ? value : "");

const boolOf = (value: unknown): boolean => value === true;

const numberOf = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? value : 0);

/** The row's text fields read without trusting the row's shape. */
const textField = (row: Row, key: string): string => stringOf(row[key]);

const arrayOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const recordOfObject = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

/** A person's row, with every field it keeps. */
const personOf = (row: Row): PersonRow => ({
  id: String(row["id"]),
  name: textField(row, "name"),
  sortName: textField(row, "sortName"),
  picture: textField(row, "picture"),
  favorite: boolOf(row["favorite"]),
  birthday: textField(row, "birthday"),
  notes: textField(row, "notes"),
  me: boolOf(row["me"]),
  createdAt: numberOf(row["createdAt"]),
  updatedAt: numberOf(row["updatedAt"]),
});

/** A record's row, with every field it keeps. */
const recordOf = (row: Row): RecordCard => ({
  id: String(row["id"]),
  source: textField(row, "source"),
  sourceId: textField(row, "sourceId"),
  person: textField(row, "person"),
  name: textField(row, "name"),
  handles: arrayOf(row["handles"]).map(handleOf).filter((handle): handle is Handle => handle !== null),
  emails: arrayOf(row["emails"]).map(emailOf).filter((email): email is Email => email !== null),
  picture: textField(row, "picture"),
  birthday: textField(row, "birthday"),
  notes: textField(row, "notes"),
  etag: textField(row, "etag"),
  updatedAt: numberOf(row["updatedAt"]),
});

const handleOf = (value: unknown): Handle | null => {
  const record = recordOfObject(value);
  if (record === null) {
    const text = stringOf(value).trim();
    return text.length === 0 ? null : { kind: "tel", value: text, label: "" };
  }
  const kind = stringOf(record["kind"]).trim();
  const text = stringOf(record["value"]).trim();
  if (text.length === 0) return null;
  return { kind: kind.length > 0 ? kind : "tel", value: text, label: stringOf(record["label"]).trim() };
};

const emailOf = (value: unknown): Email | null => {
  const record = recordOfObject(value);
  if (record === null) {
    const text = stringOf(value).trim();
    return text.length === 0 ? null : { value: text, label: "" };
  }
  const text = stringOf(record["value"]).trim();
  if (text.length === 0) return null;
  return { value: text, label: stringOf(record["label"]).trim() };
};

/** A name as sorting writes it: lower case, without its diacritics or extra spaces. */
export const sortNameOf = (name: string): string =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** A text's hash, as a source id for a card without a UID. */
const hashOf = (text: string): string => createHash("sha1").update(text).digest("hex").slice(0, 16);

/** The ISO region in a BCP 47 tag ("pt-BR" -> "BR"), or the tag when it already is one. */
const isoOf = (value: string): string => {
  const text = value.trim();
  if (/^[A-Za-z]{2}$/.test(text)) return text.toUpperCase();
  const parts = text.split(/[-_]/);
  const last = parts[parts.length - 1] ?? "";
  return /^[A-Za-z]{2}$/.test(last) ? last.toUpperCase() : "";
};

export class People {
  dir: string;
  home: string;
  clock: () => number;
  private regionOption: string | (() => string | Promise<string>) | undefined;
  private region: string;
  private opened: boolean;
  private internal: boolean;
  private snapshot: Snapshot | null;
  private contactView: Contact[];
  private cache: Map<string, Lookup | null>;
  private sources: Map<string, PersonSource>;
  private stops: (() => void)[];
  private queue: Promise<void>;
  private simPhonebook: (() => Promise<string>) | undefined;
  private requestsDir: string;
  private simAnswerFile: string;
  private simTimeoutMs: number;
  private sleep: (ms: number) => Promise<void>;

  constructor(options: PeopleOptions) {
    this.dir = options.dir;
    this.home = options.home;
    this.clock = options.clock ?? (() => Date.now());
    this.regionOption = options.region;
    this.region = "BR";
    this.opened = false;
    this.internal = false;
    this.snapshot = null;
    this.contactView = [];
    this.cache = new Map();
    this.sources = new Map();
    this.stops = [];
    this.queue = Promise.resolve();
    this.simPhonebook = options.simPhonebook;
    this.requestsDir = options.requestsDir ?? "/run/carlos-root/requests";
    this.simAnswerFile = options.simAnswerFile ?? "/run/carlos-root/sim-phonebook.txt";
    this.simTimeoutMs = options.simTimeoutMs ?? 120000;
    this.sleep = options.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  }

  private marker(): string {
    return join(this.dir, "people.migrated");
  }

  /** The region Settings keeps: the chosen tag's ISO part, else the language's, else Brazil. */
  private async regionNow(): Promise<string> {
    const option = this.regionOption;
    if (option !== undefined) {
      const value = typeof option === "function" ? await option() : option;
      const iso = isoOf(value);
      return iso.length > 0 ? iso : "BR";
    }
    // The Settings row, when it can be read: on the phone a row whose stored values do not match
    // the model (a boolean kept as a number) refuses to load, and People must open all the same.
    let row: Record<string, unknown> | null = null;
    try {
      row = (await settingModel.get("device")) as Record<string, unknown> | null;
    } catch {
      row = null;
    }
    const region = isoOf(stringOf(row?.["region"]));
    if (region.length > 0) return region;
    const language = stringOf(row?.["language"]).trim().toLowerCase();
    if (language === "pt") return "BR";
    if (language === "en") return "GB";
    return "BR";
  }

  /** The region for a national number, read once at open and after a change. */
  async loadRegion(): Promise<string> {
    this.region = await this.regionNow();
    return this.region;
  }

  private file(): string {
    return join(this.dir, "contacts.json");
  }

  /** Open the store: migrate the old rows once, read them, and keep the view and cache in step. */
  async open(): Promise<void> {
    if (this.opened) return;
    this.opened = true;
    await this.loadRegion();
    await this.migrate();
    await this.reload();
    this.installWatchers();
    await this.reconcile();
    await this.mirrorContacts();
  }

  /** Stop following the models' changes; a later call opens again. */
  close(): void {
    for (const stop of this.stops) stop();
    this.stops = [];
    this.opened = false;
  }

  private async ready(): Promise<void> {
    if (!this.opened) await this.open();
  }

  /** Bring a contact row into a person and its phone record, once; the old files are kept as `.bak`. */
  async migrate(): Promise<void> {
    const marker = this.marker();
    if (existsSync(marker)) return;
    let contacts: Contact[] = [];
    for (const row of await contactModel.getAll({})) contacts.push(this.contactViewOfRow(row));
    const oldFile = this.file();
    if (existsSync(oldFile)) {
      const parsed = readJson(oldFile);
      const wrapper = recordOfObject(parsed);
      const list = Array.isArray(parsed) ? parsed : wrapper !== null && Array.isArray(wrapper["contacts"]) ? wrapper["contacts"] : [];
      for (const item of list) {
        const contact = this.contactOfJson(item);
        if (contact !== null && !contacts.some((kept) => kept.id === contact.id)) contacts.push(contact);
      }
    }
    const known = new Set((await personModel.getAll({})).map((row) => String(row["id"])));
    const now = this.clock();
    for (const contact of contacts) {
      if (known.has(contact.id)) continue;
      const handles = await this.handlesOf(contact.numbers.map((entry) => ({ kind: "tel", value: entry.number, label: entry.kind })));
      await personModel.add({
        id: contact.id,
        name: contact.name,
        sortName: sortNameOf(contact.name),
        picture: "",
        favorite: contact.favorite,
        birthday: "",
        notes: "",
        me: false,
        createdAt: now,
        updatedAt: now,
      });
      await recordModel.add({
        source: "phone",
        sourceId: contact.id,
        person: contact.id,
        name: contact.name,
        handles,
        emails: [],
        picture: "",
        birthday: "",
        notes: "",
        etag: "",
        updatedAt: now,
      });
      known.add(contact.id);
    }
    this.keepOld(oldFile);
    this.keepOld(join(this.dir, "db", "contact.jsonl"));
    try {
      writeFileSync(marker, String(now) + "\n", { mode: 0o600 });
    } catch {
      // Without the marker the next start tries again; the person ids make it harmless.
    }
  }

  private keepOld(path: string): void {
    if (!existsSync(path)) return;
    try {
      renameSync(path, path + ".bak");
    } catch {
      // Left where it is: the rows are in the new models, so the next start tries again.
    }
  }

  private contactViewOfRow(row: Row): Contact {
    const numbers: ContactNumber[] = [];
    for (const item of arrayOf(row["numbers"])) {
      const record = recordOfObject(item);
      if (record === null) continue;
      const number = stringOf(record["number"]).trim();
      if (number.length === 0) continue;
      const kind = stringOf(record["kind"]);
      numbers.push({ number, kind: kind === "mobile" || kind === "home" || kind === "work" ? kind : "other" });
    }
    return { id: String(row["id"]), name: textField(row, "name"), numbers, favorite: boolOf(row["favorite"]) };
  }

  private contactOfJson(value: unknown): Contact | null {
    const record = recordOfObject(value);
    if (record === null) return null;
    const id = stringOf(record["id"]).trim();
    const name = stringOf(record["name"]).trim();
    const numbers: ContactNumber[] = [];
    for (const item of arrayOf(record["numbers"])) {
      const number = recordOfObject(item);
      if (number === null) continue;
      const text = stringOf(number["number"]).trim();
      if (text.length === 0) continue;
      const kind = stringOf(number["kind"]);
      numbers.push({ number: text, kind: kind === "mobile" || kind === "home" || kind === "work" ? kind : "other" });
    }
    const kept = id.length > 0 ? id : "c" + hashOf(name + ":" + JSON.stringify(numbers));
    return { id: kept, name, numbers, favorite: boolOf(record["favorite"]) };
  }

  /** The handles as the system keeps them: a telephone value in E.164 made with the region. */
  private async handlesOf(value: unknown): Promise<Handle[]> {
    const handles: Handle[] = [];
    for (const item of arrayOf(value)) {
      let kind = "";
      let text = "";
      let label = "";
      const record = recordOfObject(item);
      if (record === null) {
        text = stringOf(item).trim();
      } else {
        kind = stringOf(record["kind"]).trim().toLowerCase();
        text = stringOf(record["value"]).trim();
        label = stringOf(record["label"]).trim();
      }
      if (text.length === 0) continue;
      const lower = text.toLowerCase();
      if (kind.length === 0) {
        if (lower.startsWith("tel:") || /^[+0-9(]/.test(text)) kind = "tel";
        else if (lower.startsWith("mailto:")) kind = "mailto";
        else if (lower.startsWith("sip:")) kind = "sip";
        else if (lower.startsWith("matrix:")) kind = "matrix";
        else if (lower.startsWith("app:")) kind = "app";
        else kind = "tel";
      }
      if (kind !== "tel" && kind !== "mailto" && kind !== "sip" && kind !== "matrix" && kind !== "app") kind = "tel";
      if (kind === "tel") {
        const bare = lower.startsWith("tel:") ? text.slice(4) : text;
        text = telHandle(bare, this.region);
      } else if (kind === "mailto" && !lower.startsWith("mailto:")) {
        text = "mailto:" + text;
      } else if (kind === "sip" && !lower.startsWith("sip:")) {
        text = "sip:" + text;
      } else if (kind === "matrix" && !lower.startsWith("matrix:")) {
        text = "matrix:" + text;
      } else if (kind === "app" && !lower.startsWith("app:")) {
        text = "app:" + text;
      }
      const kept = label.length > 0 ? label : kind;
      if (handles.some((handle) => handle.kind === kind && (kind === "tel" ? matchNumbers(handle.value.replace(/^tel:/, ""), text.replace(/^tel:/, ""), this.region) : handle.value.toLowerCase() === text.toLowerCase()))) continue;
      handles.push({ kind, value: text, label: kept });
    }
    return handles;
  }

  private emailsOf(value: unknown): Email[] {
    const emails: Email[] = [];
    for (const item of arrayOf(value)) {
      const record = recordOfObject(item);
      let text = "";
      let label = "";
      if (record === null) text = stringOf(item).trim();
      else {
        text = stringOf(record["value"]).trim();
        label = stringOf(record["label"]).trim();
      }
      if (text.toLowerCase().startsWith("mailto:")) text = text.slice(7).trim();
      if (text.length === 0) continue;
      if (emails.some((email) => email.value.toLowerCase() === text.toLowerCase())) continue;
      emails.push({ value: text, label });
    }
    return emails;
  }

  private async reload(): Promise<void> {
    this.region = await this.regionNow();
    const persons = (await personModel.getAll({})).map(personOf).sort((left, right) => left.createdAt - right.createdAt || left.id.localeCompare(right.id));
    const records = (await recordModel.getAll({})).map(recordOf);
    this.snapshot = { persons, records };
    this.contactView = persons.map((person) => {
      const numbers: ContactNumber[] = [];
      for (const record of records) {
        if (record.person !== person.id) continue;
        for (const handle of record.handles) {
          if (handle.kind !== "tel") continue;
          const number = handle.value.replace(/^tel:/, "").trim();
          if (number.length === 0 || numbers.some((entry) => sameNumber(entry.number, number))) continue;
          const label = handle.label;
          numbers.push({ number, kind: label === "mobile" || label === "home" || label === "work" ? label : "other" });
        }
      }
      return { id: person.id, name: person.name, numbers, favorite: person.favorite };
    });
    this.cache.clear();
  }

  private installWatchers(): void {
    if (this.stops.length > 0) return;
    const external = (): void => {
      if (this.internal) return;
      this.queue = this.queue.then(() => this.externalChange()).catch(() => undefined);
    };
    for (const model of ["person", "record", "link"]) this.stops.push(onChange(model, undefined, external));
    this.stops.push(onChange("contact", undefined, (change: ModelChanged) => {
      if (this.internal) return;
      this.queue = this.queue.then(() => this.applyContact(change)).catch(() => undefined);
    }));
  }

  private async externalChange(): Promise<void> {
    if (this.internal) return;
    const prior = this.internal;
    this.internal = true;
    try {
      await this.reload();
      await this.mirrorContacts();
    } finally {
      this.internal = prior;
    }
  }

  /** The page's writes to the old rows: a contact add, edit or delete becomes a person's card. */
  private async applyContact(change: ModelChanged): Promise<void> {
    if (this.internal) return;
    await this.ready();
    const row = recordOfObject(change.row);
    if (row === null) return;
    const id = stringOf(row["id"]).trim();
    if (id.length === 0) return;
    if (change.action === "remove") {
      const person = await personModel.get(id);
      if (person !== null) await this.remove(id);
      return;
    }
    const name = textField(row, "name");
    const numbers = arrayOf(row["numbers"]).map((item) => {
      const number = recordOfObject(item);
      return number === null ? "" : stringOf(number["number"]);
    }).filter((number) => number.length > 0);
    const handles = numbers.map((number, index) => {
      const entry = recordOfObject(arrayOf(row["numbers"])[index]);
      return { kind: "tel", value: number, label: stringOf(entry?.["kind"]) };
    });
    const favorite = boolOf(row["favorite"]);
    const person = await personModel.get(id);
    if (person === null) await this.create({ id, name, handles, favorite });
    else await this.update(id, { name, handles, favorite });
  }

  /** A page-visible contact as the old model has it, from the persons and records. */
  contacts(): Contact[] {
    return this.contactView.map((contact) => ({
      id: contact.id,
      name: contact.name,
      numbers: contact.numbers.map((entry) => ({ number: entry.number, kind: entry.kind })),
      favorite: contact.favorite,
    }));
  }

  private contactViewRow(contact: Contact): Row {
    return { id: contact.id, name: contact.name, numbers: contact.numbers.map((entry) => ({ number: entry.number, kind: entry.kind })), favorite: contact.favorite };
  }

  private sameContact(left: Contact, right: Contact): boolean {
    return left.name === right.name && left.favorite === right.favorite && JSON.stringify(left.numbers) === JSON.stringify(right.numbers);
  }

  /** Bring any contact row the page wrote while no watcher ran into the persons, once at open. */
  private async reconcile(): Promise<void> {
    const wanted = new Map(this.contactView.map((contact) => [contact.id, contact]));
    for (const row of await contactModel.getAll({})) {
      const contact = this.contactViewOfRow(row);
      const current = wanted.get(contact.id);
      if (current === undefined || !this.sameContact(contact, current)) await this.applyContact({ model: "contact", action: "edit", row });
    }
  }

  /** The old `contact` rows as the page reads them today, kept equal to the persons after a change. */
  private async mirrorContacts(): Promise<void> {
    const prior = this.internal;
    this.internal = true;
    try {
      const wanted = this.contactView;
      const wantedIds = new Set(wanted.map((contact) => contact.id));
      const existing = new Map((await contactModel.getAll({})).map((row) => [String(row["id"]), row]));
      for (const [id] of existing) if (!wantedIds.has(id)) await contactModel.remove(id);
      for (const contact of wanted) {
        const row = existing.get(contact.id);
        if (row === undefined) await contactModel.add(this.contactViewRow(contact) as never);
        else {
          const current = this.contactViewOfRow(row);
          if (!this.sameContact(contact, current)) await contactModel.edit(contact.id, this.contactViewRow(contact) as never);
        }
      }
    } finally {
      this.internal = prior;
    }
  }

  /** change() for work that answers nothing. */
  private async changeDone(work: () => Promise<void>): Promise<void> {
    await this.ready();
    const prior = this.internal;
    this.internal = true;
    try {
      await work();
      await this.reload();
      await this.mirrorContacts();
    } finally {
      this.internal = prior;
    }
  }

  private async change<T>(work: () => Promise<T>): Promise<T> {
    await this.ready();
    const prior = this.internal;
    this.internal = true;
    try {
      const result = await work();
      await this.reload();
      await this.mirrorContacts();
      return result;
    } finally {
      this.internal = prior;
    }
  }

  private async personRow(id: string): Promise<PersonRow | null> {
    const row = await personModel.get(id);
    return row === null ? null : personOf(row);
  }

  private async newPerson(record: { name?: string; picture?: string; birthday?: string; notes?: string }): Promise<PersonRow> {
    const now = this.clock();
    const name = (record.name ?? "").trim();
    const row = await personModel.add({
      name,
      sortName: sortNameOf(name),
      picture: record.picture ?? "",
      favorite: false,
      birthday: record.birthday ?? "",
      notes: record.notes ?? "",
      me: false,
      createdAt: now,
      updatedAt: now,
    });
    return personOf(row);
  }

  /** A record's fields fill its person's, the phone's record first and then the newest. */
  private async recomputePerson(personId: string): Promise<void> {
    const current = await personModel.get(personId);
    if (current === null) return;
    const records = (await recordModel.getAll({ where: { person: personId } })).map(recordOf);
    if (records.length === 0) return;
    const ordered = [...records].sort((left, right) => {
      const leftPhone = left.source === "phone" ? 0 : 1;
      const rightPhone = right.source === "phone" ? 0 : 1;
      return leftPhone - rightPhone || right.updatedAt - left.updatedAt || right.id.localeCompare(left.id);
    });
    const person = personOf(current);
    const pick = (key: "name" | "picture" | "birthday" | "notes"): string => {
      for (const record of ordered) {
        const value = (record[key] ?? "").trim();
        if (value.length > 0) return value;
      }
      return person[key];
    };
    const name = pick("name");
    const updatedAt = Math.max(person.updatedAt, this.clock(), ...records.map((record) => record.updatedAt));
    const next: Row = {
      name,
      sortName: sortNameOf(name),
      picture: pick("picture"),
      birthday: pick("birthday"),
      notes: pick("notes"),
      updatedAt,
    };
    if (
      person.name !== next["name"] ||
      person.sortName !== next["sortName"] ||
      person.picture !== next["picture"] ||
      person.birthday !== next["birthday"] ||
      person.notes !== next["notes"]
    ) {
      await personModel.edit(personId, next as never);
    }
  }

  /** Whether an unlink keeps this record from joining this person again. */
  private async isApart(recordId: string, personId: string): Promise<boolean> {
    for (const row of await linkModel.getAll({ where: { record: recordId, person: personId, kind: "apart" } })) {
      if (stringOf(row["kind"]) === "apart") return true;
    }
    return false;
  }

  private sameHandles(left: RecordCard, right: RecordCard): boolean {
    for (const a of left.handles) {
      for (const b of right.handles) {
        if (a.kind === "tel" && b.kind === "tel" && matchNumbers(a.value.replace(/^tel:/, ""), b.value.replace(/^tel:/, ""), this.region)) return true;
        if (a.kind !== "tel" && a.kind === b.kind && a.value.toLowerCase() === b.value.toLowerCase()) return true;
      }
    }
    for (const a of left.emails) {
      for (const b of right.emails) {
        if (a.value.toLowerCase() === b.value.toLowerCase()) return true;
      }
    }
    return false;
  }

  /** Join a record to the person another record with the same handle belongs to, unless an unlink stops it. */
  private async relinkRecord(recordId: string): Promise<void> {
    const currentRow = await recordModel.get(recordId);
    if (currentRow === null) return;
    const record = recordOf(currentRow);
    const others = (await recordModel.getAll({})).map(recordOf).filter((other) => other.id !== record.id && other.person.length > 0);
    const matches: RecordCard[] = [];
    for (const other of others) {
      if (!this.sameHandles(record, other)) continue;
      if (await this.isApart(record.id, other.person)) continue;
      matches.push(other);
    }
    let target = record.person;
    if (matches.length > 0) {
      if (target.length === 0) target = matches[0]?.person ?? "";
      for (const match of matches) {
        if (match.person.length > 0 && match.person !== target) await this.mergeInto(target, match.person);
      }
      if (record.person !== target) await recordModel.edit(record.id, { person: target });
    } else if (target.length === 0) {
      const person = await this.newPerson(record);
      target = person.id;
      await recordModel.edit(record.id, { person: target });
    }
    if (target.length > 0) await this.recomputePerson(target);
  }

  /** Move B's records into A, keep its manual links, and remove B. */
  private async mergeInto(a: string, b: string): Promise<void> {
    if (a === b || a.length === 0 || b.length === 0) return;
    for (const row of await recordModel.getAll({ where: { person: b } })) await recordModel.edit(String(row["id"]), { person: a });
    for (const row of await linkModel.getAll({ where: { person: b } })) {
      if (stringOf(row["kind"]) === "same") await linkModel.edit(String(row["id"]), { person: a });
      else await linkModel.remove(String(row["id"]));
    }
    const bRow = await personModel.get(b);
    const aRow = await personModel.get(a);
    if (bRow !== null && aRow !== null && boolOf(bRow["me"])) await personModel.edit(a, { me: true });
    await personModel.remove(b);
  }

  /** The person's own card: the input creates its phone record, linked to whatever already holds its handles. */
  async create(input: ContactInput): Promise<PersonRow> {
    return this.change(async () => {
      await this.loadRegion();
      const now = this.clock();
      const name = (input.name ?? "").trim();
      const handles = await this.handlesOf(input.handles);
      const emails = this.emailsOf(input.emails);
      const row: Row = {
        name,
        sortName: sortNameOf(name),
        picture: input.picture ?? "",
        favorite: boolOf(input.favorite),
        birthday: input.birthday ?? "",
        notes: input.notes ?? "",
        me: false,
        createdAt: now,
        updatedAt: now,
      };
      if (input.id !== undefined && input.id.length > 0) row["id"] = input.id;
      const person = personOf(await personModel.add(row as never));
      const record = await recordModel.add({
        source: "phone",
        sourceId: person.id,
        person: person.id,
        name,
        handles,
        emails,
        picture: input.picture ?? "",
        birthday: input.birthday ?? "",
        notes: input.notes ?? "",
        etag: "",
        updatedAt: now,
      });
      await this.relinkRecord(String(record["id"]));
      await this.recomputePerson(person.id);
      return (await this.personRow(person.id)) ?? person;
    });
  }

  /** Change the phone's card for a person, creating one when it had none, and relink its handles. */
  async update(personId: string, input: ContactInput): Promise<PersonRow> {
    return this.change(async () => {
      await this.loadRegion();
      const person = await personModel.get(personId);
      if (person === null) throw new Error("No such person: " + personId);
      const now = this.clock();
      const rows = (await recordModel.getAll({ where: { person: personId } })).map(recordOf);
      const phone = rows.find((record) => record.source === "phone") ?? null;
      const patch: Row = { updatedAt: now };
      if (input.name !== undefined) {
        const name = input.name.trim();
        patch["name"] = name;
        patch["sortName"] = sortNameOf(name);
      }
      if (input.handles !== undefined) patch["handles"] = await this.handlesOf(input.handles);
      if (input.emails !== undefined) patch["emails"] = this.emailsOf(input.emails);
      if (input.picture !== undefined) patch["picture"] = input.picture;
      if (input.birthday !== undefined) patch["birthday"] = input.birthday;
      if (input.notes !== undefined) patch["notes"] = input.notes;
      let recordId = "";
      if (phone !== null) {
        recordId = phone.id;
        await recordModel.edit(phone.id, patch as never);
      } else {
        const name = input.name !== undefined ? input.name.trim() : textField(person, "name");
        const record = await recordModel.add({
          source: "phone",
          sourceId: personId,
          person: personId,
          name,
          handles: input.handles !== undefined ? await this.handlesOf(input.handles) : [],
          emails: input.emails !== undefined ? this.emailsOf(input.emails) : [],
          picture: input.picture ?? "",
          birthday: input.birthday ?? "",
          notes: input.notes ?? "",
          etag: "",
          updatedAt: now,
        });
        recordId = String(record["id"]);
      }
      if (input.favorite !== undefined) await personModel.edit(personId, { favorite: boolOf(input.favorite) });
      if (recordId.length > 0) await this.relinkRecord(recordId);
      await this.recomputePerson(personId);
      return (await this.personRow(personId)) ?? personOf(person);
    });
  }

  /** Remove a person: its phone record goes with it, other sources' records stay unlinked. */
  async remove(personId: string): Promise<void> {
    await this.changeDone(async () => {
      for (const row of await recordModel.getAll({ where: { person: personId } })) {
        if (stringOf(row["source"]) === "phone") await recordModel.remove(String(row["id"]));
        else await recordModel.edit(String(row["id"]), { person: "" });
      }
      for (const row of await linkModel.getAll({ where: { person: personId } })) await linkModel.remove(String(row["id"]));
      await personModel.remove(personId);
    });
  }

  /** Mark a person as a favourite, or not. */
  async setFavorite(personId: string, favorite: boolean): Promise<PersonRow | null> {
    return this.change(async () => {
      const person = await personModel.get(personId);
      if (person === null) return null;
      await personModel.edit(personId, { favorite: boolOf(favorite), updatedAt: this.clock() });
      return this.personRow(personId);
    });
  }

  /** Mark one person as the owner, and only one; null clears it. */
  async setMe(personId: string | null): Promise<PersonRow | null> {
    return this.change(async () => {
      for (const row of await personModel.getAll({})) {
        const id = String(row["id"]);
        const me = personId !== null && id === personId;
        if (boolOf(row["me"]) !== me) await personModel.edit(id, { me });
      }
      return personId === null ? null : this.personRow(personId);
    });
  }

  /** Merge B into A: its records move, it is removed, and its manual links are kept on A. */
  async link(personA: string, personB: string): Promise<PersonRow | null> {
    return this.change(async () => {
      if (personA === personB) return this.personRow(personA);
      await this.mergeInto(personA, personB);
      await this.recomputePerson(personA);
      return this.personRow(personA);
    });
  }

  /** Make a record its own person, and keep it from joining the one it left again. */
  async unlink(personId: string, recordId: string): Promise<PersonRow | null> {
    return this.change(async () => {
      const row = await recordModel.get(recordId);
      if (row === null) return null;
      const record = recordOf(row);
      const from = personId.length > 0 ? personId : record.person;
      const person = await this.newPerson(record);
      await recordModel.edit(recordId, { person: person.id });
      const apart = await linkModel.getAll({ where: { record: recordId, person: from, kind: "apart" } });
      if (apart.length === 0) await linkModel.add({ person: from, record: recordId, kind: "apart" });
      if (from.length > 0) await this.prunePerson(from);
      await this.recomputePerson(from.length > 0 ? from : person.id);
      return (await this.personRow(person.id)) ?? person;
    });
  }

  /** Remove a person that has no record left, and its links. */
  private async prunePerson(personId: string): Promise<void> {
    if (personId.length === 0) return;
    const remaining = await recordModel.getAll({ where: { person: personId } });
    if (remaining.length > 0) {
      await this.recomputePerson(personId);
      return;
    }
    for (const row of await linkModel.getAll({ where: { person: personId } })) await linkModel.remove(String(row["id"]));
    await personModel.remove(personId);
  }

  /** Add a source whose `pull` brings its records; its sync upserts them by source id. */
  addSource(source: PersonSource): void {
    this.sources.set(source.id, source);
  }

  /** Remove a source and every record it brought, with the persons left holding none. */
  async removeSource(id: string): Promise<void> {
    await this.ready();
    this.sources.delete(id);
    await this.changeDone(async () => {
      for (const record of (await recordModel.getAll({ where: { source: id } })).map(recordOf)) {
        const person = record.person;
        await recordModel.remove(record.id);
        await this.prunePerson(person);
      }
    });
  }

  /**
   * One app's card in its own source, `app:<id>`: an app that provides people writes through here,
   * and a record keeps only what its source holds. A card without an id is keyed by its content.
   */
  async saveFromApp(
    appId: string,
    input: { id?: string; name?: string; tels?: string[]; emails?: string[] },
  ): Promise<RecordCard> {
    const source = "app:" + appId;
    return this.change(async () => {
      await this.loadRegion();
      const handles: HandleInput[] = (input.tels ?? []).map((value) => ({ kind: "tel", value }));
      const emails: EmailInput[] = (input.emails ?? []).map((value) => ({ value }));
      const sourceId = (input.id ?? "").trim() || "h" + hashOf(JSON.stringify({ name: input.name ?? "", handles, emails }));
      const { record } = await this.upsert(
        { sourceId, name: input.name ?? "", handles, emails, updatedAt: this.clock() },
        source,
        sourceId,
      );
      await this.relinkRecord(record.id);
      const saved = await recordModel.get(record.id);
      return saved === null ? record : recordOf(saved);
    });
  }

  /** Upsert a source's records, remove the ones it no longer has, and relink each. */
  async syncSource(id: string): Promise<{ added: number; removed: number }> {
    await this.ready();
    const source = this.sources.get(id);
    if (source === undefined) throw new Error("No such source: " + id);
    const pulled = await source.pull();
    let added = 0;
    let removed = 0;
    await this.changeDone(async () => {
      await this.loadRegion();
      const existing = (await recordModel.getAll({ where: { source: id } })).map(recordOf);
      const seen = new Set<string>();
      for (const input of pulled) {
        const sourceId = (input.sourceId ?? "").trim() || "h" + hashOf(JSON.stringify(input));
        seen.add(sourceId);
        const { record, created } = await this.upsert(input, id, sourceId);
        if (created) added += 1;
        await this.relinkRecord(record.id);
      }
      for (const record of existing) {
        if (seen.has(record.sourceId)) continue;
        const person = record.person;
        await recordModel.remove(record.id);
        removed += 1;
        await this.prunePerson(person);
      }
    });
    return { added, removed };
  }

  /** One source's record, updated in place by its source id or made. */
  private async upsert(input: RecordInput, source: string, sourceId: string): Promise<{ record: RecordCard; created: boolean }> {
    const sourceRows = (await recordModel.getAll({ where: { source } })).map(recordOf);
    const existing = sourceRows.find((record) => record.sourceId === sourceId) ?? null;
    const now = this.clock();
    const handlesInput = input.handles !== undefined ? input.handles : [];
    const fields: Row = {
      source,
      sourceId,
      name: (input.name ?? "").trim(),
      handles: await this.handlesOf(handlesInput),
      emails: this.emailsOf(input.emails),
      picture: input.picture ?? "",
      birthday: input.birthday ?? "",
      notes: input.notes ?? "",
      etag: input.etag ?? "",
      updatedAt: input.updatedAt ?? now,
    };
    if (existing !== null) {
      const row = await recordModel.edit(existing.id, fields as never);
      return { record: recordOf(row), created: false };
    }
    const row = await recordModel.add({ ...fields, person: "" } as never);
    return { record: recordOf(row), created: true };
  }

  /** The real path of a `.vcf` under the home, or "" when it may not be read. */
  private vcardPath(path: string): string {
    const text = path.trim();
    if (text.length === 0 || !text.toLowerCase().endsWith(".vcf")) return "";
    let real = "";
    try {
      real = realpathSync(isAbsolute(text) ? text : resolve(this.home, text));
    } catch {
      return "";
    }
    let root = "";
    try {
      root = realpathSync(this.home);
    } catch {
      root = resolve(this.home);
    }
    if (real !== root && !real.startsWith(root + sep)) return "";
    try {
      const stats = statSync(real);
      if (!stats.isFile() || stats.size > MAX_VCARD) return "";
    } catch {
      return "";
    }
    return real;
  }

  /** carlos-root's answer to a fresh `sim-phonebook` request, or "" when it did not answer in time. */
  private async readSimPhonebook(): Promise<string> {
    if (this.simPhonebook !== undefined) return this.simPhonebook();
    const token = String(this.clock()) + "-" + String(Math.floor(Math.random() * 1000000000));
    try {
      mkdirSync(this.requestsDir, { recursive: true });
      const request = join(this.requestsDir, "sim-phonebook");
      rmSync(request, { force: true });
      writeFileSync(request, token + "\n", { mode: 0o644 });
    } catch {
      return "";
    }
    const deadline = this.clock() + this.simTimeoutMs;
    while (this.clock() < deadline) {
      let text = "";
      try {
        text = readFileSync(this.simAnswerFile, "utf8");
      } catch {
        text = "";
      }
      if ((text.split("\n")[0] ?? "") === "token " + token) return text;
      await this.sleep(250);
    }
    return "";
  }

  /** The SIM's phonebook, decoded and upserted into the `sim` source, linked by number. */
  async importSim(): Promise<{ added: number }> {
    await this.ready();
    const text = await this.readSimPhonebook();
    if (text.length === 0) throw new Error("no-modem");
    const answer = parseSimPhonebook(text);
    if (answer.error.length > 0) throw new Error(answer.error);
    const before = await personModel.count();
    await this.changeDone(async () => {
      await this.loadRegion();
      for (const entry of answer.entries) {
        const decoded = decodeAdn(entry.bytes);
        if (decoded === null) continue;
        const number = decoded.number.trim();
        const name = decoded.name.trim().length > 0 ? decoded.name.trim() : number;
        if (name.length === 0) continue;
        const handles: HandleInput[] = number.length > 0 ? [{ kind: "tel", value: number }] : [];
        const { record } = await this.upsert(
          { name, handles, updatedAt: this.clock() },
          "sim",
          entry.phonebook + ":" + String(entry.record),
        );
        await this.relinkRecord(record.id);
      }
    });
    const after = await personModel.count();
    return { added: Math.max(0, after - before) };
  }

  /** Add the cards of a `.vcf` under the home, merging each into the person whose handle it shares. */
  async importVcf(path: string): Promise<{ added: number; contacts: Contact[] }> {
    await this.ready();
    // The page's own writes to the old rows land first, so a card merges into what it just saved.
    await this.queue;
    const file = this.vcardPath(path);
    if (file.length === 0) return { added: 0, contacts: this.contacts() };
    let text = "";
    try {
      text = readFileSync(file, "utf8");
    } catch {
      return { added: 0, contacts: this.contacts() };
    }
    const before = await personModel.count();
    await this.changeDone(async () => {
      await this.loadRegion();
      for (const card of parseVCards(text)) {
        const sourceId = card.uid.trim() || "h" + hashOf(JSON.stringify(card));
        const { record } = await this.upsert(
          {
            name: card.name,
            handles: card.tels.map((tel) => ({ kind: "tel", value: tel.value, label: tel.label })),
            emails: card.emails.map((email) => ({ value: email.value, label: email.label })),
            picture: card.photo,
            birthday: card.birthday,
            notes: card.notes,
            updatedAt: this.clock(),
          },
          "vcf",
          sourceId,
        );
        await this.relinkRecord(record.id);
      }
    });
    const after = await personModel.count();
    return { added: Math.max(0, after - before), contacts: this.contacts() };
  }

  /** A person as a vCard 4.0, its numbers, mail addresses, photo, birthday and notes. */
  async exportVcf(personId: string): Promise<string> {
    await this.ready();
    const person = await this.personRow(personId);
    if (person === null) return "";
    const records = (await recordModel.getAll({ where: { person: personId } })).map(recordOf);
    const ordered = [...records].sort((left, right) => {
      const leftPhone = left.source === "phone" ? 0 : 1;
      const rightPhone = right.source === "phone" ? 0 : 1;
      return leftPhone - rightPhone || right.updatedAt - left.updatedAt;
    });
    const tels: CardInput["tels"] = [];
    const emails: CardInput["emails"] = [];
    for (const record of ordered) {
      for (const handle of record.handles) {
        if (handle.kind !== "tel") continue;
        const value = handle.value.replace(/^tel:/, "");
        if (tels.some((tel) => sameNumber(tel.value, value))) continue;
        tels.push({ value, label: handle.label });
      }
      for (const email of record.emails) {
        if (emails.some((kept) => kept.value.toLowerCase() === email.value.toLowerCase())) continue;
        emails.push({ value: email.value, label: email.label });
      }
    }
    return writeVCard({
      uid: ordered[0]?.sourceId ?? person.id,
      name: person.name,
      tels,
      emails,
      photo: person.picture,
      birthday: person.birthday,
      notes: person.notes,
    });
  }

  /** Who a handle belongs to: a number in any spelling, a mail address, or a handle as written. */
  async lookup(handleOrRaw: string): Promise<Lookup | null> {
    await this.ready();
    const key = handleOrRaw.trim();
    if (key.length === 0) return null;
    if (this.cache.has(key)) return this.cache.get(key) ?? null;
    if (this.snapshot === null) await this.reload();
    const found = this.findLookup(key);
    this.cache.set(key, found);
    return found;
  }

  private findLookup(key: string): Lookup | null {
    const snapshot = this.snapshot;
    if (snapshot === null) return null;
    const lower = key.toLowerCase();
    for (const record of snapshot.records) {
      const person = snapshot.persons.find((entry) => entry.id === record.person);
      if (person === undefined) continue;
      for (const handle of record.handles) {
        if (this.handleMatches(handle, key, lower)) return { person: person.id, name: person.name, picture: person.picture };
      }
      for (const email of record.emails) {
        const value = email.value.toLowerCase();
        if (lower === value || lower === "mailto:" + value) return { person: person.id, name: person.name, picture: person.picture };
      }
    }
    return null;
  }

  private handleMatches(handle: Handle, key: string, lower: string): boolean {
    const value = handle.value;
    if (handle.kind === "tel") {
      const ours = value.replace(/^tel:/, "");
      const theirs = lower.startsWith("tel:") ? key.slice(4) : key;
      return matchNumbers(ours, theirs, this.region);
    }
    if (handle.kind === "mailto") {
      const ours = value.replace(/^mailto:/i, "").toLowerCase();
      const theirs = lower.startsWith("mailto:") ? key.slice(7) : key;
      return ours === theirs.toLowerCase();
    }
    return value.toLowerCase() === lower;
  }

  /** The name for a number at once, from the rows last read; "" when unknown. */
  nameFor(number: string): string {
    const snapshot = this.snapshot;
    if (snapshot === null) return "";
    for (const record of snapshot.records) {
      const person = snapshot.persons.find((entry) => entry.id === record.person);
      if (person === undefined) continue;
      for (const handle of record.handles) {
        if (handle.kind !== "tel") continue;
        if (matchNumbers(handle.value.replace(/^tel:/, ""), number, this.region)) return person.name;
      }
    }
    return "";
  }
}
