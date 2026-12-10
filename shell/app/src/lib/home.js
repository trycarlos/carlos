/**
 * @file Start's home on the phone as data: each tile's kind, its size in columns and steps of the
 * grid (design/grid/GRID.md), its priority (a short screen drops the lowest first; the dock always
 * keeps the last step) and, for a door, what it opens.
 */
import { TILES } from "./catalog.js";

/**
 * @typedef {{ eyebrow?: string, text: string, sub?: string }} TileLive
 * @typedef {{ name: string, color: string, mark: string, glyph?: string, text?: string, image?: string, ink?: boolean, app?: string, url?: string, installed?: string, live?: TileLive | null }} Door
 * @typedef {{ kind: string, cols: number, steps: number, priority: number, door?: Door, pinned?: number }} HomeTile
 */

/** @type {ReadonlyArray<HomeTile>} */
export const HOME = Object.freeze([
  { kind: "person", cols: 2, steps: 4, priority: 9 },
  { kind: "hub", cols: 2, steps: 4, priority: 9 },
  { kind: "today", cols: 4, steps: 4, priority: 9 },
  { kind: "player", cols: 4, steps: 1, priority: 7 },
  { kind: "door", cols: 1, steps: 2, priority: 6, door: { name: "Store", color: "#1ba1e2", mark: "#8fd3f5", glyph: "app-store", app: "store" } },
  { kind: "door", cols: 1, steps: 2, priority: 6, door: { name: "Games", color: "#e51400", mark: "#ffffff", glyph: "app-games", app: "games" } },
  { kind: "runs", cols: 1, steps: 2, priority: 6 },
  { kind: "door", cols: 1, steps: 2, priority: 5, pinned: 0 },
  { kind: "door", cols: 1, steps: 2, priority: 5, pinned: 1 },
  { kind: "suggested", cols: 2, steps: 2, priority: 6 },
  { kind: "door", cols: 1, steps: 2, priority: 4, door: { name: "Files", color: TILES.files, mark: "#f6c454", glyph: "folder", app: "files" } },
  { kind: "workshop", cols: 1, steps: 2, priority: 4, door: { name: "Workshop", color: "#4b5563", mark: "#d7dde8", glyph: "wrench" } },
]);
