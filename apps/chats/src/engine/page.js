/**
 * @file The engine as it runs inside WhatsApp Web's own page, beside wa-js: the groups of calls in
 * `calls/`, each with its budgets, behind the guard. Everything here goes over as source text, so
 * those files use nothing from outside themselves. It only reads, except `send`, which sends one
 * message the person wrote.
 */
import { chats } from "./calls/chats.js";
import { media } from "./calls/media.js";
import { messages } from "./calls/messages.js";
import { people } from "./calls/people.js";
import { door } from "./door.js";
import { waEvents } from "./events.js";
import { guard } from "./guard.js";
import { waKit } from "./kit.js";

/** What wa-js must be told before it is evaluated: no analytics, no outside link previews. */
export const WPP_CONFIG = { deviceName: false, disableGoogleAnalytics: true, googleAnalyticsId: null, linkPreviewApiServers: [], sendStatusToDevice: false, syncAllStatus: false };

const GROUPS = [chats, messages, media, people];

/** @type {Record<string, import("./kit.js").Budget>} */
export const BUDGETS = Object.assign({}, ...GROUPS.map((group) => group.budgets));

/**
 * The engine as WhatsApp Web's page runs it: an expression that takes `WPP` and answers the guarded
 * engine. The engine without its guard is not exported, so there is no way round the budgets.
 */
export const ENGINE_SOURCE = `((WPP, options) => {
  const kit = (${waKit.toString()})(WPP);
  const engine = Object.assign({ listen: (${waEvents.toString()})(WPP, kit) }, ${GROUPS.map((group) => `(${group.calls.toString()})(WPP, kit)`).join(", ")});
  return (${guard.toString()})(engine, ${JSON.stringify(BUDGETS)}, options);
})`;

/**
 * The whole script of the app's companion page (`page.js` in the bundle, made by
 * `scripts/page.js`): carlOS runs it before WhatsApp Web's own scripts, with `page`, the wire to the
 * app. wa-js starts once the document is there.
 * @param {string} wajs wa-js's own bundle
 * @returns {string}
 */
export const pageScript = (wajs) => `const start = () => {
  window.WPPConfig = ${JSON.stringify(WPP_CONFIG)};
  (() => {
${wajs}
  })();
  const engine = ${ENGINE_SOURCE}(window.WPP);
  void (${door.toString()})(page, window.WPP, engine);
};
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
else start();
`;
