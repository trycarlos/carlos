/**
 * @file The prompts that ask the person before something reaches a site or an app: a permission,
 * a saved password. A group that lays out nothing of its own (`display: contents`), so each prompt
 * stacks over the shell exactly as it did as the root's own child.
 */
import View from "@lightstart/light";
import { html } from "@lightstart/light/html";

class Prompts extends View {
  connected() {
    this.style.display = "contents";
    return null;
  }

  render() {
    return html`
      <carlos-permission-prompt></carlos-permission-prompt>
      <carlos-password-prompt></carlos-password-prompt>
      <carlos-people-picker></carlos-people-picker>
      <carlos-compose-sheet></carlos-compose-sheet>
      <carlos-dial-confirm></carlos-dial-confirm>
    `;
  }
}

View.register("carlos-prompts", Prompts);
