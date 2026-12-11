/**
 * @file The page's old contacts, as a view over People: the persons' telephone handles in the
 * `contact` shape Phone reads today, the name for a number, and the `.vcf` import. People keeps the
 * old `contact` rows in step and maps the page's own writes back onto its persons, so this module
 * only names that view until the page reads the person and record models itself.
 */
import type { Contact } from "../contract.ts";
import { People, type PeopleOptions } from "./people.ts";

export interface ContactsOptions {
  /** The state folder the old `contacts.json` lived in and the marker lives in. */
  dir: string;
  /** The home a `.vcf` import is read under. */
  home: string;
  /** The region for national numbers; the Settings row is read when absent. */
  region?: PeopleOptions["region"];
  /** An already constructed People, so a backend shares one service between its callers. */
  people?: People;
}

export class Contacts {
  dir: string;
  home: string;
  people: People;

  constructor(options: ContactsOptions) {
    this.dir = options.dir;
    this.home = options.home;
    this.people = options.people ?? new People({ dir: options.dir, home: options.home, ...(options.region !== undefined ? { region: options.region } : {}) });
  }

  /** Bring the old rows into People once, read them, and keep the contact view in step. */
  async open(): Promise<void> {
    await this.people.open();
  }

  /** Stop following the models' changes. */
  close(): void {
    this.people.close();
  }

  /** Every contact as Phone reads it today, in the persons' order. */
  contacts(): Contact[] {
    return this.people.contacts();
  }

  /** The contact's name for a number, matched by E.164 or its last eight digits, or "". */
  nameFor(number: string): string {
    return this.people.nameFor(number);
  }

  /** Add the cards of a `.vcf` under the home, merging each into the person whose handle it shares. */
  async import(path: string): Promise<{ added: number; contacts: Contact[] }> {
    return this.people.importVcf(path);
  }
}
