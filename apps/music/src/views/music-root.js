import View from "@lightstart/light";
import { html } from "@lightstart/light/html";

class MusicRoot extends View {
  render() {
    return html`<app-container></app-container>`;
  }
}

View.register("music-root", MusicRoot);
