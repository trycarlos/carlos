/**
 * @file The person's files an app reaches through the host API. The backend owns the home; this
 * controller keeps its calls together, so a test can stand a fake in, and refuses nothing itself:
 * the path checks are in `lib/host-api.js`, and the backend does the real containment.
 */
import { Controller } from "@lightstart/light/controller/class";
import { backend } from "../lib/backend/index.js";

/** @import { GameRead, Listing, Place, Storage } from "../../../contract.ts" */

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
 *   saveGame: (id: string, data: string) => boolean | Promise<boolean>,
 *   loadGame: (id: string) => GameRead | null | Promise<GameRead | null>,
 *   saveProgress: (id: string, data: string) => boolean | Promise<boolean>,
 *   loadProgress: (id: string) => GameRead | null | Promise<GameRead | null>,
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
    saveGame: (id, data) => backend().call.saveGame(id, data),
    loadGame: (id) => backend().call.loadGame(id),
    saveProgress: (id, data) => backend().call.saveProgress(id, data),
    loadProgress: (id) => backend().call.loadProgress(id),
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

  /** @param {string} id @param {string} data @returns {boolean | Promise<boolean>} */
  saveGame(id, data) {
    return this.api.saveGame(id, data);
  }

  /** @param {string} id @returns {GameRead | null | Promise<GameRead | null>} */
  loadGame(id) {
    return this.api.loadGame(id);
  }

  /** @param {string} id @param {string} data @returns {boolean | Promise<boolean>} */
  saveProgress(id, data) {
    return this.api.saveProgress(id, data);
  }

  /** @param {string} id @returns {GameRead | null | Promise<GameRead | null>} */
  loadProgress(id) {
    return this.api.loadProgress(id);
  }
}

export default new HostFiles();
