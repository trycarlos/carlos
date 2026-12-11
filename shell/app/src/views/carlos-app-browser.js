/**
 * @file The Browser: the parent that composes its toolbar and address field, its tabs page, the
 * new-tab page, downloads, the more sheet and the frames, and wires each to the browser controller.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import browser from "../controllers/browser.js";
import apps from "../controllers/apps.js";
import system from "../controllers/system.js";
import notifications from "../controllers/notifications.js";
import { compose, confirmDial } from "../controllers/people-sheets.js";
import { t } from "@lightstart/i18n";
import { handlePermission, newWindowRequest } from "../lib/frame.js";
import { parseSchemeLink } from "../lib/people-sheets.js";
import { hostOf } from "../lib/browser.js";

/** @import { TabstripEvent } from "./carlos-browser-tabstrip.js" */
/** @import { ToolbarEvent } from "./carlos-browser-toolbar.js" */
/** @import { NewTabEvent } from "./carlos-browser-newtab.js" */
/** @import { DownloadsEvent } from "./carlos-browser-downloads.js" */
/** @import { TabsPageEvent } from "./carlos-browser-tabs-page.js" */
/** @import { MoreEvent } from "./carlos-browser-more.js" */
/** @import { SitePermissionsEvent } from "./carlos-browser-site-permissions.js" */
/** @import { FramesEvent } from "./carlos-browser-frames.js" */

class BrowserApp extends View {
  connected() {
    this.$own(browser.focusFrame.on((id) => {
      const frames = /** @type {{ focusFrame: (id: string) => void } | null} */ (/** @type {unknown} */ (this.$("carlos-browser-frames")));
      frames?.focusFrame(id);
    }));
    browser.useRunner((id, op) => {
      const frames = /** @type {{ typeIn: (id: string, op: import("../lib/keyboard.js").KeyOp) => Promise<unknown> } | null} */ (/** @type {unknown} */ (this.$("carlos-browser-frames")));
      return frames === null ? Promise.resolve(false) : frames.typeIn(id, op);
    });
    browser.useFillRunner((id, login, options) => {
      const frames = /** @type {{ fillIn: (id: string, login: { origin: string, username: string, password: string }, options: { mode: "login" | "strong", fromUsername?: boolean }) => Promise<{ filled: boolean, username: string } | null> } | null} */ (/** @type {unknown} */ (this.$("carlos-browser-frames")));
      return frames === null ? Promise.resolve(null) : frames.fillIn(id, login, options);
    });
    browser.useNavRunner((id, direction) => {
      const frames = /** @type {{ goIn: (id: string, direction: "back" | "forward") => Promise<boolean> } | null} */ (/** @type {unknown} */ (this.$("carlos-browser-frames")));
      return frames === null ? Promise.resolve(false) : frames.goIn(id, direction);
    });
    this.$own(() => browser.useRunner(null));
    this.$own(() => browser.useNavRunner(null));
    this.$own(() => browser.useFillRunner(null));
    if (browser.tabs.value.length === 0) browser.createTab("");
    return null;
  }

  /** @param {TabstripEvent} detail */
  _onTabstrip(detail) {
    const id = detail.id ?? "";
    if (detail.type === "select") browser.activate(id);
    else if (detail.type === "close") browser.closeTab(id);
    else if (detail.type === "new") browser.newTab();
    else if (detail.type === "icon-failed") browser.iconFailed(id);
  }

  /** @param {ToolbarEvent} detail */
  _onToolbar(detail) {
    const compact = system.size.value === "compact";
    if (detail.type === "back") void browser.goBack();
    else if (detail.type === "forward") void browser.goForward();
    else if (detail.type === "reload") browser.reload();
    else if (detail.type === "address-focus") browser.focusAddress();
    else if (detail.type === "address-input") browser.addressText.value = detail.value ?? "";
    else if (detail.type === "address-blur") browser.blurAddress();
    else if (detail.type === "address-submit") browser.submitAddress();
    else if (detail.type === "reset-zoom") browser.resetZoom();
    else if (detail.type === "downloads")
      if (compact) {
        browser.setTabsView("downloads");
        browser.showTabs.value = true;
      } else browser.downloadsOpen.value = !browser.downloadsOpen.value;
    else if (detail.type === "tabs") browser.toggleTabs();
    else if (detail.type === "more" && system.size.value === "compact") browser.moreOpen.value = true;
  }

  /** @param {NewTabEvent} detail */
  _onNewTab(detail) {
    browser.openUrl(detail.value);
  }

