import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import clock from "../controllers/clock.js";
import lock from "../controllers/lock.js";
import { lockDate } from "../lib/lock.js";
import { clockText } from "../lib/time.js";

/** The shell's own lock has no leaving to wait for: with no PIN it opens at once. @returns {Promise<void>} */
const unlock = async () => {
  if ((await lock.go()) === "open") lock.opened();
};

class LockFallback extends View {
  render() {
    const now = clock.now.value;
    return html`
      <div class="lock-fallback">
        <div class="lock-fallback-time">${clockText(now)}</div>
        <div class="lock-fallback-date">${lockDate(now)}</div>
        <button type="button" class="lock-fallback-unlock" @click=${() => void unlock()}>${t("lock.fallback.unlock")}</button>
      </div>
    `;
  }
}

View.register("carlos-lock-fallback", LockFallback);
