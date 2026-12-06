import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import host from "../controllers/host.js";
import { capabilityText } from "../lib/capabilities.js";

class HelloRoot extends View {
  render() {
    const ready = host.ready.value;
    const message = host.message.value;
    return html`
      <main class="app">
        <header class="topbar"><h1>Hello</h1></header>
        <section class="content">
          <p>
            ${ready === null
              ? "Waiting for carlOS…"
              : `carlOS answered: ${ready.name} ${ready.version}. Granted: ${capabilityText(ready)}.`}
          </p>
          <button class="send" @click=${() => host.notify()}>Send a notification</button>
          ${message.length > 0 ? html`<p class="message">${message}</p>` : ""}
        </section>
      </main>
    `;
  }
}

View.register("hello-root", HelloRoot);
