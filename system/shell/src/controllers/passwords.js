/**
 * @file carlOS's own password manager (`docs/passwords.md`): what a login field's strip offers, the
 * fill of a saved login or a strong one into a frame, the prompt after a site sends a password
 * carlOS does not know, and Settings › Passwords. The backend keeps the logins and answers every
 * password's value; the page holds one only while a prompt waits or a fill runs, then drops it, and
 * the keyboard is given labels, never a secret.
 */
import { Controller } from "@lightstart/light/controller/class";
import { t } from "@lightstart/i18n";
import { computed, signal } from "@lightstart/light/signals";
import { backend } from "../lib/backend/index.js";
import { hostOfOrigin, loginLabel, savableOrigin, strongPassword } from "../lib/passwords.js";
import keyboard from "./keyboard.js";
import navigation, { LAYER } from "./navigation.js";
import { pinWords } from "../lib/pin.js";

/** @import { LoginOffer, LoginOfferEntry, LoginRole, SavedLogin } from "../lib/passwords.js" */

/** Where a fill runs, answering what it filled and the username the form holds. @typedef {{ fill: (login: { origin: string, username: string, password: string }, options: { mode: "login" | "strong", fromUsername?: boolean }) => Promise<FillResult | null> }} LoginTarget */
/** @typedef {{ filled: boolean, username: string }} FillResult */
/** @typedef {{ origin: string, username: string, password: string, ask: "save" | "update" }} SavePrompt */
/** @typedef {{ error: string, busy: boolean, kind: "pin" | "password" | null }} UnlockSheet */
/** @typedef {{ origin: string, host: string, logins: SavedLogin[] }} LoginGroup */

const PROMPT_MS = 2 * 60 * 1000;

class Passwords extends Controller {
  /** The prompt after a site sent a login carlOS does not know, with its password held in memory only; null when none. @type {import("@lightstart/light/signals").Signal<SavePrompt | null>} */
  prompt = signal(/** @type {SavePrompt | null} */ (null));
  /** Every saved login, for Settings. @type {import("@lightstart/light/signals").Signal<SavedLogin[]>} */
  rows = signal(/** @type {SavedLogin[]} */ ([]));
  /** The origins carlOS never offers to save for. @type {import("@lightstart/light/signals").Signal<string[]>} */
  never = signal(/** @type {string[]} */ ([]));
  /** Whether Settings has read the list. */
  loaded = signal(false);
  /** The login Settings has open, if any. @type {import("@lightstart/light/signals").Signal<SavedLogin | null>} */
  selected = signal(/** @type {SavedLogin | null} */ (null));
  /** The password Settings is showing, or null while it is hidden. @type {import("@lightstart/light/signals").Signal<string | null>} */
  revealed = signal(/** @type {string | null} */ (null));
  /** Whether the open login's Remove asks again. */
  removeConfirm = signal(false);
  /** Whether this visit to Settings › Passwords has passed the PIN. */
  unlocked = signal(false);
  /** The PIN sheet the page asks for before showing or copying a password. @type {import("@lightstart/light/signals").Signal<UnlockSheet | null>} */
  pinSheet = signal(/** @type {UnlockSheet | null} */ (null));

  /** The saved logins grouped by site, for Settings' list. */
  groups = computed(() => {
    /** @type {Map<string, SavedLogin[]>} */
    const byOrigin = new Map();
    for (const login of this.rows.value) {
      const list = byOrigin.get(login.origin) ?? [];
      list.push(login);
      byOrigin.set(login.origin, list);
    }
    /** @type {LoginGroup[]} */
    const groups = [];
    for (const [origin, logins] of byOrigin) groups.push({ origin, host: hostOfOrigin(origin), logins: [...logins].sort((a, b) => a.username.localeCompare(b.username)) });
    groups.sort((a, b) => a.host.localeCompare(b.host));
    return groups;
  });

  /** Which field focus the offers belong to, so a late read does not answer a later field. */
  _generation = 0;
  /** @type {ReturnType<typeof setTimeout> | null} */
  _promptTimer = null;
  /** @type {Array<(allowed: boolean) => void>} */
  _gateWaiters = [];

  constructor() {
    super("passwords");
  }

  connected() {
    this.$own(navigation.layer({
      priority: LAYER.sheet,
      back: () => {
        if (this.pinSheet.peek() !== null) {
          this.cancelPin();
          return true;
        }
        if (this.prompt.peek() !== null) {
          this.answer("dismiss");
          return true;
        }
        return this.back();
      },
      home: () => {
        if (this.prompt.peek() !== null) this.answer("dismiss");
        if (this.pinSheet.peek() !== null) this.cancelPin();
      },
    }));
    this.$own(() => {
      if (this._promptTimer !== null) clearTimeout(this._promptTimer);
    });
    return null;
  }

