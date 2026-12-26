/**
 * @file The Browser: the parent that composes its toolbar and address field, its tabs page, the
 * new-tab page, downloads, the more sheet and the frames, and wires each to the browser controller.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import { frameHandle } from "../attach/frame-handle.js";
import browser from "../controllers/browser.js";
import library from "../controllers/library.js";
import apps from "../controllers/apps.js";
import system from "../controllers/system.js";
import notifications from "../controllers/notifications.js";
import { compose, confirmDial } from "../controllers/people-sheets.js";
import { t } from "@lightstart/i18n";
import { handlePermission, newWindowRequest } from "../lib/frame.js";
import { parseSchemeLink } from "../lib/people-sheets.js";
import { hostOf } from "../lib/browser.js";
import { findCode, parseFindResult, stepCode, stopCode } from "../lib/browser-find.js";
import { parseReader, readableCode, readerCode } from "../lib/reader.js";
import { errorPage } from "../lib/browser-errors.js";
import { signal } from "@lightstart/light/signals";
import { tagOf } from "../lib/frame-tag.js";

/** @import { TabstripEvent } from "./carlos-browser-tabstrip.js" */
/** @import { ToolbarEvent } from "./carlos-browser-toolbar.js" */
/** @import { NewTabEvent } from "./carlos-browser-newtab.js" */
/** @import { DownloadsEvent } from "./carlos-browser-downloads.js" */
/** @import { TabsPageEvent } from "./carlos-browser-tabs-page.js" */
/** @import { MoreEvent } from "./carlos-browser-more.js" */
/** @import { LinkEvent } from "./carlos-browser-link.js" */
/** @import { ShareEvent } from "./carlos-browser-share.js" */
/** @import { SitePermissionsEvent } from "./carlos-browser-site-permissions.js" */
/** @import { SiteSheetEvent } from "./carlos-browser-site.js" */
/** @import { FramesEvent } from "./carlos-browser-frames.js" */

/** Whether an error page shows its details; reset when the tab loads again. */
const errorDetails = signal(false);

