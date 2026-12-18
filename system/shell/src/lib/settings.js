/**
 * @file Settings' data and words: the pages and their captions, the choice lists the phone's
 * screen settings use, the formatting every page shares, and the summaries the list shows before
 * a page has been opened. The security page's PIN rules live here too, so they are testable
 * without a page.
 */
import { interpolate, t } from "@lightstart/i18n";
import { formatCount as countText, relativeTime as elapsedText } from "./locale.js";
import { hotspotValue } from "./hotspot.js";
/** @import { About, BluetoothState, Brightness, Display, Network, Privacy, SecurityState, Updates, Volume } from "../../../backend/contract.ts" */
/** @import { Hotspot } from "@carlos/models/device.ts" */

/**
 * @typedef {{ id: string, name: string, icon: string, tint: string, caption: string, view: string, order: number, hidden?: boolean }} Page
 * @typedef {{ network: Network | null, bluetooth: BluetoothState | null, hotspot: Hotspot | null, display: Display | null, brightness: Brightness | null, sound: Volume | null, privacy: Privacy | null, security: Pick<SecurityState, "encrypted" | "unlock"> | null, updates: Updates | null, about: About | null }} SummaryState
 * @typedef {ReadonlyArray<readonly [number | string, string, string?]>} Choices
 */

/**
 * A sentence from the dictionary, or its English fallback before the page has one.
 * @param {string} key
 * @param {string} fallback
 * @param {Record<string, unknown>} [params]
 * @returns {string}
 */
const tr = (key, fallback, params) => {
  const text = t(key, params);
  return text === key ? interpolate(fallback, params) : text;
};

/** @type {ReadonlyArray<Page>} */
export const PAGES = Object.freeze([
  { id: "network", name: "Network", icon: "globe", tint: "cobalt", caption: "What this machine is connected to, and how.", view: "carlos-settings-network", order: 1 },
  { id: "bluetooth", name: "Bluetooth", icon: "bluetooth", tint: "cobalt", caption: "What this phone pairs with, and how it is seen.", view: "carlos-settings-bluetooth", order: 1 },
  { id: "hotspot", name: "Hotspot", icon: "hotspot", tint: "cobalt", caption: "Share this phone's mobile data with a laptop or another phone over Wi-Fi.", view: "carlos-settings-hotspot", order: 1 },
  { id: "display", name: "Display", icon: "gridview", tint: "violet", caption: "The screens and how they are laid out.", view: "carlos-settings-display", order: 2 },
  { id: "region", name: "Language & region", icon: "globe", tint: "cobalt", caption: "The interface's language, the formats of dates and times, and the time zone.", view: "carlos-settings-region", order: 2 },
  { id: "ai", name: "AI", icon: "nav-mustache", tint: "cobalt", caption: "Carlos, the computer that answers, and what may run behind the lock.", view: "carlos-settings-ai", order: 2 },
  { id: "speech", name: "Speech", icon: "mic", tint: "cobalt", caption: "Turns what is said in your videos and sounds into text, on this phone.", view: "carlos-settings-speech", order: 2 },
  { id: "videos", name: "Videos", icon: "play", tint: "cobalt", caption: "Plays the videos this browser cannot, by converting them on this device.", view: "carlos-settings-videos", order: 2 },
  { id: "lock", name: "Lock screen", icon: "lock", tint: "violet", caption: "What the lock screen shows, and its typeface.", view: "carlos-settings-lock", order: 3 },
  { id: "weather", name: "Weather", icon: "sun", tint: "amber", caption: "The place the lock screen and home show the weather for.", view: "carlos-settings-weather", order: 3 },
  { id: "keyboard", name: "Keyboard", icon: "keyboard", tint: "violet", caption: "The keyboard you type with: carlOS's, or a layout of another language.", view: "carlos-settings-keyboard", order: 3 },
  { id: "look", name: "Look", icon: "gridview", tint: "violet", caption: "The layout, the theme and the typeface: how the whole phone looks.", view: "carlos-settings-look", order: 2 },
  { id: "sound", name: "Sound", icon: "volume", tint: "amber", caption: "The speaker and how loud it is.", view: "carlos-settings-sound", order: 4 },
  { id: "privacy", name: "Privacy", icon: "shield", tint: "magenta", caption: "What the system blocks before it loads, and which apps may use what.", view: "carlos-settings-privacy", order: 5 },
  { id: "passwords", name: "Passwords", icon: "lock", tint: "emerald", caption: "The logins carlOS offers to fill in, and the sites it never saves for.", view: "carlos-settings-passwords", order: 5 },
  { id: "permissions", name: "Permissions", icon: "shield", tint: "magenta", caption: "Which apps may use the camera, the microphone, your location and the rest.", view: "carlos-settings-permissions", order: 5, hidden: true },
  { id: "fitness", name: "Fitness", icon: "bolt", tint: "crimson", caption: "The fitness record carlOS keeps, and the apps that may read or write it.", view: "carlos-settings-fitness", order: 5, hidden: true },
  { id: "security", name: "Security", icon: "lock", tint: "emerald", caption: "How your data is kept unreadable off this machine, and starting again.", view: "carlos-settings-security", order: 6 },
  { id: "updates", name: "Updates", icon: "download", tint: "teal", caption: "Keep carlOS up to date.", view: "carlos-settings-updates", order: 0 },
  { id: "about", name: "About", icon: "settings", tint: "crimson", caption: "This machine and the system it runs.", view: "carlos-settings-about", order: 8 },
  { id: "reset", name: "Reset", icon: "reload", tint: "crimson", caption: "Start again: reset your settings, erase everything, or save and restore your data.", view: "carlos-settings-reset", order: 9 },
  { id: "developer", name: "Developer", icon: "terminal", tint: "graphite", caption: "Install a Light app from an address, for making apps.", view: "carlos-settings-developer", order: 10, hidden: true },
  { id: "api", name: "carlOS API", icon: "terminal", tint: "graphite", caption: "The API level this machine serves, and what each level brings.", view: "carlos-settings-api", order: 11, hidden: true },
]);

