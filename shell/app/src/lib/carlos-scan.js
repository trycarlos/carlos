/**
 * @file The scan loop behind Settings › AI › Pair a computer: start the backend's viewfinder, ask
 * it for each next frame, hand the frame to the sheet for a preview, read the QR code in it, and
 * stop at the first carlOS pairing link. This is pure logic: a test passes its own `call` and
 * `decode`, so no camera or page is needed to drive it; the default decoder, which turns the JPEG
 * into pixels, is the page's (`attach/carlos-scan-frame.js`).
 */
import { parsePairLink } from "@carlos/pair";
import { decodeJpeg } from "../attach/carlos-scan-frame.js";

/** @typedef {{ seq: number, jpeg: string }} ScanFrameLike */

/**
 * The backend's three scan calls, as much of them as this needs.
 * @typedef {{
 *   scanStart: () => unknown,
 *   scanFrame: (after: number) => ScanFrameLike | null | undefined | Promise<ScanFrameLike | null | undefined>,
 *   scanStop: () => unknown,
 * }} ScanCall
 */

/** Turns a frame's JPEG, base64, into the text of the QR code in it, or null. @typedef {(jpeg: string) => string | null | Promise<string | null>} Decode */

/**
 * @typedef {{
 *   call: ScanCall,
 *   decode?: Decode,
 *   onFrame?: (url: string, seq: number) => void,
 *   onLink?: (link: string) => void,
 *   signal?: AbortSignal,
 * }} StartScanOptions
 */

/**
 * The loop: `scanStart`, then `scanFrame(lastSeq)` over and over, each frame shown through
 * `onFrame` and read by `decode`; the first text that is a carlOS pairing link goes to `onLink`
 * once and the loop stops. `scanStop` runs on every way out: the link found, `signal` aborted, or
 * an error, which the returned promise then rejects with.
 * @param {StartScanOptions} options
 * @returns {Promise<void>}
 */
export const startScan = async ({ call, decode = decodeJpeg, onFrame, onLink, signal }) => {
  let stopped = false;

  /** @returns {void} */
  const stop = () => {
    if (stopped) return;
    stopped = true;
    void call.scanStop();
  };

  if (signal?.aborted) {
    stop();
    return;
  }

  try {
    await call.scanStart();
    let lastSeq = 0;
    while (!stopped) {
      if (signal?.aborted) {
        stop();
        return;
      }
      const frame = await call.scanFrame(lastSeq);
      if (signal?.aborted) {
        stop();
        return;
      }
      if (frame === null || frame === undefined) continue;
      lastSeq = frame.seq;
      onFrame?.("data:image/jpeg;base64," + frame.jpeg, frame.seq);
      if (signal?.aborted) {
        stop();
        return;
      }
      const text = await decode(frame.jpeg);
      if (signal?.aborted) {
        stop();
        return;
      }
      if (text === null) continue;
      if (parsePairLink(text) === null) continue;
      onLink?.(text);
      stop();
      return;
    }
  } catch (error) {
    stop();
    throw error;
  } finally {
    stop();
  }
};