  /**
   * A frame's field took or lost the focus: on a savable login origin, the strip offers its saved
   * logins and, when it is a new password or the site has none, a strong one.
   * @param {boolean} editing
   * @param {string} origin
   * @param {LoginRole} role
   * @param {LoginTarget} target
   */
  async field(editing, origin, role, target) {
    if (!editing || role === "") {
      this._generation += 1;
      keyboard.clearLogins();
      return;
    }
    if (!savableOrigin(origin)) {
      keyboard.showLogins([], null);
      return;
    }
    const generation = ++this._generation;
    /** @type {SavedLogin[]} */
    let logins = [];
    try {
      logins = await backend().call.logins(origin);
    } catch {
      logins = [];
    }
    if (generation !== this._generation) return;
    const recent = [...logins].sort((a, b) => b.used - a.used).slice(0, 2);
    /** @type {LoginOfferEntry[]} */
    const offers = recent.map((login) => ({ text: loginLabel(login, t("passwords.savedPassword")), kind: "login", id: login.id }));
    if (role === "new-password" || logins.length === 0) offers.unshift({ text: t("passwords.strong"), kind: "strong" });
    const chosen = recent;
    keyboard.showLogins(offers, offers.length === 0 ? null : (index) => void this._pick(offers[index], chosen, origin, role, target));
  }

  /**
   * @param {LoginOfferEntry | undefined} offer
   * @param {SavedLogin[]} saved
   * @param {string} origin
   * @param {LoginRole} role
   * @param {LoginTarget} target
   */
  async _pick(offer, saved, origin, role, target) {
    if (offer === undefined) return;
    if (offer.kind === "strong") {
      const password = strongPassword();
      const result = await this._run(target, { origin, username: "", password }, { mode: "strong" });
      if (result === null || !result.filled) return;
      try {
        await backend().call.saveLogin(origin, result?.username ?? "", password);
      } catch {}
      void this.load();
      return;
    }
    const login = saved.find((one) => one.id === offer.id);
    if (login === undefined) return;
    let password = null;
    try {
      password = await backend().call.loginPassword(login.id);
    } catch {
      password = null;
    }
    if (password === null) return;
    await this._run(target, { origin, username: login.username, password }, { mode: "login", fromUsername: role === "username" });
  }

  /**
   * @param {LoginTarget} target
   * @param {{ origin: string, username: string, password: string }} login
   * @param {{ mode: "login" | "strong", fromUsername?: boolean }} options
   * @returns {Promise<FillResult | null>}
   */
  async _run(target, login, options) {
    try {
      return await target.fill(login, options);
    } catch {
      return null;
    }
  }

  /**
   * A site sent a login: ask whether to save it, or to update the one saved with that username.
   * The password waits in memory for the answer, at most two minutes.
   * @param {string} origin
   * @param {{ username: string, password: string }} login
   */
  async sentLogin(origin, login) {
    if (!savableOrigin(origin) || login.password.length === 0) return;
    /** @type {LoginOffer} */
    let offer;
    try {
      offer = await backend().call.offerLogin(origin, login.username, login.password);
    } catch {
      return;
    }
    if (offer.ask === "none") return;
    this._dropPrompt();
    this.prompt.value = { origin, username: login.username, password: login.password, ask: offer.ask };
    this._promptTimer = setTimeout(() => this._dropPrompt(), PROMPT_MS);
  }

  /** @param {"save" | "update" | "never" | "dismiss"} choice */
  answer(choice) {
    const prompt = this.prompt.value;
    if (prompt === null) return;
    this._dropPrompt();
    if (choice === "save" || choice === "update") void backend().call.saveLogin(prompt.origin, prompt.username, prompt.password).catch(() => undefined);
    else if (choice === "never") void backend().call.setNeverSaveLogin(prompt.origin, true).catch(() => undefined);
    void this.load();
  }

  _dropPrompt() {
    if (this._promptTimer !== null) clearTimeout(this._promptTimer);
    this._promptTimer = null;
    this.prompt.value = null;
  }

  /** Read the logins and the never-save list for Settings. @returns {Promise<void>} */
  async load() {
    try {
      const [logins, never] = await Promise.all([backend().call.logins(""), backend().call.neverSaveLogins()]);
      this.rows.value = logins;
      this.never.value = never;
      this.loaded.value = true;
    } catch {
      this.loaded.value = true;
    }
  }

