/**
 * @file The script that tells the shell when a field in a frame takes or loses the focus: a console
 * line carrying the frame's token and
 * `{ "edit": true, "field": { its attributes }, "text": … }` or `{ "edit": false }`, which the
 * shell's frame hears as a console message, and a second kind of line `{ "text": … }` while the
 * field is edited. It runs in the content scripts' own world, so the page cannot read the token to
 * speak for it.
 */
import { readFieldText } from "../../attach/field-text.js";

/**
 * @param {string} token
 * @returns {string}
 */
export const fieldScript = (token) => `(() => {
  const token = ${JSON.stringify(token)};
  const read = ${readFieldText.toString()};
  const editable = (node) => node instanceof Element && (node.isContentEditable || node.matches("input:not([type]), input[type=text], input[type=search], input[type=url], input[type=email], input[type=password], input[type=number], input[type=tel], textarea"));
  const attrs = (node) => ({ tag: node.tagName.toLowerCase(), type: node.getAttribute("type") || "", inputmode: node.getAttribute("inputmode") || "", enterkeyhint: node.getAttribute("enterkeyhint") || "", autocapitalize: node.getAttribute("autocapitalize") || "", autocorrect: node.getAttribute("autocorrect") || "", spellcheck: node.getAttribute("spellcheck") || "", multiline: node instanceof HTMLTextAreaElement || node.isContentEditable, keyboard: node.getAttribute("data-keyboard") || "" });
  // Which field it is, so one that has the focus back after a touch on the keyboard is not taken for another.
  const page = Math.random().toString(36).slice(2);
  const keys = new WeakMap();
  let fields = 0;
  const keyOf = (node) => {
    if (!keys.has(node)) keys.set(node, page + "-" + (fields += 1));
    return keys.get(node);
  };
  const typeOf = (node) => (node.getAttribute("type") || "").toLowerCase();
  const roleOf = (node) => {
    if (!(node instanceof HTMLInputElement)) return "";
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
        const inputs = Array.prototype.slice.call(form.querySelectorAll("input"));
        const at = inputs.indexOf(node);
        const next = at >= 0 ? inputs[at + 1] : null;
        if (next && typeOf(next) === "password") return "username";
      }
    }
    return "";
  };
  const usernameOf = (form) => {
    if (!form) return "";
    for (const input of form.querySelectorAll("input")) if (roleOf(input) === "username") return input.value;
    return "";
  };
  // The last focused field, marked in the DOM (shared across the content script's world and the
  // page's). A tap on the on-screen keyboard takes the focus from the frame and the frame element's
  // focus does not give it back to the page inside, so the keys find the field through this mark.
  const mark = (node) => {
    for (const old of document.querySelectorAll("[data-carlos-field]")) if (old !== node) old.removeAttribute("data-carlos-field");
    node.setAttribute("data-carlos-field", "");
  };
  let pending = false;
  let lastText = "";
  const report = (node) => {
    mark(node);
    lastText = "";
    console.log(token + JSON.stringify({ edit: true, field: Object.assign(attrs(node), { key: keyOf(node) }), text: read(node), origin: location.origin, role: roleOf(node) }));
  };
  const activeNode = () => {
    let node = document.activeElement;
    while (node && node.shadowRoot && node.shadowRoot.activeElement) node = node.shadowRoot.activeElement;
    return node;
  };
  const sendText = () => {
    pending = false;
    let node = activeNode();
    if (!editable(node)) node = document.querySelector("[data-carlos-field]");
    if (!editable(node)) return;
    const text = read(node);
    if (!text) return;
    const line = JSON.stringify({ text: text, origin: location.origin });
    if (line === lastText) return;
    lastText = line;
    console.log(token + line);
  };
  const queueText = () => {
    if (pending) return;
    pending = true;
    setTimeout(sendText, 0);
  };
  addEventListener("focusin", (event) => {
    if (editable(event.target)) report(event.target);
  }, true);
  addEventListener("focusout", (event) => {
    if (editable(event.target)) console.log(token + JSON.stringify({ edit: false, origin: location.origin }));
  }, true);
  addEventListener("input", queueText, true);
  document.addEventListener("selectionchange", queueText);
  const sent = [];
  const sendLogin = (form) => {
    if (!form) return;
    let password = "";
    for (const input of form.querySelectorAll('input[type="password"]')) if (input.value) { password = input.value; break; }
    if (!password) return;
    const username = usernameOf(form);
    const key = JSON.stringify([username, password]);
    if (sent.indexOf(key) !== -1) return;
    sent.push(key);
    console.log(token + JSON.stringify({ login: { username: username, password: password }, origin: location.origin }));
  };
  document.addEventListener("submit", (event) => {
    if (event.target instanceof HTMLFormElement) sendLogin(event.target);
  }, true);
  document.addEventListener("keydown", (event) => {
    const node = event.target;
    if (event.key === "Enter" && node instanceof HTMLInputElement && typeOf(node) === "password") sendLogin(node.form);
  }, true);
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest("button, input[type=submit], input[type=image]");
    if (!button || (button instanceof HTMLButtonElement && button.type !== "submit")) return;
    sendLogin(button instanceof HTMLButtonElement ? button.form : button.closest("form"));
  }, true);
})();`;

/** @type {import("./index.js").Layer} */
export const fields = {
  name: "fields",
  descriptorName: "carlos-fields",
  world: "isolated",
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: true,
  kinds: ["tab", "private", "site", "app"],
  replaces: [],
  wraps: [],
  listens: ["focusin", "focusout", "input", "selectionchange", "submit", "keydown", "click"],
  answers: "console line",
  urlPatterns: (context) => context.urlPatterns ?? ["http://*/*", "https://*/*"],
  source: ({ fieldToken, token }) => fieldScript(fieldToken ?? token ?? ""),
};
