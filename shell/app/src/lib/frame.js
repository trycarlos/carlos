/**
 * @file What the Browser and an installed app do with a web frame: a permission request answered
 * (a download allowed, the rest denied), a new-window request read, an installed app's adapter
 * written as content scripts, and the script by which a frame says a field took the focus. What the page itself answers is in attach/frame.js.
 */
/** @import { AdapterCode } from "../../../contract.ts" */

/**
 * A frame element as the controlled-frame APIs see it.
 * @typedef {Element & {
 *   setZoom?: (zoom: number) => unknown,
 *   reload?: () => void,
 *   addContentScripts?: (scripts: unknown[]) => unknown,
 *   executeScript?: (details: { code: string, allFrames?: boolean }) => unknown,
 *   canGoBack?: () => boolean | Promise<boolean>,
 *   canGoForward?: () => boolean | Promise<boolean>,
 *   forward?: () => unknown,
 *   back?: () => unknown,
 *   goBack?: () => unknown,
 *   request?: { createWebRequestInterceptor?: (options: unknown) => { addEventListener: (name: string, fn: (event: unknown) => void) => void } },
 * }} FrameElement
 */

export const FRAME_READY = "__carlos_frame_ready__";

/**
 * The script that stops a page's `tel:`, `sms:` and `mailto:` links and tells the shell, so the
 * system's own sheet asks before anything leaves the page. It runs in the isolated world with the
 * frame's token, so a page cannot speak for another frame.
 * @param {string} token
 * @returns {string}
 */
export const linkScript = (token) => `(() => {
  const token = ${JSON.stringify(token)};
  const wanted = /^(tel|sms|mailto):/i;
  addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest("a[href]");
    if (!anchor) return;
    const href = anchor.href || anchor.getAttribute("href") || "";
    if (!wanted.test(href)) return;
    event.preventDefault();
    event.stopPropagation();
    console.log(token + JSON.stringify({ link: href, origin: location.origin }));
  }, true);
})();`;

/**
 * What a frame's console line says about a scheme link it stopped; null when the line is not the
 * frame's token's.
 * @param {string} token
 * @param {unknown} message
 * @returns {{ link: string } | null}
 */
export const schemeLine = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  let value;
  try {
    value = JSON.parse(message.slice(token.length));
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const link = /** @type {Record<string, unknown>} */ (value).link;
  if (typeof link !== "string" || link.length === 0 || link.length > 4096) return null;
  return { link };
};

/**
 * A URL's origin, or "" when it does not parse.
 * @param {string} url
 * @returns {string}
 */
export const originOfUrl = (url) => {
  try {
    return new URL(url).origin;
  } catch {
    return "";
  }
};

/**
 * A frame's permission request: a download is allowed, media when the broker allowed that frame
 * recently, everything else denied, and it is logged.
 * @param {Event} event
 * @param {(level: string, text: string) => void} log
 * @param {() => boolean} [allowMedia]
 */
export const handlePermission = (event, log, allowMedia = () => false) => {
  const ev = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (event));
  const nested = typeof ev.permissionRequest === "object" && ev.permissionRequest !== null ? /** @type {Record<string, unknown>} */ (ev.permissionRequest) : {};
  const permission = typeof ev.permission === "string" ? ev.permission : typeof nested.permission === "string" ? nested.permission : "";
  const raw = ev.request ?? nested.request;
  const request = typeof raw === "object" && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : null;
  const url = request !== null && typeof request.url === "string" ? request.url : typeof ev.url === "string" ? ev.url : "";
  const wanted = permission === "download" || (permission === "media" && allowMedia());
  if (wanted && request !== null && typeof request.allow === "function")
    try {
      /** @type {() => void} */ (request.allow)();
      log("info", "permission allowed " + permission + " " + url);
      return;
    } catch (error) {
      log("warn", "could not allow " + permission + ": " + String(error));
    }
  try {
    if (request !== null && typeof request.deny === "function") /** @type {() => void} */ (request.deny)();
    else if (request !== null && typeof request.cancel === "function") /** @type {() => void} */ (request.cancel)();
    else if (typeof ev.preventDefault === "function") /** @type {() => void} */ (ev.preventDefault)();
  } catch (error) {
    log("warn", "could not deny " + permission + ": " + String(error));
  }
  log("info", "permission denied " + permission + " " + url);
};

/**
 * A frame's new-window request: where it wants to go and, when the frame can take it, its attach.
 * @param {Event} event
 * @returns {{ url: string, attach: ((frame: Element) => unknown) | null }}
 */