  /** @param {DownloadsEvent} detail */
  _onDownloads(detail) {
    if (detail.type === "open-folder") browser.openDownloadsFolder();
  }

  /** @param {TabsPageEvent} detail */
  _onTabsPage(detail) {
    const id = detail.id ?? "";
    if (detail.type === "view") browser.setTabsView(detail.view ?? "tabs");
    else if (detail.type === "activate") {
      browser.activate(id);
      browser.showTabs.value = false;
    } else if (detail.type === "close") browser.closeTab(id);
    else if (detail.type === "new") {
      browser.showTabs.value = false;
      browser.newTab();
    } else if (detail.type === "icon-failed") browser.iconFailed(id);
  }

  /** @param {MoreEvent} detail */
  _onMore(detail) {
    if (detail.type === "close") browser.moreOpen.value = false;
    else if (detail.type === "forward") {
      browser.moreOpen.value = false;
      void browser.goForward();
    } else if (detail.type === "reload") {
      browser.moreOpen.value = false;
      browser.reload();
    } else if (detail.type === "new-tab") {
      browser.moreOpen.value = false;
      browser.newTab();
    } else if (detail.type === "site-permissions") {
      browser.openSitePermissions();
    } else if (detail.type === "downloads") {
      browser.moreOpen.value = false;
      browser.setTabsView("downloads");
      browser.showTabs.value = true;
    } else if (detail.type === "zoom") browser.zoomBy(detail.value ?? 0);
    else if (detail.type === "reset-zoom") browser.resetZoom();
  }

  /** @param {SitePermissionsEvent} detail */
  _onSitePermissions(detail) {
    if (detail.type === "close") browser.closeSitePermissions();
  }

  /** @param {FramesEvent} detail */
  _onFrames(detail) {
    const id = detail.id ?? "";
    if (detail.type === "start") browser.started(id);
    else if (detail.type === "load") browser.loaded(id, detail.href ?? "");
    else if (detail.type === "failed") browser.failed(id, detail.event);
    else if (detail.type === "console") browser.frameMessage(id, detail.message ?? "");
    else if (detail.type === "new-window") void this._newWindow(/** @type {Event} */ (detail.event), id);
    else if (detail.type === "scheme") void this._openScheme(detail.href ?? "", id);
    else if (detail.type === "permission") handlePermission(/** @type {Event} */ (detail.event), (level, text) => browser.log(level, text));
    else if (detail.type === "blocked") browser.blockRequest(id, detail.host ?? "");
    else if (detail.type === "meta") browser.setMeta(id, detail.title ?? "", detail.icon ?? "");
    else if (detail.type === "log") browser.log(detail.level ?? "warn", detail.text ?? "");
    else if (detail.type === "outside") browser.shownOutside(id);
    else if (detail.type === "identity") browser.reportIdentity(/** @type {(code: string) => unknown} */ (detail.run));
  }

  /** @param {Event} event @param {string} id */
  async _newWindow(event, id) {
    const { url: winner, attach } = newWindowRequest(event);
    if (parseSchemeLink(winner) !== null) {
      await this._openScheme(winner, id);
      return;
    }
    if (attach !== null) {
      const popupTab = browser.createAttachedTab();
      await this.$requestUpdate();
      const frames = /** @type {{ frameFor: (id: string) => Element | null } | null} */ (/** @type {unknown} */ (this.$("carlos-browser-frames")));
      const frame = frames === null ? null : frames.frameFor(popupTab.id);
      if (frame === null) return;
      const fallback = (/** @type {string} */ why) => {
        browser.log("warn", "could not attach the new window (" + why + "); opening " + winner + " detached");
        if (winner.length > 0) browser.navigateTo(popupTab.id, winner);
      };
      try {
        const attached = attach(frame);
        Promise.resolve(attached).catch((error) => fallback(String(error)));
        if (winner.length > 0) browser.adoptWindow(popupTab.id, winner);
        return;
      } catch (error) {
        fallback(String(error));
        return;
      }
    }
    browser.log("warn", "newwindow has no attach; opening " + winner + " detached");
    if (winner.length > 0) browser.openTab(winner);
  }

