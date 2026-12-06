/**
 * @file The Camera app's pure parts: the name of the lens in use, which lens switching goes to,
 * and the result of a script in the viewfinder page unwrapped from its script bridge wrapper.
 */

/** @import { Cameras } from "../../../contract.ts" */

import { t } from "@lightstart/i18n";

/**
 * The label of the camera in use, or "Camera" when the backend names none.
 * @param {Cameras} cameras
 * @returns {string}
 */
export const cameraLabel = (cameras) => {
  const label = cameras.cameras.find((camera) => camera.id === cameras.current)?.label;
  if (label !== undefined) return label;
  const key = "camera.label";
  const text = t(key);
  return text === key ? "Camera" : text;
};

/**
 * The camera after the one in use, wrapping to the first; null when there is only one (or none).
 * @param {Cameras} cameras
 * @returns {{ id: string, label: string } | null}
 */
export const nextCamera = (cameras) => {
  if (cameras.cameras.length < 2) return null;
  const at = cameras.cameras.findIndex((camera) => camera.id === cameras.current);
  return cameras.cameras[(at + 1) % cameras.cameras.length] ?? null;
};

/**
 * A controlled frame's script result as the value itself: it may answer the value, an array with
 * it first, or either nested under `result`.
 * @param {unknown} value
 * @returns {unknown}
 */
export const unwrapScriptResult = (value) => {
  let current = Array.isArray(value) ? value[0] : value;
  while (typeof current === "object" && current !== null && !Array.isArray(current) && "result" in current) {
    const record = /** @type {{ result: unknown }} */ (current);
    current = Array.isArray(record.result) ? record.result[0] : record.result;
  }
  return current;
};
