/**
 * @file The page's side of the wire to the app: it answers the app's calls with the guarded engine,
 * and tells it the engine's events and how far the account has got (loading, waiting to be linked
 * with its QR code, syncing, ready). Handed over as source text: it uses nothing from outside
 * itself.
 */

/** @typedef {{ send: (value: unknown) => void, onMessage: (fn: (value: any) => void) => void }} Wire */
/** @typedef {{ sleep?: (ms: number) => Promise<void> }} DoorOptions */

/**
 * @param {Wire} page
 * @param {any} WPP
 * @param {Record<string, any>} engine
 * @param {DoorOptions} [options]
 * @returns {Promise<void>}
 */
export const door = async (page, WPP, engine, options = {}) => {
  const calls = new Set(Object.keys(engine).filter((name) => name !== "listen" && typeof engine[name] === "function"));
  const sleep = options.sleep ?? ((ms) => new Promise((done) => setTimeout(done, ms)));
  const ROUNDS = 4;
  let state = "loading";
  let code = "";

  const say = () => page.send({ kind: "state", state, code });
  /** @param {string} next @param {string} [now] */
  const become = (next, now = "") => {
    if (next === state && now === code) return;
    state = next;
    code = now;
    say();
  };

  page.onMessage(async (message) => {
    if (message?.kind === "hello") {
      if (state === "link" && code === "") {
        rounds = 0;
        spent = false;
        WPP.conn.refreshQR().catch(() => {});
      }
      say();
      return;
    }
    if (message?.kind !== "call") return;
    const { id, name, args } = message;
    try {
      if (!calls.has(name) || !Array.isArray(args)) throw new Error("the engine has no such call");
      if (state !== "ready") throw new Error("WhatsApp is not ready");
      page.send({ kind: "answer", id, value: await engine[name](...args) });
    } catch (error) {
      page.send({ kind: "answer", id, error: String(error instanceof Error ? error.message : error) });
    }
  });

  engine.listen((/** @type {{ kind: string }} */ event) => {
    if (event.kind === "logout")
      become("loading");

    page.send({ kind: "event", event });
  });

  let rounds = 0;
  let spent = false;
  WPP.on("conn.qrcode_idle", () => {
    if (state !== "link") return;
    rounds += 1;
    if (rounds <= ROUNDS) WPP.conn.refreshQR().catch(() => {});
    else {
      spent = true;
      become("link");
    }
  });

  say();
  for (;;) {
    try {
      if (WPP.isReady === true)
        if (WPP.conn.isAuthenticated() !== true) {
          const next = spent ? "" : (await WPP.conn.getAuthCode())?.fullCode ?? "";
          if (next !== "" || state === "link") become("link", next);
        } else if (WPP.isFullReady === true && WPP.conn.isMainReady() === true) become("ready");
        else if (state !== "ready") become("syncing");

    } catch {}
    await sleep(state === "ready" ? 5000 : 1000);
  }
};
