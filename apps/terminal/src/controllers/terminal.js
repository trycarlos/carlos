/**
 * @file The Terminal's backend: whether a development environment is reachable, the session it
 * opens or resumes, and the bytes the view's xterm draws. The session id lives in a prop bound to
 * the `resume` adapter, so an app the shell puts to sleep comes back to the same pty when it is
 * still there.
 */
import { defineController } from "@lightstart/light/controller";
import { whenCarlos } from "@carlos/host";
import { UNAVAILABLE, resumeSession } from "../lib/terminal.js";

/** @typedef {{ available: boolean, mode: "vm" | "direct" | "none" }} TerminalStatus */
/** @typedef {{ request: (method: string, args?: unknown[]) => Promise<unknown>, on: (name: string, fn: (value: unknown) => void) => () => void }} Carlos */
/** @typedef {{ id: string, kind: "data" | "exit", data: string, status: number }} TerminalEvent */

export const terminal = defineController({
  name: "terminal",

  props: {
    session: "",
    status: /** @type {TerminalStatus | null} */ (null),
    message: "",
  },

  sync: { session: "resume" },

  _carlos: /** @type {Carlos | null} */ (null),

  /**
   * carlOS's client, once it is on the page.
   * @returns {Promise<Carlos | null>}
   */
  async host() {
    if (this._carlos !== null) return this._carlos;
    const carlos = await whenCarlos();
    this._carlos = carlos === null ? null : /** @type {Carlos} */ (/** @type {unknown} */ (carlos));
    return this._carlos;
  },

  /**
   * Ask whether a shell can open; sets the message when it cannot.
   * @returns {Promise<TerminalStatus | null>}
   */
  async probe() {
    this.message = "";
    const carlos = await this.host();
    if (carlos === null) {
      this.message = UNAVAILABLE;
      return null;
    }
    /** @type {TerminalStatus | null} */
    let status = null;
    try {
      status = /** @type {TerminalStatus | null} */ (await carlos.request("terminal.status", []));
    } catch {
      this.status = null;
      this.message = UNAVAILABLE;
      return null;
    }
    this.status = status;
    if (status === null || status.available !== true) {
      this.message = UNAVAILABLE;
      return null;
    }
    return status;
  },

  /**
   * Reuse the stored session when the backend still has it, resizing it to the new fit; otherwise
   * open a fresh one at that size. Answers the session id, or null with the message set.
   * @param {number} cols
   * @param {number} rows
   * @returns {Promise<string | null>}
   */
  async open(cols, rows) {
    const carlos = await this.host();
    if (carlos === null) {
      this.message = UNAVAILABLE;
      return null;
    }
    const id = await this._resume(carlos, cols, rows);
    if (id === null) {
      this.message = UNAVAILABLE;
      return null;
    }
    this.session = id;
    return id;
  },

  /**
   * @param {Carlos} carlos
   * @param {number} cols
   * @param {number} rows
   * @returns {Promise<string | null>}
   */
  async _resume(carlos, cols, rows) {
    const stored = this.session;
    if (stored.length > 0) {
      let attached = false;
      try {
        attached = (await carlos.request("terminal.attach", [stored])) === true;
      } catch {
        attached = false;
      }
      if (resumeSession(stored, attached)) {
        try {
          await carlos.request("terminal.resize", [stored, cols, rows]);
        } catch {
          return null;
        }
        return stored;
      }
    }
    try {
      return String(await carlos.request("terminal.open", [cols, rows]));
    } catch {
      return null;
    }
  },

  /**
   * @param {string} id
   * @param {string} data
   */
  write(id, data) {
    this._call("terminal.write", [id, data]);
  },

  /**
   * @param {string} id
   * @param {number} cols
   * @param {number} rows
   */
  resize(id, cols, rows) {
    this._call("terminal.resize", [id, cols, rows]);
  },

  /** @param {string} id */
  close(id) {
    this._call("terminal.close", [id]);
    this.session = "";
  },

  /**
   * The session's output, from the pty's events.
   * @param {(data: string) => void} fn
   * @returns {() => void}
   */
  onData(fn) {
    return this._listen("terminal.data", (event) => fn(event.data));
  },

  /**
   * The session's end, with the shell's exit status.
   * @param {(status: number) => void} fn
   * @returns {() => void}
   */
  onExit(fn) {
    return this._listen("terminal.exit", (event) => fn(event.status));
  },

  /**
   * @param {string} name
   * @param {(event: TerminalEvent) => void} fn
   * @returns {() => void}
   */
  _listen(name, fn) {
    const carlos = this._carlos;
    if (carlos === null) return () => {};
    return carlos.on(name, (value) => {
      const event = /** @type {TerminalEvent | null} */ (value);
      if (event === null || typeof event !== "object") return;
      if (event.id !== this.session) return;
      fn(event);
    });
  },

  /**
   * @param {string} method
   * @param {unknown[]} args
   */
  _call(method, args) {
    const carlos = this._carlos;
    if (carlos === null) return;
    void Promise.resolve(carlos.request(method, args)).catch(() => {});
  },
});

export default terminal;
