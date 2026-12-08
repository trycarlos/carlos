/**
 * @file The Camera app's pure parts, kept outside the view and the controller so they can be tested
 * under node: the name of the lens in use, which lens switching goes to, the route that opens a
 * photo in Photos with the fallback the shell's own Photos still needs, and the thumbnail's state.
 */

/** @typedef {{ current: string, cameras: { id: string, label: string }[] }} Cameras */
/** @typedef {{ path: string, preview: string }} Photo */
/** @typedef {{ preview: string, path: string }} Thumbnail */
/** @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown> }} Requester */

/**
 * Whether a value is the cameras list the backend answers.
 * @param {unknown} value
 * @returns {value is Cameras}
 */
export const isCameras = (value) => {
  if (typeof value !== "object" || value === null) return false;
  const record = /** @type {{ current?: unknown, cameras?: unknown }} */ (value);
  if (typeof record.current !== "string" || !Array.isArray(record.cameras)) return false;
  return record.cameras.every((camera) => typeof camera === "object" && camera !== null && typeof camera.id === "string" && typeof camera.label === "string");
};

/**
 * Whether a value is the photo the backend answers.
 * @param {unknown} value
 * @returns {value is Photo}
 */
export const isPhoto = (value) => {
  if (typeof value !== "object" || value === null) return false;
  const record = /** @type {{ path?: unknown, preview?: unknown }} */ (value);
  return typeof record.path === "string" && typeof record.preview === "string";
};

/**
 * The label of the camera in use; `fallback` (the app's own word for "Camera") when the backend
 * names none.
 * @param {Cameras} cameras
 * @param {string} fallback
 * @returns {string}
 */
export const cameraLabel = (cameras, fallback) => cameras.cameras.find((camera) => camera.id === cameras.current)?.label ?? fallback;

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
 * A photo's file name, from the path relative to the home (`Pictures/IMG_....jpg`).
 * @param {string} path
 * @returns {string}
 */
export const photoName = (path) => path.slice(path.lastIndexOf("/") + 1);

/**
 * Where Photos opens one photo: its route, with the file name encoded.
 * @param {string} path
 * @returns {string}
 */
export const photoRoute = (path) => "/photo/" + encodeURIComponent(photoName(path));

/**
 * Open Photos at the photo just taken. Photos answers an error saying it "takes no route" while it
 * is still the shell's own app; then the app asks for Photos alone, which every Photos understands.
 * @param {Requester} carlos
 * @param {string} path
 * @returns {Promise<void>}
 */
export const openPhoto = async (carlos, path) => {
  try {
    await carlos.request("apps.open", ["photos", photoRoute(path)]);
  } catch {
    await carlos.request("apps.open", ["photos"]);
  }
};

/**
 * The thumbnail after taking `photo`: its preview when it has one (the last frame), otherwise the
 * one already shown; and the path the next tap on the thumbnail opens.
 * @param {Thumbnail} previous
 * @param {Photo} photo
 * @returns {Thumbnail}
 */
export const thumbnailAfter = (previous, photo) => ({
  preview: photo.preview.length > 0 ? photo.preview : previous.preview,
  path: photo.path.length > 0 ? photo.path : previous.path,
});
