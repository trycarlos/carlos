/** @file A photo in a conversation: its small copy once it is on screen; a tap shows it whole. */
import { html, nothing } from "@lightstart/light/html";
import { navigate } from "@lightstart/app/web";
import { t } from "@lightstart/i18n";
import { photoPath } from "../lib/places.js";

/** @type {import("./index.js").Kind} */
export const photo = {
  text: (row) => row.text,
  draw: (row) => html`<button type="button" slot="media" class="chats-photo" style=${`aspect-ratio: ${1 / row.ratio}`} data-photo=${row.preview.length === 0 ? row.id : nothing} aria-label=${t("chats.kind.image")} @click=${() => navigate(photoPath(row.chat, row.id))}>${row.preview.length > 0 ? html`<img src=${row.preview} alt="">` : nothing}</button>`,
};
