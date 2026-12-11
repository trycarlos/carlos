/**
 * @file The events the page and the backend relay on their channel, by name: what the backend sends
 * (contract.ts `Events`) and what the page sends (`PageEvents`). Both are declared at once, so an
 * event sent before anyone listens still reaches the page's emitter.
 */

/** @import { Events, PageEvents } from "../../../../contract.ts" */

/** @type {Array<keyof Events>} */
export const BACKEND_EVENTS = [
  "tick",
  "open",
  "download",
  "siteNotification",
  "screen",
  "powerHold",
  "volumeKey",
  "screenshot",
  "screenshotPrepare",
  "screenFading",
  "shortcut",
  "terminal",
  "ai",
  "memory",
  "installed",
  "reminder",
  "call",
  "callProvider",
  "messageProvider",
  "suggested",
  "runs",
  "workshop",
];

/** @type {Array<keyof PageEvents>} */
export const PAGE_EVENTS = ["shown"];

/** The page's request for its clock, which the demo's worker reckons the demo's times by. */
export const PAGE_NOW = "page.now";