  /**
   * A site's tel:/sms:/mailto: link: call through the dial sheet, message through the composer, or
   * say that this phone has no mail app.
   * @param {string} href
   * @param {string} id
   * @returns {Promise<boolean>}
   */
  async _openScheme(href, id) {
    const parsed = parseSchemeLink(href);
    if (parsed === null) return false;
    const tab = browser.tabs.value.find((entry) => entry.id === id) ?? browser.activeTab();
    const app = tab === null ? "" : hostOf(tab.url);
    if (parsed.kind === "tel") {
      await confirmDial({ app, handle: parsed.number });
      return true;
    }
    if (parsed.kind === "sms") {
      await compose({ app, to: parsed.number, text: parsed.body });
      return true;
    }
    notifications.notify({
      app: "browser",
      appName: t("phone.eyebrow"),
      title: t("phone.systemSheets.mailUnavailable"),
      text: parsed.address,
    });
    return true;
  }

  render() {
    const tab = browser.activeTab();
    const loading = tab !== null && tab.loading;
    const compact = system.size.value === "compact";
    const phone = system.mode.value === "phone";
    const url = tab === null ? "" : tab.url;
    const zoom = tab === null ? 1 : tab.zoom;
    const installed = apps.installed.value;
    const tabs = browser.tabs.value;
    const empty = tab === null || tab.url.length === 0;
    return html`
      <div class=${"browser-app" + (browser.showTabs.value ? " tabs-open" : "")}>
        ${compact
          ? nothing
          : html`<carlos-browser-tabstrip .tabs=${tabs} .activeId=${browser.activeId.value} @carlos-browser-tabstrip=${(/** @type {CustomEvent<TabstripEvent>} */ event) => this._onTabstrip(event.detail)}></carlos-browser-tabstrip>`}
        <carlos-browser-toolbar .url=${url} .focused=${browser.addressFocused.value} .text=${browser.addressText.value}
          .loading=${loading} .canBack=${browser.canGoBack()} .canForward=${browser.canGoForward()}
          .zoom=${zoom} .blocked=${browser.blockedCount.value} .tabCount=${tabs.length}
          @carlos-browser-toolbar=${(/** @type {CustomEvent<ToolbarEvent>} */ event) => this._onToolbar(event.detail)}></carlos-browser-toolbar>
        <div class="progress" ?hidden=${!loading}><i></i></div>
        <div class="views">
          <carlos-browser-newtab .apps=${installed} .empty=${empty} @carlos-browser-newtab=${(/** @type {CustomEvent<NewTabEvent>} */ event) => this._onNewTab(event.detail)}></carlos-browser-newtab>
          <carlos-browser-frames .tabs=${tabs} .activeId=${browser.activeId.value} .reloadTick=${browser.reloadTick.value}
            .sites=${installed} .isBlocked=${(/** @type {string} */ host) => browser.isBlocked(host)}
            @carlos-browser-frames=${(/** @type {CustomEvent<FramesEvent>} */ event) => this._onFrames(event.detail)}></carlos-browser-frames>
          ${phone
            ? html`<div class="pull-overlay"><lc-pull-indicator variant="line" .pull=${browser.pull.value} ?refreshing=${browser.pullRefreshing.value}></lc-pull-indicator></div>`
            : nothing}
        </div>
        ${compact
          ? nothing
          : html`<carlos-browser-downloads .open=${browser.downloadsOpen.value} .items=${browser.downloads.value} @carlos-browser-downloads=${(/** @type {CustomEvent<DownloadsEvent>} */ event) => this._onDownloads(event.detail)}></carlos-browser-downloads>`}
        ${compact
          ? html`<carlos-browser-tabs-page .open=${browser.showTabs.value} .view=${browser.tabsView.value} .tabs=${tabs}
              .activeId=${browser.activeId.value} .downloads=${browser.downloads.value}
              @carlos-browser-tabs-page=${(/** @type {CustomEvent<TabsPageEvent>} */ event) => this._onTabsPage(event.detail)}></carlos-browser-tabs-page>`
          : nothing}
        ${compact
          ? html`<carlos-browser-more .open=${browser.moreOpen.value} .loading=${loading} .canForward=${browser.canGoForward()} .zoom=${zoom} .host=${tab === null ? "" : hostOf(url)}
              @carlos-browser-more=${(/** @type {CustomEvent<MoreEvent>} */ event) => this._onMore(event.detail)}></carlos-browser-more>`
          : nothing}
        <carlos-browser-site-permissions .open=${browser.sitePermissionsOpen.value} .url=${url}
          @carlos-browser-site-permissions=${(/** @type {CustomEvent<SitePermissionsEvent>} */ event) => this._onSitePermissions(event.detail)}></carlos-browser-site-permissions>
      </div>
    `;
  }
}

View.register("carlos-app-browser", BrowserApp);
