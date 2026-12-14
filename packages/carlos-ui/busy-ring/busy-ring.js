/**
 * @file A thin accent arc around whatever icon it wraps, turning steadily while `busy`. Presentational:
 * the view above it decides when something is under way and hands the flag in through `busy`.
 */

import { defineComponent } from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";

export default defineComponent({
  tag: "carlos-busy-ring",
  style: true,
  props: {
    busy: T.boolean({ defaultValue: false }),
  },

  render() {
    this.toggleAttribute("data-busy", this.busy === true);
    return html`
      <span class="cbr-icon" part="carlos-busy-ring-icon"><slot></slot></span>
      <span class="cbr-ring" part="carlos-busy-ring-ring" aria-hidden="true"></span>
    `;
  },
});

/**
 * Busy ring
 *
 * @component
 * @tag carlos-busy-ring
 *
 * A thin ring in the theme's accent around an icon's box, with a small gap, turning once a second
 * while `busy`. With reduced motion it stays a full ring and pulses its opacity instead. The ring
 * is always laid out, so turning `busy` on or off never shifts the icon.
 *
 * @prop {boolean} busy Turn the ring around the icon.
 *
 * @slot - The icon the ring circles.
 *
 * @part carlos-busy-ring-icon - The icon's box.
 * @part carlos-busy-ring-ring - The arc that turns around it.
 *
 * @cssprop --carlos-busy-ring-color - The ring's colour, the theme's primary by default.
 * @cssprop --carlos-busy-ring-width - The ring's stroke width, 2px by default.
 * @cssprop --carlos-busy-ring-gap - The space between the icon's box and the ring, 4px by default.
 */
