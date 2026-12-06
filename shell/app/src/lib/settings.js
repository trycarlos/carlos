/**
 * @file Settings' data and words: the pages and their captions, the choice lists the phone's
 * screen settings use, the formatting every page shares, and the summaries the list shows before
 * a page has been opened. The security page's PIN rules live here too, so they are testable
 * without a page.
 */
/** @import { About, Brightness, Display, Network, Privacy, SecurityState, Updates, Volume } from "../../../contract.ts" */

/**
 * @typedef {{ id: string, name: string, icon: string, tint: string, caption: string, view: string, order: number, hidden?: boolean }} Page
 * @typedef {{ network: Network | null, display: Display | null, brightness: Brightness | null, sound: Volume | null, privacy: Privacy | null, security: Pick<SecurityState, "encrypted" | "unlock"> | null, updates: Updates | null, about: About | null }} SummaryState
 * @typedef {ReadonlyArray<readonly [number | string, string]>} Choices
 */

/** @type {ReadonlyArray<Page>} */
export const PAGES = Object.freeze([
  { id: "network", name: "Network", icon: "globe", tint: "cobalt", caption: "What this machine is connected to, and how.", view: "carlos-settings-network", order: 1 },
  { id: "display", name: "Display", icon: "gridview", tint: "violet", caption: "The screens and how they are laid out.", view: "carlos-settings-display", order: 2 },
  { id: "lock", name: "Lock screen", icon: "lock", tint: "violet", caption: "What the lock screen shows, and its typeface.", view: "carlos-settings-lock", order: 3 },
  { id: "keyboard", name: "Keyboard", icon: "keyboard", tint: "violet", caption: "The keyboard you type with: carlOS's, or a layout of another language.", view: "carlos-settings-keyboard", order: 3 },
  { id: "look", name: "Look", icon: "gridview", tint: "violet", caption: "The layout, the theme and the typeface: how the whole phone looks.", view: "carlos-settings-look", order: 2 },
  { id: "sound", name: "Sound", icon: "volume", tint: "amber", caption: "The speaker and how loud it is.", view: "carlos-settings-sound", order: 4 },
  { id: "privacy", name: "Privacy", icon: "shield", tint: "magenta", caption: "What the system blocks before it loads, and which apps may use what.", view: "carlos-settings-privacy", order: 5 },
  { id: "permissions", name: "Permissions", icon: "shield", tint: "magenta", caption: "Which apps may use the camera, the microphone, your location and the rest.", view: "carlos-settings-permissions", order: 5, hidden: true },
  { id: "security", name: "Security", icon: "lock", tint: "emerald", caption: "How your data is kept unreadable off this machine, and starting again.", view: "carlos-settings-security", order: 6 },
  { id: "updates", name: "Updates", icon: "download", tint: "teal", caption: "The system's version and what the update server offers.", view: "carlos-settings-updates", order: 7 },
  { id: "about", name: "About", icon: "settings", tint: "crimson", caption: "This machine and the system it runs.", view: "carlos-settings-about", order: 8 },
  { id: "reset", name: "Reset", icon: "reload", tint: "crimson", caption: "Start again: reset your settings, erase everything, or save and restore your data.", view: "carlos-settings-reset", order: 9 },
  { id: "developer", name: "Developer", icon: "terminal", tint: "graphite", caption: "Install a Light app from an address, for making apps.", view: "carlos-settings-developer", order: 10, hidden: true },
]);

export const SCALES = Object.freeze([1, 1.25, 1.5, 1.75, 2]);

/** Screen off after (seconds; 0 is never) and Lock, whose values are the contract's. */
export const SCREEN_OFF_CHOICES = /** @type {Choices} */ (Object.freeze([
  [0, "Never"],
  [30, "30 seconds"],
  [60, "1 minute"],
  [120, "2 minutes"],
  [300, "5 minutes"],
  [600, "10 minutes"],
]));

export const LOCK_CHOICES = /** @type {Choices} */ (Object.freeze([
  ["screen-off", "When the screen turns off"],
  ["power-key", "Only with the power key"],
]));

/** @type {Readonly<Record<string, string>>} */
export const PERMISSION_WORDS = Object.freeze({ block: "Blocked", ask: "Ask", allow: "Allowed" });

/** What an app's permission row says now. */
/** @type {Readonly<Record<string, string>>} */
export const PERMISSION_STATE_WORDS = Object.freeze({ allow: "Allowed", ask: "Asks", refuse: "Not allowed" });

/** The answers the permissions page offers for an asked permission or a site. */
export const PERMISSION_ANSWERS = /** @type {Choices} */ (Object.freeze([
  ["allow", "Allow"],
  ["ask", "Ask every time"],
  ["refuse", "Don't allow"],
]));

