/**
 * @file Files' status line: how many items the folder shows and what is selected, or the error.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";

class FilesStatus extends View.props({
  items: T.string({ defaultValue: "" }),
  right: T.string({ defaultValue: "" }),
  error: T.string({ defaultValue: "" }),
}) {
  render() {
    return html`
      <div class="status">
        <span>${this.items}</span>
        <span class=${"status-right" + (this.error.length > 0 ? " error" : "")}>${this.right}</span>
      </div>
    `;
  }
}

View.register("carlos-files-status", FilesStatus);
