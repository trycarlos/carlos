import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import music from "../controllers/music.js";

class MusicRoot extends View {
  firstUpdated() {
    this._syncSize();
    /** @param {KeyboardEvent} event */
    const onKey = (event) => {
      if (event.code !== "Space" && event.key !== " ") return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select, button, a, [role=button]"))) return;
      event.preventDefault();
      music.toggle();
    };
    globalThis.addEventListener("keydown", onKey);
    this.$own(() => globalThis.removeEventListener("keydown", onKey));
  }

  updated() {
    this._syncSize();
  }

  _syncSize() {
    if (typeof document === "undefined") return;
    const size = music.compact.value ? "compact" : "expanded";
    if (document.documentElement.dataset.size !== size) document.documentElement.dataset.size = size;
  }

  render() {
    const size = music.compact.value ? "compact" : "expanded";
    return html`<app-container data-size=${size}></app-container>`;
  }
}

View.register("music-root", MusicRoot);
