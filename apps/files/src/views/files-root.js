import View from "@lightstart/light";
import { html } from "@lightstart/light/html";

class FilesRoot extends View {
  render() {
    return html`<app-container></app-container>`;
  }
}

View.register("files-root", FilesRoot);
