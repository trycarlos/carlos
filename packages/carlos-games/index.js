/**
 * @file @carlos/games' core: what every game shares outside its own rules and layout. The seeded
 * random source, the generic replay engine, the save glue, the statistics, the clock, the tile and
 * progress calls, sizing the board to the window, and the input helpers. The cards and the grid are
 * their own entries (`@carlos/games/cards`, `@carlos/games/grid`).
 */

export { seededRandom, randomSeed } from "./rng.js";
export { encodeSeeds, decodeSeeds, pickFair, findFair } from "./fair.js";
export { createReplayEngine } from "./replay.js";
export { createSaves, unwrapSave, call } from "./saves.js";
export { createStats, emptyEntry } from "./stats.js";
export { createClock } from "./clock.js";
export { tile, progress, vibrate, share } from "./games.js";
export { fitBoard } from "./fit.js";
export { pointerDrag, longPress, createFocusCursor } from "./input.js";
export { formatClock } from "./format.js";
