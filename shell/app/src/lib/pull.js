/**
 * @file Pull to refresh's arithmetic and decision, with no DOM: the rubber band the Browser's
 * overlay maps a raw pull through (Light's `withPullToRefresh` curve), the gesture's arm, pull,
 * release and cancel states, and the token-carrying console line a page sends for each. The page
 * script embeds `pullStep`; the Browser controller reads `pullLine` and `pullBand`.
 */

/** The raw pull past which a release refreshes. @type {number} */
export const PULL_THRESHOLD = 64;
/** The furthest the overlay's line follows the finger. @type {number} */
export const PULL_MAX = 96;

/** @typedef {{ armed: boolean, startX: number, startY: number }} PullState */
/** @typedef {{ type: "start" | "move" | "end" | "cancel", x?: number, y?: number, touches?: number, canArm?: boolean }} PullInput */
/** @typedef {{ type: "pull", distance: number } | { type: "release" } | { type: "cancel" }} PullAction */

/**
 * A raw pull distance mapped through the same rubber band as Light's `withPullToRefresh`: linear
 * to the threshold, then stiffer up to the maximum; linear to the maximum with reduced motion.
 * @param {number} distance
 * @param {boolean} [reduced]
 * @returns {number}
 */
export const pullBand = (distance, reduced = false) => {
  const value = Math.max(0, distance);
  if (reduced) return Math.min(value, PULL_MAX);
  if (value <= PULL_THRESHOLD) return Math.min(value, PULL_MAX);
  const room = Math.max(1, PULL_MAX - PULL_THRESHOLD);
  const over = value - PULL_THRESHOLD;
  return Math.min(PULL_MAX, PULL_THRESHOLD + room * (1 - Math.exp(-over / (room * 0.55))));
};

/**
 * The pull gesture's next state and what to do, from the facts of a touch and its moves. It arms
 * only on one touch whose page can pull (`canArm`); once armed, a move down more than sideways is
 * a pull at its raw distance from the start, and an upward move, a sideways move, a second finger,
 * a cancellation or the end is reported as such. It answers nothing when it is not armed.
 * @param {PullState} state
 * @param {PullInput} input
 * @returns {{ state: PullState, action: PullAction | null }}
 */
export const pullStep = (state, input) => {
  const touches = typeof input.touches === "number" ? input.touches : 1;
  if (input.type === "start") {
    const x = typeof input.x === "number" ? input.x : 0;
    const y = typeof input.y === "number" ? input.y : 0;
    if (input.canArm !== true || touches > 1) return { state: { armed: false, startX: x, startY: y }, action: null };
    return { state: { armed: true, startX: x, startY: y }, action: null };
  }
  if (!state.armed) return { state, action: null };
  if (touches > 1) return { state: { armed: false, startX: state.startX, startY: state.startY }, action: { type: "cancel" } };
  if (input.type === "cancel") return { state: { armed: false, startX: state.startX, startY: state.startY }, action: { type: "cancel" } };
  if (input.type === "end") return { state: { armed: false, startX: state.startX, startY: state.startY }, action: { type: "release" } };
  if (input.type !== "move") return { state, action: null };
  const x = typeof input.x === "number" ? input.x : state.startX;
  const y = typeof input.y === "number" ? input.y : state.startY;
  const dx = x - state.startX;
  const dy = y - state.startY;
  if (dy < 0 || Math.abs(dx) > Math.abs(dy)) return { state: { armed: false, startX: state.startX, startY: state.startY }, action: { type: "cancel" } };
  if (dy === 0) return { state, action: null };
  return { state, action: { type: "pull", distance: dy } };
};

/**
 * What a frame's console line says about a pull: its raw distance, a release or a cancel; null when
 * the line is not the frame's token's or does not follow the protocol.
 * @param {string} token
 * @param {unknown} message
 * @returns {PullAction | null}
 */
export const pullLine = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  let value;
  try {
    value = JSON.parse(message.slice(token.length));
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = /** @type {Record<string, unknown>} */ (value);
  if (typeof record.pull === "number" && Number.isFinite(record.pull)) {
    if (record.pull < 0) return null;
    return { type: "pull", distance: Math.min(record.pull, 4096) };
  }
  if (record.pull === "release") return { type: "release" };
  if (record.pull === "cancel") return { type: "cancel" };
  return null;
};
