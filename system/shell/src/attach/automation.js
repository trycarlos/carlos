/**
 * @file The automation hooks other programs drive carlOS through over the DevTools protocol:
 * `window.__browser` for the phone's benchmark and the screenshot tools, `window.__shell` for the
 * shell's apps and state, and `window.__settings` for Settings' pages. The automation extension
 * (extensions/automation.js) publishes them as the app starts and removes them when it stops.
 */
import apps from "../controllers/apps.js";
import browser from "../controllers/browser.js";
import desktop from "../controllers/desktop.js";
import keyboard from "../controllers/keyboard.js";
import keyboardLook from "../controllers/keyboard-look.js";
import lock from "../controllers/lock.js";
import notifications from "../controllers/notifications.js";
import pin from "../controllers/pin.js";
import power from "../controllers/power.js";
import quick from "../controllers/quick.js";
import search from "../controllers/search.js";
import settings from "../controllers/settings.js";
import switcher from "../controllers/switcher.js";
import system from "../controllers/system.js";
import screenshot from "../controllers/screenshot.js";
import volumeHud from "../controllers/volume-hud.js";
import weather from "../controllers/weather.js";
import windows from "../controllers/windows.js";

/** @import { SiteNotificationEvent } from "../../../backend/contract.ts" */

/**
 * @typedef {{ temp?: number, icon?: string, place?: string, code?: number } | null} WeatherInput
 * @typedef {{ id: string, minimized: boolean, maximized: boolean, focused: boolean }} WindowState
 * @typedef {{
 *   openTab: (url: string) => unknown,
 *   newPrivateTab: (url?: string) => unknown,
 *   openSite: (url: string) => unknown,
 *   navigate: (url: string) => void,
 *   active: () => Element | null,
 *   count: () => number,
 *   blocked: () => number,
 * }} BrowserHooks
 * @typedef {{
 *   open: (app: string) => boolean,
 *   toggleStart: () => void,
 *   search: () => void,
 *   setWeather: (value: WeatherInput) => void,
 *   home: () => void,
 *   size: () => "compact" | "medium" | "expanded",
 *   mode: (value: "auto" | "phone" | "desktop") => void,
 *   windows: () => WindowState[],
 *   minimize: (app: string) => void,
 *   focus: (app: string) => void,
 *   switcher: () => void,
 *   keyboard: () => void,
 *   useKeyboard: (id: string) => unknown,
 *   quick: () => void,
 *   notify: (options: Parameters<typeof notifications.notify>[0]) => string,
 *   clearNotifications: () => void,
 *   siteNotification: (value: SiteNotificationEvent) => void,
 *   siteTitle: (url: string, title: string) => void,
 *   back: () => void,
 *   lock: () => void,
 *   askPin: () => void,
 *   secretRequired: () => Promise<boolean>,
 *   unlock: () => Promise<void>,
 *   power: () => void,
 *   volumeKey: (level: number) => void,
 *   screenshot: (path: string) => void,
 * }} ShellHooks
 * @typedef {{ show: (page?: string) => void, page: () => string }} SettingsHooks
 * @typedef {typeof window & { __browser?: BrowserHooks, __shell?: ShellHooks, __settings?: SettingsHooks }} AutomatedWindow
 */

/** @returns {() => void} the teardown */
export const attachAutomation = () => {
    const hooks = /** @type {AutomatedWindow} */ (window);
    hooks.__browser = {
      openTab: (url) => browser.openTab(url),
      newPrivateTab: (url) => {
        browser.newPrivateTab();
        if (typeof url === "string" && url.length > 0) browser.navigate(url);
        return true;
      },
      openSite: (url) => browser.openSite(url),
      navigate: (url) => browser.navigate(url),
      active: () => {
        const tab = browser.activeTab();
        return tab === null ? null : document.querySelector('[data-tab="' + tab.id + '"]');
      },
      count: () => browser.tabCount.value,
      blocked: () => browser.blockedCount.value,
    };
    hooks.__shell = {
      open: (app) => {
        if (apps.byId(app) === null) return windows.open(app);
        void apps.open(app);
        return true;
      },
      toggleStart: () => desktop.toggle(),
      search: () => search.open(),
      setWeather: (value) => {
        weather.current.value = value === null ? null : {
          temp: typeof value.temp === "number" ? value.temp : 0,
          icon: typeof value.icon === "string" ? value.icon : "cloud",
          place: typeof value.place === "string" ? value.place : "",
          code: typeof value.code === "number" ? value.code : 0,
        };
      },
      home: () => windows.home(),
      size: () => system.size.value,
      mode: (value) => system.setModeChoice(value),
      windows: () => windows.list.value.map((win) => ({
        id: win.id,
        minimized: win.minimized,
        maximized: win.maximized,
        focused: win.id === windows.focused.value,
      })),
      minimize: (app) => windows.minimize(app),
      focus: (app) => windows.focus(app),
      switcher: () => switcher.open(),
      keyboard: () => keyboard.toggle(),
      useKeyboard: (id) => keyboardLook.setLook(id),
      quick: () => quick.toggle(),
      notify: (options) => notifications.notify(options),
      clearNotifications: () => notifications.clear(),
      siteNotification: (value) => browser.siteNotification(value),
      siteTitle: (url, title) => browser.siteTitle(url, title),
      back: () => windows.back(),
      lock: () => lock.lock(),
      askPin: () => lock.askPin(),
      secretRequired: () => pin.secretRequired(),
      unlock: () => lock.unlock(),
      power: () => power.press(),
      volumeKey: (level) => volumeHud.show({ present: true, level, muted: level === 0 }),
      screenshot: (path) => screenshot.taken(path),
    };
    hooks.__settings = {
      show: (page) => {
        windows.open("settings");
        const name = page;
        if (typeof name === "string") requestAnimationFrame(() => settings.setPage(name));
      },
      page: () => settings.page.value,
    };
    return () => {
      delete hooks.__browser;
      delete hooks.__shell;
      delete hooks.__settings;
    };
};
