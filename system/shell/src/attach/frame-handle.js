/**
 * @file The one adapter between the page and the embedded frame element: the only code that calls
 * the ControlledFrame API or listens to its events, with the iframe fallback kept beside it. Views,
 * controllers and helpers ask a `FrameHandle` for what carlOS needs.
 */

/**
 * A frame element as the controlled-frame APIs see it.
 * @typedef {Element & {
 *   setZoom?: (zoom: number) => unknown,
 *   reload?: () => void,
 *   addContentScripts?: (scripts: unknown[]) => unknown,
 *   executeScript?: (details: { code: string, allFrames?: boolean }) => unknown,
 *   setUserAgentOverride?: (userAgent: string, metadata?: Record<string, unknown>) => unknown,
 *   getUserAgent?: () => string,
 *   canGoBack?: () => boolean | Promise<boolean>,
 *   canGoForward?: () => boolean | Promise<boolean>,
 *   forward?: () => unknown,
 *   back?: () => unknown,
 *   goBack?: () => unknown,
 *   request?: { createWebRequestInterceptor?: (options: unknown) => { addEventListener: (name: string, fn: (event: unknown) => void) => void } },
 * }} FrameElement
 */

/** @typedef {"start" | "load" | "abort" | "commit" | "console" | "newWindow" | "permission" | "error" | "gone"} FrameEventName */

/**
 * @typedef {{
 *   canRun: () => boolean,
 *   run: (code: string, options?: { allFrames?: boolean }) => unknown,
 *   canAddScripts: () => boolean,
 *   addScripts: (scripts: unknown[]) => unknown,
 *   canIntercept: () => boolean,
 *   intercept: (options: unknown, listener: (event: unknown) => void) => boolean,
 *   canReload: () => boolean,
 *   reload: () => boolean,
 *   canZoom: () => boolean,
 *   zoom: (factor: number) => unknown,
 *   resetZoom: () => void,
 *   canGoBack: () => Promise<boolean>,
 *   canGoForward: () => Promise<boolean>,
 *   back: () => Promise<boolean>,
 *   forward: () => Promise<boolean>,
 *   on: (event: FrameEventName, listener: (event: Event) => void, options?: AddEventListenerOptions) => () => void,
 *   window: () => Window | null,
 *   document: () => Document | null,
 * }} FrameHandle
 */

/** @type {Record<string, string>} */
const FRAME_EVENTS = {
  start: "loadstart",
  load: "loadstop",
  abort: "loadabort",
  commit: "loadcommit",
  console: "consolemessage",
  newWindow: "newwindow",
  permission: "permissionrequest",
  gone: "exit",
};

/** @type {Record<string, string>} */
const DOM_EVENTS = {
  start: "loadstart",
  load: "load",
  abort: "error",
  error: "error",
};

/**
 * @param {FrameElement} frame
 * @param {"canGoBack" | "canGoForward"} name
 * @returns {Promise<boolean>}
 */
const canGo = async (frame, name) => {
  const can = frame[name];
  try {
    return typeof can === "function" ? (await can.call(frame)) === true : false;
  } catch {
    return false;
  }
};

/**
 * @param {FrameElement} frame
 * @param {"back" | "forward"} direction
 * @returns {Promise<boolean>}
 */
const go = async (frame, direction) => {
  const move = direction === "back" ? frame.back ?? frame.goBack : frame.forward;
  if (typeof move !== "function") return false;
  try {
    await move.call(frame);
  } catch {
    return false;
  }
  return true;
};

/**
 * @param {Element} frame
 * @returns {frame is HTMLIFrameElement}
 */
const isIframe = (frame) => typeof HTMLIFrameElement !== "undefined" && frame instanceof HTMLIFrameElement;

/**
 * The adapter for one frame element.
 * @param {FrameElement} frame
 * @returns {FrameHandle}
 */
export const frameHandle = (frame) => ({
  canRun: () => typeof frame.executeScript === "function",
  run: (code, options = {}) => {
    const execute = frame.executeScript;
    if (typeof execute !== "function") return false;
    return execute.call(frame, options.allFrames === true ? { code, allFrames: true } : { code });
  },
  canAddScripts: () => typeof frame.addContentScripts === "function",
  addScripts: (scripts) => {
    const add = frame.addContentScripts;
    return typeof add === "function" ? add.call(frame, scripts) : false;
  },
  canIntercept: () => frame.request !== undefined && typeof frame.request.createWebRequestInterceptor === "function",
  intercept: (options, listener) => {
    const request = frame.request;
    if (request === undefined || typeof request.createWebRequestInterceptor !== "function") return false;
    const interceptor = request.createWebRequestInterceptor(options);
    interceptor.addEventListener("beforerequest", listener);
    return true;
  },
  canReload: () => typeof frame.reload === "function",
  reload: () => {
    const reload = frame.reload;
    if (typeof reload !== "function") return false;
    reload.call(frame);
    return true;
  },
  canZoom: () => typeof frame.setZoom === "function",
  zoom: (factor) => {
    const set = frame.setZoom;
    return typeof set === "function" ? set.call(frame, factor) : false;
  },
  resetZoom: () => {
    const set = frame.setZoom;
    if (typeof set !== "function") return;
    try {
      Promise.resolve(set.call(frame, 1)).catch(() => undefined);
    } catch {}
  },
  canGoBack: () => canGo(frame, "canGoBack"),
  canGoForward: () => canGo(frame, "canGoForward"),
  back: () => go(frame, "back"),
  forward: () => go(frame, "forward"),
  on: (event, listener, options) => {
    const controlled = typeof frame.executeScript === "function";
    const name = controlled ? FRAME_EVENTS[event] : DOM_EVENTS[event] ?? event;
    if (typeof name !== "string") return () => undefined;
    const capture = options?.capture;
    frame.addEventListener(name, listener, options);
    return () => frame.removeEventListener(name, listener, capture);
  },
  window: () => (isIframe(frame) ? frame.contentWindow : null),
  document: () => (isIframe(frame) ? frame.contentDocument : null),
});

/**
 * The frame element inside a view: the controlled frame, or the iframe a tab uses instead.
 * @param {{ querySelector: (selectors: string) => Element | null }} view
 * @returns {FrameElement | null}
 */
export const findFrame = (view) => /** @type {FrameElement | null} */ (view.querySelector("controlledframe, iframe"));