  /** Settings › Passwords opened: a new visit, so the PIN is asked again. */
  enter() {
    this.unlocked.value = false;
    this.selected.value = null;
    this.revealed.value = null;
    this.removeConfirm.value = false;
    this.pinSheet.value = null;
    this.loaded.value = false;
    void this.load();
  }

  /** Settings › Passwords left: forget what was shown. */
  leave() {
    this.selected.value = null;
    this.revealed.value = null;
    this.removeConfirm.value = false;
    this.pinSheet.value = null;
    this.unlocked.value = false;
    this._releaseGate(false);
  }

  /** @param {SavedLogin} login */
  select(login) {
    this.selected.value = login;
    this.revealed.value = null;
    this.removeConfirm.value = false;
  }

  /** @returns {boolean} whether a login was open and is now closed */
  back() {
    if (this.selected.peek() === null) return false;
    this.selected.value = null;
    this.revealed.value = null;
    this.removeConfirm.value = false;
    return true;
  }

  /** Show the open login's password, after the PIN when one is needed. @returns {Promise<void>} */
  async reveal() {
    const login = this.selected.value;
    if (login === null) return;
    const password = await this.passwordOf(login.id);
    if (password !== null) this.revealed.value = password;
  }

  hide() {
    this.revealed.value = null;
  }

  /**
   * The open login's password, for a copy, after the PIN when one is needed.
   * @returns {Promise<string | null>}
   */
  async copy() {
    const login = this.selected.value;
    if (login === null) return null;
    return this.passwordOf(login.id);
  }

  /**
   * One login's password, once this visit may see passwords; marks it used in the backend.
   * @param {string} id
   * @returns {Promise<string | null>}
   */
  async passwordOf(id) {
    if (!(await this._gate())) return null;
    try {
      return await backend().call.loginPassword(id);
    } catch {
      return null;
    }
  }

  /** Remove the open login. @returns {Promise<void>} */
  async remove() {
    const login = this.selected.value;
    if (login === null) return;
    try {
      await backend().call.removeLogin(login.id);
    } catch {}
    this.selected.value = null;
    this.revealed.value = null;
    this.removeConfirm.value = false;
    await this.load();
  }

  /**
   * Let carlOS offer logins for an origin again.
   * @param {string} origin
   * @returns {Promise<void>}
   */
  async release(origin) {
    try {
      await backend().call.setNeverSaveLogin(origin, false);
    } catch {}
    await this.load();
  }

  /** @param {string} value */
  setPin(value) {
    const sheet = this.pinSheet.value;
    if (sheet === null) return;
    this.pinSheet.value = { ...sheet, error: "" };
    this._pin = sheet.kind === "pin" ? value.replace(/[^0-9]/g, "") : value.normalize("NFC");
  }

  /** @type {string} */
  _pin = "";

  /** @returns {Promise<void>} */
  async submitPin() {
    const sheet = this.pinSheet.value;
    if (sheet === null || sheet.busy) return;
    this.pinSheet.value = { ...sheet, busy: true, error: "" };
    try {
      const answer = await backend().call.unlock(this._pin);
      const allowed = answer.ok === true;
      if (allowed) {
        this.unlocked.value = true;
        this._pin = "";
        this.pinSheet.value = null;
        this._releaseGate(true);
      } else this.pinSheet.value = { ...sheet, busy: false, error: t(pinWords("passwords.settings.wrongPin", sheet.kind)) };
    } catch {
      this.pinSheet.value = { ...sheet, busy: false, error: t(pinWords("passwords.settings.wrongPin", sheet.kind)) };
    }
  }

  cancelPin() {
    this._pin = "";
    this.pinSheet.value = null;
    this._releaseGate(false);
  }

  /**
   * Whether the lock secret has been passed this visit; asks for it and waits when one is set, or
   * when identity cannot say whether one is.
   * @returns {Promise<boolean>}
   */
  async _gate() {
    if (this.unlocked.value) return true;
    const secret = await backend().call.secretKind().catch(() => null);
    const kind = secret === null ? null : secret.kind;
    if (kind === "none") return true;
    if (this.pinSheet.value === null) this.pinSheet.value = { error: kind === null ? t("passwords.settings.noAnswer") : "", busy: false, kind };
    return new Promise((resolve) => this._gateWaiters.push(resolve));
  }

  /** @param {boolean} allowed */
  _releaseGate(allowed) {
    const waiters = this._gateWaiters;
    this._gateWaiters = [];
    for (const resolve of waiters) resolve(allowed);
  }
}

export default new Passwords();
