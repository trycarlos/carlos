/**
 * @file The parts of the site notifications the backend keeps away from Chromium's DevTools
 * protocol: the binding the page's notification layer calls, and the validation of what comes
 * back. Pure, so it is tested under node.
 */
import { parseJson } from "../host/check.ts";

/** The binding the shim calls with a notification's title, body and tag. */
export const NOTIFY_BINDING = "__carlosNotify";

/** What a site's page asked to notify, after clipping; never logged. */
export interface SiteNotification {
  title: string;
  body: string;
  tag: string;
}

const clip = (value: string, limit: number): string => (value.length > limit ? value.slice(0, limit) : value);

/** Drop anything that is not a notification: an object whose known fields are strings. */
export const parseSiteNotification = (value: unknown): SiteNotification | null => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const title = typeof record["title"] === "string" ? clip(record["title"], 120) : "";
  const body = typeof record["body"] === "string" ? clip(record["body"], 300) : "";
  const tag = typeof record["tag"] === "string" ? clip(record["tag"], 100) : "";
  if (title.length === 0 && body.length === 0) return null;
  return { title, body, tag };
};

/** The binding's payload is a JSON string; anything else, or malformed JSON, is dropped. */
export const parseSiteNotificationJson = (payload: unknown): SiteNotification | null => {
  if (typeof payload !== "string") return null;
  return parseSiteNotification(parseJson(payload));
};

/** The origin of a frame's URL, or "" when it has none. */
export const originOf = (url: string): string => {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
};

/** Whether a frame's host is one whose notifications the shell catches. */
export const isNotifyHost = (host: string, hosts: string[]): boolean => hosts.includes(host.toLowerCase());

/**
 * Turn a binding call into the page's event, taking the origin from the frame's own URL: the
 * payload is the site's word, the URL is Chromium's. Null when the frame is not a pinned host or
 * the payload is not a notification.
 */
export const siteNotification = (hosts: string[], frameUrl: string, payload: unknown, at: number): { origin: string; title: string; body: string; tag: string; at: number } | null => {
  const origin = originOf(frameUrl);
  if (origin.length === 0) return null;
  let host = "";
  try {
    host = new URL(frameUrl).hostname;
  } catch {
    return null;
  }
  if (!isNotifyHost(host, hosts)) return null;
  const note = parseSiteNotificationJson(payload);
  if (note === null) return null;
  return { origin, title: note.title, body: note.body, tag: note.tag, at };
};
