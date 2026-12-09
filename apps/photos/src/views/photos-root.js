import View from "@lightstart/light";
import { html } from "@lightstart/light/html";

class PhotosRoot extends View {
  render() {
    return html`<app-container></app-container>`;
  }
}

View.register("photos-root", PhotosRoot);
