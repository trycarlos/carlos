/**
 * @file Carlos, the assistant asked by holding the mustache: the face's state and one turn of the
 * loop. The controller holds what the face draws (the phase, the words heard, the steps, the answer,
 * the pending confirmation and the undo), runs `runTurn` with Carlos's tools and the shell's
 * environment, and lets the face's Send or Change answer a confirmation. The microphone and the
 * page's elements belong to the face, which hands this controller a voice and a model.
 */
import { Controller } from "@lightstart/light/controller/class";
import { effect, signal } from "@lightstart/light/signals";
import { t } from "@lightstart/i18n";
import { READING_NAMES } from "@carlos/models/device.ts";
import { TOOLS, hostModel, runTool, runTurn, toolNamed } from "@carlos/ai";
import navigation from "./navigation.js";
import { act } from "../lib/actions.js";

/** @import { Environment, Model, TurnEvent } from "@carlos/ai" */
/** @import { Voice } from "../attach/carlos-voice.js" */

/** @typedef {"idle" | "listening" | "heard" | "working" | "confirm" | "done" | "cancelled" | "error"} Phase */
/** @typedef {{ url: string, token: string, agent: "claude" | "opencode" }} Config */
/** @typedef {Extract<TurnEvent, { type: "step" }>} Step */
/** @typedef {{
 *   model?: Model,
 *   makeModel?: (config: Config) => Model,
 *   env?: Environment,
 *   voice?: Voice | null,
 *   config?: Config,
 *   language?: () => string,
 *   locked?: () => boolean,
 *   textDefault?: boolean,
 * }} Options */

/** The same input, as JSON, for matching a step's running and done events. @param {unknown} a @param {unknown} b @returns {boolean} */
const sameInput = (a, b) => JSON.stringify(a) === JSON.stringify(b);

