/**
 * @file The terminal sessions an app opens through the host API. The backend owns the pty; this
 * controller remembers which app opened each session, so a session outlives its frame and another
 * app can never touch it. The backend's `terminal` events become the owner's relayed occurrences
 * (`terminal.data` and `terminal.exit`); a session is forgotten when it ends.
 */
import { Controller } from "@lightstart/light/controller/class";
import { event } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";

/** @import { TerminalEvent, TerminalStatus } from "../../../contract.ts" */
/** @import { Emitter } from "@lightstart/light/signals" */

/**
 * The backend's terminal calls, kept together so a test can stand a fake in.
 * @typedef {{
 *   status: () => TerminalStatus | Promise<TerminalStatus>,
 *   open: (cols: number, rows: number) => string | Promise<string>,
 *   write: (id: string, data: string) => void | Promise<void>,
 *   resize: (id: string, cols: number, rows: number) => void | Promise<void>,
 *   close: (id: string) => void | Promise<void>,
 * }} TerminalBackend
 */

/** @typedef {{ data: Emitter<unknown>, exit: Emitter<unknown> }} TerminalEvents */

class HostTerminal extends Controller {
  /** The backend's calls, over another implementation in a test. @type {TerminalBackend} */
  api = {
    status: () => backend().call.terminalStatus(),
    open: (cols, rows) => backend().call.terminalOpen(cols, rows),
    write: (id, data) => backend().call.terminalWrite(id, data),
    resize: (id, cols, rows) => backend().call.terminalResize(id, cols, rows),
    close: (id) => backend().call.terminalClose(id),
  };
  /** The app that opened each session, by session id. @type {Map<string, string>} */
  _owners = new Map();
  /** Each app's session ids. @type {Map<string, Set<string>>} */
  _sessions = new Map();
  /** Each app's events, kept across its frames. @type {Map<string, TerminalEvents>} */
  _events = new Map();

  constructor() {
    super("host-terminal");
  }

  connected() {
    const stop = backend().on("terminal", (value) => this.received(value));
    this.$own(stop);
    return null;
  }

  /**
   * The events to relay to a frame of this app, made once per app so a new frame hears the same
   * sessions its old one left.
   * @param {string} app
   * @returns {TerminalEvents}
   */
  eventsOf(app) {
    let events = this._events.get(app);
    if (events === undefined) {
      events = { data: event(), exit: event() };
      this._events.set(app, events);
    }
    return events;
  }

  /**
   * Whether this app opened this session.
   * @param {string} app
   * @param {string} id
   * @returns {boolean}
   */
  owns(app, id) {
    return this._owners.get(id) === app;
  }

  /** @returns {TerminalStatus | Promise<TerminalStatus>} */
  status() {
    return this.api.status();
  }

  /**
   * Opens a pty and remembers it as the app's.
   * @param {string} app
   * @param {number} cols
   * @param {number} rows
   * @returns {Promise<string>}
   */
  async open(app, cols, rows) {
    const id = await this.api.open(cols, rows);
    this._owners.set(id, app);
    const sessions = this._sessions.get(app) ?? new Set();
    sessions.add(id);
    this._sessions.set(app, sessions);
    return id;
  }

  /**
   * Whether the app still owns this session, as an app that woke from sleep asks.
   * @param {string} app
   * @param {string} id
   * @returns {boolean}
   */
  attach(app, id) {
    return this.owns(app, id);
  }

  /** @param {string} id @param {string} data */
  write(id, data) {
    return this.api.write(id, data);
  }

  /** @param {string} id @param {number} cols @param {number} rows */
  resize(id, cols, rows) {
    return this.api.resize(id, cols, rows);
  }

  /**
   * Closes a session and forgets it. The backend does not send an exit for a close it was asked
   * for, so the host forgets it here.
   * @param {string} id
   */
  async close(id) {
    await this.api.close(id);
    this.forget(id);
  }

  /**
   * Takes one of the backend's `terminal` events and hands it to the app that owns the session.
   * @param {TerminalEvent} value
   */
  received(value) {
    const app = this._owners.get(value.id);
    if (app === undefined) return;
    const events = this._events.get(app);
    if (value.kind === "data") {
      // Known gap: while the owning app has no frame (asleep) nobody hears this, and nothing keeps
      // the bytes; when it wakes there is no scrollback to replay.
      events?.data.emit({ id: value.id, data: value.data });
      return;
    }
    this.forget(value.id);
    events?.exit.emit({ id: value.id, status: value.status });
  }

  /** @param {string} id */
  forget(id) {
    const app = this._owners.get(id);
    if (app === undefined) return;
    this._owners.delete(id);
    const sessions = this._sessions.get(app);
    sessions?.delete(id);
    if (sessions !== undefined && sessions.size === 0) this._sessions.delete(app);
  }
}

export default new HostTerminal();
