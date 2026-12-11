import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import T from "@lightstart/light/types";
import { t } from "@lightstart/i18n";
import appCtl from "../controllers/apps.js";
import clock from "../controllers/clock.js";
import hub from "../controllers/hub.js";
import start from "../controllers/start.js";
import { HUB_MESSAGES, hubApp } from "../lib/catalog.js";
import { ago } from "../lib/hub.js";
import { markOf } from "../lib/mark.js";

/** @import { HomeTile } from "../lib/home.js" */
/** @import { Installed } from "../../../contract.ts" */

/**
 * A source's square: its colour and mark.
 * @param {Installed | typeof HUB_MESSAGES} entry
 * @param {string} className
 * @param {string} font
 */
const square = (entry, className, font) => {
  if (entry === HUB_MESSAGES) return html`<span class=${className} style=${"background:" + HUB_MESSAGES.color}><lc-icon name="os-app-messages"></lc-icon></span>`;
  const mark = markOf(/** @type {Installed} */ (entry));
  const text = mark.image.length === 0 && mark.glyph.length === 0;
  return html`<carlos-app-mark class=${className} style=${text ? "font:" + font : ""} .app=${/** @type {Installed} */ (entry)}></carlos-app-mark>`;
};

/** @param {string} id @param {string} [conversation] */
const openSource = (id, conversation) => {
  const entry = hubApp(id, appCtl.installed.value);
  if (entry === null) return;
  if (entry === HUB_MESSAGES) {
    if (conversation !== undefined && conversation.length > 0) void appCtl.open("messages", "/c/" + encodeURIComponent(conversation));
    else start.launch("messages");
  } else void start.openUrl(/** @type {Installed} */ (entry).entry);
};

class HubTile extends View.props({
  entry: /** @type {import("@lightstart/light/types").TypeDefinition<HomeTile | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  connected() {
    this.classList.add("tile", "w", "tall", "hub");
    this.dataset.role = "live";
    this.style.setProperty("--carlos-tile", "var(--color-teal)");
    this.setAttribute("role", "button");
    this.setAttribute("aria-label", t("home.hub.messages"));
    this.addEventListener("click", () => {
      const latest = hub.summary.value.latest;
      if (latest !== null && hubApp(latest.app, appCtl.installed.value) !== null) openSource(latest.app, latest.app === "messages" ? latest.id : undefined);
      else start.launch("messages");
    });
  }

  render() {
    const { total, latest, apps: sources, senders } = hub.summary.value;
    const counting = total > 0;
    const source = latest === null ? null : hubApp(latest.app, appCtl.installed.value);
    const message = counting ? "" : source === null ? t("home.hub.noMessages") : latest?.text ?? "";
    return html`
      <carlos-tile class="hub" .role=${"content"}>
        <span class="hub-eyebrow">${t("home.hub.messages")}</span>
        ${counting || source === null || latest === null ? nothing : html`<div class="hub-from">${square(source, "hub-app", "600 12px 'Noto Sans', sans-serif")}<span class="hub-who">${latest.from}</span><span class="hub-ago">${ago(latest.at, clock.now.value.getTime())}</span></div>`}
        <div class=${"hubmsg" + (!counting && source === null ? " empty" : "")}>${message}</div>
        ${counting ? html`<div class="hub-big">${t("home.hub.new", { count: total })}</div><div class="hub-senders">${senders.slice(0, 3).join(", ")}</div>` : nothing}
        <div class="hub-apps">${counting ? sources.map((app) => {
          const entry = hubApp(app.id, appCtl.installed.value);
          if (entry === null) return nothing;
          return html`<button type="button" class="appct" aria-label=${t("home.hub.appNew", { name: entry.name, count: app.count })} @click=${(/** @type {Event} */ e) => { e.stopPropagation(); openSource(app.id); }}>
            ${square(entry, "sq", "600 16px 'Noto Sans', sans-serif")}<span class="ct">${app.count}</span>
          </button>`;
        }) : nothing}</div>
      </carlos-tile>
    `;
  }
}

View.register("carlos-tile-hub", HubTile);
