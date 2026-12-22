/**
 * @file The events the page and the backend relay on their channel, by name: what the backend sends
 * (contract.ts `Events`) and what the page sends (`PageEvents`). Both are declared at once, so an
 * event sent before anyone listens still reaches the page's emitter.
 */

/** @import { Events, PageEvents } from "../../../../backend/contract.ts" */

/** @type {Array<keyof Events>} */
export const BACKEND_EVENTS = [
  "tick",
  "open",
  "download",
  "siteNotification",
  "appPage",
  "webmcp",
  "screen",
  "approval",
  "sleepNotice",
  "powerHold",
  "volumeKey",
  "screenshot",
  "screenshotPrepare",
  "capture",
  "transcode",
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
  "workoutSample",
  "workoutControl",
  "workout",
  "workoutAnnounce",
  "activity",
  "libraryChanged",
  "transcribe",
  "speechModel",
  "heartDevices",
  "heartRate",
  "bluetoothAppValue",
  "bluetoothAppDisconnected",
  "bluetoothAppFound",
  "bluetoothState",
  "bluetoothAsk",
  "suggested",
  "runs",
  "workshop",
  "nativePlayer",
];

/** @type {Array<keyof PageEvents>} */
export const PAGE_EVENTS = ["shown"];

/** The page's request for its clock, which the demo's worker reckons the demo's times by. */
export const PAGE_NOW = "page.now";