/** @type {Readonly<Record<string, readonly [string, string]>>} */
export const UNLOCK_WORDS = Object.freeze({
  tpm: ["This machine's TPM", "Nothing to type: the data opens only on this machine."],
  "tpm+pin": ["This machine's TPM and your PIN", "The PIN is asked at boot, on the text console for now, before the screen starts."],
  none: ["Not set up", "The data partition has no TPM key."],
});

/**
 * @param {Choices} choices
 * @param {unknown} value
 * @param {string} fallback
 * @returns {string}
 */
export const choiceLabel = (choices, value, fallback) => {
  const found = choices.find((entry) => entry[0] === value);
  return found === undefined ? fallback : found[1];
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
export const formatCount = (value) => Number(value).toLocaleString("en-US");

/** @param {number} milliseconds @param {number} [now] @returns {string} */
export const relativeTime = (milliseconds, now = Date.now()) => {
  const diff = now - milliseconds;
  if (!Number.isFinite(diff) || diff < 0) return "just now";
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + (minutes === 1 ? " minute ago" : " minutes ago");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + (hours === 1 ? " hour ago" : " hours ago");
  const days = Math.floor(hours / 24);
  return days + (days === 1 ? " day ago" : " days ago");
};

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
 * Whether a page can be shown at all: Sound only when the machine has a speaker.
 * @param {string} id
 * @param {Volume | null} sound
 * @returns {boolean}
 */
export const pageAvailable = (id, sound) => id !== "sound" || (sound !== null && sound.present === true);

/**
 * The pages the nav and the list show, in their order.
 * @param {Volume | null} sound
 * @param {readonly Page[]} [pages]
 * @returns {Page[]}
 */
export const visiblePages = (sound, pages = PAGES) => pages.filter((entry) => entry.hidden !== true && pageAvailable(entry.id, sound));

/**
 * @param {Updates} updates
 * @returns {string}
 */
export const updatesState = (updates) => {
  switch (updates.state) {
    case "checking":
      return "Checking…";
    case "installing":
      return "Installing…";
    case "installed":
      return "Version " + (updates.available.length > 0 ? updates.available : updates.current) + " is installed: restart to use it";
    case "error":
      return "Could not check: " + (updates.message.length > 0 ? updates.message : "unknown error");
    default:
      if (updates.available.length > 0) return "Version " + updates.available + " is available";
      if (Array.isArray(updates.changes) && updates.changes.length > 0)
        return updates.changes.length === 1 ? "1 update is available" : updates.changes.length + " updates are available";
      return updates.checked > 0 ? "Up to date, checked " + relativeTime(updates.checked) : "Up to date";
  }
};

/**
 * @param {Pick<SecurityState, "encrypted" | "unlock"> | null} state
 * @returns {string}
 */
export const securitySummary = (state) => {
  if (state === null) return "";
  if (!state.encrypted) return "Not encrypted";
  return state.unlock === "tpm+pin" ? "Encrypted · PIN" : "Encrypted · TPM";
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
    const kind = iface.kind === "wired" ? "Wired" : iface.kind === "wireless" ? "Wi-Fi" : iface.name;
    return kind + " · " + (iface.state === "routable" ? "connected" : stateWords(iface.state));
  }
  if (id === "display") {
    const display = state.display;
    if (display === null || display.outputs.length === 0) return "";
    const output = display.outputs[0];
    const resolution = output.current.width + "×" + output.current.height + " · " + Math.round(output.scale * 100) + "%";
    const brightness = state.brightness;
    return brightness !== null && brightness.present === true ? "brightness " + brightness.level + "% · " + resolution : resolution;
  }
  if (id === "sound") {
    const sound = state.sound;
    if (sound === null || sound.present !== true) return "";
    return sound.muted ? "muted" : "speaker · " + sound.level + "%";
  }
  if (id === "privacy") {
    const privacy = state.privacy;
    if (privacy === null) return "";
    return privacy.blocking ? "Blocking · " + formatCount(privacy.hosts) + " hosts" : "Blocking off";
  }
  if (id === "security") return securitySummary(state.security);
  if (id === "updates") return state.updates === null ? "" : updatesState(state.updates);
  if (id === "about") {
    if (state.about === null || typeof state.about.version !== "string") return "";
    return "carlOS " + state.about.version + (state.about.sealed === true ? " · sealed" : "");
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
  if (pin !== repeat) return "The two PINs differ.";
  if (pin.length > 0 && !/^[0-9]{4,32}$/.test(pin)) return "A PIN is 4 to 32 digits.";
  return "";
};
