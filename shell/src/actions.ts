/**
 * @file The backend's answers to carlOS's actions (`@carlos/models/actions.ts`): each the work of a
 * keeper of the rows (Tasks, Photos, Music, Messages, Calls, Contacts, the Store), served beside the
 * models on the page's channel. What changes in the rows reaches the page as the models' changes, so
 * most answer nothing.
 */
import { numberField, recordField, textField } from "@carlos/models/actions.ts";
import type { CardDavAccounts } from "./carddav-accounts.ts";
import type { Calls } from "./calls.ts";
import type { Contacts } from "./contacts.ts";
import type { Messages } from "./messages.ts";
import type { Music } from "./music.ts";
import type { People } from "./people.ts";
import type { Photos } from "./photos.ts";
import type { Store } from "./store.ts";
import type { Tasks } from "./tasks.ts";

export interface Keepers {
  tasks: Tasks;
  photos: Photos;
  music: Music;
  messages: Messages;
  calls: Calls;
  contacts: Contacts;
  people: People;
  accounts: CardDavAccounts;
  store: Store;
}

/** A handler that answers nothing once its work is done. */
const done = (work: Promise<unknown>): Promise<unknown> => work.then(() => null);

/** A payload's boolean field, false when it has none. */
const boolField = (payload: unknown, key: string): boolean => {
  if (typeof payload !== "object" || payload === null) return false;
  return (payload as Record<string, unknown>)[key] === true;
};

/** Whether a payload names a field, so an update leaves the ones it does not name alone. */
const hasField = (payload: unknown, key: string): boolean =>
  typeof payload === "object" && payload !== null && Object.prototype.hasOwnProperty.call(payload, key);

/** A payload's list of `{ value, label }` entries, as a person's numbers or mail addresses. */
const contactList = (payload: unknown, key: string): Array<{ value: string; label: string }> => {
  if (typeof payload !== "object" || payload === null) return [];
  const value = (payload as Record<string, unknown>)[key];
  if (!Array.isArray(value)) return [];
  const entries: Array<{ value: string; label: string }> = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const record = item as Record<string, unknown>;
    const text = typeof record["value"] === "string" ? record["value"] : "";
    if (text.length === 0) continue;
    entries.push({ value: text, label: typeof record["label"] === "string" ? record["label"] : "" });
  }
  return entries;
};

/** The person fields an update names. */
const personFields = (payload: unknown): { name?: string; handles?: { kind: string; value: string; label: string }[]; emails?: { value: string; label: string }[]; birthday?: string; notes?: string; favorite?: boolean } => {
  const fields: { name?: string; handles?: { kind: string; value: string; label: string }[]; emails?: { value: string; label: string }[]; birthday?: string; notes?: string; favorite?: boolean } = {};
  if (hasField(payload, "name")) fields.name = textField(payload, "name");
  if (hasField(payload, "tels")) fields.handles = contactList(payload, "tels").map((entry) => ({ kind: "tel", value: entry.value, label: entry.label }));
  if (hasField(payload, "emails")) fields.emails = contactList(payload, "emails");
  if (hasField(payload, "birthday")) fields.birthday = textField(payload, "birthday");
  if (hasField(payload, "notes")) fields.notes = textField(payload, "notes");
  if (hasField(payload, "favorite")) fields.favorite = boolField(payload, "favorite");
  return fields;
};

