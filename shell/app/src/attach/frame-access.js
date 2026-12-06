/**
 * @file A controlled frame's access to the permission broker (`docs/permissions.md`, "How a
 * frame's web permission reaches the broker"): it reads the shim's asks and stop reports from the
 * frame's console, asks the broker in order, sets the backend's per-origin web permission for
 * location, the clipboard and notifications, answers the shim, arms the media event for a short
 * while, keeps the in-use signs, and reloads the frame when a permission it uses is taken back.
 */
import { effect } from "@lightstart/light/signals";
import apps from "../controllers/apps.js";
import browser from "../controllers/browser.js";
import permissions from "../controllers/permissions.js";
import preferences from "../controllers/preferences.js";
import { accessLine, answerCode, handlePermission } from "../lib/frame.js";

/** @import { FrameElement } from "../lib/frame.js" */

/** @typedef {{ app: string } | { site: string }} FrameSubject */
/** @typedef {{ granted: string[], refused: string[] }} Kept */
/** @typedef {{ [origin: string]: Kept }} SitePermissions */

/**
 * @typedef {{
 *   token: string,
 *   subject: FrameSubject | (() => FrameSubject | null),
 *   appOrigin?: string | (() => string),
 *   who: string | (() => string),
 *   front?: boolean | (() => boolean),
 *   log: (level: string, text: string) => void,
 *   onConsole?: (event: Event) => void,
 *   setPermission?: (origin: string, permission: string, setting: string) => unknown,
 *   locationInUse?: (on: boolean) => unknown,
 *   forgetOnce?: (origin: string) => void,
 *   clock?: () => number,
 * }} FrameAccessOptions
 */

/** How long a media request may follow an allowed ask. @type {number} */
const MEDIA_MS = 10000;

/** How long a once clipboard read stays granted. @type {number} */
const CLIPBOARD_MS = 5000;

/**
 * @param {Event} event
 * @returns {string}
 */
const messageOf = (event) => {
  const ev = /** @type {{ message?: unknown, consoleMessage?: { message?: unknown } }} */ (/** @type {unknown} */ (event));
  if (typeof ev.message === "string") return ev.message;
  return typeof ev.consoleMessage?.message === "string" ? ev.consoleMessage.message : "";
};

/**
 * @param {FrameSubject | null} subject
 * @param {string} [origin]
 * @returns {string}
 */
const keyOf = (subject, origin) => {
  if (subject === null) return "";
  if ("app" in subject) return "app:" + subject.app;
  return "site:" + (origin !== undefined && origin.length > 0 ? origin : subject.site);
};

/**
 * @param {FrameSubject} subject
 * @returns {Kept}
 */
const keptOf = (subject) => {
  if ("app" in subject) {
    const record = apps.byId(subject.app);
    return { granted: [...(record?.granted ?? [])], refused: [...(record?.refused ?? [])] };
  }
  const all = /** @type {SitePermissions} */ (preferences.saved.value?.sitePermissions ?? {});
  return { granted: [...(all[subject.site]?.granted ?? [])], refused: [...(all[subject.site]?.refused ?? [])] };
};

/**
 * Wire one controlled frame to the broker. Returns its teardown.
 * @param {FrameElement} frame
 * @param {FrameAccessOptions} options
 * @returns {() => void}
 */
