/**
 * @file Settings' Keyboard page (docs/components.md, "Choosing and replacing one"): the keyboards
 * there are, carlOS's own first and always there, and the one chosen. A layout keyboard is drawn by
 * carlOS's keyboard in the page, as fast as its own; a frame keyboard brings its own page and takes a
 * little longer a key. One that could not be used says so, and carlOS's own stands in for it.
 */
import View from "@lightstart/light";
import { key } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import keyboardLook from "../controllers/keyboard-look.js";
import { actionItem, checkIcon, group } from "./carlos-settings-parts.js";

/** @import { App } from "../../../contract.ts" */

/**
 * What the page says of a keyboard package under its name.
 * @param {App} board
 * @param {boolean} failed
 * @returns {string}
 */
const captionOf = (board, failed) => {
  if (failed) return t("settings.keyboard.failed");
  const way = board.keyboard?.mode === "frame" ? t("settings.keyboard.wayFrame") : t("settings.keyboard.wayLayout");
  return board.description.length > 0
    ? t("settings.keyboard.withDescription", { description: board.description, way })
    : t("settings.keyboard.caption", { way });
};

class SettingsKeyboard extends View {
  render() {
    const chosen = keyboardLook.chosenId.value;
    const failed = keyboardLook.failedId.value;
    const own = actionItem("carlOS", t("settings.keyboard.ownCaption"),
      chosen === "" ? checkIcon() : null, () => void keyboardLook.setLook(""));
    const boards = keyboardLook.keyboards.value.map((board) => key(board.id, actionItem(board.name, captionOf(board, board.id === failed),
      chosen === board.id ? checkIcon() : null, () => void keyboardLook.setLook(board.id))));
    return group(t("settings.keyboard.group"), [own, ...boards]);
  }
}

View.register("carlos-settings-keyboard", SettingsKeyboard);
