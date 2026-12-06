import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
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
    const hint = entry.source === "developer" ? "Developer" : gotText(entry);
    return html`<lc-list-row static class="store-rowitem" data-app-id=${entry.id} label=${entry.name} hint=${hint}
      style=${entry.source === "developer" ? "color:var(--color-warning)" : nothing} role="button" tabindex="0"
      @click=${() => apps.open(entry.id)}
      @keydown=${(/** @type {KeyboardEvent} */ event) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        apps.open(entry.id);
      }}
      @contextmenu=${(/** @type {Event} */ event) => {
        event.preventDefault();
        store.openMenu(entry.id);
      }}>
      <carlos-app-mark slot="leading" class="store-kind" .app=${entry}></carlos-app-mark>
      <button slot="trailing" type="button" class="store-more" aria-label=${"More for " + entry.name} @click=${(/** @type {Event} */ event) => {
        event.stopPropagation();
        store.openMenu(entry.id);
      }}><lc-icon name="os-more" size="20"></lc-icon></button>
    </lc-list-row>`;
  }

  /** @param {Installed} entry */
  _menu(entry) {
    const record = apps.byId(entry.id) ?? entry;
    const installs = record.uses.filter((permission) => permission !== "notifications" && permissionOf(permission)?.kind === "install");
    const asked = askedUses(record.uses);
    return html`<div class="store-menu-scrim" @click=${() => store.closeMenu()}></div>
      <div class="store-menu" role="menu" aria-label=${entry.name}>
        <button type="button" role="menuitem" @click=${() => store.openInstalled(entry.id)}>Open</button>
        <button type="button" role="menuitem" @click=${() => void store.toggleNotifications(record)}>Notifications ${record.notifications ? "off" : "on"}</button>
        ${installs.length === 0 && asked.length === 0 ? nothing : html`<div class="store-menu-label">Permissions</div>`}
        ${installs.map((permission) => html`<div class="store-menu-perm">
          <span class="store-menu-perm-label">${labelOf(permission)}</span>
          <lc-switch ?checked=${record.granted.includes(permission)} aria-label=${labelOf(permission)}
            @change=${() => void permissions.set("app:" + record.id, permission, record.granted.includes(permission) ? "refuse" : "allow")}></lc-switch>
        </div>`)}
        ${asked.map((permission) => {
          const state = record.granted.includes(permission) ? "allow" : record.refused.includes(permission) ? "refuse" : "ask";
          return html`<div class="store-menu-perm">
            <span class="store-menu-perm-label">${labelOf(permission)} · ${PERMISSION_STATE_WORDS[state]}</span>
            <lc-segmented .options=${PERMISSION_ANSWERS.map(([value, label]) => ({ value, label }))} value=${state}
              @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => void permissions.set("app:" + record.id, permission, /** @type {"allow" | "ask" | "refuse"} */ (event.detail.value))}></lc-segmented>
          </div>`;
        })}
        <button type="button" role="menuitem" class="danger" @click=${() => void store.uninstall(entry.id)}>Remove</button>
      </div>`;
  }

  commandItems() {
    return [
      { id: "add-site", icon: "os-plus", short: "add a site", long: "add a site" },
      { id: "search", icon: "os-search", short: "search", long: "search" },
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
    return html`<div class="store-page store-installed">
      ${installed.length === 0
        ? html`<lc-empty-state description="Nothing installed yet. Add a site, or pick one in the catalogue."></lc-empty-state>`
        : html`<div class="store-rows">${installed.map((entry) => this._row(entry))}</div>`}
      <carlos-command-bar .items=${this.commandItems()} @command=${(/** @type {CustomEvent<{ id: string }>} */ event) => this.command(event)}></carlos-command-bar>
      ${menu === null ? nothing : this._menu(menu)}
    </div>`;
  }
}

View.register("carlos-store-installed", StoreInstalled);