export const attachFrameAccess = (frame, options) => {
  const now = options.clock ?? Date.now;
  const log = options.log;
  const resolve = () => (typeof options.subject === "function" ? options.subject() : options.subject);
  const topOrigin = () => (typeof options.appOrigin === "function" ? options.appOrigin() : options.appOrigin ?? "");
  const who = () => (typeof options.who === "function" ? options.who() : options.who);
  const front = () => (typeof options.front === "function" ? options.front() : options.front);
  /** @type {Set<string>} */
  const started = new Set();
  /** @type {Set<string>} */
  const once = new Set();
  /** The per-origin settings this frame turned on, by permission: turned off again when taken back. @type {Map<string, string>} */
  const grants = new Map();
  /** @type {string} */
  let lastOrigin = "";
  /** @type {number} */
  let mediaUntil = 0;
  /** @type {string} */
  let revoked = "";
  let disposed = false;

  /**
   * @param {string} origin
   * @param {string} permission
   * @param {"granted" | "denied"} setting
   * @returns {Promise<void>}
   */
  const setPermission = async (origin, permission, setting) => {
    if (origin.length === 0) return;
    try {
      await (options.setPermission ?? ((one, name, value) => browser.framePermission(one, name, value)))(origin, permission, setting);
    } catch (error) {
      log("warn", "could not set " + permission + ": " + String(error));
    }
  };

  /**
   * Tell the backend a location use started or ended, so the GPS runs only while one does.
   * @param {boolean} on
   */
  const locationInUse = (on) => {
    try {
      Promise.resolve((options.locationInUse ?? ((value) => browser.locationInUse(value)))(on)).catch((error) => log("warn", "could not tell the backend about location: " + String(error)));
    } catch (error) {
      log("warn", "could not tell the backend about location: " + String(error));
    }
  };

  /**
   * @param {string} id
   * @param {boolean} allowed
   */
  const answer = (id, allowed) => {
    if (typeof frame.executeScript !== "function") return;
    try {
      Promise.resolve(frame.executeScript({ code: answerCode(id, allowed), allFrames: true })).catch((error) => log("warn", "could not answer the frame: " + String(error)));
    } catch (error) {
      log("warn", "could not answer the frame: " + String(error));
    }
  };

  /**
   * @param {string} origin
   * @param {string} permission
   */
  const denyOnce = (origin, permission) => {
    if (!once.delete(permission)) return;
    grants.delete(permission);
    void setPermission(origin, permission, "denied");
  };

  /** Stops what the frame was using and resets the once grants its origin held. */
  const closeUses = () => {
    const subject = resolve();
    const origin = lastOrigin;
    const key = keyOf(subject, origin);
    const wasLocation = started.has("location");
    for (const permission of [...started]) permissions.stopped(key, permission);
    started.clear();
    if (wasLocation) locationInUse(false);
    denyOnce(origin, "location");
    if (typeof options.forgetOnce === "function" && origin.length > 0 && (subject === null || "site" in subject)) options.forgetOnce(origin);
    lastOrigin = "";
  };

  /**
   * @param {{ origin: string, ask: { id: string, want: string[] } }} line
   */
  const asked = async (line) => {
    const subject = resolve();
    if (subject === null || line.origin.length === 0) {
      answer(line.ask.id, false);
      return;
    }
    lastOrigin = line.origin;
    const top = topOrigin();
    const mismatch = top.length > 0 && line.origin !== top;
    let allowed = true;
    if (mismatch) {
      allowed = false;
      log("warn", "refused " + line.ask.want.join(", ") + " from " + line.origin + ", not the tab's own origin");
    } else {
      for (const permission of line.ask.want) {
        const granted = await permissions.request({ ...subject, permission, origin: line.origin, ...(top.length > 0 ? { appOrigin: top } : {}), ...(front() !== undefined ? { front: front() } : {}) });
        if (!granted) {
          allowed = false;
          break;
        }
      }
    }
    const special = line.ask.want.filter((permission) => permission === "location" || permission === "clipboard-read");
    await Promise.all(special.map((permission) => setPermission(line.origin, permission, allowed ? "granted" : "denied")));
    answer(line.ask.id, allowed);
    if (!allowed || disposed) return;
    if (line.ask.want.includes("camera") || line.ask.want.includes("microphone")) mediaUntil = now() + MEDIA_MS;
    const key = keyOf(subject, line.origin);
    for (const permission of line.ask.want) {
      if (permission === "location" || permission === "clipboard-read") {
        if (!keptOf(subject).granted.includes(permission)) {
          once.add(permission);
          if (permission === "clipboard-read") setTimeout(() => denyOnce(line.origin, "clipboard-read"), CLIPBOARD_MS);
        }
        grants.set(permission, line.origin);
      }
      if (permission === "camera" || permission === "microphone" || permission === "location") {
        if (permission === "location" && !started.has("location")) locationInUse(true);
        started.add(permission);
        permissions.started(key, who(), permission);
      }
    }
  };

  /**
   * @param {{ origin: string, stopped: { id: string, permission: string } }} line
   */
  const stopped = (line) => {
    const subject = resolve();
    const permission = line.stopped.permission;
    const was = started.delete(permission);
    permissions.stopped(keyOf(subject, line.origin), permission);
    if (permission === "location" && was) locationInUse(false);
    if (permission === "location") denyOnce(line.origin, "location");
  };

  /** @param {Event} event */
  const onConsole = (event) => {
    const message = messageOf(event);
    if (message.length > 0) {
      const line = accessLine(options.token, message);
      if (line !== null) {
        if ("ask" in line) void asked(line);
        else stopped(line);
        return;
      }
    }
    options.onConsole?.(event);
  };

  /** @param {Event} event */
  const onPermission = (event) => handlePermission(event, log, () => now() < mediaUntil);

  /** @param {Event} event */
  const onCommit = (event) => {
    const detail = /** @type {{ isTopLevel?: unknown }} */ (/** @type {unknown} */ (event));
    if (detail.isTopLevel !== true) return;
    closeUses();
  };

  const follow = effect(() => {
    const subject = resolve();
    // A per-origin setting this frame turned on stays on only while it is allowed: taken back in
    // Settings, Chromium is told at once, in use or not, so a site going around the shim is
    // refused. Read every time, so a change of what is kept always runs this again.
    const current = subject === null ? null : keptOf(subject);
    if (current !== null)
      for (const [permission, origin] of [...grants])
        if (!current.granted.includes(permission) && !once.has(permission)) {
          grants.delete(permission);
          void setPermission(origin, permission, "denied");
        }
    const key = keyOf(subject);
    const taken = key.length > 0 ? permissions.taken(key) : [];
    if (subject === null || taken.length === 0) {
      revoked = "";
      return;
    }
    const kept = keptOf(subject);
    const blocked = taken.filter((permission) => kept.refused.includes(permission) || (!kept.granted.includes(permission) && !once.has(permission))).sort();
    const signature = blocked.join(",");
    if (signature.length === 0) {
      revoked = "";
      return;
    }
    if (signature === revoked) return;
    revoked = signature;
    if (typeof frame.reload === "function")
      try {
        frame.reload();
      } catch (error) {
        log("warn", "could not reload the frame: " + String(error));
      }
  });

  frame.addEventListener("consolemessage", onConsole);
  frame.addEventListener("permissionrequest", onPermission);
  frame.addEventListener("loadcommit", onCommit);

  return () => {
    if (disposed) return;
    disposed = true;
    follow.dispose();
    frame.removeEventListener("consolemessage", onConsole);
    frame.removeEventListener("permissionrequest", onPermission);
    frame.removeEventListener("loadcommit", onCommit);
    closeUses();
  };
};
