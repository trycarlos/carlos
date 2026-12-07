/**
 * @file How a saved login reaches a form (docs/passwords.md): code run in a frame's frames that
 * fills the focused field's form only when the frame's origin is the login's own. A value is set
 * through the native setter and followed by input and change, so a page's framework notices it;
 * the answer says whether anything was filled and the username the form now holds. The password is
 * never read from the page, so its source runs anywhere.
 */

/**
 * @typedef {{ origin: string, username: string, password: string }} Login
 * @typedef {{ mode: "login" | "strong", fromUsername?: boolean }} FillOptions
 * @typedef {{ filled: boolean, username: string }} FillResult
 */

/**
 * Fill a login into the focused field's form of the document this runs in, when the document's
 * origin is the login's: the password into its password field (for a strong password, the focused
 * one and every empty new-password field of the same form), and the username into the username
 * field, when the login came from a username field or that field is empty.
 * @param {Login} login
 * @param {FillOptions} options
 * @returns {FillResult}
 */
export function fillLogin(login, options) {
  /** @type {FillResult} */
  const nothing = { filled: false, username: "" };
  if (location.origin !== login.origin) return nothing;
  /** @param {Element | null | undefined} node */
  const input = (node) => node instanceof HTMLInputElement;
  /** @param {HTMLInputElement} node */
  const typeOf = (node) => (node.getAttribute("type") || "").toLowerCase();
  /** @param {HTMLInputElement} node @returns {import("../lib/passwords.js").LoginRole} */
  const roleOf = (node) => {
    if (!input(node)) return "";
    const type = typeOf(node);
    const auto = (node.getAttribute("autocomplete") || "").toLowerCase();
    if (type === "password") {
      if (auto.indexOf("new-password") !== -1) return "new-password";
      const form = node.form;
      if (form && form.querySelectorAll('input[type="password"]').length >= 2) return "new-password";
      return "password";
    }
    if (type === "email" || type === "text" || type === "") {
      if (auto.indexOf("username") !== -1 || auto.indexOf("email") !== -1 || type === "email") return "username";
      const form = node.form;
      if (form) {
        const fields = Array.prototype.slice.call(form.querySelectorAll("input"));
        const at = fields.indexOf(node);
        const next = at >= 0 ? fields[at + 1] : null;
        if (next && typeOf(next) === "password") return "username";
      }
    }
    return "";
  };
  /** @param {HTMLInputElement} node @param {string} value */
  const setValue = (node, value) => {
    const descriptor = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(node), "value") || Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    const setter = descriptor && descriptor.set;
    if (typeof setter === "function") setter.call(node, value);
    else node.value = value;
    node.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
    node.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
  };
  /** @type {Element | null} */
  let active = document.activeElement;
  while (active && active.shadowRoot && active.shadowRoot.activeElement) active = active.shadowRoot.activeElement;
  const focused = input(active) ? /** @type {HTMLInputElement} */ (active) : null;
  /** @type {HTMLFormElement | null} */
  const form = focused !== null ? focused.form : active instanceof Element ? (active.closest("form")) : null;
  /** @type {HTMLInputElement[]} */
  const fields = form !== null ? Array.prototype.slice.call(form.querySelectorAll("input")) : focused !== null ? [focused] : [];
  const passwords = fields.filter((node) => roleOf(node) === "password" || roleOf(node) === "new-password");
  const focusedPassword = focused !== null && (roleOf(focused) === "password" || roleOf(focused) === "new-password") ? focused : null;
  const usernameField = fields.find((node) => roleOf(node) === "username") ?? null;
  let filled = false;
  if (focusedPassword !== null) {
    setValue(focusedPassword, login.password);
    filled = true;
  }
  for (const node of passwords) {
    if (node === focusedPassword) continue;
    if (options.mode === "strong") {
      if (roleOf(node) === "new-password" && node.value === "") {
        setValue(node, login.password);
        filled = true;
      }
    } else if (focusedPassword === null && !filled) {
      setValue(node, login.password);
      filled = true;
    }
  }
  if (usernameField !== null && (options.fromUsername === true || usernameField.value === "")) {
    if (login.username.length > 0) {
      setValue(usernameField, login.username);
      filled = true;
    }
  }
  return { filled, username: usernameField !== null ? usernameField.value : "" };
}

/**
 * `fillLogin` as code a frame runs (`executeScript`) in each of its frames.
 * @param {Login} login
 * @param {FillOptions} options
 * @returns {string}
 */
export const fillCode = (login, options) => "(" + fillLogin.toString() + ")(" + JSON.stringify(login) + "," + JSON.stringify(options) + ")";

/**
 * The filled frame's result among a frame's answers (`executeScript` with allFrames), or null when
 * no frame filled anything. A wrapped answer (an Electron `{ result }`) is read too.
 * @param {unknown} answer
 * @returns {FillResult | null}
 */
export const filledInFrame = (answer) => {
  const list = Array.isArray(answer) ? answer : [answer];
  for (const raw of list) {
    const value = typeof raw === "object" && raw !== null && "result" in raw ? /** @type {Record<string, unknown>} */ (raw).result : raw;
    if (typeof value !== "object" || value === null) continue;
    const result = /** @type {Record<string, unknown>} */ (value);
    if (result.filled === true) return { filled: true, username: typeof result.username === "string" ? result.username : "" };
  }
  return null;
};
