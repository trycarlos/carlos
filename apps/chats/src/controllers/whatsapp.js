/**
 * @file The connection the other controllers share: the engine in use, how far the account has got, and
 * the one queue all writes to the store go through, so what the engine tells is written in the order
 * it was told. It knows none of them; `sync.js` joins them.
 */
import { Controller } from "@lightstart/light/controller/class";
import { signal } from "@lightstart/light/signals";

/** @import { Engine, EngineState } from "../lib/engine.js" */

class WhatsApp extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<"offline" | EngineState>} */
  status = signal(/** @type {"offline" | EngineState} */ ("offline"));
  code = signal("");
  visible = signal(true);

  /** @type {Engine | null} */
  engine = null;
  /** @type {Promise<unknown>} */
  _last = Promise.resolve();

  constructor() {
    super("whatsapp");
  }

  /** @returns {Engine} */
  current() {
    if (this.engine === null) throw new Error("no engine is connected");
    return this.engine;
  }

  /** The engine, once the account is ready. @returns {Promise<Engine>} */
  async ready() {
    const engine = this.current();
    await engine.ready;
    return engine;
  }

  /**
   * Run `work` after every write before it.
   * @template R
   * @param {() => Promise<R>} work
   * @returns {Promise<R>}
   */
  queue(work) {
    const run = this._last.then(work);
    this._last = run.catch(() => {});
    return run;
  }
}

export default new WhatsApp();
