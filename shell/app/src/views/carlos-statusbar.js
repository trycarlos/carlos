import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { withPointerDrag } from "@lightstart/components/mixins/pointer-drag.js";
import clock from "../controllers/clock.js";
import device from "../controllers/device.js";
import notifications from "../controllers/notifications.js";
import permissions from "../controllers/permissions.js";
import quick from "../controllers/quick.js";
import { liftVelocity } from "../lib/quick-pull.js";
import { permissionOf } from "../lib/permissions.js";
import { clockText } from "../lib/time.js";

const StatusBarBase = View.createClass("carlos-statusbar", { mixins: [withPointerDrag({})] });

class StatusBar extends StatusBarBase {
  static $trackRender = true;
  static $methodHooks = true;

  /** @type {{ following: boolean, onBar: boolean } | null} */
  _pull = null;
  /** @type {{ y: number, at: number, velocity: number } | null} */
  _last = null;

  /** @param {{ y: number }} start */
  onDragStart({ y }) {
    // A tap opens quick settings only on the bar itself, not in the band under it (shell.css).
    this._pull = { following: false, onBar: y <= this.getBoundingClientRect().bottom };
    this._last = { y, at: performance.now(), velocity: 0 };
  }

  /** @param {{ dy: number, y: number }} move */
  onDragMove({ dy, y }) {
    const pull = this._pull;
    if (pull === null) return;
    if (!pull.following && dy > 8 && quick.pullBegin()) pull.following = true;
    if (pull.following) quick.pullMove(dy);
    const last = this._last;
    const now = performance.now();
    this._last = { y, at: now, velocity: last === null ? 0 : (y - last.y) / Math.max(1, now - last.at) };
  }

  /** @param {{ dx: number, dy: number, cancelled: boolean }} end */
  onDragEnd({ dx, dy, cancelled }) {
    const pull = this._pull;
    const last = this._last;
    const velocity = last === null ? 0 : liftVelocity(last.velocity, performance.now() - last.at);
    this._pull = null;
    this._last = null;
    if (pull === null) return;
    if (pull.following) {
      quick.pullEnd(cancelled ? 0 : dy, cancelled ? 0 : velocity);
      return;
    }
    const tap = Math.abs(dy) < 8 && Math.abs(dx) < 8;
    if (!cancelled && (dy >= 24 || (tap && pull.onBar))) quick.open();
  }

  render() {
    const using = [...new Set(permissions.inUse.value
      .filter((entry) => permissionOf(entry.permission)?.sign === true)
      .map((entry) => entry.permission))];
    return html`<carlos-status-bar
      time=${clockText(clock.now.value)}
      ?quiet=${notifications.quiet.value}
      .signal=${device.cell.value}
      ?wifi=${device.wifi.value}
      .battery=${device.battery.value}
      .using=${using}
    ></carlos-status-bar>`;
  }
}

View.register("carlos-statusbar", StatusBar);
