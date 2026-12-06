/**
 * @file The Browser's site permissions sheet, from the address bar's More menu: the current tab
 * origin's kept answers for every permission a site may ask for, the way to change one, and Forget
 * this site. It names the host, never a name the site chose, and reads the settings row; every
 * change goes through the broker's `set`.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html, nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import browser from "../controllers/browser.js";
import permissions from "../controllers/permissions.js";
import preferences from "../controllers/preferences.js";
import { hostOf } from "../lib/browser.js";
import { originOfUrl } from "../lib/frame.js";
import { PERMISSIONS, labelOf } from "../lib/permissions.js";
import { PERMISSION_ANSWERS, PERMISSION_STATE_WORDS } from "../lib/settings.js";

/** @typedef {{ granted: string[], refused: string[] }} Kept */
/** @typedef {{ [origin: string]: Kept }} SitePermissions */
/** @typedef {"allow" | "ask" | "refuse"} Answer */
/** @typedef {{ type: "close" }} SitePermissionsEvent */

/**
 * @param {Kept} kept
 * @param {string} permission
 * @returns {Answer}
 */
const stateOf = (kept, permission) =>
  kept.granted.includes(permission) ? "allow" : kept.refused.includes(permission) ? "refuse" : "ask";

class BrowserSitePermissions extends View.props({
  open: T.boolean({ defaultValue: false }),
  url: T.string({ defaultValue: "" }),
}) {
  render() {
    if (!this.open) return nothing;
    const origin = originOfUrl(this.url);
    const host = hostOf(this.url);
    const all = /** @type {SitePermissions} */ (preferences.saved.value?.sitePermissions ?? {});
    const kept = all[origin] ?? { granted: [], refused: [] };
    const asked = Object.values(PERMISSIONS).filter((permission) => permission.kind === "asked");
    return html`<carlos-sheet class="site-permissions-sheet" ?open=${true} ?grip=${true}
      title=${t("browser.sitePermissions.title")} caption=${host}
      @close=${() => this.$emit("carlos-browser-site-permissions", { type: "close" })}>
      ${asked.map((permission) => {
        const state = stateOf(kept, permission.id);
        return html`<div class="site-perm-row" data-permission=${permission.id}>
          <lc-list-row static label=${labelOf(permission.id)} hint=${PERMISSION_STATE_WORDS[state]}>
            <lc-segmented slot="trailing" block .options=${PERMISSION_ANSWERS.map(([value, label]) => ({ value, label }))}
              value=${state} label=${labelOf(permission.id)}
              @change=${(/** @type {CustomEvent<{ value: string }>} */ event) => void permissions.set("site:" + origin, permission.id, /** @type {Answer} */ (event.detail.value))}></lc-segmented>
          </lc-list-row>
        </div>`;
      })}
      <div slot="actions" class="site-perm-actions">
        <button type="button" class="site-perm-forget" ?disabled=${origin.length === 0} @click=${() => void browser.forgetSitePermissions(origin)}>${t("browser.sitePermissions.forget")}</button>
      </div>
    </carlos-sheet>`;
  }
}

View.register("carlos-browser-site-permissions", BrowserSitePermissions);
