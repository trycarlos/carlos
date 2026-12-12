/**
 * @file The actions on carlOS's rows that are more than a row's write: what the page asks of
 * whoever keeps the models (the backend on the phone, the demo's worker in a tab) through the
 * worker channel, `worker.request(name, payload)`. A plain add, edit or remove goes through the
 * model's own api instead, its rules in the model's hooks.
 */

/** Each action's name, what it is handed and what it answers. */
export interface CarlosActions {
  /** Done, or undone, now. */
  "tasks.toggle": { payload: { id: string }; result: null };
  /** Done today, or undone: the duty's run grows or shrinks. */
  "tasks.toggleDuty": { payload: { id: string }; result: null };
  /** A phrase read into a task (its day and time), in a project or none. */
  "tasks.fromText": { payload: { text: string; project: string | null }; result: null };
  /** Remind of a duty or a task again in so many minutes. */
  "tasks.snooze": { payload: { kind: "task" | "duty"; id: string; minutes: number }; result: boolean };
  /** Pictures looked at again: the rows in step with the folder. */
  "photos.scan": { payload: null; result: null };
  /** A photo moved to the Trash, its row gone. */
  "photos.delete": { payload: { name: string }; result: null };
  /** Music looked at again: the rows in step with the folders. */
  "music.scan": { payload: null; result: null };
  /** The modem's new messages read into the rows. */
  "messages.sync": { payload: null; result: null };
  /** A conversation read: its messages, oldest first, marked read. */
  "messages.read": { payload: { number: string }; result: ThreadMessage[] };
  /** A text sent and kept. */
  "messages.send": { payload: { number: string; text: string }; result: { ok: boolean; error: string } };
  /** The modem's calls looked at again (the log is the rows). */
  "calls.refresh": { payload: null; result: null };
  /** The cards of a .vcf under the home added to the contacts. */
  "contacts.import": { payload: { path: string }; result: { added: number } };
  /** An app's card saved into its own source, `app:<app>`. */
  "people.save": { payload: { app: string; record: { id?: string; name: string; tels: string[]; emails: string[] } }; result: null };
  /** An app reports one of its calls, which the broker draws. */
  "calls.report": {
    payload: { app: string; call: { id: string; handle: string; direction: "in" | "out"; state: "ringing" | "dialing" | "active" | "held" | "ended" } };
    result: null;
  };
  /** An app delivers a message, which the broker keeps. */
  "messages.deliver": { payload: { app: string; message: { id: string; handle: string; text: string; at: number } }; result: null };
  /** A person made in the phone's own source. */
  "people.create": { payload: PersonInput; result: { id: string } };
  /** A person's phone card changed, creating it when it had none. */
  "people.update": { payload: { id: string } & Partial<PersonInput>; result: null };
  /** A person and its phone record removed. */
  "people.remove": { payload: { id: string }; result: null };
  /** A person marked a favourite, or not. */
  "people.favorite": { payload: { id: string; on: boolean }; result: null };
  /** The person who owns the phone set, or cleared when the id is null. */
  "people.setMe": { payload: { id: string | null }; result: null };
  /** Two persons merged into one. */
  "people.link": { payload: { a: string; b: string }; result: { id: string } };
  /** A record made its own person, kept apart from the one it left. */
  "people.unlink": { payload: { person: string; record: string }; result: null };
  /** A person as a vCard. */
  "people.export": { payload: { id: string }; result: { vcard: string } };
  /** The SIM's phonebook read over QMI, its contacts added to the `sim` source. */
  "people.importSim": { payload: null; result: { added: number } };
  /** The CardDAV accounts People's settings keeps, without their passwords. */
  "people.accounts": { payload: null; result: CardDavAccountInfo[] };
  /** A CardDAV account discovered and added, its books pulled into People. */
  "people.addAccount": { payload: { name: string; url: string; username: string; password: string }; result: { id: string } | { error: string } };
  /** A CardDAV account forgotten, with its password and every record it brought. */
  "people.removeAccount": { payload: { id: string }; result: null };
  /** A CardDAV account pulled now. */
  "people.syncAccount": { payload: { id: string }; result: { added: number; removed: number } | { error: string } };
  /** A call placed straight from the dialer, with no confirmation sheet. */
  "calls.place": { payload: { handle: string }; result: { ok: boolean } };
  /** One call log entry forgotten, or every entry when no id is named. */
  "calls.forget": { payload: { id: string }; result: null };
  /** A conversation forgotten, with its messages. */
  "messages.remove": { payload: { conversation: string }; result: null };
  /** The text the person typed in a conversation and did not send yet. */
  "messages.draft": { payload: { conversation: string; text: string }; result: null };
  /** An app installed (its bundle or phone layout fetched first), with what it may do. */
  "apps.install": { payload: { app: Record<string, unknown>; choice: Record<string, unknown> }; result: null };
  /** What an installed app may do changed. */
  "apps.update": { payload: { id: string; choice: Record<string, unknown> }; result: null };
  /** An installed app updated to the catalogue's newer version, keeping what the person chose. */
  "apps.upgrade": { payload: { id: string }; result: null };
  /** An app uninstalled: its files and its site's stored data with it. */
  "apps.uninstall": { payload: { id: string }; result: null };
}

