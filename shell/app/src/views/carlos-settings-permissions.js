/**
 * @file Settings › Privacy › Permissions: by permission, the installed apps that declare it and
 * what each may do, the sites in the Browser that kept an answer, and the way back to asking
 * (`docs/permissions.md`). Reads the installed records, the broker's recent uses and the settings
 * row; every change goes through the broker's `set`.
 */
import View from "@lightstart/light";
import { html, key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import apps from "../controllers/apps.js";
import permissions from "../controllers/permissions.js";
import preferences from "../controllers/preferences.js";
import settings from "../controllers/settings.js";
import { PERMISSIONS, SYSTEM_FEATURES, labelOf } from "../lib/permissions.js";
import { PERMISSION_ANSWERS, choiceOptions, permissionStateWord, relativeTime } from "../lib/settings.js";
import { actionItem, endBox, group, item, toggle, valueText } from "./carlos-settings-parts.js";

/** @import { Installed } from "../../../contract.ts" */
/** @import { Permission, SystemFeature } from "../lib/permissions.js" */

/** @typedef {{ granted: string[], refused: string[] }} Kept */
/** @typedef {{ [origin: string]: Kept }} SitePermissions */
/** @typedef {{ [feature: string]: Kept }} SystemPermissions */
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
  return entry === undefined ? "" : t("settings.permissions.used", { when: relativeTime(entry.at) });
};

class SettingsPermissions extends View {
  /**
   * @param {string} title
   * @param {string} subject
   * @param {string} permission
   * @param {Answer} current
   */
  _choose(title, subject, permission, current) {
    settings.openChoice(title, choiceOptions(PERMISSION_ANSWERS), current, (value) => {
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
    return key(record.id, actionItem(record.name, usedAt(subject, permission), valueText(permissionStateWord(state)),
      () => this._choose(t("settings.permissions.appPermissionTitle", { name: record.name, permission: labelOf(permission) }), subject, permission, state)));
  }

  /**
   * @param {SystemFeature} feature
   * @param {string} permission
   */
  _systemRow(feature, permission) {
    const subject = "system:" + feature.id;
    const all = /** @type {SystemPermissions} */ (preferences.saved.value?.systemPermissions ?? {});
    const kept = all[feature.id];
    const state = /** @type {Answer} */ (kept?.granted.includes(permission) === true ? "allow" : kept?.refused.includes(permission) === true ? "refuse" : "ask");
    const name = t(feature.nameKey);
    return key(subject, actionItem(name, usedAt(subject, permission) || t("settings.permissions.systemBy"), valueText(permissionStateWord(state)),
      () => this._choose(t("settings.permissions.appPermissionTitle", { name, permission: labelOf(permission) }), subject, permission, state)));
  }

  /** @param {Permission} permission */
  _group(permission) {
    const records = apps.installed.value.filter((record) => record.uses.includes(permission.id));
    const features = Object.values(SYSTEM_FEATURES).filter((feature) => feature.uses.includes(permission.id));
    const appEntries = records.length === 0
      ? (features.length === 0 ? [item(t("settings.permissions.noApp"), "")] : [])
      : records.map((record) => this._appRow(record, permission.id, permission.kind === "install"));
    const featureEntries = features.map((feature) => this._systemRow(feature, permission.id));
    return group(labelOf(permission.id), [...appEntries, ...featureEntries]);
  }

  _sites() {
    const all = /** @type {SitePermissions} */ (preferences.saved.value?.sitePermissions ?? {});
    const origins = Object.keys(all)
      .filter((origin) => all[origin].granted.length + all[origin].refused.length > 0)
      .sort();
    if (origins.length === 0) return group(t("settings.permissions.sitesGroup"), [item(t("settings.permissions.noSiteAsked"), "")]);
    const groups = origins.map((origin) => {
      const kept = all[origin];
      const ids = [...new Set([...kept.granted, ...kept.refused])].sort();
      const rows = ids.map((permission) => {
        const state = /** @type {Answer} */ (kept.granted.includes(permission) ? "allow" : "refuse");
        return key(permission, actionItem(labelOf(permission), origin, valueText(permissionStateWord(state)),
          () => this._choose(t("settings.permissions.sitePermissionTitle", { permission: labelOf(permission), origin }), "site:" + origin, permission, state)));
      });
      rows.push(key("forget", actionItem(t("settings.permissions.forget"), t("settings.permissions.forgetCaption"), valueText(origin), () => void settings.forgetSite(origin))));
      return group(origin, rows);
    });
    return html`<div class="settings-eyebrow">${t("settings.permissions.sitesGroup")}</div>${groups}`;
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
