/**
 * @file Demo places, listings and storage for the sleep check only. `apps/check --sleep` runs the
 * built bundle through the host API's stand-in with `window.__carlosDev` set; a tab opened by hand,
 * the tests and carlOS itself leave it unset, so the app asks carlOS for the home instead.
 */

/** @import { Entry, Listing, Place, Storage } from "../../../shell/contract.ts" */

const asked = typeof globalThis !== "undefined" ? Reflect.get(globalThis, "__carlosDev") : undefined;

/** Whether this run is the sleep check's demo. */
export const demo = asked !== undefined && asked !== null;

/** @type {Place[]} */
export const places = [
  { id: "home", name: "Home", path: "" },
  { id: "downloads", name: "Downloads", path: "Downloads" },
  { id: "documents", name: "Documents", path: "Documents" },
  { id: "music", name: "Music", path: "Music" },
  { id: "pictures", name: "Pictures", path: "Pictures" },
];

export const storage = /** @type {Storage} */ ({ total: 64 * 1024 * 1024 * 1024, free: 41 * 1024 * 1024 * 1024 });

/** @param {string} name @param {Partial<Entry>} [patch] @returns {Entry} */
const entry = (name, patch = {}) => ({ name, kind: "file", size: 0, modified: Date.UTC(2026, 11, 8, 10, 0, 0), type: "File", ...patch });

/** @param {string} name @param {Partial<Entry>} [patch] @returns {Entry} */
const folder = (name, patch = {}) => entry(name, { kind: "folder", type: "Folder", ...patch });

/** @param {string} name @param {number} bytes @param {string} type @returns {Entry} */
const file = (name, bytes, type) => entry(name, { size: bytes, type });

/** @type {Record<string, Entry[]>} */
const listings = {
  "": [
    folder("Documents"),
    folder("Downloads"),
    folder("Music"),
    folder("Pictures"),
    file("README.md", 1840, "Markdown document"),
    file("notes.txt", 620, "Text document"),
    file("budget.ods", 18400, "Spreadsheet"),
    file("backup.zip", 2400000, "ZIP archive"),
    file("image.iso", 780000000, "Disc image"),
    file("report.pdf", 480000, "PDF document"),
    file("holiday.jpg", 2400000, "JPEG image"),
    file("song.mp3", 5200000, "MP3 audio"),
    file("clip.mp4", 18000000, "MP4 video"),
    file("script.sh", 920, "Shell script"),
  ],
  Downloads: [
    folder("Invoices"),
    file("Invoice 2026-11.pdf", 120000, "PDF document"),
    file("carlos-export.tar", 8800000, "TAR archive"),
    file("photo.png", 920000, "PNG image"),
    file("ubuntu.iso", 1800000000, "Disc image"),
    file("package.txt", 2400, "Text document"),
    file("archive.zip", 3400000, "ZIP archive"),
    file("track.mp3", 4600000, "MP3 audio"),
    file("movie.mkv", 420000000, "Matroska video"),
    file("notes.md", 1600, "Markdown document"),
    file("script.py", 1200, "Python script"),
    file("design.svg", 42000, "SVG image"),
    file("data.json", 24000, "JSON document"),
    file("readme.txt", 820, "Text document"),
  ],
  "Downloads/Invoices": [
    file("January.pdf", 98000, "PDF document"),
    file("February.pdf", 101000, "PDF document"),
  ],
  Documents: [
    folder("Projects"),
    file("letter.txt", 700, "Text document"),
    file("resume.pdf", 240000, "PDF document"),
  ],
  "Documents/Projects": [
    folder("carlOS"),
    file("plan.md", 5400, "Markdown document"),
  ],
  "Documents/Projects/carlOS": [
    file("PLAN.md", 8800, "Markdown document"),
    file("ARCHITECTURE.md", 12000, "Markdown document"),
  ],
  Music: [
    folder("Albums"),
    file("Águas de Março.mp3", 5400000, "MP3 audio"),
    file("Construção.flac", 32000000, "FLAC audio"),
  ],
  "Music/Albums": [
    folder("Elis & Tom"),
  ],
  "Music/Albums/Elis & Tom": [
    file("Águas de Março.mp3", 5400000, "MP3 audio"),
    file("Corcovado.mp3", 4800000, "MP3 audio"),
  ],
  Pictures: [
    folder("Camera"),
    file("IMG_20261208_101010.jpg", 2400000, "JPEG image"),
    file("IMG_20261208_101112.jpg", 2500000, "JPEG image"),
    file("sunset.png", 1800000, "PNG image"),
  ],
  "Pictures/Camera": [
    file("IMG_20261207_180000.jpg", 2300000, "JPEG image"),
    file("IMG_20261207_180500.jpg", 2450000, "JPEG image"),
  ],
};

/**
 * A demo folder's listing; an unknown folder is empty.
 * @param {string} path
 * @returns {Listing}
 */
export const listing = (path) => ({ path, entries: listings[path] ?? [] });

/** The build treats a `seed.js` as a stores seed; this app keeps its demo rows in the exports above. */
export default {};