/**
 * The translation key of a page's name or caption.
 * @param {string} id
 * @returns {string}
 */
export const pageNameKey = (id) => "settings.pages." + id + ".name";

/** @param {string} id @returns {string} */
export const pageCaptionKey = (id) => "settings.pages." + id + ".caption";

/** @param {Page} page @returns {string} */
export const pageName = (page) => tr(pageNameKey(page.id), page.name);

/**
 * The Settings page a route such as "/videos" names, or null when it names none.
 * @param {string} route
 * @returns {string | null}
 */
export const pageFromRoute = (route) => {
  const id = route.startsWith("/") ? route.slice(1) : "";
  return PAGES.some((entry) => entry.id === id) ? id : null;
};

/**
 * A field of the setting row, read even before the model names it.
 * @param {unknown} saved
 * @param {string} name
 * @returns {unknown}
 */
const settingField = (saved, name) =>
  typeof saved === "object" && saved !== null ? /** @type {Record<string, unknown>} */ (saved)[name] : undefined;

/** Only explicit opt-in enables the native helper. @param {unknown} saved @returns {boolean} */
export const usesNativePlayback = (saved) => settingField(saved, "nativePlayback") === true;

/** Whether videos are converted when opened; a missing choice means on. @param {unknown} saved @returns {boolean} */
export const convertsOnOpen = (saved) => settingField(saved, "convertOnOpen") !== false;

/** Whether videos are converted while charging; a missing choice means on. @param {unknown} saved @returns {boolean} */
export const convertsAhead = (saved) => settingField(saved, "convertAhead") !== false;

/** @param {Page} page @returns {string} */
export const pageCaption = (page) => tr(pageCaptionKey(page.id), page.caption);

export const SCALES = Object.freeze([1, 1.25, 1.5, 1.75, 2]);

/** Screen off after (seconds; 0 is never) and Lock, whose values are the contract's. */
export const SCREEN_OFF_CHOICES = /** @type {Choices} */ (Object.freeze([
  [0, "Never", "settings.choices.screenOff.never"],
  [30, "30 seconds", "settings.choices.screenOff.seconds30"],
  [60, "1 minute", "settings.choices.screenOff.minute1"],
  [120, "2 minutes", "settings.choices.screenOff.minutes2"],
  [300, "5 minutes", "settings.choices.screenOff.minutes5"],
  [600, "10 minutes", "settings.choices.screenOff.minutes10"],
]));

