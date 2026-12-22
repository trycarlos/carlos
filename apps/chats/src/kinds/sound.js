/** @file A voice message or a piece of audio, fetched when it is played. */
import { html } from "@lightstart/light/html";
import media from "../controllers/media.js";
import { lineOf } from "../lib/words.js";

/** @type {import("./index.js").Kind} */
export const sound = {
  text: (row) => row.text,
  draw: (row) => {
    const { state, src } = media.of(row.id);
    return html`<lc-audio label=${lineOf("", row.kind)} .duration=${row.seconds} .levels=${row.levels} .state=${state} .src=${src} @audio-need=${() => void media.need(row.id)}></lc-audio>`;
  },
};
