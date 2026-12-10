/**
 * @file A game's clock: seconds counted from the deal, stopped while the game is paused or won, and
 * paused and resumed with carlOS's `app.paused` and `app.resumed`. It answers whole seconds for the
 * bar and the save, and milliseconds for anything that needs finer time. No DOM of its own.
 */

/** @typedef {{ on?: (name: string, handler: (value: unknown) => void) => (() => void) | undefined }} EventClient */

/**
 * A clock for one game. `start` begins counting, `stop` freezes it, `set` puts it at a saved time,
 * and `onTick` hears the whole seconds. With a host, it pauses and resumes itself and
 * `dispose` unhooks everything.
 * @param {{ carlos?: unknown, interval?: number, onTick?: (seconds: number) => void, running?: boolean }} [options]
 */
export const createClock = ({ carlos = null, interval = 1000, onTick = () => {}, running = false } = {}) => {
  let seconds = 0;
  /** @type {number | null} */
  let startedAt = null;
  let paused = false;
  /** @type {ReturnType<typeof setInterval> | null} */
  let timer = null;
  /** @type {(() => void) | null} */
  let unsubscribe = null;

  /** @returns {number} */
  const now = () => globalThis.performance?.now?.() ?? Date.now();

  /** @returns {number} */
  const current = () => seconds + (startedAt === null ? 0 : (now() - startedAt) / 1000);

  /** @returns {void} */
  const emit = () => onTick(Math.floor(current()));

  /** @returns {void} */
  const start = () => {
    if (startedAt !== null) return;
    startedAt = now();
    paused = false;
    if (timer === null) timer = setInterval(() => {
      if (!paused) emit();
    }, interval);
  };

  /** @returns {void} */
  const stop = () => {
    seconds = current();
    startedAt = null;
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    emit();
  };

  /** @returns {void} */
  const pause = () => {
    if (startedAt === null || paused) return;
    seconds = current();
    startedAt = null;
    paused = true;
  };

  /** @returns {void} */
  const resume = () => {
    if (!paused) return;
    paused = false;
    startedAt = now();
  };

  /** @param {number} value @returns {void} */
  const set = (value) => {
    seconds = Math.max(0, Number(value) || 0);
    if (startedAt !== null) startedAt = now();
    emit();
  };

  const client = /** @type {EventClient | null} */ (carlos);
  if (client !== null && client !== undefined && typeof client.on === "function") {
    const offPause = client.on("app.paused", () => pause());
    const offResume = client.on("app.resumed", () => resume());
    unsubscribe = () => {
      offPause?.();
      offResume?.();
    };
  }

  if (running) start();

  return {
    start,
    stop,
    pause,
    resume,
    set,
    value: () => Math.floor(current()),
    elapsedMs: () => Math.round(current() * 1000),
    dispose: () => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
      if (unsubscribe !== null) {
        unsubscribe();
        unsubscribe = null;
      }
    },
  };
};
