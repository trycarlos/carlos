/** @file Linking the account: WhatsApp's own QR code, and how to scan it. */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import "@lightstart/qr/views/code.js";
import whatsapp from "../controllers/whatsapp.js";

class ChatsLink extends View {
  render() {
    const code = whatsapp.code.value;
    return html`<main class="chats-screen chats-link">
      <h1>${t("chats.link.title")}</h1>
      <div class="chats-code">
        ${code.length > 0 ? html`<qr-code value=${code} level="L" size="264" margin="4" label=${t("chats.link.code")}></qr-code>` : html`<span role="status">${t("chats.link.waiting")}</span>`}
      </div>
      <ol>
        <li>${t("chats.link.steps.open")}</li>
        <li>${t("chats.link.steps.menu")}</li>
        <li>${t("chats.link.steps.scan")}</li>
      </ol>
      <p class="chats-note">${t("chats.link.note")}</p>
    </main>`;
  }
}

View.register("chats-link", ChatsLink);
