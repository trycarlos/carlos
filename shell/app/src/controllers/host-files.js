/**
 * @file The person's files an app reaches through the host API. The backend owns the home; this
 * controller keeps its calls together, so a test can stand a fake in, and refuses nothing itself:
 * the path checks are in `lib/host-api.js`, and the backend does the real containment.
 */
import { Controller } from "@lightstart/light/controller/class";
import { backend } from "../lib/backend/index.js";

/** @import { Listing, Place, Storage } from "../../../contract.ts" */

/**
 * The backend's file calls, over another implementation in a test.
 * @typedef {{
 *   places: () => Place[] | Promise<Place[]>,
 *   listDir: (path: string) => Listing | Promise<Listing>,
 *   makeDir: (path: string) => Listing | Promise<Listing>,
 *   rename: (path: string, name: string) => Listing | Promise<Listing>,
 *   remove: (path: string) => Listing | Promise<Listing>,
 *   move: (paths: string[], folder: string) => Listing | Promise<Listing>,
 *   copy: (paths: string[], folder: string) => Listing | Promise<Listing>,
 *   storage: () => Storage | Promise<Storage>,
 * }} FilesBackend
 */

class HostFiles extends Controller {
  /** The backend's calls, over another implementation in a test. @type {FilesBackend} */
  api = {
    places: () => backend().call.places(),
    listDir: (path) => backend().call.listDir(path),
    makeDir: (path) => backend().call.makeDir(path),
    rename: (path, name) => backend().call.rename(path, name),
    remove: (path) => backend().call.remove(path),
    move: (paths, folder) => backend().call.move(paths, folder),
    copy: (paths, folder) => backend().call.copy(paths, folder),
    storage: () => backend().call.storage(),
  };

  constructor() {
    super("host-files");
  }

  /** @returns {Place[] | Promise<Place[]>} */
  places() {
    return this.api.places();
  }

  /** @param {string} path @returns {Listing | Promise<Listing>} */
  list(path) {
    return this.api.listDir(path);
  }

  /** @param {string} path @returns {Listing | Promise<Listing>} */
  createFolder(path) {
    return this.api.makeDir(path);
  }

  /** @param {string} path @param {string} name @returns {Listing | Promise<Listing>} */
  rename(path, name) {
    return this.api.rename(path, name);
  }

  /** @param {string} path @returns {Listing | Promise<Listing>} */
  remove(path) {
    return this.api.remove(path);
  }

  /** @param {string[]} paths @param {string} folder @returns {Listing | Promise<Listing>} */
  move(paths, folder) {
    return this.api.move(paths, folder);
  }

  /** @param {string[]} paths @param {string} folder @returns {Listing | Promise<Listing>} */
  copy(paths, folder) {
    return this.api.copy(paths, folder);
  }

  /** @returns {Storage | Promise<Storage>} */
  storage() {
    return this.api.storage();
  }
}

export default new HostFiles();
