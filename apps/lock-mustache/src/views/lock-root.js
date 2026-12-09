/**
 * @file The lock's root: it draws the face for the machine carlOS says it is on, the phone's
 * stacked face or the desktop's, each kept in its own component.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";
import lock from "../controllers/lock.js";
import { faceOf } from "../lib/look.js";

class LockRoot extends View {
  render() {
    const face = faceOf(lock.mode.value);
    return face === "lock-face-desktop" ? html`<lock-face-desktop></lock-face-desktop>` : html`<lock-face></lock-face>`;
  }
}

View.register("lock-root", LockRoot);
