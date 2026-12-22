/**
 * @file The one table of what an app may do on carlOS, and the single rule that decides it
 * (`docs/permissions.md`). This module holds the permissions, whose answer is kept by the broker,
 * and `decide()`, which is pure: it reads the table, the subject's record and what is kept, and
 * returns allow, refuse or ask with a sentence for the journal. The table's English words are the
 * fallback; `labelOf` reads the page's dictionary for names and the prompt translates the
 * sentence at render. It has no DOM and no backend, so it is tested under node.
 */

import { t } from "@lightstart/i18n";

/** @typedef {"asked" | "install"} PermissionKind */

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   sentence: string,
 *   kind: PermissionKind,
 *   sign: boolean,
 * }} Permission
 */

/** @typedef {string} PermissionId */

/**
 * Every permission carlOS offers, keyed by id: the only list. `asked` touches the person and is
 * never granted at install; `install` is low risk, on by default at install and changeable after.
 * `sign` says whether a sign shows while it is in use.
 * @type {Readonly<Record<string, Permission>>}
 */
export const PERMISSIONS = Object.freeze({
  camera: Object.freeze({ id: "camera", name: "Camera", sentence: "use the camera", kind: "asked", sign: true }),
  microphone: Object.freeze({ id: "microphone", name: "Microphone", sentence: "use the microphone", kind: "asked", sign: true }),
  location: Object.freeze({ id: "location", name: "Location", sentence: "know where you are", kind: "asked", sign: true }),
  screen: Object.freeze({ id: "screen", name: "Your screen", sentence: "record your screen", kind: "asked", sign: true }),
  "clipboard-read": Object.freeze({ id: "clipboard-read", name: "The clipboard", sentence: "read what you copied", kind: "asked", sign: false }),
  bluetooth: Object.freeze({ id: "bluetooth", name: "Bluetooth devices", sentence: "connect to a Bluetooth device you pick", kind: "install", sign: false }),
  notifications: Object.freeze({ id: "notifications", name: "Notifications", sentence: "send you notifications", kind: "install", sign: false }),
  "system:battery": Object.freeze({ id: "system:battery", name: "Battery", sentence: "read the battery's level", kind: "install", sign: false }),
  "system:network": Object.freeze({ id: "system:network", name: "Network", sentence: "see which network you are on", kind: "install", sign: false }),
  "files:pictures": Object.freeze({ id: "files:pictures", name: "Your pictures", sentence: "open your pictures", kind: "asked", sign: false }),
  "files:downloads": Object.freeze({ id: "files:downloads", name: "Your downloads", sentence: "open your downloads", kind: "asked", sign: false }),
  "files:videos": Object.freeze({ id: "files:videos", name: "Your videos", sentence: "open your videos", kind: "asked", sign: false }),
  "files:music": Object.freeze({ id: "files:music", name: "Your music files", sentence: "open your music files", kind: "asked", sign: false }),
  "files:documents": Object.freeze({ id: "files:documents", name: "Your documents", sentence: "open your documents", kind: "asked", sign: false }),
  "files:all": Object.freeze({ id: "files:all", name: "All your files", sentence: "read and change every file in your home", kind: "install", sign: false }),
  "contacts:read": Object.freeze({ id: "contacts:read", name: "Your contacts", sentence: "read your contacts", kind: "asked", sign: false }),
  "contacts:write": Object.freeze({ id: "contacts:write", name: "Your contacts", sentence: "change your contacts", kind: "asked", sign: false }),
  "people:read": Object.freeze({ id: "people:read", name: "Your people", sentence: "read your people", kind: "asked", sign: false }),
  "people:write": Object.freeze({ id: "people:write", name: "Your people", sentence: "change your people", kind: "asked", sign: false }),
  "people:provide": Object.freeze({ id: "people:provide", name: "Your people", sentence: "provide your people", kind: "install", sign: false }),
  "people:all": Object.freeze({ id: "people:all", name: "All your people", sentence: "read every person", kind: "install", sign: false }),
  "calls:provide": Object.freeze({ id: "calls:provide", name: "Calls", sentence: "provide your calls", kind: "install", sign: false }),
  "calls:all": Object.freeze({ id: "calls:all", name: "All your calls", sentence: "read every call", kind: "install", sign: false }),
  "messages:provide": Object.freeze({ id: "messages:provide", name: "Messages", sentence: "provide your messages", kind: "install", sign: false }),
  "messages:all": Object.freeze({ id: "messages:all", name: "All your messages", sentence: "read every message", kind: "install", sign: false }),
  "photos:read": Object.freeze({ id: "photos:read", name: "Your photos", sentence: "read your photos", kind: "asked", sign: false }),
  "photos:write": Object.freeze({ id: "photos:write", name: "Your photos", sentence: "change your photos", kind: "asked", sign: false }),
  media: Object.freeze({ id: "media", name: "Your music", sentence: "play your music", kind: "install", sign: false }),
  "music:read": Object.freeze({ id: "music:read", name: "Your music", sentence: "read your music library", kind: "asked", sign: false }),
  terminal: Object.freeze({ id: "terminal", name: "Terminal", sentence: "open a shell", kind: "install", sign: false }),
  "games:saves": Object.freeze({ id: "games:saves", name: "Your saves", sentence: "keep its save in your files", kind: "install", sign: false }),
  tile: Object.freeze({ id: "tile", name: "Live tile", sentence: "put what it is doing on its tile", kind: "install", sign: false }),
  vibrate: Object.freeze({ id: "vibrate", name: "Vibration", sentence: "vibrate the phone", kind: "install", sign: false }),
  workout: Object.freeze({ id: "workout", name: "Workouts", sentence: "keep a workout running with the screen off and show it on the lock", kind: "install", sign: true }),
  "activity:read": Object.freeze({ id: "activity:read", name: "Your steps", sentence: "read your steps and active minutes", kind: "asked", sign: false }),
  "fitness:read": Object.freeze({ id: "fitness:read", name: "Your fitness record", sentence: "read your workouts, routes or heart rate", kind: "asked", sign: false }),
  "fitness:write": Object.freeze({ id: "fitness:write", name: "Your fitness record", sentence: "add workouts, routes or heart rate", kind: "asked", sign: false }),
  live: Object.freeze({ id: "live", name: "Live state", sentence: "show what it is doing on your home and lock, with one action", kind: "install", sign: false }),
  "library:read": Object.freeze({ id: "library:read", name: "Your media library", sentence: "see your photos, videos and sounds", kind: "asked", sign: false }),
  "library:write": Object.freeze({ id: "library:write", name: "Your media library", sentence: "change titles, tags and notes in your media library", kind: "asked", sign: false }),
  "library:all": Object.freeze({ id: "library:all", name: "All your media", sentence: "read and change every item in your media library", kind: "install", sign: false }),
  "tasks:contribute": Object.freeze({ id: "tasks:contribute", name: "Tasks", sentence: "add its tasks to your Tasks", kind: "install", sign: false }),
  page: Object.freeze({ id: "page", name: "A page of its own", sentence: "keep a website open in the background", kind: "install", sign: false }),
  "computer:sessions": Object.freeze({
    id: "computer:sessions",
    name: "Your computers' sessions",
    sentence: "see and answer the agent sessions on your paired computers",
    kind: "asked",
    sign: false,
  }),
  "computer:start": Object.freeze({
    id: "computer:start",
    name: "Start agent sessions",
    sentence: "start agent sessions on your paired computers",
    kind: "asked",
    sign: false,
  }),
});

