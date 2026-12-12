import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import terminal from "../controllers/terminal.js";
import { exitText, tokenOf } from "../lib/terminal.js";

/**
 * The parts of xterm this view uses.
 * @typedef {{
 *   cols: number,
 *   rows: number,
 *   loadAddon: (addon: unknown) => void,
 *   open: (host: HTMLElement) => void,
 *   onData: (fn: (data: string) => void) => unknown,
 *   write: (data: string) => void,
 *   focus: () => void,
 *   dispose: () => void,
 * }} Xterm
 * @typedef {{ fit: () => void }} Fit
 * @typedef {{ Terminal: new (options: Record<string, unknown>) => Xterm }} XtermModule
 * @typedef {{ FitAddon: new () => Fit }} FitModule
 */

// xterm is a sibling of the bundle, reached through the page's base: the app root on carlOS, its
// folder (/apps/terminal/) in the shell's tab, and public/ in a dev serve.
const XTERM_URL = new URL("xterm/xterm.mjs", document.baseURI).href;
const FIT_URL = new URL("xterm/addon-fit.mjs", document.baseURI).href;

class TerminalRoot extends View {
  /** @type {Xterm | null} */
  _term = null;
  /** @type {Fit | null} */
  _fit = null;
  /** @type {(() => void) | null} */
  _stopData = null;
  /** @type {(() => void) | null} */
  _stopExit = null;
  /** @type {(() => void) | null} */
  _stopSynthetic = null;
  /** @type {ResizeObserver | null} */
  _observer = null;
  /** @type {{ cols: number, rows: number }} */
  _size = { cols: 0, rows: 0 };
  _exited = false;

  firstUpdated() {
    void this.start();
  }

  disconnected() {
    this.stop();
    return null;
  }

  async start() {
    const host = this.$(".terminal-app");
    if (!(host instanceof HTMLElement)) return;
    const status = await terminal.probe();
    if (!this.isConnected) return;
    if (status === null || status.available !== true) return;

    const styles = getComputedStyle(document.documentElement);
    const background = tokenOf(styles, "--color-surface", "#1b1e26");
    const foreground = tokenOf(styles, "--text-color", "#eef0f4");
    const modules = await Promise.all([
      /** @type {Promise<XtermModule>} */ (import(XTERM_URL)),
      /** @type {Promise<FitModule>} */ (import(FIT_URL)),
    ]);
    if (!this.isConnected) return;
    const Terminal = modules[0].Terminal;
    const FitAddon = modules[1].FitAddon;
    const instance = new Terminal({
      fontFamily: tokenOf(styles, "--font-mono", "monospace"),
      fontSize: 14,
      theme: { background, foreground, cursor: foreground },
    });
    const fit = new FitAddon();
    instance.loadAddon(fit);
    instance.open(host);
    fit.fit();
    this._term = instance;
    this._fit = fit;

    const id = await terminal.open(instance.cols, instance.rows);
    if (!this.isConnected) {
      this.stop();
      return;
    }
    if (id === null) {
      this.stop();
      return;
    }
    this._size = { cols: instance.cols, rows: instance.rows };

    /** @param {string} data */
    const send = (data) => {
      if (this._exited || terminal.session.length === 0) return;
      terminal.write(terminal.session, data);
    };
    instance.onData(send);

    // The shell's keyboard types by editing a field and firing `input` (attach/type.js); xterm
    // only reads real key events, so its text area's synthetic input is forwarded to the pty here.
    const textarea = host.querySelector(".xterm-helper-textarea");
    if (textarea instanceof HTMLTextAreaElement) {
      const onInput = (/** @type {Event} */ event) => {
        if (event.isTrusted || !(event instanceof InputEvent)) return;
        const data = event.data;
        if (typeof data !== "string" || data.length === 0) return;
        textarea.value = "";
        send(data);
      };
      textarea.addEventListener("input", onInput);
      this._stopSynthetic = () => textarea.removeEventListener("input", onInput);
    }

    this._stopData = terminal.onData((data) => {
      if (this._term !== null) this._term.write(data);
    });
    this._stopExit = terminal.onExit((status) => {
      this._exited = true;
      if (this._term !== null) this._term.write(exitText(status));
    });

    this._observer = new ResizeObserver(() => {
      if (this._fit === null || this._term === null) return;
      this._fit.fit();
      if (terminal.session.length === 0) return;
      if (this._term.cols === this._size.cols && this._term.rows === this._size.rows) return;
      this._size = { cols: this._term.cols, rows: this._term.rows };
      terminal.resize(terminal.session, this._term.cols, this._term.rows);
    });
    this._observer.observe(host);
    instance.focus();
  }

  stop() {
    if (this._observer !== null) {
      this._observer.disconnect();
      this._observer = null;
    }
    if (this._stopData !== null) {
      this._stopData();
      this._stopData = null;
    }
    if (this._stopExit !== null) {
      this._stopExit();
      this._stopExit = null;
    }
    if (this._stopSynthetic !== null) {
      this._stopSynthetic();
      this._stopSynthetic = null;
    }
    if (this._term !== null) {
      this._term.dispose();
      this._term = null;
    }
    this._fit = null;
    this._exited = false;
  }

  render() {
    const message = terminal.message;
    return html`
      <div class="terminal-app">
        ${message.length > 0 ? html`<div class="terminal-message">${message}</div>` : nothing}
      </div>
    `;
  }
}

View.register("terminal-root", TerminalRoot);
