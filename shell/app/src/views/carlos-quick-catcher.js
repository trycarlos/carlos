/**
 * @file What lies under quick settings' edge while the panel is out: a tap there puts the panel
 * away, as a tap outside a sheet does, so a panel resting part way is never left over the screen.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import quick from "../controllers/quick.js";

class QuickCatcher extends View {
  render() {
    return html`<div class="qs-catcher" ?hidden=${!quick.shown.value} @pointerdown=${() => quick.close()}></div>`;
  }
}

View.register("carlos-quick-catcher", QuickCatcher);
