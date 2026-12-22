/**
 * @file The pure parts of the page's frame permissions: the validation of what the page asks the
 * backend to set and what the page may relay back from a frame, in carlOS's permission names
 * (docs/permissions.md, "How a frame's web permission reaches the broker").
 */
import { defineService, method, type Service } from "../host/service.ts";
import type { Permission } from "../engine/engine.ts";
import type { ChromiumApp } from "./app.ts";

/** carlOS's permission ids a frame may ask the shell for. */
export type AccessPermission = "camera" | "microphone" | "location" | "clipboard-read";
/** The uses a frame reports as ended. */
export type AccessStop = "camera" | "microphone" | "location";

/** What a `carlos-access` event carries: an ask (`want`) or a use that ended (`stopped`). */
export type AccessDetail = { id: string; want: AccessPermission[] } | { id: string; stopped: AccessStop };

/** carlOS's frame permission names. */
const PERMISSIONS: readonly Permission[] = ["location", "clipboard-read", "notifications"];

const WANTED: string[] = ["camera", "microphone", "location", "clipboard-read"];
const STOPPED: string[] = ["camera", "microphone", "location"];

/** A permission of a frame's origin to set, by carlOS's name. */
export interface FramePermission {
  origin: string;
  name: Permission;
  setting: "granted" | "denied";
}

/**
 * What the page may set for a frame: `origin` is a bare http(s) origin (no path), `permission` is
 * one of carlOS's `location`, `clipboard-read`, `notifications`, and `setting` granted or denied.
 * Null for anything else.
 */
export const parseFramePermission = (origin: unknown, permission: unknown, setting: unknown): FramePermission | null => {
  if (typeof origin !== "string" || !/^https?:\/\/[^/\s]+$/.test(origin)) return null;
  if (typeof permission !== "string") return null;
  if (!(PERMISSIONS as readonly string[]).includes(permission)) return null;
  if (setting !== "granted" && setting !== "denied") return null;
  return { origin, name: permission as Permission, setting };
};

/** The JSON text a page-side relay may accept, or null: an ask or a stop report, nothing else. */
export const parseAccessDetail = (text: unknown): AccessDetail | null => {
  if (typeof text !== "string") return null;
  let value: unknown = null;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const id = record["id"];
  if (typeof id !== "string" || id.length < 1 || id.length > 64) return null;
  const want = record["want"];
  const stopped = record["stopped"];
  if (Array.isArray(want) && stopped === undefined) {
    const list: AccessPermission[] = [];
    for (const item of want) {
      if (typeof item !== "string" || !WANTED.includes(item) || list.includes(item as AccessPermission)) return null;
      list.push(item as AccessPermission);
    }
    if (list.length === 0) return null;
    return { id, want: list };
  }
  if (typeof stopped === "string" && want === undefined) {
    if (!STOPPED.includes(stopped)) return null;
    return { id, stopped: stopped as AccessStop };
  }
  return null;
};

/**
 * The page's `framePermission`: set a frame origin's web permission through the engine. The
 * decision is the page's; this only arranges the engine's answer (docs/permissions.md).
 */
export const accessService = (app: ChromiumApp): Service =>
  defineService({
    name: "access",
    methods: [
      method("framePermission", ["string", "string", "string"], (args) => app.framePermission(args.str(0), args.str(1), args.str(2))),
    ],
    events: [],
  });