export const newWindowRequest = (event) => {
  const ev = /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (event));
  const popup = typeof ev.window === "object" && ev.window !== null ? /** @type {Record<string, unknown>} */ (ev.window) : null;
  const url = popup !== null && typeof popup.targetUrl === "string" ? popup.targetUrl : typeof ev.targetUrl === "string" ? ev.targetUrl : "";
  const attach = popup !== null && typeof popup.attach === "function" ? /** @type {(frame: Element) => unknown} */ (popup.attach) : null;
  return { url, attach };
};

/**
 * An installed app's adapter as the scripts `addContentScripts` takes, matching its entry's origin.
 * @param {string} entry
 * @param {AdapterCode | null} adapter
 * @returns {unknown[]}
 */
export const adapterScripts = (entry, adapter) => {
  if (adapter === null) return [];
  let origin = "";
  try {
    origin = new URL(entry).origin;
  } catch {
    return [];
  }
  const urlPatterns = [origin + "/*"];
  const runAt = adapter.runAt === "document-start" ? "document-start" : "document-idle";
  /** @type {unknown[]} */
  const scripts = [];
  if (adapter.css.length > 0) scripts.push({ name: "carlos-app-adapter-css", css: { code: adapter.css }, urlPatterns, runAt });
  if (adapter.js.length > 0) scripts.push({ name: "carlos-app-adapter-js", js: { code: adapter.js }, urlPatterns, runAt });
  return scripts;
};

/**
 * Keeps a frame at its own size (zoom 1) inside the shell's zoomed page: Chromium remembers a zoom
 * per site, so a frame once given another keeps it across restarts unless told otherwise.
 * @param {FrameElement} frame
 */
export const resetZoom = (frame) => {
  if (typeof frame.setZoom !== "function") return;
  try {
    Promise.resolve(frame.setZoom(1)).catch(() => undefined);
  } catch {}
};

/**
 * The script that tells the shell when a field in a frame takes or loses the focus (and takes it
 * again when the page comes back into view): a console line carrying the frame's token and
 * `{ "edit": true, "field": { its attributes } }` or `{ "edit": false }`, which the shell's frame
 * hears as a console message. It runs in the
 * content scripts' own world, so the page cannot read the token to speak for it.
 * @param {string} token
 * @returns {string}
 */
