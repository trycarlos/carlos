/**
 * @file The camera and the photos an app reaches through the host API. The backend owns the camera
 * and Pictures; this controller keeps their calls together, so a test can stand a fake in, and
 * asks the photos' actions the same way the Photos app does.
 */
import { Controller } from "@lightstart/light/controller/class";
import { act } from "../lib/actions.js";
import { backend } from "../lib/backend/index.js";

/** @import { Cameras, Photo, PhotoThumb } from "../../../contract.ts" */

/**
 * The backend's camera and photo calls, over another implementation in a test.
 * @typedef {{
 *   cameras: () => Cameras | Promise<Cameras>,
 *   selectCamera: (id: string) => Cameras | Promise<Cameras>,
 *   cameraUrl: () => string | Promise<string>,
 *   takePhoto: () => Photo | Promise<Photo>,
 *   photoThumbs: (names: string[]) => PhotoThumb[] | Promise<PhotoThumb[]>,
 *   photoView: (name: string) => string | Promise<string>,
 * }} MediaBackend
 */

class HostMedia extends Controller {
  /** The backend's calls, over another implementation in a test. @type {MediaBackend} */
  api = {
    cameras: () => backend().call.cameras(),
    selectCamera: (id) => backend().call.selectCamera(id),
    cameraUrl: () => backend().call.cameraUrl(),
    takePhoto: () => backend().call.takePhoto(),
    photoThumbs: (names) => backend().call.photoThumbs(names),
    photoView: (name) => backend().call.photoView(name),
  };

  constructor() {
    super("host-media");
  }

  /** @returns {Cameras | Promise<Cameras>} */
  list() {
    return this.api.cameras();
  }

  /** @param {string} id @returns {Cameras | Promise<Cameras>} */
  select(id) {
    return this.api.selectCamera(id);
  }

  /** @returns {string | Promise<string>} */
  viewfinder() {
    return this.api.cameraUrl();
  }

  /** @returns {Photo | Promise<Photo>} */
  take() {
    return this.api.takePhoto();
  }

  /** @returns {Promise<null>} */
  async scan() {
    await act("photos.scan", null);
    return null;
  }

  /** @param {string[]} names @returns {Promise<Array<{ id: string, data: string }>>} */
  async thumbs(names) {
    const list = await this.api.photoThumbs(names);
    return list.map((entry) => ({ id: entry.name, data: entry.data }));
  }

  /** @param {string} name @returns {string | Promise<string>} */
  view(name) {
    return this.api.photoView(name);
  }

  /** @param {string} name @returns {Promise<null>} */
  async remove(name) {
    await act("photos.delete", { name });
    return null;
  }
}

export default new HostMedia();
