/**
 * @file Access to the running app's router for replacing the current history entry (a started
 * session's pid route becomes its real key without adding a Back step).
 */
import { RouterCore } from "@lightstart/router/core";
import { navigate } from "@lightstart/app/web";

/** @type {RouterCore | null} */
let active = null;

const proto = /** @type {{ init: (...args: unknown[]) => unknown }} */ (/** @type {unknown} */ (RouterCore.prototype));
const originalInit = proto.init;
/** @this {RouterCore} @param {...unknown} args @returns {unknown} */
proto.init = function (...args) {
  active = this;
  return Reflect.apply(originalInit, this, args);
};

/** Replace the current history entry with `path`, keeping Back on the previous screen. @param {string} path */
export const replaceRoute = (path) => {
  if (active !== null) {
    active.replace(path);
    return;
  }
  navigate(path);
};