export const fieldScript = (token) => `(() => {
  const token = ${JSON.stringify(token)};
  const editable = (node) => node instanceof Element && (node.isContentEditable || node.matches("input:not([type]), input[type=text], input[type=search], input[type=url], input[type=email], input[type=password], input[type=number], input[type=tel], textarea"));
  const attrs = (node) => ({ tag: node.tagName.toLowerCase(), type: node.getAttribute("type") || "", inputmode: node.getAttribute("inputmode") || "", enterkeyhint: node.getAttribute("enterkeyhint") || "", autocapitalize: node.getAttribute("autocapitalize") || "", autocorrect: node.getAttribute("autocorrect") || "", spellcheck: node.getAttribute("spellcheck") || "", multiline: node instanceof HTMLTextAreaElement || node.isContentEditable });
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
  const report = (node) => {
    mark(node);
    console.log(token + JSON.stringify({ edit: true, field: attrs(node), origin: location.origin, role: roleOf(node) }));
  };
  addEventListener("focusin", (event) => {
    if (editable(event.target)) report(event.target);
  }, true);
  addEventListener("focusout", (event) => {
    if (editable(event.target)) console.log(token + JSON.stringify({ edit: false, origin: location.origin }));
  }, true);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && editable(document.activeElement)) report(document.activeElement);
  });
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

/**
 * Whether a frame's `executeScript` answer says a field took what was typed (one answer a frame).
 * @param {unknown} answer
 * @returns {boolean}
 */
export const typedInFrame = (answer) => Array.isArray(answer) ? answer.some((one) => one === true) : answer === true;

/**
 * `fieldScript` as the content script a controlled frame is given before it navigates.
 * @param {string} token
 * @param {string[]} [urlPatterns]
 * @returns {unknown[]}
 */
export const fieldScripts = (token, urlPatterns = ["http://*/*", "https://*/*"]) => [{
  name: "carlos-fields",
  js: { code: fieldScript(token) },
  urlPatterns,
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: true,
}];

/**
 * The script that forwards the access shim's `carlos-access` events to the shell as a console line
 * carrying the frame's token, the parsed detail and the frame's real origin: the page cannot read
 * the token to speak for it (`docs/permissions.md`, "How a frame's web permission reaches the
 * broker").
 * @param {string} token
 * @returns {string}
 */
export const accessScript = (token) => `(() => {
  const token = ${JSON.stringify(token)};
  addEventListener("carlos-access", (event) => {
    const detail = event.detail;
    if (typeof detail !== "string" || detail.length > 2000) return;
    let access;
    try { access = JSON.parse(detail); } catch (error) { return; }
    console.log(token + JSON.stringify({ access, origin: location.origin }));
  }, true);
})();`;

/**
 * `accessScript` as the content script a controlled frame is given before it navigates.
 * @param {string} token
 * @param {string[]} [urlPatterns]
 * @returns {unknown[]}
 */
export const accessScripts = (token, urlPatterns = ["http://*/*", "https://*/*"]) => [{
  name: "carlos-access",
  js: { code: accessScript(token) },
  urlPatterns,
  runAt: "document-start",
  allFrames: true,
  matchAboutBlank: true,
}];

/** The permissions an access ask may want. @type {string[]} */
const ACCESS_WANT = ["camera", "microphone", "location", "clipboard-read"];

/** The uses an access stop report may name. @type {string[]} */
const ACCESS_STOP = ["camera", "microphone", "location"];

/**
 * What a frame's console line says about its access: an ask (`want`) or a use that ended
 * (`stopped`), with the frame's real origin; null when the line is not the frame's token's or
 * does not follow the shim's protocol.
 * @param {string} token
 * @param {unknown} message
 * @returns {{ origin: string, ask: { id: string, want: string[] } } | { origin: string, stopped: { id: string, permission: string } } | null}
 */
export const accessLine = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  let value;
  try {
    value = JSON.parse(message.slice(token.length));
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const record = /** @type {Record<string, unknown>} */ (value);
  const origin = record.origin;
  if (typeof origin !== "string" || origin.length === 0 || origin.length > 2048) return null;
  const access = record.access;
  if (typeof access !== "object" || access === null || Array.isArray(access)) return null;
  const detail = /** @type {Record<string, unknown>} */ (access);
  if (JSON.stringify(detail).length > 2000) return null;
  const id = detail.id;
  if (typeof id !== "string" || id.length < 1 || id.length > 64) return null;
  const want = detail.want;
  const stopped = detail.stopped;
  if (Array.isArray(want) && stopped === undefined) {
    if (want.length === 0) return null;
    /** @type {string[]} */
    const list = [];
    for (const item of want) {
      if (typeof item !== "string" || !ACCESS_WANT.includes(item) || list.includes(item)) return null;
      list.push(item);
    }
    return { origin, ask: { id, want: list } };
  }
  if (typeof stopped === "string" && want === undefined) {
    if (!ACCESS_STOP.includes(stopped)) return null;
    return { origin, stopped: { id, permission: stopped } };
  }
  return null;
};

/**
 * The `executeScript` code that answers a frame's access ask with `carlos-access-answer`.
 * @param {string} id
 * @param {boolean} allowed
 * @returns {string}
 */
export const answerCode = (id, allowed) =>
  `(() => { window.dispatchEvent(new CustomEvent("carlos-access-answer", { detail: JSON.stringify({ id: ${JSON.stringify(id)}, allowed: ${allowed === true ? "true" : "false"} }) })); })();`;

/**
 * What a frame's console line says about its fields: a field took the focus (with its attributes)
 * or one lost it; null when the line is not the frame's token's.
 * @param {string} token
 * @param {unknown} message
 * @returns {{ edit: boolean, field: import("./keyboard.js").FieldAttrs | null, origin: string, role: import("./passwords.js").LoginRole } | null}
 */
export const fieldEdit = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  try {
    const value = JSON.parse(message.slice(token.length));
    if (typeof value !== "object" || value === null || typeof value.edit !== "boolean") return null;
    const field = typeof value.field === "object" && value.field !== null ? value.field : null;
    const origin = typeof value.origin === "string" && value.origin.length <= 2048 ? value.origin : "";
    const roles = ["password", "new-password", "username"];
    const role = typeof value.role === "string" && roles.includes(value.role) ? value.role : "";
    return { edit: value.edit, field, origin, role };
  } catch {
    return null;
  }
};

/**
 * What a frame's console line says about a login it sent: its origin and the username and password
 * the form held, with none of it logged; null when the line is not the frame's token's or malformed.
 * @param {string} token
 * @param {unknown} message
 * @returns {{ origin: string, login: { username: string, password: string } } | null}
 */
export const sentLogin = (token, message) => {
  if (typeof message !== "string" || token.length === 0 || !message.startsWith(token)) return null;
  try {
    const value = JSON.parse(message.slice(token.length));
    if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
    const origin = value.origin;
    const login = value.login;
    if (typeof origin !== "string" || origin.length === 0 || origin.length > 2048) return null;
    if (typeof login !== "object" || login === null || Array.isArray(login)) return null;
    const username = login.username;
    const password = login.password;
    if (typeof username !== "string" || username.length > 512) return null;
    if (typeof password !== "string" || password.length === 0 || password.length > 4096) return null;
    return { origin, login: { username, password } };
  } catch {
    return null;
  }
};