/** The kinds of the shared fitness record; `day` is read only, written by the system. */
export const FITNESS_KINDS = Object.freeze(["workout", "route", "day", "pulse", "count"]);

/**
 * carlOS's own features that ask the broker, keyed by id. A feature declares its uses exactly as an
 * app's record does, and its name is read from the page's dictionary.
 * @typedef {{
 *   id: string,
 *   nameKey: string,
 *   uses: string[],
 * }} SystemFeature
 */

/** @type {Readonly<Record<string, SystemFeature>>} */
export const SYSTEM_FEATURES = Object.freeze({
  weather: Object.freeze({ id: "weather", nameKey: "permissions.system.weather", uses: ["location"] }),
});

/** Permissions every subject may use, whatever its record says; only logged. */
export const ALWAYS_ALLOWED = Object.freeze(["download", "fullscreen", "clipboard-write"]);

/**
 * The capabilities only a system app may use: carlOS's own apps join this set as their namespaces
 * come (`calls`, `store`). A developer's or an installed third-party app never gets one, and
 * asking is refused without showing a prompt.
 * @type {ReadonlySet<string>}
 */
export const PRIVILEGED = Object.freeze(
  new Set(/** @type {string[]} */ (["terminal", "files:all", "people:all", "calls:all", "messages:all", "library:all"])),
);

/**
 * Whether carlOS offers this permission.
 * @param {string} id
 * @returns {boolean}
 */
export const isPermission = (id) => Object.prototype.hasOwnProperty.call(PERMISSIONS, id);

