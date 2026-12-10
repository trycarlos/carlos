/**
 * @file The window's frame: it draws whichever route the app is on, the game at `/` or a replay at
 * `/preview`, through the app's container.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";

class SolitaireApp extends View {
  render() {
    return html`<app-container></app-container>`;
  }
}

View.register("solitaire-app", SolitaireApp);