/** A telephone number or mail address a person keeps, with what it is. */
export interface PersonContact {
  value: string;
  label: string;
}

/** A person's card: a name, and optional telephone numbers, mail addresses and details. */
export interface PersonInput {
  name: string;
  tels: PersonContact[];
  emails: PersonContact[];
  birthday: string;
  notes: string;
  favorite: boolean;
}

/** One CardDAV address book as an account keeps it. */
export interface CardDavBookInfo {
  href: string;
  name: string;
  syncToken: string;
  ctag: string;
}

/** One CardDAV account as `people.accounts` lists it; the password stays in the password store. */
export interface CardDavAccountInfo {
  id: string;
  name: string;
  url: string;
  username: string;
  principal: string;
  home: string;
  books: CardDavBookInfo[];
  lastSync: number;
  lastError: string;
}

/** A message of a conversation, as `messages.read` answers it. */
export interface ThreadMessage {
  id: string;
  number: string;
  text: string;
  at: number;
  mine: boolean;
  state: string;
  read: boolean;
}

export type ActionName = keyof CarlosActions;

/** Every action's name. */
export const ACTION_NAMES: ActionName[] = [
  "tasks.toggle",
  "tasks.toggleDuty",
  "tasks.fromText",
  "tasks.snooze",
  "photos.scan",
  "photos.delete",
  "music.scan",
  "messages.sync",
  "messages.read",
  "messages.send",
  "calls.refresh",
  "contacts.import",
  "people.save",
  "calls.report",
  "messages.deliver",
  "people.create",
  "people.update",
  "people.remove",
  "people.favorite",
  "people.setMe",
  "people.link",
  "people.unlink",
  "people.export",
  "people.importSim",
  "people.accounts",
  "people.addAccount",
  "people.removeAccount",
  "people.syncAccount",
  "calls.place",
  "calls.forget",
  "messages.remove",
  "messages.draft",
  "apps.install",
  "apps.update",
  "apps.upgrade",
  "apps.uninstall",
];

/** A payload's text field, "" when it has none. */
export const textField = (payload: unknown, key: string): string => {
  if (typeof payload !== "object" || payload === null) return "";
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

/** A payload's number field, 0 when it has none. */
export const numberField = (payload: unknown, key: string): number => {
  if (typeof payload !== "object" || payload === null) return 0;
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
};

/** A payload's record field, {} when it has none. */
export const recordField = (payload: unknown, key: string): Record<string, unknown> => {
  if (typeof payload !== "object" || payload === null) return {};
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
};