/**
 * The table's entry for a permission, or null when carlOS does not offer it.
 * @param {string} id
 * @returns {Permission | null}
 */
export const permissionOf = (id) => (isPermission(id) ? PERMISSIONS[id] : null);

/**
 * The translation key of a permission's name.
 * @param {string} id
 * @returns {string}
 */
export const nameKeyOf = (id) => "permissions." + id + ".name";

/**
 * The translation key of the sentence the prompt asks with.
 * @param {string} id
 * @returns {string}
 */
export const sentenceKeyOf = (id) => "permissions." + id + ".sentence";

/**
 * A permission's name for the person, translated when the page has a dictionary for it, else the
 * table's English, or its id with `:`, `_` and `-` turned into spaces when the table has no entry.
 * @param {string} id
 * @returns {string}
 */
export const labelOf = (id) => {
  const entry = permissionOf(id);
  if (entry === null) return id.replace(/[:_-]+/g, " ");
  const key = nameKeyOf(id);
  const translated = t(key);
  return translated === key ? entry.name : translated;
};

/**
 * The install-time permissions among an app's `uses`: what the install sheet turns on by default.
 * @param {ReadonlyArray<string>} uses
 * @returns {string[]}
 */
export const installGrants = (uses) => uses.filter((id) => permissionOf(id)?.kind === "install");

/**
 * The asked permissions among an app's `uses`: what the install sheet lists as "may ask for".
 * @param {ReadonlyArray<string>} uses
 * @returns {string[]}
 */
export const askedUses = (uses) => uses.filter((id) => permissionOf(id)?.kind === "asked");

/**
 * @typedef {{
 *   kind: "app",
 *   id: string,
 *   name: string,
 *   appKind: string,
 *   system?: boolean,
 *   uses: string[],
 *   granted: string[],
 *   refused: string[],
 * }} AppSubject
 */

/**
 * @typedef {{
 *   kind: "site",
 *   origin: string,
 *   granted: string[],
 *   refused: string[],
 * }} SiteSubject
 */

/**
 * @typedef {{
 *   kind: "system",
 *   id: string,
 *   name: string,
 *   uses: string[],
 *   granted: string[],
 *   refused: string[],
 * }} SystemSubject
 */

/** @typedef {AppSubject | SiteSubject | SystemSubject} Subject */

/**
 * @typedef {{
 *   once?: string[],
 *   front?: boolean,
 *   origin?: string,
 *   appOrigin?: string,
 *   locationOn?: boolean,
 * }} Context
 */

/** @typedef {{ verdict: "allow" | "refuse" | "ask", reason: string }} Decision */

/** The journal's reason when the system's Location switch is off. */
export const LOCATION_OFF_REASON = "the Location switch is off";

/**
 * The subject's name for a sentence: an app's name, or a site's origin.
 * @param {Subject} subject
 * @returns {string}
 */
const subjectName = (subject) => (subject.kind === "site" ? subject.origin : subject.name);

/**
 * Whether the subject is a component that may use no permission at all.
 * @param {Subject} subject
 * @returns {boolean}
 */
const isComponent = (subject) =>
  subject.kind === "app" && (subject.appKind === "lockscreen" || subject.appKind === "home" || subject.appKind === "keyboard");

/**
 * Decide one request, in the order of `docs/permissions.md`: an always-allowed permission first,
 * then the table, the system's Location switch for a location ask, the component rule, a
 * privileged capability, the frame's origin, the record's `uses`, the site rule, what is kept,
 * whether it is in front, and finally asking. A test may pass another privileged set to prove a
 * privileged capability's refusal. Pure.
 * @param {Subject} subject
 * @param {string} permission
 * @param {Context} [context]
 * @param {ReadonlySet<string>} [privileged]
 * @returns {Decision}
 */
