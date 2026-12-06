/**
 * @file A keyboard package in the keyboard component's frame (docs/components.md, "The keyboard"),
 * across the keyboard's width at the height it asked for (keyboard.height). Failing its health
 * check, it gives way to carlOS's own keys, the fallback.
 */
import View from "@lightstart/light";
import { html, nothing } from "@lightstart/light/html";
import keyboardLook from "../controllers/keyboard-look.js";
import look from "../controllers/look.js";

/** The room a package has before it says how much it takes. */
const DEFAULT_HEIGHT = 280;

class KeyboardPackage extends View {
  render() {
    const pkg = keyboardLook.shown.value;
    if (pkg === null) return nothing;
    const height = keyboardLook.height.value > 0 ? keyboardLook.height.value : DEFAULT_HEIGHT;
    return html`<carlos-component-frame component="keyboard" .record=${pkg} .shown=${keyboardLook.shownId.value === pkg.id} ground=${look.packageTheme.value.ground}
      style=${"height:" + String(height) + "px"}
      @carlos-component-frame=${(/** @type {CustomEvent<import("./carlos-component-frame.js").ComponentFrameEvent>} */ event) => {
        if (event.detail.type === "failed") keyboardLook.failed(pkg.id);
      }}></carlos-component-frame>`;
  }
}

View.register("carlos-keyboard-package", KeyboardPackage);
