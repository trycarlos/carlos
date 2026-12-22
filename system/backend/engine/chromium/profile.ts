/**
 * @file The Chromium profile the shell lives in: the preferences carlOS sets before each launch
 * and the isolated-app origins its Preferences record.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** The shell IWA origins a profile's Preferences record, each once, in the order they appear. */
export const installedOrigins = (userDataDir: string): string[] => {
  let text = "";
  try {
    text = readFileSync(join(userDataDir, "Default", "Preferences"), "utf8");
  } catch {
    return [];
  }
  const found: string[] = [];
  for (const match of text.matchAll(/isolated-app:\/\/([a-z2-7]+)/g)) {
    const origin = "isolated-app://" + match[1] + "/";
    if (!found.includes(origin)) found.push(origin);
  }
  return found;
};

/**
 * Forget a failed install's origin in a profile's Preferences, so the next launch does not reuse
 * an app that was never finished and installs a clean one instead.
 * @param userDataDir
 * @param origin
 */
export const forgetOrigin = (userDataDir: string, origin: string): void => {
  const file = join(userDataDir, "Default", "Preferences");
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8")) as unknown;
  } catch {
    return;
  }
  const scrub = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(scrub);
    if (value === null || typeof value !== "object") return value;
    const kept: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (key.startsWith(origin)) continue;
      kept[key] = scrub(item);
    }
    return kept;
  };
  try {
    writeFileSync(file, JSON.stringify(scrub(parsed)));
  } catch (error) {
    process.stderr.write("carlos-shell: could not forget a failed shell install: " + String(error) + "\n");
  }
};

/**
 * The profile preferences carlOS sets before each launch: no Chromium title bar, and the last
 * session restored. Chromium draws its own title bar ("carlOS - os shell") on an app window that
 * is not fullscreen; with "use the system title bar and borders" on, it asks the compositor to
 * decorate instead, and the phone's sway draws none, so no bar shows whether or not fullscreen
 * holds. session.restore_on_startup = 1 is "continue where you left off": Chromium keeps session
 * cookies (no expiry) across a restart when that is set. The shell's launch passes
 * --no-startup-window, so StartupBrowserCreator opens no restored window or tab over it; the
 * preference stays in carlOS's profile, unlike a managed policy that would apply to every
 * Chromium launch on the machine. Set before each launch, as Chromium reads Preferences at start.
 */
export const useSystemFrame = (userDataDir: string): void => {
  const dir = join(userDataDir, "Default");
  const file = join(dir, "Preferences");
  let prefs: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) prefs = parsed as Record<string, unknown>;
  } catch {
    // No profile yet, or one Chromium will rewrite: start from nothing but these preferences.
  }
  const browser = prefs["browser"] !== null && typeof prefs["browser"] === "object" && !Array.isArray(prefs["browser"]) ? (prefs["browser"] as Record<string, unknown>) : {};
  const session = prefs["session"] !== null && typeof prefs["session"] === "object" && !Array.isArray(prefs["session"]) ? (prefs["session"] as Record<string, unknown>) : {};
  const frameChanged = browser["custom_chrome_frame"] !== false;
  const sessionChanged = session["restore_on_startup"] !== 1;
  if (!frameChanged && !sessionChanged) return;
  if (frameChanged) browser["custom_chrome_frame"] = false;
  if (sessionChanged) session["restore_on_startup"] = 1;
  prefs["browser"] = browser;
  prefs["session"] = session;
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, JSON.stringify(prefs));
  } catch (error) {
    process.stderr.write("carlos-shell: could not set the shell's preferences: " + String(error) + "\n");
  }
};
