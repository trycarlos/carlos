/**
 * @file The guard on the one door to WhatsApp: every call has a budget over a sliding window
 * (`budgets` in each file of `calls/`; a call without one is refused at the start), so neither a
 * mistake nor a loop can send WhatsApp a burst. A read over its budget waits its turn; a
 * send over its budget is refused, so nothing is left dripping out later, and the person sees it
 * failed. It runs in WhatsApp Web's page and keeps its sends in that page's storage, so restarting
 * the app or the page does not refill a budget. Handed over as source text: it uses nothing from
 * outside itself.
 */

/** @typedef {{ now?: () => number, sleep?: (ms: number) => Promise<void>, memory?: { getItem: (key: string) => string | null, setItem: (key: string, value: string) => void } }} GuardOptions */

/**
 * @template {Omit<import("../lib/engine.js").Engine, "ready">} E
 * @param {E} engine
 * @param {Record<string, import("./kit.js").Budget>} budgets
 * @param {GuardOptions} [options]
 * @returns {E}
 */
export const guard = (engine, budgets, options = {}) => {
  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  /** @type {[max: number, ms: number][]} */
  const SENDS = [[3, 3000], [15, MINUTE], [120, HOUR]];
  const CHATS_A_MINUTE = 5;
  const WAITING = 60;
  const KEY = "carlos-chats-sends";

  const now = options.now ?? (() => Date.now());
  const sleep = options.sleep ?? ((ms) => new Promise((done) => setTimeout(done, ms)));
  const memory = options.memory ?? localStorage;

  /**
   * How long until one more fits every window, 0 for now.
   * @param {number[]} times oldest first
   * @param {[max: number, ms: number][]} limits
   */
  const until = (times, limits) => Math.max(0, ...limits.map(([max, ms]) => {
    const blocking = times[times.length - max];
    return blocking === undefined ? 0 : blocking + ms - now();
  }));

  /** @type {Record<string, { times: number[], turn: Promise<void>, waiting: number }>} */
  const lines = {};
  /** @type {Map<string, Promise<unknown>>} */
  const asked = new Map();
  let made = 0;

  /**
   * @param {string} name
   * @param {import("./kit.js").Budget} budget
   * @param {any[]} args
   * @param {() => Promise<unknown>} run
   * @returns {Promise<unknown>}
   */
  const read = (name, budget, args, run) => {
    if (budget.each === true) made += 1;
    const key = name + JSON.stringify(args) + (budget.each === true ? made : "");
    const same = asked.get(key);
    if (same !== undefined) return same;
    const quiet = budget.quiet !== undefined && args.some((one) => one?.quiet === true);
    const kind = quiet ? "quiet " + name : name;
    const limits = quiet && budget.quiet !== undefined ? budget.quiet : budget.within;
    const line = lines[kind] ??= { times: [], turn: Promise.resolve(), waiting: 0 };
    if (line.waiting >= WAITING) return Promise.reject(new Error(`too many ${kind} calls are waiting`));
    line.waiting += 1;
    const turn = line.turn.then(async () => {
      for (let wait = until(line.times, limits); wait > 0; wait = until(line.times, limits)) await sleep(wait);
      line.times.push(now());
      line.times.splice(0, line.times.length - 1000);
      line.waiting -= 1;
    });
    line.turn = turn;
    const answer = turn.then(run).finally(() => asked.delete(key));
    asked.set(key, answer);
    return answer;
  };

  /** @returns {{ at: number, chat: string, id: string }[]} */
  const sends = () => {
    try {
      const kept = JSON.parse(memory.getItem(KEY) ?? "[]");
      return Array.isArray(kept) ? kept.filter((one) => now() - one.at < HOUR) : [];
    } catch {
      return [];
    }
  };

  const calls = /** @type {Record<string, (...args: any[]) => Promise<unknown>>} */ (/** @type {unknown} */ (engine));
  /** @type {Record<string, (...args: any[]) => Promise<unknown>>} */
  const reads = {};
  for (const [name, call] of Object.entries(calls)) {
    if (name === "send" || name === "listen" || typeof call !== "function") continue;
    const budget = budgets[name];
    if (budget === undefined) throw new Error(`${name} has no budget`);
    reads[name] = (...args) => read(name, budget, args, () => call(...args));
  }

  return {
    ...engine,
    ...reads,
    send: async (chat, id, text) => {
      const past = sends();
      if (past.some((one) => one.id === id)) throw new Error("this message was already sent once");
      if (until(past.map((one) => one.at), SENDS) > 0) throw new Error("too many messages in a short time");
      const recent = new Set(past.filter((one) => now() - one.at < MINUTE).map((one) => one.chat));
      if (!recent.has(chat) && recent.size >= CHATS_A_MINUTE) throw new Error("too many chats in a short time");
      memory.setItem(KEY, JSON.stringify([...past, { at: now(), chat, id }]));
      return engine.send(chat, id, text);
    },
  };
};
