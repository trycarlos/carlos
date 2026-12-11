/**
 * @file The pairing scan's frame: a JPEG base64 from the backend's viewfinder into one image, its
 * longer side at most 800 px, and the pixels `decodeQr` reads. The page owns this (the controller
 * and `lib/` reach no document); `lib/carlos-scan.js` calls it as the default decoder.
 */
import { decodeQr } from "@lightstart/qr";

/** @import { QrImage } from "@lightstart/qr" */

const MAX_SIDE = 800;

/** @param {string} jpeg @returns {Blob} */
const blobOf = (jpeg) => {
  const binary = atob(jpeg);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: "image/jpeg" });
};

/**
 * A 2D context that keeps its pixels readable: an OffscreenCanvas where the page has one, else a
 * canvas element.
 * @param {number} width
 * @param {number} height
 * @returns {CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D}
 */
const contextOf = (width, height) => {
  if (typeof OffscreenCanvas !== "undefined") {
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) throw new Error("The frame could not be read.");
    return context;
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) throw new Error("The frame could not be read.");
  return context;
};

/**
 * The default decoder: the QR text in a JPEG frame, or null.
 * @param {string} jpeg
 * @returns {Promise<string | null>}
 */
export const decodeJpeg = async (jpeg) => {
  const bitmap = await createImageBitmap(blobOf(jpeg));
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const context = contextOf(width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    return decodeQr(/** @type {QrImage} */ (context.getImageData(0, 0, width, height)));
  } finally {
    bitmap.close();
  }
};