class BrowserApp extends View {
  connected() {
    browser.useTargets((id) => {
      const frames = /** @type {{ targetOf: (id: string) => import("../controllers/keyboard.js").KeyTarget | null } | null} */ (/** @type {unknown} */ (this.$("carlos-browser-frames")));
      return frames === null ? null : frames.targetOf(id);
    });
    browser.useFillRunner((id, login, options) => {
      const frames = /** @type {{ fillIn: (id: string, login: { origin: string, username: string, password: string }, options: { mode: "login" | "strong", fromUsername?: boolean }) => Promise<{ filled: boolean, username: string } | null> } | null} */ (/** @type {unknown} */ (this.$("carlos-browser-frames")));
      return frames === null ? Promise.resolve(null) : frames.fillIn(id, login, options);
    });
    browser.useNavRunner((id, direction) => {
      const frames = /** @type {{ goIn: (id: string, direction: "back" | "forward") => Promise<boolean> } | null} */ (/** @type {unknown} */ (this.$("carlos-browser-frames")));
      return frames === null ? Promise.resolve(false) : frames.goIn(id, direction);
    });
    this.$own(() => browser.useTargets(null));
    this.$own(() => browser.useNavRunner(null));
    this.$own(() => browser.useFillRunner(null));
    // A blank tab only once the saved tabs were read, so it never stands in for them.
    this.$own(
      browser.restored.subscribe((restored) => {
        if (restored && browser.tabs.peek().length === 0) browser.createTab("");
      }),
    );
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
    else if (detail.type === "more") browser.moreOpen.value = true;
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

  /**
   * Run code in the active tab's page and answer its result; null when there is no frame to run it in.
   * @param {string} code
   * @returns {Promise<unknown>}
   */
  async _runInActive(code) {
    const id = browser.activeId.peek();
    const frames = /** @type {{ frameFor: (id: string) => import("../lib/frame.js").FrameElement | null } | null} */ (/** @type {unknown} */ (this.$("carlos-browser-frames")));
    const frame = frames === null || id.length === 0 ? null : frames.frameFor(id);
    if (frame === null) return null;
    const handle = frameHandle(frame);
    if (!handle.canRun()) return null;
    try {
      return await handle.run(code);
    } catch {
      return null;
    }
  }

  /** @type {ReturnType<typeof setTimeout> | null} */
  _findTimer = null;

  /** @param {string} text */
  _onFindInput(text) {
    browser.findQuery.value = text;
    if (this._findTimer !== null) clearTimeout(this._findTimer);
    this._findTimer = setTimeout(() => {
      this._findTimer = null;
      const query = browser.findQuery.peek();
      void this._runInActive(query.length === 0 ? stopCode() : findCode(query)).then((value) => {
        browser.findResult.value = parseFindResult(value);
      });
    }, 150);
  }

  /** @param {1 | -1} direction */
  _findStep(direction) {
    void this._runInActive(stepCode(direction)).then((value) => {
      browser.findResult.value = parseFindResult(value);
    });
  }

  _findClose() {
    void this._runInActive(stopCode());
    browser.closeFind();
  }

  async _openReader() {
    browser.moreOpen.value = false;
    const tab = browser.activeTab();
    if (tab === null) return;
    const article = parseReader(await this._runInActive(readerCode()));
    if (article === null) {
      notifications.notify({ title: t("browserReader.notArticle") });
      return;
    }
    browser.reader.value = { tabId: tab.id, host: hostOf(tab.url), url: tab.url, article };
  }

  /** @param {MouseEvent} event */
  _onReaderClick(event) {
    const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (target === null) return;
    event.preventDefault();
    const href = target.getAttribute("href") ?? "";
    browser.closeReader();
    if (href.length > 0) browser.navigate(href);
  }

  /** @param {string} id */
  async _onErrorAction(id) {
    const tab = browser.activeTab();
    if (tab === null) return;
    if (id !== "details") errorDetails.value = false;
    if (id === "retry") {
      browser.setPageError(tab.id, null);
      browser.reload();
    } else if (id === "back") {
      browser.setPageError(tab.id, null);
      void browser.goBack();
    } else if (id === "wifi") {
      const { default: settings } = await import("../controllers/settings.js");
      settings.openPage("network");
    } else if (id === "details") errorDetails.value = true;
  }

  /**
   * Save the active tab's page as a PDF through the Browser controller, passing its frame's marker.
   */
  async _savePdf() {
    const tab = browser.activeTab();
    if (tab === null) return;
    const frames = /** @type {{ frameFor: (id: string) => Element | null } | null} */ (/** @type {unknown} */ (this.$("carlos-browser-frames")));
    const frame = frames === null ? null : frames.frameFor(tab.id);
    if (frame === null) {
      browser.pdfNotice.value = { kind: "error", text: t("browserShare.pdfNoFrame") };
      return;
    }
    const title = tab.pageTitle.trim() || hostOf(tab.url) || "page";
    await browser.printPage(tagOf(frame), title);
  }

  /** @param {MoreEvent} detail */
  _onMore(detail) {
    if (detail.type === "close") browser.moreOpen.value = false;
    else if (detail.type === "find") browser.openFind();
    else if (detail.type === "share") browser.openShare();
    else if (detail.type === "reader") void this._openReader();
    else if (detail.type === "forward") {
      browser.moreOpen.value = false;
      void browser.goForward();
    } else if (detail.type === "reload") {
      browser.moreOpen.value = false;
      browser.reload();
    } else if (detail.type === "new-tab") {
      browser.moreOpen.value = false;
      browser.newTab();
    } else if (detail.type === "new-private") {
      browser.moreOpen.value = false;
      browser.newPrivateTab();
    } else if (detail.type === "site-permissions") {
      browser.openSitePermissions();
    } else if (detail.type === "site-information") {
      browser.openSite();
    } else if (detail.type === "downloads") {
      browser.moreOpen.value = false;
      browser.setTabsView("downloads");
      browser.showTabs.value = true;
    } else if (detail.type === "bookmark") {
      const tab = browser.activeTab();
      browser.moreOpen.value = false;
      if (tab === null) return;
      const row = library.findBookmark(tab.url);
      if (row !== null) void library.remove(row.id);
      else void library.addBookmark(tab);
    } else if (detail.type === "read-later") {
      browser.moreOpen.value = false;
      void library.addReadLater(browser.activeTab());
    } else if (detail.type === "history") browser.openLibrary("history");
    else if (detail.type === "bookmarks") browser.openLibrary("bookmarks");
    else if (detail.type === "zoom") browser.zoomBy(detail.value ?? 0);
    else if (detail.type === "reset-zoom") browser.resetZoom();
  }

  /** @param {LinkEvent} detail */
  _onLink(detail) {
    if (detail.type === "close") browser.closeHeldLink();
    else if (detail.type === "new-tab" || detail.type === "background" || detail.type === "private") browser.openHeldLink(detail.type);
    else if (detail.type === "read-later") {
      const held = browser.heldLink.peek();
      if (held === null) return;
      browser.closeHeldLink();
      void library.addReadLater({ url: held.url, title: held.title, pageTitle: held.title });
    } else if (detail.type === "share") browser.shareHeldLink();
  }

  /** @param {SitePermissionsEvent} detail */
  _onSitePermissions(detail) {
    if (detail.type === "close") browser.closeSitePermissions();
  }

  /** @param {FramesEvent} detail */
  _onFrames(detail) {
    const id = detail.id ?? "";
    if (detail.type === "start") browser.started(id);
    else if (detail.type === "load") {
      browser.loaded(id, detail.href ?? "");
      void this._runInActive(readableCode()).then((value) => browser.setReadable(id, (Array.isArray(value) ? value[0] : value) === "true" || (Array.isArray(value) ? value[0] : value) === true));
    }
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
    browser.log("warn", "new window has no attach; opening " + winner + " detached");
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
      <div class=${"browser-app" + (browser.showTabs.value ? " tabs-open" : "") + (browser.libraryOpen.value ? " library-open" : "")}>
        ${compact
          ? nothing
          : html`<carlos-browser-tabstrip .tabs=${tabs} .activeId=${browser.activeId.value} @carlos-browser-tabstrip=${(/** @type {CustomEvent<TabstripEvent>} */ event) => this._onTabstrip(event.detail)}></carlos-browser-tabstrip>`}
        <carlos-browser-toolbar .url=${url} .focused=${browser.addressFocused.value} .text=${browser.addressText.value}
          .loading=${loading} .canBack=${browser.canGoBack()} .canForward=${browser.canGoForward()}
          .zoom=${zoom} .blocked=${browser.blockedCount.value} .tabCount=${tabs.length} .isPrivate=${tab !== null && tab.private === true}
          @carlos-browser-toolbar=${(/** @type {CustomEvent<ToolbarEvent>} */ event) => this._onToolbar(event.detail)}></carlos-browser-toolbar>
        <div class="progress" ?hidden=${!loading}><i></i></div>
        <div class="views">
          <carlos-browser-newtab .apps=${installed} .bookmarks=${library.bookmarks.value} .readLater=${library.readLater.value} .empty=${empty} @carlos-browser-newtab=${(/** @type {CustomEvent<NewTabEvent>} */ event) => this._onNewTab(event.detail)}></carlos-browser-newtab>
          ${(() => {
            const error = tab === null ? undefined : browser.pageErrors.value.get(tab.id);
            if (error === undefined) return nothing;
            const page = errorPage(/** @type {never} */ (error.kind), { host: error.host, online: true });
            return html`<carlos-browser-error class="browser-error" .page=${page} .details=${errorDetails.value ? error.reason : ""}
              @error-action=${(/** @type {CustomEvent<{ id: string }>} */ event) => void this._onErrorAction(event.detail.id)}></carlos-browser-error>`;
          })()}
          ${(() => {
            const reading = browser.reader.value;
            if (reading === null || tab === null || reading.tabId !== tab.id) return nothing;
            return html`<carlos-browser-reader class="browser-reader" .article=${reading.article} .host=${reading.host} .size=${browser.readerSize.value} .speaking=${browser.readerSpeaking.value}
              @click=${(/** @type {MouseEvent} */ event) => this._onReaderClick(event)}
              @reader-size=${(/** @type {CustomEvent<number>} */ event) => { browser.readerSize.value = Math.min(4, Math.max(1, browser.readerSize.peek() + (Number(event.detail) || 0))); }}
              @reader-listen=${() => void browser.listen()}
              @reader-stop=${() => browser.stopListening()}
              @reader-close=${() => browser.closeReader()}></carlos-browser-reader>`;
          })()}
          <carlos-browser-frames .tabs=${tabs} .activeId=${browser.activeId.value} .reloadTick=${browser.reloadTick.value}
            .sites=${installed} .isBlocked=${(/** @type {string} */ host, /** @type {string | undefined} */ url, /** @type {string | undefined} */ type, /** @type {string | undefined} */ pageHost) => browser.isBlocked(host, url, type, pageHost)}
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
        ${browser.libraryOpen.value
          ? html`<carlos-browser-library></carlos-browser-library>`
          : nothing}
        <carlos-browser-more .open=${browser.moreOpen.value} .loading=${loading} .canForward=${browser.canGoForward()} .zoom=${zoom} .host=${tab === null ? "" : hostOf(url)} .readable=${browser.readerAvailable.value} .bookmarked=${tab !== null && library.findBookmark(tab.url) !== null}
          @carlos-browser-more=${(/** @type {CustomEvent<MoreEvent>} */ event) => this._onMore(event.detail)}></carlos-browser-more>
        <carlos-browser-link .open=${browser.heldLink.value !== null} .url=${browser.heldLink.value?.url ?? ""} .linkTitle=${browser.heldLink.value?.title ?? ""} .isPrivate=${tab !== null && tab.private === true}
          @carlos-browser-link=${(/** @type {CustomEvent<LinkEvent>} */ event) => this._onLink(event.detail)}></carlos-browser-link>
        <carlos-browser-share .open=${browser.shareOpen.value}
          @carlos-browser-share=${(/** @type {CustomEvent<ShareEvent>} */ event) => {
            if (event.detail.type === "close") browser.closeShare();
            else if (event.detail.type === "save-pdf") void this._savePdf();
          }}></carlos-browser-share>
        ${browser.findOpen.value
          ? html`<carlos-browser-find class=${"browser-find" + (compact ? " compact" : "")} .query=${browser.findQuery.value} .count=${browser.findResult.value.count} .active=${browser.findResult.value.active}
              @find-input=${(/** @type {CustomEvent<string>} */ event) => this._onFindInput(String(event.detail ?? ""))}
              @find-next=${() => this._findStep(1)} @find-prev=${() => this._findStep(-1)} @find-close=${() => this._findClose()}></carlos-browser-find>`
          : nothing}
        <carlos-browser-site .open=${browser.siteOpen.value} .url=${url} .run=${(/** @type {string} */ code) => this._runInActive(code)}
          @carlos-browser-site=${(/** @type {CustomEvent<SiteSheetEvent>} */ event) => {
            if (event.detail.type === "close") browser.closeSite();
          }}></carlos-browser-site>
        <carlos-browser-site-permissions .open=${browser.sitePermissionsOpen.value} .url=${browser.sitePermissionsUrl.value.length > 0 ? browser.sitePermissionsUrl.value : url}
          @carlos-browser-site-permissions=${(/** @type {CustomEvent<SitePermissionsEvent>} */ event) => this._onSitePermissions(event.detail)}></carlos-browser-site-permissions>
      </div>
    `;
  }
}

View.register("carlos-app-browser", BrowserApp);
