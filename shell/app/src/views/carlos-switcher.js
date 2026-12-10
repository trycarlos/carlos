import View from "@lightstart/light";
import { t } from "@lightstart/i18n";
import switcher from "../controllers/switcher.js";
import windows from "../controllers/windows.js";
import browser from "../controllers/browser.js";
import player from "../controllers/player.js";
import hub from "../controllers/hub.js";
import notifications from "../controllers/notifications.js";
import { appById } from "../lib/apps.js";
import apps from "../controllers/apps.js";
import { markOf } from "../lib/mark.js";
import { hostOf } from "../lib/browser.js";
import { formatCount } from "../lib/locale.js";
import { liveLine } from "../lib/switcher.js";
import { attachSwitcher } from "../attach/switcher.js";

/** @import { LiveLine } from "../lib/switcher.js" */

/**
 * What the list says under an app's name.
 * @param {LiveLine} line
 * @returns {string}
 */
const said = (line) => {
  switch (line.kind) {
    case "asleep":
      return t("shell.switcher.asleep");
    case "playing":
      return t("shell.switcher.playing", { title: line.text });
    case "tabs":
      return line.text.length > 0 ? t("shell.switcher.tabs", { host: line.text, count: line.count }) : t("shell.switcher.tabsOnly", { count: line.count });
    case "new":
      return t("shell.switcher.new", { count: line.count });
    case "text":
      return line.text;
    default:
      return "";
  }
};

class SwitcherView extends View {
  connected() {
    this.id = "switcher";
    this.hidden = true;
    const area = () => /** @type {HTMLElement} */ (document.getElementById("windows") ?? this);
    /** @param {string} id */
    const record = (id) => apps.appOfWindow(id);
    /** @param {string} id */
    const nameOf = (id) => record(id)?.name ?? appById(id)?.name ?? id;
    const cards = attachSwitcher({
      element: this,
      area,
      frameOf: (id) => /** @type {HTMLElement | null} */ (area().querySelector(`.fwin[data-app="${id}"]`)),
      ordered: () => switcher.ordered(),
      focused: () => windows.focused.value,
      appName: nameOf,
      appIcon: (id) => appById(id)?.id ?? "apps",
      appIconView: (id) => {
        const found = record(id);
        return found === null ? null : markOf(found);
      },
      live: (id) => {
        const win = windows.list.value.find((entry) => entry.id === id);
        const appId = record(id)?.id ?? id;
        const mine = (/** @type {string} */ other) => other === id || other === appId;
        const now = player.nowPlaying.value;
        const tab = id === "browser" ? browser.activeTab() : null;
        return liveLine({
          name: nameOf(id),
          asleep: win?.asleep === true,
          playing: appId === "music" && now !== null ? now.title : null,
          browser: id === "browser" ? { host: tab === null ? "" : hostOf(tab.url).replace(/^www\./, ""), tabs: browser.tabCount.value } : null,
          unread: hub.summary.value.apps.find((entry) => mine(entry.id))?.count ?? 0,
          notice: notifications.items.value.find((notice) => mine(notice.app))?.title ?? null,
          title: win?.title ?? null,
        });
      },
      memory: () => switcher.memory(),
      appMemory: () => switcher.appsMemory(),
      words: {
        header: (open) => t("shell.switcher.open", { count: open }),
        get closeAll() {
          return t("shell.switcher.closeAll");
        },
        get close() {
          return t("shell.switcher.close");
        },
        closeApp: (name) => t("shell.switcher.closeApp", { name }),
        get none() {
          return t("shell.switcher.none");
        },
        live: said,
        get asleep() {
          return t("shell.switcher.asleep");
        },
        memory: (used, total) => t("shell.switcher.memory", { used: formatCount(Number(used)), total: formatCount(Number(total)) }),
        get memoryShort() {
          return t("shell.switcher.memoryShort");
        },
      },
      focus: (id) => windows.focus(id),
      close: (id) => windows.close(id),
      dismiss: (options) => switcher.close(options),
      openCount: () => windows.list.value.length,
    });
    switcher.drive = cards;
    this.$own(() => {
      cards.dispose();
      switcher.drive = null;
    });
  }
}

View.register("carlos-switcher", SwitcherView);