/** Sleep after the screen turns off (seconds; 0 is never). */
export const SLEEP_AFTER_CHOICES = /** @type {Choices} */ (Object.freeze([
  [30, "30 seconds", "settings.choices.sleepAfter.seconds30"],
  [60, "1 minute", "settings.choices.sleepAfter.minute1"],
  [300, "5 minutes", "settings.choices.sleepAfter.minutes5"],
  [900, "15 minutes", "settings.choices.sleepAfter.minutes15"],
  [0, "Never", "settings.choices.sleepAfter.never"],
]));

export const LOCK_CHOICES = /** @type {Choices} */ (Object.freeze([
  ["screen-off", "When the screen turns off", "settings.choices.lock.screenOff"],
  ["power-key", "Only with the power key", "settings.choices.lock.powerKey"],
]));

/** The interface's languages; each is named in itself, so no translation is needed. */
export const LANGUAGE_CHOICES = /** @type {Choices} */ (Object.freeze([
  ["en", "English"],
  ["pt", "Português (Brasil)"],
]));

/** The formats dates, times and numbers follow: the language's, or a region the person picks. */
export const REGION_CHOICES = /** @type {Choices} */ (Object.freeze([
  ["", "Follows the language", "settings.region.followLanguage"],
  ["pt-BR", "Brazil (pt-BR)", "settings.region.brazil"],
  ["pt-PT", "Portugal (pt-PT)", "settings.region.portugal"],
  ["en-US", "United States (en-US)", "settings.region.unitedStates"],
  ["en-GB", "United Kingdom (en-GB)", "settings.region.unitedKingdom"],
]));

/** @type {Readonly<Record<string, string>>} */
export const PERMISSION_WORDS = Object.freeze({ block: "Blocked", ask: "Ask", allow: "Allowed" });

/** @type {Readonly<Record<string, string>>} */
export const PERMISSION_WORD_KEYS = Object.freeze({
  block: "settings.permissions.words.blocked",
  ask: "settings.permissions.words.ask",
  allow: "settings.permissions.words.allowed",
});

/**
 * What a permission's answer is called in the Privacy page's list.
 * @param {string} word
 * @returns {string}
 */
export const permissionWord = (word) => tr(PERMISSION_WORD_KEYS[word] ?? "", PERMISSION_WORDS[word] ?? word);

/** What an app's permission row says now. */
/** @type {Readonly<Record<string, string>>} */
export const PERMISSION_STATE_WORDS = Object.freeze({ allow: "Allowed", ask: "Asks", refuse: "Not allowed" });

/** @type {Readonly<Record<string, string>>} */
export const PERMISSION_STATE_KEYS = Object.freeze({
  allow: "settings.permissions.state.allowed",
  ask: "settings.permissions.state.asks",
  refuse: "settings.permissions.state.notAllowed",
});

/** @param {string} state @returns {string} */
export const permissionStateWord = (state) => tr(PERMISSION_STATE_KEYS[state] ?? "", PERMISSION_STATE_WORDS[state] ?? state);

/** The answers the permissions page offers for an asked permission or a site. */
export const PERMISSION_ANSWERS = /** @type {Choices} */ (Object.freeze([
  ["allow", "Allow", "settings.permissions.answers.allow"],
  ["ask", "Ask every time", "settings.permissions.answers.ask"],
  ["refuse", "Don't allow", "settings.permissions.answers.refuse"],
]));

/** @type {Readonly<Record<string, readonly [string, string]>>} */
export const UNLOCK_WORDS = Object.freeze({
  tpm: ["This machine's TPM", "Nothing to type: the data opens only on this machine."],
  "tpm+pin": ["This machine's TPM and your PIN", "The PIN is asked at boot, on the text console for now, before the screen starts."],
  none: ["Not set up", "The data partition has no TPM key."],
});

/** @type {Readonly<Record<string, readonly [string, string]>>} */
export const UNLOCK_WORD_KEYS = Object.freeze({
  tpm: ["settings.security.unlock.tpm.title", "settings.security.unlock.tpm.caption"],
  "tpm+pin": ["settings.security.unlock.tpmPin.title", "settings.security.unlock.tpmPin.caption"],
  none: ["settings.security.unlock.none.title", "settings.security.unlock.none.caption"],
});

