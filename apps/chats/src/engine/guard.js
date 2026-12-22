/**
 * @file The guard on the one door to WhatsApp: every call has a budget over a sliding window, so
 * neither a mistake nor a loop can send WhatsApp a burst. A read over its budget waits its turn; a
 * send over its budget is refused, so nothing is left dripping out later, and the person sees it
 * failed. It runs in WhatsApp Web's page and keeps its sends in that page's storage, so restarting
 * the app or the page does not refill a budget. Handed over as source text: it uses nothing from
 * outside itself.
 */

/** @typedef {{ now?: () => number, sleep?: (ms: number) => Promise<void>, memory?: { getItem: (key: string) => string | null, setItem: (key: string, value: string) => void } }} GuardOptions */

/**
 * @template {Omit<import("../lib/engine.js").Engine, "ready">} E
 * @param {E} engine
 * @param {GuardOptions} [options]
 * @returns {E}
 */
export const guard = (engine, options = {}) => {
  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  /** @type {Record<string, [max: number, ms: number][]>} */
  const READS = {
    chats: [[2, 5000], [10, MINUTE]],
    contacts: [[10, 5000], [40, MINUTE]],
    messages: [[8, 5000], [40, MINUTE]],
    quiet: [[1, 2000], [20, MINUTE]],
    preview: [[4, 5000], [30, MINUTE], [300, HOUR]],
    newId: [[5, 5000], [20, MINUTE]],
    seen: [[3, 5000], [20, MINUTE]],
  };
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
   * @template R
   * @param {string} kind
   * @param {unknown[]} args
   * @param {() => Promise<R>} run
   * @returns {Promise<R>}
   */
  const read = (kind, args, run) => {
    const key = kind + JSON.stringify(args);
    const same = asked.get(key);
    if (same !== undefined) return /** @type {Promise<R>} */ (same);
    const limits = READS[kind] ?? [[1, 1000]];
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

  return {
    ...engine,
    chats: () => read("chats", [], () => engine.chats()),
    contacts: (ids) => read("contacts", ids, () => engine.contacts(ids)),
    messages: (chat, asking) => read(asking.quiet === true ? "quiet" : "messages", [chat, asking], () => engine.messages(chat, asking)),
    preview: (id) => read("preview", [id], () => engine.preview(id)),
    newId: (chat) => {
      made += 1;
      return read("newId", [chat, made], () => engine.newId(chat));
    },
    seen: (chat) => read("seen", [chat], () => engine.seen(chat)),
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
