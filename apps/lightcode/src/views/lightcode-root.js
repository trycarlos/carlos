import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { currentRoute } from "@lightstart/app/web";
import sessions from "../controllers/sessions.js";
import { safeDecode } from "../lib/sessions.js";

class LightcodeRoot extends View {
  /** @type {(() => void) | null} */
  _visibility = null;

  firstUpdated() {
    this._syncSize();
    this._visibility = () => sessions.setDocumentHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", this._visibility);
    sessions.setDocumentHidden(document.visibilityState === "hidden");
  }

  disconnected() {
    if (this._visibility !== null) {
      document.removeEventListener("visibilitychange", this._visibility);
      this._visibility = null;
    }
    sessions.setDocumentHidden(false);
    return null;
  }

  updated() {
    this._syncSize();
  }

  _syncSize() {
    if (typeof document === "undefined") return;
    const size = sessions.compact.value ? "compact" : "expanded";
    if (document.documentElement.dataset.size !== size) document.documentElement.dataset.size = size;
  }

  _selectedId() {
    const route = currentRoute.value;
    if (route?.name !== "session") return "";
    const params = route.params ?? {};
    return safeDecode(params.computer) + "/" + safeDecode(params.key);
  }

  _detailPlaceholder() {
    const status = sessions.status.value;
    if (status === "loading")
      return html`<div class="lc-dempty">
        <span class="lc-emptyicon"><lc-icon name="rotate-cw" size="24"></lc-icon></span>
        <div class="lc-dtitle">Looking for your computers</div>
        <div class="lc-dcap">lightcode is asking carlOS’s AI host for the sessions on your paired computers.</div>
      </div>`;
    if (status === "empty")
      return html`<div class="lc-dempty">
        <span class="lc-emptyicon"><lc-icon name="terminal" size="24"></lc-icon></span>
        <div class="lc-dtitle">Pair a computer to see its sessions</div>
        <div class="lc-dcap">Once a computer is paired in Settings › AI, its lightcode sessions appear in the list beside this pane.</div>
      </div>`;
    if (status === "grant")
      return html`<div class="lc-dempty">
        <span class="lc-emptyicon"><lc-icon name="info" size="24"></lc-icon></span>
        <div class="lc-dtitle">Lightcode needs to see your paired computers' sessions</div>
        <div class="lc-dcap">Ask again in the list to see carlOS’s permission prompt for this app.</div>
      </div>`;
    if (status === "error")
      return html`<div class="lc-dempty">
        <span class="lc-emptyicon"><lc-icon name="info" size="24"></lc-icon></span>
        <div class="lc-dtitle">Sessions are unavailable</div>
        <div class="lc-dcap">lightcode couldn’t ask the AI host which sessions are open, so there is no transcript to show here.</div>
      </div>`;
    return html`<div class="lc-dempty">
      <span class="lc-emptyicon"><lc-icon name="terminal" size="24"></lc-icon></span>
      <div class="lc-dtitle">No session open</div>
      <div class="lc-dcap">Pick a session from the list to read its transcript.</div>
    </div>`;
  }

  render() {
    const route = currentRoute.value;
    const selected = this._selectedId();
    if (!sessions.compact.value)
      return html`<main class="lc-app wide">
        <aside class="lc-list-pane">
          <lightcode-sessions .selected=${selected}></lightcode-sessions>
        </aside>
        <section class="lc-detail-pane">
          ${route?.name === "session" ? html`<app-container></app-container>` : this._detailPlaceholder()}
        </section>
      </main>`;
    return html`<main class="lc-app">
      <app-container></app-container>
    </main>`;
  }
}

View.register("lightcode-root", LightcodeRoot);
