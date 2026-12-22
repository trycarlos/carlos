/**
 * @file The shell IWA's origin: its canonical form, the copy recorded under the state folder, and
 * which origin to reuse at startup.
 */
import { join } from "node:path";
import { readJson, writeJson } from "../../host/json-file.ts";

/** `isolated-app://<base32>` as the canonical `isolated-app://<base32>/` origin, or "" for anything else. */
export const canonicalShellOrigin = (value: string): string => {
  const trimmed = value.trim();
  if (!/^isolated-app:\/\/[a-z2-7]+\/?$/.test(trimmed)) return "";
  return trimmed.endsWith("/") ? trimmed : trimmed + "/";
};

/** The shell origin recorded under the state folder, or "" when there is none or it is not an IWA origin. */
export const readShellOrigin = (stateDir: string): string => {
  const stored = readJson(join(stateDir, "shell-origin"));
  if (stored === null || typeof stored !== "object" || Array.isArray(stored)) return "";
  const value = (stored as Record<string, unknown>)["origin"];
  return typeof value === "string" ? canonicalShellOrigin(value) : "";
};

/** Record the shell origin under the state folder, atomically, once its page has connected. */
export const writeShellOrigin = (stateDir: string, origin: string): void => {
  const canonical = canonicalShellOrigin(origin);
  if (canonical.length === 0) return;
  try {
    writeJson(join(stateDir, "shell-origin"), { origin: canonical });
  } catch (error) {
    process.stderr.write("carlos-shell: could not record the shell's origin: " + String(error) + "\n");
  }
};

/**
 * Which shell origin to reuse at startup. The recorded origin wins whenever the profile still
 * holds it; without a usable record the first origin the profile holds is reused (and recorded
 * once it starts). An empty answer means install a fresh copy.
 * @param recorded the origin in carlOS's state folder
 * @param origins the isolated-app origins in the profile's Preferences
 */
export const chooseShellOrigin = (recorded: string, origins: string[]): string => {
  const candidates: string[] = [];
  for (const origin of origins) {
    const canonical = canonicalShellOrigin(origin);
    if (canonical.length > 0 && !candidates.includes(canonical)) candidates.push(canonical);
  }
  const known = canonicalShellOrigin(recorded);
  if (known.length > 0 && candidates.includes(known)) return known;
  return candidates[0] ?? "";
};