/** Every action, by its name. */
export const carlosActions = (keepers: Keepers): Record<string, (payload: unknown) => unknown> => ({
  "tasks.toggle": (payload: unknown): unknown => done(keepers.tasks.toggleTask(textField(payload, "id"))),
  "tasks.toggleDuty": (payload: unknown): unknown => done(keepers.tasks.toggleDuty(textField(payload, "id"))),
  "tasks.fromText": (payload: unknown): unknown => {
    const project = textField(payload, "project");
    return done(keepers.tasks.addTaskFromText(textField(payload, "text"), project.length > 0 ? project : null));
  },
  "tasks.snooze": (payload: unknown): unknown => keepers.tasks.snooze(textField(payload, "kind"), textField(payload, "id"), numberField(payload, "minutes")),
  "photos.scan": (): unknown => done(keepers.photos.index()),
  "photos.delete": (payload: unknown): unknown => done(keepers.photos.deletePhoto(textField(payload, "name"))),
  "music.scan": (): unknown => done(keepers.music.library()),
  "messages.sync": (): unknown => done(keepers.messages.conversations()),
  "messages.read": (payload: unknown): unknown => keepers.messages.conversation(textField(payload, "number")),
  "messages.send": (payload: unknown): unknown => keepers.messages.send(textField(payload, "number"), textField(payload, "text")),
  "calls.refresh": (): unknown => done(keepers.calls.refresh()),
  "contacts.import": (payload: unknown): unknown => keepers.contacts.import(textField(payload, "path")).then((answer) => ({ added: answer.added })),
  "people.save": (payload: unknown): unknown => {
    const record = recordField(payload, "record");
    return done(
      keepers.people.saveFromApp(textField(payload, "app"), {
        id: textField(record, "id"),
        name: textField(record, "name"),
        tels: Array.isArray(record["tels"]) ? record["tels"].filter((value): value is string => typeof value === "string") : [],
        emails: Array.isArray(record["emails"]) ? record["emails"].filter((value): value is string => typeof value === "string") : [],
      }),
    );
  },
  "calls.report": (payload: unknown): unknown => {
    const call = recordField(payload, "call");
    const state = textField(call, "state");
    return done(
      keepers.calls.report(textField(payload, "app"), {
        id: textField(call, "id"),
        handle: textField(call, "handle"),
        direction: textField(call, "direction") === "in" ? "in" : "out",
        state: (state === "dialing" || state === "active" || state === "held" || state === "ended" ? state : "ringing") as
          | "ringing"
          | "dialing"
          | "active"
          | "held"
          | "ended",
      }),
    );
  },
  "messages.deliver": (payload: unknown): unknown => {
    const message = recordField(payload, "message");
    return done(
      keepers.messages.deliver(textField(payload, "app"), {
        id: textField(message, "id"),
        handle: textField(message, "handle"),
        text: textField(message, "text"),
        at: numberField(message, "at"),
      }),
    );
  },
  "people.create": (payload: unknown): unknown =>
    keepers.people.create(personFields(payload)).then((person) => ({ id: person.id })),
  "people.update": (payload: unknown): unknown => done(keepers.people.update(textField(payload, "id"), personFields(payload))),
  "people.remove": (payload: unknown): unknown => done(keepers.people.remove(textField(payload, "id"))),
  "people.favorite": (payload: unknown): unknown => done(keepers.people.setFavorite(textField(payload, "id"), boolField(payload, "on"))),
  "people.setMe": (payload: unknown): unknown => {
    const value = typeof payload === "object" && payload !== null ? (payload as Record<string, unknown>)["id"] : null;
    return done(keepers.people.setMe(typeof value === "string" ? value : null));
  },
  "people.link": (payload: unknown): unknown =>
    keepers.people.link(textField(payload, "a"), textField(payload, "b")).then((person) => ({ id: person?.id ?? textField(payload, "a") })),
  "people.unlink": (payload: unknown): unknown => done(keepers.people.unlink(textField(payload, "person"), textField(payload, "record"))),
  "people.export": (payload: unknown): unknown => keepers.people.exportVcf(textField(payload, "id")).then((vcard) => ({ vcard })),
  "people.importSim": (): unknown => keepers.people.importSim().then((answer) => ({ added: answer.added })),
  "people.accounts": (): unknown => keepers.accounts.list(),
  "people.addAccount": (payload: unknown): unknown =>
    keepers.accounts
      .add({
        name: textField(payload, "name"),
        url: textField(payload, "url"),
        username: textField(payload, "username"),
        password: textField(payload, "password"),
      })
      .then((answer) => ({ id: answer.id }))
      .catch((error: unknown) => ({ error: error instanceof Error ? error.message : String(error) })),
  "people.removeAccount": (payload: unknown): unknown => done(keepers.accounts.remove(textField(payload, "id"))),
  "people.syncAccount": (payload: unknown): unknown =>
    keepers.accounts
      .sync(textField(payload, "id"))
      .then((answer) => ({ added: answer.added, removed: answer.removed }))
      .catch((error: unknown) => ({ error: error instanceof Error ? error.message : String(error) })),
  "calls.place": (payload: unknown): unknown =>
    keepers.calls.dial(textField(payload, "handle")).then((call) => ({ ok: call.id.length > 0 && call.state !== "ended" })),
  "calls.forget": (payload: unknown): unknown => done(keepers.calls.forget(textField(payload, "id"))),
  "messages.remove": (payload: unknown): unknown => done(keepers.messages.remove(textField(payload, "conversation"))),
  "messages.draft": (payload: unknown): unknown => done(keepers.messages.setDraft(textField(payload, "conversation"), textField(payload, "text"))),
  "apps.install": (payload: unknown): unknown => done(keepers.store.installApp(recordField(payload, "app"), recordField(payload, "choice"))),
  "apps.update": (payload: unknown): unknown => done(keepers.store.updateInstalled(textField(payload, "id"), recordField(payload, "choice"))),
  "apps.upgrade": (payload: unknown): unknown => done(keepers.store.upgradeApp(textField(payload, "id"))),
  "apps.uninstall": (payload: unknown): unknown => done(keepers.store.uninstallApp(textField(payload, "id"))),
});
