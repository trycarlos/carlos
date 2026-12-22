/** @file The app's frame. */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";

class ChatsRoot extends View {
  render() {
    return html`<app-container></app-container>`;
  }
}

View.register("chats-root", ChatsRoot);