/**
 * The title and caption of an unlock method.
 * @param {string} unlock
 * @returns {readonly [string, string]}
 */
export const unlockWords = (unlock) => {
  const words = UNLOCK_WORDS[unlock] ?? UNLOCK_WORDS.none;
  const keys = UNLOCK_WORD_KEYS[unlock] ?? UNLOCK_WORD_KEYS.none;
  return [tr(keys[0], words[0]), tr(keys[1], words[1])];
};

/**
 * One choice's label in the current language.
 * @param {readonly [number | string, string, string?]} choice
 * @returns {string}
 */
export const choiceText = (choice) => (choice[2] === undefined ? choice[1] : tr(choice[2], choice[1]));

/**
 * A choice list with every label in the current language.
 * @param {Choices} choices
 * @returns {ReadonlyArray<readonly [number | string, string]>}
 */
export const choiceOptions = (choices) => choices.map((choice) => /** @type {const} */ ([choice[0], choiceText(choice)]));

/**
 * @param {Choices} choices
 * @param {unknown} value
 * @param {string} fallback
 * @returns {string}
 */
export const choiceLabel = (choices, value, fallback) => {
  const found = choices.find((entry) => entry[0] === value);
  return found === undefined ? fallback : choiceText(found);
};

/** @param {unknown} error @returns {string} */
export const messageOf = (error) => (error instanceof Error ? error.message : String(error));