export const decide = (subject, permission, context = {}, privileged = PRIVILEGED) => {
  const name = subjectName(subject);
  if (ALWAYS_ALLOWED.includes(permission)) return { verdict: "allow", reason: "" };
  const entry = permissionOf(permission);
  if (entry === null) return { verdict: "refuse", reason: "carlOS does not offer " + permission };
  if (permission === "location" && context.locationOn === false)
    return { verdict: "refuse", reason: LOCATION_OFF_REASON };
  if (isComponent(subject)) return { verdict: "refuse", reason: name + " may use no permission" };
  if (subject.kind === "app" && privileged.has(permission) && subject.system !== true)
    return { verdict: "refuse", reason: name + " may not use " + permission + ": only a system app may" };
  if (
    subject.kind === "app" &&
    typeof context.origin === "string" &&
    context.origin.length > 0 &&
    typeof context.appOrigin === "string" &&
    context.appOrigin.length > 0 &&
    context.origin !== context.appOrigin
  )
    return { verdict: "refuse", reason: "the request comes from " + context.origin + ", not " + name + "'s own origin" };
  if ((subject.kind === "app" || subject.kind === "system") && !subject.uses.includes(permission))
    return { verdict: "refuse", reason: name + " does not declare " + permission + " in its record" };
  if (subject.kind === "site" && entry.kind === "install")
    return { verdict: "refuse", reason: permission + " is only for installed apps" };
  if (subject.refused.includes(permission)) return { verdict: "refuse", reason: "the person refused " + permission + " for " + name };
  if (subject.granted.includes(permission) || (context.once?.includes(permission) ?? false)) return { verdict: "allow", reason: "" };
  if (entry.kind === "install") return { verdict: "refuse", reason: permission + " is turned off for " + name };
  if (context.front === false) return { verdict: "refuse", reason: name + " is not in front" };
  return { verdict: "ask", reason: "" };
};

/**
 * A narrowed grant: the kinds of the fitness record it covers, and from when history is read.
 * @typedef {{ kinds: string[], since?: number }} GrantScope
 */

/**
 * @typedef {{ granted: string[], refused: string[], scopes?: Record<string, GrantScope> }} Kept
 */

/**
 * What is kept after an answer: allow moves the permission to `granted`, refuse moves it to
 * `refused`, ask forgets it. Both lists stay sorted and without duplicates. A grant's narrowed
 * scope stays while it is granted and is forgotten when it is refused or asked again; a kept record
 * written before scopes existed stays valid.
 * @param {Kept} kept
 * @param {string} permission
 * @param {"allow" | "refuse" | "ask"} answer
 * @returns {Kept}
 */
export const keptAfter = (kept, permission, answer) => {
  const granted = new Set(kept.granted);
  const refused = new Set(kept.refused);
  granted.delete(permission);
  refused.delete(permission);
  if (answer === "allow") granted.add(permission);
  if (answer === "refuse") refused.add(permission);
  const scopes = { ...(kept.scopes ?? {}) };
  if (answer !== "allow") delete scopes[permission];
  /** @type {Kept} */
  const next = { granted: [...granted].sort(), refused: [...refused].sort() };
  if (kept.scopes !== undefined || Object.keys(scopes).length > 0) next.scopes = scopes;
  return next;
};

/**
 * Record the kinds a fitness grant covers, keeping the grant; the access sheet calls this once it
 * asks for them. `since` is when the grant was given: history before it is not read unless the
 * scope says otherwise.
 * @param {Kept} kept
 * @param {string} permission
 * @param {ReadonlyArray<string>} kinds
 * @param {number} [since]
 * @returns {Kept}
 */
export const scopedAfter = (kept, permission, kinds, since) => {
  const granted = new Set(kept.granted);
  granted.add(permission);
  const scopes = { ...(kept.scopes ?? {}) };
  const allowed = kinds.filter((kind) => FITNESS_KINDS.includes(kind));
  scopes[permission] = since === undefined ? { kinds: allowed } : { kinds: allowed, since };
  return { granted: [...granted].sort(), refused: kept.refused.filter((id) => id !== permission).sort(), scopes };
};

/**
 * The narrowed scope of a fitness grant: the kinds it covers and the instant history is read from.
 * A kept record with no scope covers every kind from the beginning.
 * @param {Kept | undefined | null} kept
 * @param {string} permission
 * @returns {{ kinds: string[], since: number }}
 */
export const scopeOf = (kept, permission) => {
  const scope = kept?.scopes?.[permission];
  const kinds = Array.isArray(scope?.kinds) ? scope.kinds.filter((kind) => FITNESS_KINDS.includes(kind)) : [...FITNESS_KINDS];
  const since = typeof scope?.since === "number" && Number.isFinite(scope.since) ? scope.since : 0;
  return { kinds, since };
};

/**
 * One journal line: `permission <subject> <permission> <allowed|refused|asked>`, with the reason in
 * parentheses when there is one.
 * @param {string} subjectLabel
 * @param {string} permission
 * @param {"allow" | "refuse" | "ask"} verdict
 * @param {string} reason
 * @returns {string}
 */
export const journalLine = (subjectLabel, permission, verdict, reason) => {
  const word = verdict === "allow" ? "allowed" : verdict === "refuse" ? "refused" : "asked";
  const line = "permission " + subjectLabel + " " + permission + " " + word;
  return reason.length > 0 ? line + " (" + reason + ")" : line;
};