class Carlos extends Controller {
  /** @type {import("@lightstart/light/signals").Signal<Phase>} */
  phase = signal(/** @type {Phase} */ ("idle"));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  heard = signal("");
  /** @type {import("@lightstart/light/signals").Signal<Step[]>} */
  steps = signal(/** @type {Step[]} */ ([]));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  answer = signal("");
  /** @type {import("@lightstart/light/signals").Signal<{ tool: string, input: unknown, name?: string } | null>} */
  pending = signal(/** @type {{ tool: string, input: unknown, name?: string } | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  answeredBy = signal("");
  /** @type {import("@lightstart/light/signals").Signal<{ tool: string, input: unknown } | null>} */
  undo = signal(/** @type {{ tool: string, input: unknown } | null} */ (null));
  /** @type {import("@lightstart/light/signals").Signal<string>} */
  error = signal("");
  /** Whether the face offers a text field instead of the microphone. @type {import("@lightstart/light/signals").Signal<boolean>} */
  typed = signal(false);

  /** @type {Model | null} */
  _model = null;
  /** @type {((config: Config) => Model) | null} */
  _makeModel = null;
  /** @type {Environment | null} */
  _env = null;
  /** @type {Voice | null} */
  _voice = null;
  /** @type {Config | null} */
  _config = null;
  /** @type {Model | null} */
  _hostModel = null;
  /** @type {(() => string) | null} */
  _language = null;
  /** @type {(() => boolean) | null} */
  _lockedFn = null;
  _locked = false;
  _textDefault = false;
  _turn = 0;
  /** @type {((yes: boolean) => void) | null} */
  _confirm = null;

  /** @param {Options} [options] */
  constructor(options = {}) {
    super("carlos");
    this.use(options);
  }

  /** Replace how the controller gets its model, environment, voice and settings, for a test or the face. @param {Options} options @returns {this} */
  use(options) {
    if (options.model !== undefined) this._model = options.model;
    if (options.makeModel !== undefined) this._makeModel = options.makeModel;
    if (options.env !== undefined) this._env = options.env;
    if (options.voice !== undefined) this._voice = options.voice;
    if (options.config !== undefined) this._config = options.config;
    if (options.language !== undefined) this._language = options.language;
    if (options.locked !== undefined) this._lockedFn = options.locked;
    if (options.textDefault !== undefined) this._textDefault = options.textDefault;
    return this;
  }

  /** The face's microphone. @param {Voice | null} voice @returns {void} */
  attachVoice(voice) {
    this._voice = voice;
  }

  connected() {
    this.$own(navigation.layer({ priority: 85, back: () => this._back() }));
    void this._readArgs();
    void this._followLock();
    return null;
  }

  /** @returns {boolean} */
  _back() {
    if (this.typed.value) {
      this.dismiss();
      return true;
    }
    const phase = this.phase.value;
    if (phase === "idle") return false;
    if (phase === "listening" || phase === "working" || phase === "heard") {
      this.cancel();
      return true;
    }
    if (phase === "confirm") {
      this.confirm(false);
      return true;
    }
    this.dismiss();
    return true;
  }

  async _readArgs() {
    try {
      const { default: app } = await import("../app.js");
      if (app.args.string("carlos") === "type") this._textDefault = true;
    } catch {}
  }

  async _followLock() {
    try {
      const { default: lock } = await import("./lock.js");
      const stop = effect(() => {
        this._locked = lock.locked.value;
      });
      this.$own(() => stop.dispose());
    } catch {}
  }

  /** Start listening: the face rises, the microphone records while the finger stays. @returns {void} */
  startListening() {
    if (this.phase.value === "listening" || this.phase.value === "working") return;
    this._reset();
    this.phase.value = "listening";
    this.typed.value = false;
    if (this._textDefault) return;
    const voice = this._voice;
    if (voice === null) return;
    void voice.prepare().catch(() => undefined);
    void voice.start().catch(() => this._toTyping());
  }

  /** Let go: stop recording, transcribe, and run the turn from the words. @returns {Promise<void>} */
  async stopListening() {
    if (this.phase.value !== "listening") return;
    const voice = this._voice;
    if (this._textDefault || voice === null) {
      this._toTyping();
      return;
    }
    /** @type {Blob | null} */
    let blob = null;
    try {
      blob = await voice.stop();
    } catch {
      blob = null;
    }
    if (this.phase.value !== "listening") return;
    if (blob !== null) {
      let text = "";
      try {
        text = (await voice.transcribe(blob, await this._languageCode())).trim();
      } catch {
        text = "";
      }
      if (this.phase.value !== "listening") return;
      if (text.length > 0) {
        await this.ask(text);
        return;
      }
    }
    this._toTyping();
  }

  /** Drop the hold without transcribing. @returns {void} */
  cancel() {
    this._turn += 1;
    if (this._voice !== null) void this._voice.cancel().catch(() => undefined);
    this._decline();
    this.typed.value = false;
    this.phase.value = "cancelled";
  }

  /**
   * Run a turn from words: the typed field, or what was heard.
   * @param {string} text
   * @returns {Promise<void>}
   */
  async ask(text) {
    const words = String(text ?? "").trim();
    if (words.length === 0) return;
    this._reset();
    const turn = this._turn;
    this.heard.value = words;
    this.typed.value = false;
    this.phase.value = "working";
    let config;
    try {
      config = await this._configuration();
    } catch (error) {
      this._fail(error, turn);
      return;
    }
    if (turn !== this._turn) return;
    if (config.token.length === 0) {
      this.phase.value = "error";
      this.error.value = t("carlos.notSetUp");
      return;
    }
    let env;
    let model;
    try {
      env = this._env ?? (await this._environment());
      model = this._model ?? (this._makeModel !== null ? this._makeModel(config) : this._hostOnce(config));
    } catch (error) {
      this._fail(error, turn);
      return;
    }
    if (turn !== this._turn) return;
    try {
      for await (const event of runTurn({
        text: words,
        model,
        tools: TOOLS,
        env,
        locked: this._lockedFn !== null ? this._lockedFn() : this._locked,
        confirm: (tool, input) => this._awaitConfirm(tool, input, turn),
      })) this._handle(event, turn);
    } catch (error) {
      this._fail(error, turn);
    }
  }

  /** The face's Send (true) or Change (false). @param {boolean} yes @returns {void} */
  confirm(yes) {
    const resolve = this._confirm;
    if (resolve === null) return;
    this._confirm = null;
    this.pending.value = null;
    if (yes) this.phase.value = "working";
    resolve(yes === true);
  }

  /** Go back to the words: decline the pending action and offer the field again. @returns {void} */
  change() {
    const words = this.heard.value;
    this._turn += 1;
    this._decline();
    this.steps.value = [];
    this.answer.value = "";
    this.phase.value = "idle";
    this.typed.value = true;
    this.heard.value = words;
  }

  /** Undo the turn's last change, when it has one. @returns {Promise<void>} */
  async undoLast() {
    const last = this.undo.value;
    if (last === null) return;
    this.undo.value = null;
    const tool = toolNamed(last.tool);
    if (tool === undefined) return;
    try {
      const env = this._env ?? (await this._environment());
      const outcome = await runTool(tool, env, last.input);
      if (outcome.isError === true) {
        this.error.value = outcome.text;
        this.phase.value = "error";
        return;
      }
    } catch (error) {
      this.error.value = error instanceof Error ? error.message : String(error);
      this.phase.value = "error";
      return;
    }
    this.answer.value = t("carlos.undone");
    this.phase.value = "done";
  }

  /** Put the face away, when it is idle, done, cancelled or in an error. @returns {void} */
  dismiss() {
    const phase = this.phase.value;
    if (phase === "listening" || phase === "working" || phase === "heard" || phase === "confirm") return;
    this._turn += 1;
    this._reset();
    this.typed.value = false;
    this.phase.value = "idle";
  }

  /** @param {TurnEvent} event @param {number} turn */
  _handle(event, turn) {
    if (turn !== this._turn) return;
    switch (event.type) {
      case "heard":
        this.heard.value = event.text;
        break;
      case "step": {
        const list = this.steps.value.slice();
        const at = list.findIndex((entry) => entry.tool === event.tool && entry.status === "running" && sameInput(entry.input, event.input));
        if (at >= 0) list[at] = event;
        else list.push(event);
        this.steps.value = list;
        break;
      }
      case "text": {
        if (event.text.length > 0) this.answer.value = (this.answer.value + event.text).trimStart();
        break;
      }
      case "done":
        this.answeredBy.value = event.answeredBy;
        this.undo.value = event.undo ?? null;
        if (this.phase.value !== "error") this.phase.value = "done";
        break;
      case "error":
        this.error.value = event.message;
        this.phase.value = "error";
        break;
      default:
        break;
    }
  }

  /**
   * @param {import("@carlos/ai").Tool} tool
   * @param {unknown} input
   * @param {number} turn
   * @returns {Promise<boolean>}
   */
  _awaitConfirm(tool, input, turn) {
    if (turn !== this._turn) return Promise.resolve(false);
    this._decline();
    this.pending.value = { tool: tool.name, input };
    this.phase.value = "confirm";
    void this._nameRecipient(input, turn);
    return new Promise((resolve) => {
      this._confirm = resolve;
    });
  }

  /**
   * The contact's name for the number a message is about to go to, so the face asks "Text Ana?".
   * @param {unknown} input
   * @param {number} turn
   * @returns {Promise<void>}
   */
  async _nameRecipient(input, turn) {
    const number = typeof input === "object" && input !== null && "number" in input ? String(input.number) : "";
    if (number.length === 0) return;
    const contacts = await (this._env ?? (await this._environment())).contacts(number).catch(() => []);
    const found = contacts.find((contact) => contact.number === number);
    const pending = this.pending.value;
    if (found === undefined || turn !== this._turn || pending === null || pending.input !== input) return;
    this.pending.value = { ...pending, name: found.name };
  }

  _decline() {
    const resolve = this._confirm;
    this._confirm = null;
    this.pending.value = null;
    if (resolve !== null) resolve(false);
  }

  _reset() {
    this.heard.value = "";
    this.steps.value = [];
    this.answer.value = "";
    this.pending.value = null;
    this.answeredBy.value = "";
    this.undo.value = null;
    this.error.value = "";
    this._turn += 1;
    this._decline();
  }

  /** @param {string} [message] */
  _toTyping(message = "") {
    this.phase.value = "idle";
    this.typed.value = true;
    if (message.length > 0) this.error.value = message;
  }

  /** @param {unknown} error @param {number} turn */
  _fail(error, turn) {
    if (turn !== this._turn) return;
    this.error.value = error instanceof Error ? error.message : String(error);
    this.phase.value = "error";
  }

  /** @returns {Promise<Config>} */
  async _configuration() {
    if (this._config !== null) return this._config;
    const { default: app } = await import("../app.js");
    const config = {
      url: app.args.string("carlosHost") || "http://127.0.0.1:8765",
      token: app.args.string("carlosToken") ?? "",
      agent: /** @type {"claude" | "opencode"} */ (app.args.string("carlosAgent") === "opencode" ? "opencode" : "claude"),
    };
    this._config = config;
    return config;
  }

  /** @param {Config} config @returns {Model} */
  _hostOnce(config) {
    if (this._hostModel === null) this._hostModel = hostModel({ url: config.url, token: config.token, agent: config.agent, fetch: (input, init) => fetch(input, init) });
    return this._hostModel;
  }

  /** @returns {Promise<string>} */
  async _languageCode() {
    if (this._language !== null) return this._language();
    try {
      const { default: language } = await import("./language.js");
      return language.current.value;
    } catch {
      return "en";
    }
  }

  /** @returns {Promise<Environment>} */
  async _environment() {
    if (this._env !== null) return this._env;
    const [{ default: device }, { default: messages }, { default: apps }] = await Promise.all([
      import("./device.js"),
      import("./messages.js"),
      import("./apps.js"),
    ]);
    const { createEnvironment } = await import("../lib/carlos-env.js");
    this._env = createEnvironment({
      act: (action, payload) => act(/** @type {Parameters<typeof act>[0]} */ (action), /** @type {Parameters<typeof act>[1]} */ (payload)),
      contacts: () => messages.contacts.value.map((row) => ({ name: row.name, numbers: row.numbers })),
      apps: () =>
        apps.list.value
          .map((entry) => ({ id: entry.app ?? entry.installed?.id ?? "", name: entry.name }))
          .filter((entry) => entry.id.length > 0),
      openApp: (id) => apps.launch(id),
      readings: () => {
        /** @type {Record<string, unknown>} */
        const values = {};
        for (const name of READING_NAMES) values[name] = device.now(name);
        return values;
      },
    });
    return this._env;
  }
}

export { Carlos };
export default new Carlos();