/** @param {number} seconds @returns {string} */
export const formatUptime = (seconds) => {
  const total = Math.max(0, Math.floor(seconds));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m ${secs}s`;
  if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
};

/**
 * The line the page sends the backend once it shows (the journal's "shown"), as the old page did.
 * @param {{ hostname: string, kernel: string, uptime: number }} info
 * @returns {string}
 */
export const shownLine = (info) => `carlOS · ${info.hostname} · ${info.kernel} · up ${formatUptime(info.uptime)}`;

/** @param {number} bytes @returns {string} */
export const gigabytes = (bytes) => (Math.max(0, bytes) / (1024 * 1024 * 1024)).toFixed(1) + " GB";

/** @param {number} value @returns {string} */
export const formatCount = (value) => countText(value);

/** @param {number} milliseconds @param {number} [now] @returns {string} */
export const relativeTime = (milliseconds, now = Date.now()) => elapsedText(milliseconds, now);

/** @param {unknown} state @returns {string} */
export const stateWords = (state) => String(state || "unknown").replace(/-/g, " ");

/** @param {number} value @returns {boolean[]} */
export const signalShown = (value) => [value >= 25, value >= 55, value >= 80];

/**
 * @param {unknown} level
 * @param {number} min
 * @returns {number}
 */
export const clampLevel = (level, min) => Math.max(min, Math.min(100, Math.round(Number(level))));

/**
 * Whether a page can be shown at all: Sound only when the machine has a speaker, Bluetooth only
 * when the machine has Bluetooth at all (an rfkill entry, hci devices or BlueZ installed), and
 * Hotspot only when the device can share one.
 * @param {string} id
 * @param {Volume | null} sound
 * @param {boolean} [bluetooth] whether the machine has Bluetooth at all
 * @param {boolean} [hotspot] whether the device can share a hotspot at all
 * @returns {boolean}
 */
export const pageAvailable = (id, sound, bluetooth = true, hotspot = true) =>
  id === "sound"
    ? sound !== null && sound.present === true
    : id === "bluetooth"
      ? bluetooth
      : id === "hotspot"
        ? hotspot
        : true;

/**
 * The pages the nav and the list show, in their order.
 * @param {Volume | null} sound
 * @param {readonly Page[]} [pages]
 * @param {boolean} [bluetooth]
 * @param {boolean} [hotspot]
 * @returns {Page[]}
 */
export const visiblePages = (sound, pages = PAGES, bluetooth = true, hotspot = true) =>
  pages.filter((entry) => entry.hidden !== true && pageAvailable(entry.id, sound, bluetooth, hotspot));

/**
 * A version as a person reads it: the package release r0 is left out, any other kept.
 * @param {string} version
 * @returns {string}
 */
export const updateVersion = (version) => version.replace(/-r0$/, "");

/**
 * Whether a package is carlOS's own, folded into its one update rather than listed separately.
 * @param {string} name
 * @returns {boolean}
 */
export const carlosPackage = (name) => name === "carlos" || name === "postmarketos-ui-carlos" || name.startsWith("carlos-");

/**
 * The changes beyond carlOS's own packages.
 * @param {ReadonlyArray<{ name: string, from: string, to: string }>} changes
 * @returns {Array<{ name: string, from: string, to: string }>}
 */
export const otherUpdates = (changes) => changes.filter((change) => !carlosPackage(change.name));

/**
 * Whether the running session uses a package: a new version of it is only loaded when the session
 * (or, for the kernel and firmware, the phone) starts again.
 * @param {string} name
 * @returns {boolean}
 */
export const sessionPackage = (name) =>
  name === "chromium" || name.startsWith("chromium-") ||
  name === "mesa" || name.startsWith("mesa-") ||
  name.startsWith("linux-") || name.includes("firmware");

/**
 * Whether installing these changes means restarting the session or the phone.
 * @param {ReadonlyArray<{ name: string }>} [changes]
 * @returns {boolean}
 */
export const restartNeeded = (changes) =>
  (Array.isArray(changes) ? changes : []).some((change) => sessionPackage(change.name));

/**
 * Which hero the Updates page shows. An install of only other packages that needs no restart is up
 * to date; one whose packages the session uses keeps the restart flow. A check's changes with no
 * carlOS version are the system updates the one install takes.
 * @param {Updates} updates
 * @returns {"error" | "checking" | "installing" | "restart" | "available" | "system" | "upToDate"}
 */
export const updatesPhase = (updates) => {
  const changes = Array.isArray(updates.changes) ? updates.changes : [];
  if (updates.state === "error") return "error";
  if (updates.state === "checking") return "checking";
  if (updates.state === "installing") return "installing";
  if (updates.state === "installed")
    return updates.available.length > 0 || restartNeeded(changes) ? "restart" : "upToDate";
  if (updates.available.length > 0 && updates.available !== updates.current) return "available";
  if (otherUpdates(changes).length > 0) return "system";
  return "upToDate";
};

/**
 * @typedef {{ kind: "heading", text: string } | { kind: "list", items: string[] } | { kind: "paragraph", text: string }} UpdateNote
 */

/**
 * Release notes as plain blocks: a heading, a paragraph or a list, never HTML. The notes' first
 * "# carlOS x" title is left out, since the page's own title already names the version.
 * @param {string} text
 * @returns {UpdateNote[]}
 */
export const updateNotes = (text) => {
  /** @type {UpdateNote[]} */
  const blocks = [];
  /** @type {string[]} */
  let paragraph = [];
  /** @type {string[]} */
  let list = [];
  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
    paragraph = [];
  };
  const flushList = () => {
    if (list.length === 0) return;
    blocks.push({ kind: "list", items: list });
    list = [];
  };
  const flush = () => {
    flushParagraph();
    flushList();
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (line.length === 0) {
      flush();
      continue;
    }
    if (blocks.length === 0 && paragraph.length === 0 && list.length === 0 && /^#\s+/.test(line)) continue;
    if (/^#{1,6}\s+/.test(line)) {
      flush();
      blocks.push({ kind: "heading", text: line.replace(/^#{1,6}\s+/, "") });
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      flushParagraph();
      list.push(line.replace(/^[-*]\s+/, ""));
      continue;
    }
    flushList();
    paragraph.push(line);
  }
  flush();
  return blocks;
};

/**
 * The Settings list's one quiet line for the page.
 * @param {Updates} updates
 * @returns {string}
 */
export const updatesState = (updates) => {
  switch (updates.state) {
    case "checking":
      return tr("settings.updates.state.checking", "Checking…");
    case "installing":
      return tr("settings.updates.state.installing", "Installing…");
    case "installed":
      return tr("settings.updates.state.installed", "Restart to finish");
    case "error":
      return tr("settings.updates.state.checkFailed", "Couldn't check");
    default: {
      if (updates.available.length > 0 && updates.available !== updates.current)
        return tr("settings.updates.state.available", "carlOS {version} available", { version: updateVersion(updates.available) });
      if (Array.isArray(updates.changes) && updates.changes.length > 0) {
        const count = updates.changes.length;
        return tr("settings.updates.state.changes", count === 1 ? "1 update available" : count + " updates available", { count: formatCount(count) });
      }
      return updates.current.length > 0
        ? tr("settings.updates.state.upToDateVersion", "carlOS {version} · Up to date", { version: updateVersion(updates.current) })
        : tr("settings.updates.state.upToDate", "Up to date");
    }
  }
};

/**
 * @param {Pick<SecurityState, "encrypted" | "unlock"> | null} state
 * @returns {string}
 */
export const securitySummary = (state) => {
  if (state === null) return "";
  if (!state.encrypted) return tr("settings.security.notEncrypted", "Not encrypted");
  return tr("settings.security.encrypted", "Encrypted");
};

/**
 * One line under a page's name in the list, from whatever that page already knows.
 * @param {string} id
 * @param {SummaryState} state
 * @returns {string}
 */
export const summaryFor = (id, state) => {
  if (id === "network") {
    const network = state.network;
    if (network === null || network.interfaces.length === 0) return "";
    const iface = network.interfaces.find((entry) => entry.state === "routable") || network.interfaces[0];
    const kind = iface.kind === "wired" ? tr("settings.summary.wired", "Wired") : iface.kind === "wireless" ? tr("settings.summary.wifi", "Wi-Fi") : iface.name;
    const status = iface.state === "routable" ? tr("settings.summary.connected", "connected") : stateWords(iface.state);
    return kind + " · " + status;
  }
  if (id === "bluetooth") {
    const bluetooth = state.bluetooth;
    if (bluetooth === null || bluetooth.available !== true) return "";
    if (!bluetooth.powered) return tr("settings.summary.bluetoothOff", "Off");
    const connected = bluetooth.devices.find((device) => device.connected);
    return connected === undefined
      ? tr("settings.summary.bluetoothOn", "On")
      : tr("settings.summary.bluetoothConnected", "Connected · {name}", { name: connected.name });
  }
  if (id === "hotspot") {
    const hotspot = state.hotspot;
    if (hotspot === null || hotspot.present !== true) return "";
    return hotspotValue(hotspot);
  }
  if (id === "display") {
    const display = state.display;
    if (display === null || display.outputs.length === 0) return "";
    const output = display.outputs[0];
    const resolution = tr("settings.summary.resolution", "{width}×{height} · {scale}%", {
      width: output.current.width,
      height: output.current.height,
      scale: Math.round(output.scale * 100),
    });
    const brightness = state.brightness;
    return brightness !== null && brightness.present === true
      ? tr("settings.summary.brightness", "brightness {level}% · {resolution}", { level: brightness.level, resolution })
      : resolution;
  }
  if (id === "sound") {
    const sound = state.sound;
    if (sound === null || sound.present !== true) return "";
    return sound.muted ? tr("settings.summary.muted", "muted") : tr("settings.summary.speaker", "speaker · {level}%", { level: sound.level });
  }
  if (id === "privacy") {
    const privacy = state.privacy;
    if (privacy === null) return "";
    return privacy.blocking
      ? tr("settings.summary.blockingHosts", privacy.hosts === 1 ? "Blocking · 1 host" : "Blocking · " + formatCount(privacy.hosts) + " hosts", { count: formatCount(privacy.hosts) })
      : tr("settings.summary.blockingOff", "Blocking off");
  }
  if (id === "security") return securitySummary(state.security);
  if (id === "updates") return state.updates === null ? "" : updatesState(state.updates);
  if (id === "about") {
    if (state.about === null || typeof state.about.version !== "string") return "";
    return state.about.sealed === true
      ? tr("settings.summary.sealed", "carlOS {version} · sealed", { version: state.about.version })
      : tr("settings.summary.about", "carlOS {version}", { version: state.about.version });
  }
  return "";
};

/**
 * Why a PIN form cannot be saved, or "" when it can.
 * @param {string} pin
 * @param {string} repeat
 * @returns {string}
 */
export const pinError = (pin, repeat) => {
  if (pin !== repeat) return tr("settings.pin.error.differ", "The two PINs differ.");
  if (pin.length > 0 && !/^[0-9]{4,12}$/.test(pin)) return tr("settings.pin.error.length", "A PIN is 4 to 12 digits.");
  return "";
};
