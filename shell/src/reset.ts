/**
 * @file Settings' Reset, the backend's side: the person's `setting` row back to its defaults (the
 * name lives in `me.json` and is left alone), and the erase marker whose parts `phone/session.sh`
 * removes at its next start before anything opens them. The PIN is the account's password and is
 * never touched here.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import settingModel from "@carlos/models/setting.ts";
import { asyncMethod, defineService, type Service } from "../host/service.ts";
import { journalDir } from "./journal.ts";
import { restart } from "./session.ts";

/** The person's one `setting` row, as the Settings backend names it. */
export const SETTINGS_ID = "device";

export interface ResetOptions {
  /** The folder holding the erase marker; defaults to the journal's folder. */
  stateHome?: string;
  /** How the session ends; tests answer without asking logind. */
  restart?: () => Promise<boolean>;
}

/** What one erase asks for: carlOS's own folders, and the person's files with them. */
export interface EraseParts {
  files: boolean;
}

/** The marker's lines: `state` always, `files` when the home's Pictures, Music, Downloads and Documents go too. */
export const eraseMarker = (parts: EraseParts): string => "state\n" + (parts.files ? "files\n" : "");

export class Reset {
  stateHome: string;
  private end: () => Promise<boolean>;

  constructor(options: ResetOptions = {}) {
    this.stateHome = options.stateHome ?? journalDir();
    this.end = options.restart ?? (() => restart());
  }

  /**
   * Put the `setting` row back to its defaults. Removing the row and adding it again lets the
   * store fill every field's default; `onboarded` is kept, so the first-use steps do not run again.
   * `me.json` (the name and picture) is a different file and is untouched, as are the apps, the
   * models' data and the PIN.
   */
  async resetSettings(): Promise<boolean> {
    const row = await settingModel.get(SETTINGS_ID);
    const onboarded = row !== null && row["onboarded"] === true;
    if (await settingModel.exists({ id: SETTINGS_ID })) await settingModel.remove(SETTINGS_ID);
    await settingModel.add({ id: SETTINGS_ID, onboarded });
    return true;
  }

  /**
   * Write the erase marker and end the session. The next `phone/session.sh` removes what the
   * marker names, deletes the marker and goes on: carlOS starts as new, with onboarding again.
   */
  async erase(files: boolean): Promise<boolean> {
    mkdirSync(this.stateHome, { recursive: true });
    writeFileSync(join(this.stateHome, "erase"), eraseMarker({ files }), { mode: 0o600 });
    return this.end();
  }
}

export const resetService = (reset: Reset): Service =>
  defineService({
    name: "reset",
    methods: [
      asyncMethod("resetSettings", [], () => reset.resetSettings()),
      asyncMethod("eraseEverything", ["boolean"], (args) => reset.erase(args.bool(0))),
    ],
    events: [],
  });
