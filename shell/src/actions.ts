/**
 * @file The backend's answers to carlOS's actions (`@carlos/models/actions.ts`): each the work of a
 * keeper of the rows (Tasks, Photos, Music, Messages, Calls, Contacts, the Store), served beside the
 * models on the page's channel. What changes in the rows reaches the page as the models' changes, so
 * most answer nothing.
 */
import { numberField, recordField, textField } from "@carlos/models/actions.ts";
import type { Calls } from "./calls.ts";
import type { Contacts } from "./contacts.ts";
import type { Messages } from "./messages.ts";
import type { Music } from "./music.ts";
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
  store: Store;
}

/** A handler that answers nothing once its work is done. */
const done = (work: Promise<unknown>): Promise<unknown> => work.then(() => null);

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
  "apps.install": (payload: unknown): unknown => done(keepers.store.installApp(recordField(payload, "app"), recordField(payload, "choice"))),
  "apps.update": (payload: unknown): unknown => done(keepers.store.updateInstalled(textField(payload, "id"), recordField(payload, "choice"))),
  "apps.upgrade": (payload: unknown): unknown => done(keepers.store.upgradeApp(textField(payload, "id"))),
  "apps.uninstall": (payload: unknown): unknown => done(keepers.store.uninstallApp(textField(payload, "id"))),
});
