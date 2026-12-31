/**
 * @file A folder's mark and its page, shared by Start's All apps and the desktop Start's list: the
 * mark is the folder's first apps' colours two by two, and the page has a way back, its name, its
 * caption and its apps as rows.
 */
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { markOf } from "../lib/mark.js";

/** @import { ListEntry } from "../controllers/start.js" */

/**
 * @param {ListEntry[]} entries
 */
export const foldMark = (entries) => {
  const colors = entries.slice(0, 4).map((entry) => (entry.installed !== undefined ? markOf(entry.installed).color : ""));
  return html`<span slot="leading" class="app-icon fold-mark" aria-hidden="true">${colors.map((color) => html`<i style=${"background:" + color}></i>`)}</span>`;
};

/**
 * @param {ListEntry} folder
 * @param {(entry: ListEntry) => unknown} row
 * @param {() => void} onBack
 */
export const folderPage = (folder, row, onBack) => {
  const entries = folder.folder?.entries ?? [];
  return html`<div class="folder-page">
    <button type="button" class="folder-back" @click=${onBack}><lc-icon name="os-left"></lc-icon>${t("home.start.allApps")}</button>
    <div class="folder-title">${folder.name}</div>
    ${folder.folder !== undefined && folder.folder.caption.length > 0 ? html`<div class="folder-caption">${folder.folder.caption}</div>` : nothing}
    ${entries.map((entry) => row(entry))}
  </div>`;
};
