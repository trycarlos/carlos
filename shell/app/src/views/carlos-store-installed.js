import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import apps from "../controllers/apps.js";
import permissions from "../controllers/permissions.js";
import search from "../controllers/search.js";
import store from "../controllers/store.js";
import { askedUses, labelOf, permissionOf } from "../lib/permissions.js";
import { PERMISSION_ANSWERS, PERMISSION_STATE_WORDS } from "../lib/settings.js";
import { gotText } from "../lib/store.js";

/** @import { Installed } from "../../../contract.ts" */

class StoreInstalled extends View {
  /** @param {Installed} entry */
  _row(entry) {
    const hint = entry.source === "developer" ? t("store.source.developer") : gotText(entry);
    const update = store.updateFor(entry.id);
    const busy = store.isUpdating(entry.id);
    return html`<lc-list-row static class="store-rowitem" data-app-id=${entry.id} label=${entry.name} hint=${hint}
      style=${entry.source === "developer" ? "color:var(--color-warning)" : nothing} role="button" tabindex="0"
      @click=${() => void apps.launch(entry.id)}
      @keydown=${(/** @type {KeyboardEvent} */ event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        void apps.launch(entry.id);
      }}
      @contextmenu=${(/** @type {Event} */ event) => {
        event.preventDefault();
        store.openMenu(entry.id);
      }}>
      <carlos-app-mark slot="leading" class="store-kind" .app=${entry}></carlos-app-mark>
      <div slot="trailing" class="store-rowtrail">
        ${update === null
          ? nothing
          : html`<span class="store-versions">${entry.version} → ${update.version}</span>
            <button type="button" class="store-update" data-action="update" ?disabled=${busy} @click=${(/** @type {Event} */ event) => {
              event.stopPropagation();
              void store.upgrade(entry.id);
            }}>${busy ? t("store.installed.updating") : t("store.installed.update")}</button>`}
        <button type="button" class="store-more" aria-label=${t("store.installed.more", { name: entry.name })} @click=${(/** @type {Event} */ event) => {
          event.stopPropagation();
          store.openMenu(entry.id);
        }}><lc-icon name="os-more" size="20"></lc-icon></button>
      </div>
    </lc-list-row>`;
  }

  /** @param {Installed} entry */
  _menu(entry) {
    const record = apps.byId(entry.id) ?? entry;
    const installs = record.uses.filter((permission) => permission !== "notifications" && permissionOf(permission)?.kind === "install");
    const asked = askedUses(record.uses);
    return html`<div class="store-menu-scrim" @click=${() => store.closeMenu()}></div>
      <div class="store-menu on-layer" role="menu" aria-label=${entry.name}>
        <button type="button" role="menuitem" @click=${() => store.openInstalled(entry.id)}>${t("store.installed.open")}</button>
        <button type="button" role="menuitem" @click=${() => void store.toggleNotifications(record)}>${record.notifications ? t("store.installed.notificationsOff") : t("store.installed.notificationsOn")}</button>
        ${installs.length === 0 && asked.length === 0 ? nothing : html`<div class="store-menu-label">${t("store.installed.permissions")}</div>`}
        ${installs.map((permission) => html`<div class="store-menu-perm">
          <span class="store-menu-perm-label">${labelOf(permission)}</span>
          <lc-switch ?checked=${record.granted.includes(permission)} aria-label=${labelOf(permission)}
            @change=${() => void permissions.set("app:" + record.id, permission, record.granted.includes(permission) ? "refuse" : "allow")}></lc-switch>
        </div>`)}
        ${asked.map((permission) => {
          const state = record.granted.includes(permission) ? "allow" : record.refused.includes(permission) ? "refuse" : "ask";
          return html`<div class="store-menu-perm">
            <span class="store-menu-perm-label">${labelOf(permission)} · ${PERMISSION_STATE_WORDS[state]}</span>
            <lc-segmented aria-label=${labelOf(permission)} .options=${PERMISSION_ANSWERS.map(([value, label]) => ({ value, label }))} value=${state}
              @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => void permissions.set("app:" + record.id, permission, /** @type {"allow" | "ask" | "refuse"} */ (event.detail.value))}></lc-segmented>
          </div>`;
        })}
        <button type="button" role="menuitem" class="danger" @click=${() => store.askRemove(entry.id)}>${t("store.installed.remove")}</button>
      </div>`;
  }

  _confirmRemove() {
    const entry = store.remove.value;
    if (entry === null) return nothing;
    return html`<carlos-sheet ?open=${true} ?grip=${true} title=${t("store.remove.title", { name: entry.name })} caption=${t("store.remove.body")}
      @close=${() => store.cancelRemove()}>
      <div slot="actions" class="store-sheet-actions">
        <button type="button" class="store-btn" data-action="cancel-remove" @click=${() => store.cancelRemove()}>${t("store.remove.cancel")}</button>
        <button type="button" class="store-btn primary" data-action="confirm-remove" @click=${() => void store.confirmRemove()}>${t("store.remove.remove")}</button>
      </div>
    </carlos-sheet>`;
  }

  commandItems() {
    return [
      { id: "add-site", icon: "os-plus", short: t("store.command.addSite"), long: t("store.command.addSite") },
      { id: "search", icon: "os-search", short: t("store.command.search"), long: t("store.command.search") },
    ];
  }

  /** @param {CustomEvent<{ id: string }>} event */
  command(event) {
    if (event.detail.id === "add-site") store.openAddSite();
    else if (event.detail.id === "search") search.open();
  }

  render() {
    const installed = apps.installed.value;
    const menu = store.menu.value;
    const updates = store.updates();
    const busy = store.updating.value.length > 0;
    return html`<div class="store-page store-installed">
      ${updates.length === 0
        ? nothing
        : html`<div class="store-updatebar">
          <span class="store-updatebar-text">${t("store.installed.updates")}</span>
          <button type="button" class="store-update-all" ?disabled=${busy} @click=${() => void store.upgradeAll()}>${busy ? t("store.installed.updating") : t("store.installed.updateAll")}</button>
        </div>`}
      ${store.error.value.length === 0 ? nothing : html`<div class="store-error">${store.error.value}</div>`}
      ${installed.length === 0
        ? html`<lc-empty-state description=${t("store.installed.empty")}></lc-empty-state>`
        : html`<div class="store-rows">${installed.map((entry) => this._row(entry))}</div>`}
      <carlos-command-bar .items=${this.commandItems()} @command=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.command(event)}></carlos-command-bar>
      ${menu === null ? nothing : this._menu(menu)}
      ${this._confirmRemove()}
    </div>`;
  }
}

View.register("carlos-store-installed", StoreInstalled);
