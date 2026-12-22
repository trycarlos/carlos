/** @file The Browser's error pages: a controlled frame's load abort reason turned into the kind of
 * page, the icon, the words and the actions that answer it. */

/**
 * @typedef {"offline" | "unreachable" | "certificate" | "blocked"} ErrorKind
 * @typedef {{ key: string, values: Record<string, string> }} PageText
 * @typedef {{ id: string, key: string, solid: boolean }} PageAction
 * @typedef {{ kind: ErrorKind, icon: string, title: PageText, body: PageText, actions: PageAction[] }} ErrorPage
 */

/** @type {Readonly<Record<string, ErrorKind>>} */
const KINDS = {
  ERR_INTERNET_DISCONNECTED: "offline",
  ERR_NETWORK_CHANGED: "offline",
  ERR_NETWORK_IO_SUSPENDED: "offline",
  ERR_NAME_NOT_RESOLVED: "unreachable",
  ERR_NAME_RESOLUTION_FAILED: "unreachable",
  ERR_CONNECTION_REFUSED: "unreachable",
  ERR_CONNECTION_TIMED_OUT: "unreachable",
  ERR_CONNECTION_RESET: "unreachable",
  ERR_CONNECTION_CLOSED: "unreachable",
  ERR_TIMED_OUT: "unreachable",
  ERR_ADDRESS_UNREACHABLE: "unreachable",
  ERR_EMPTY_RESPONSE: "unreachable",
  ERR_BLOCKED_BY_CLIENT: "blocked",
  ERR_BLOCKED_BY_RESPONSE: "blocked",
  ERR_BLOCKED_BY_ADMINISTRATOR: "blocked",
};

/** @type {Readonly<Record<ErrorKind, { icon: string, title: string, body: string, actions: PageAction[] }>>} */
const PAGES = {
  offline: {
    icon: "globe",
    title: "browserErrors.offline.title",
    body: "browserErrors.offline.body",
    actions: [
      { id: "retry", key: "browserErrors.actions.retry", solid: true },
      { id: "wifi", key: "browserErrors.actions.wifi", solid: false },
    ],
  },
  unreachable: {
    icon: "globe",
    title: "browserErrors.unreachable.title",
    body: "browserErrors.unreachable.body",
    actions: [
      { id: "retry", key: "browserErrors.actions.retry", solid: true },
      { id: "back", key: "browserErrors.actions.back", solid: false },
    ],
  },
  certificate: {
    icon: "shield",
    title: "browserErrors.certificate.title",
    body: "browserErrors.certificate.body",
    actions: [
      { id: "back", key: "browserErrors.actions.back", solid: true },
      { id: "details", key: "browserErrors.actions.details", solid: false },
    ],
  },
  blocked: {
    icon: "shield",
    title: "browserErrors.blocked.title",
    body: "browserErrors.blocked.body",
    actions: [
      { id: "back", key: "browserErrors.actions.back", solid: true },
    ],
  },
};

/**
 * The name of a load abort reason, without Chromium's "net::" prefix.
 * @param {string} reason
 * @returns {string}
 */
const reasonName = (reason) => {
  const value = typeof reason === "string" ? reason.trim() : "";
  const prefix = "net::";
  return value.startsWith(prefix) ? value.slice(prefix.length) : value;
};

/**
 * The error page a load abort reason asks for, or null when it is not worth a page.
 * @param {string} reason
 * @returns {ErrorKind | null}
 */
export const errorKind = (reason) => {
  const name = reasonName(reason);
  if (name === "ERR_ABORTED") return null;
  if (name === "ERR_BAD_SSL_CLIENT_AUTH_CERT") return "certificate";
  if (name.startsWith("ERR_CERT_") || name.startsWith("ERR_SSL_")) return "certificate";
  return KINDS[name] ?? null;
};

/**
 * The error page's shape: icon, title, body and actions.
 * @param {ErrorKind} kind
 * @param {{ host?: string, online?: boolean }} [options]
 * @returns {ErrorPage}
 */
export const errorPage = (kind, options = {}) => {
  const host = options.host ?? "";
  const page = PAGES[kind];
  const values = { host };
  return {
    kind,
    icon: page.icon,
    title: { key: page.title, values },
    body: { key: page.body, values },
    actions: page.actions.map((action) => ({ ...action })),
  };
};

/**
 * The raw reason for the Details line.
 * @param {string} reason
 * @returns {string}
 */
export const detailsOf = (reason) => (typeof reason === "string" ? reason : "");
