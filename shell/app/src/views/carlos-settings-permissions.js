/**
 * @file Settings › Privacy › Permissions: by permission, the installed apps that declare it and
 * what each may do, the sites in the Browser that kept an answer, and the way back to asking
 * (`docs/permissions.md`). Reads the installed records, the broker's recent uses and the settings
 * row; every change goes through the broker's `set`.
 */
import View from "@lightstart/light";
import { html, key } from "@lightstart/light/html";
import apps from "../controllers/apps.js";
import permissions from "../controllers/permissions.js";
import preferences from "../controllers/preferences.js";
import settings from "../controllers/settings.js";
import { PERMISSIONS, labelOf } from "../lib/permissions.js";
import { PERMISSION_ANSWERS, PERMISSION_STATE_WORDS, relativeTime } from "../lib/settings.js";
import { actionItem, endBox, group, item, toggle, valueText } from "./carlos-settings-parts.js";

/** @import { Installed } from "../../../contract.ts" */
/** @import { Permission } from "../lib/permissions.js" */

/** @typedef {{ granted: string[], refused: string[] }} Kept */
/** @typedef {{ [origin: string]: Kept }} SitePermissions */
/** @typedef {"allow" | "ask" | "refuse"} Answer */

/**
 * @param {Installed} record
 * @param {string} permission
 * @returns {Answer}
 */
const stateOf = (record, permission) =>
  record.granted.includes(permission) ? "allow" : record.refused.includes(permission) ? "refuse" : "ask";

/**
 * When a subject last started this permission, within the broker's day; empty when it did not.
 * @param {string} subject
 * @param {string} permission
 * @returns {string}
 */
const usedAt = (subject, permission) => {
  const entry = permissions.recent.value.find((use) => use.key === subject && use.permission === permission);
  return entry === undefined ? "" : "Used " + relativeTime(entry.at);
};

class SettingsPermissions extends View {
  /**
   * @param {string} title
   * @param {string} subject
   * @param {string} permission
   * @param {Answer} current
   */
  _choose(title, subject, permission, current) {
    settings.openChoice(title, PERMISSION_ANSWERS, current, (value) => {
      void permissions.set(subject, permission, /** @type {Answer} */ (value));
    });
  }

  /**
   * @param {Installed} record
   * @param {string} permission
   * @param {boolean} install
   */
  _appRow(record, permission, install) {
    const subject = "app:" + record.id;
    if (install)
      return key(record.id, item(record.name, usedAt(subject, permission),
        endBox(toggle(record.notifications, record.name, false, () => void permissions.set(subject, permission, record.notifications ? "refuse" : "allow")))));
    const state = stateOf(record, permission);
    return key(record.id, actionItem(record.name, usedAt(subject, permission), valueText(PERMISSION_STATE_WORDS[state]),
      () => this._choose(record.name + ": " + labelOf(permission), subject, permission, state)));
  }

  /** @param {Permission} permission */
  _group(permission) {
    const records = apps.installed.value.filter((record) => record.uses.includes(permission.id));
    const entries = records.length === 0
      ? [item("No app asks for this", "")]
      : records.map((record) => this._appRow(record, permission.id, permission.kind === "install"));
    return group(labelOf(permission.id), entries);
  }

  _sites() {
    const all = /** @type {SitePermissions} */ (preferences.saved.value?.sitePermissions ?? {});
    const origins = Object.keys(all)
      .filter((origin) => all[origin].granted.length + all[origin].refused.length > 0)
      .sort();
    if (origins.length === 0) return group("Sites in the Browser", [item("No site has asked for anything", "")]);
    const groups = origins.map((origin) => {
      const kept = all[origin];
      const ids = [...new Set([...kept.granted, ...kept.refused])].sort();
      const rows = ids.map((permission) => {
        const state = /** @type {Answer} */ (kept.granted.includes(permission) ? "allow" : "refuse");
        return key(permission, actionItem(labelOf(permission), origin, valueText(PERMISSION_STATE_WORDS[state]),
          () => this._choose(labelOf(permission) + " on " + origin, "site:" + origin, permission, state)));
      });
      rows.push(key("forget", actionItem("Forget", "This site will ask again", valueText(origin), () => void settings.forgetSite(origin))));
      return group(origin, rows);
    });
    return html`<div class="settings-eyebrow">Sites in the Browser</div>${groups}`;
  }

  render() {
    const asked = Object.values(PERMISSIONS).filter((permission) => permission.kind === "asked");
    return html`
      ${asked.map((permission) => this._group(permission))}
      ${this._group(PERMISSIONS.notifications)}
      ${this._sites()}
    `;
  }
}

View.register("carlos-settings-permissions", SettingsPermissions);
