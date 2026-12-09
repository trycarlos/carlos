/**
 * @file Files' command bars: New folder, Rename, Delete, Search, Sort and Select on the desktop and
 * the phone, and what the selection carries on the phone.
 */
import View from "@lightstart/light";
import T from "@lightstart/light/types";
import { html } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";

/** @import { Entry } from "../../../../shell/contract.ts" */

/** @typedef {{ id: string, icon: string, short: string, long: string, primary?: boolean, disabled?: boolean }} CommandItem */
/** @typedef {{ id: string }} CommandsEvent */

class FilesCommands extends View.props({
  compact: T.boolean({ defaultValue: false }),
  variant: T.string({ defaultValue: "desktop" }),
  selectMode: T.boolean({ defaultValue: false }),
  selection: /** @type {import("@lightstart/light/types").TypeDefinition<Entry[]>} */ (T.array({ defaultValue: [] })),
  selected: /** @type {import("@lightstart/light/types").TypeDefinition<Entry | null>} */ (T.object({ attribute: false, defaultValue: null })),
}) {
  /** @returns {CommandItem[]} */
  _desktop() {
    const selected = this.selected;
    return [
      { id: "new-folder", icon: "os-plus", short: t("files.commands.newFolder"), long: t("files.commands.newFolder"), primary: true },
      { id: "rename-selected", icon: "os-notes", short: t("files.commands.rename"), long: t("files.commands.rename"), disabled: selected === null },
      { id: "delete-selected", icon: "os-x", short: t("files.commands.delete"), long: t("files.commands.delete"), disabled: selected === null },
    ];
  }

  /** @returns {CommandItem[]} */
  _compact() {
    if (this.selectMode) {
      const selection = this.selection;
      const target = selection.length === 1 ? selection[0] : undefined;
      const items = selection.length > 0
        ? [{ id: "delete-selection", icon: "os-x", short: t("files.commands.delete"), long: t("files.commands.delete") }]
        : [];
      if (target !== undefined) items.push({ id: "rename-target", icon: "os-notes", short: t("files.commands.rename"), long: t("files.commands.rename") });
      if (target !== undefined && target.kind === "folder") items.push({ id: "open-target", icon: "os-right", short: t("files.commands.open"), long: t("files.commands.open") });
      items.push({ id: "cancel-selection", icon: "os-x", short: t("files.commands.cancel"), long: t("files.commands.cancel") });
      return items;
    }
    if (this.selected === null)
      return [
        { id: "new-folder", icon: "os-plus", short: t("files.commands.newFolder"), long: t("files.commands.newFolder") },
        { id: "search", icon: "os-search", short: t("files.commands.search"), long: t("files.commands.search") },
        { id: "sort", icon: "os-list", short: t("files.commands.sort"), long: t("files.commands.sort") },
        { id: "select", icon: "os-gridview", short: t("files.commands.select"), long: t("files.commands.select") },
      ];

    return [
      { id: "open-selected", icon: "os-right", short: t("files.commands.open"), long: t("files.commands.open") },
      { id: "rename-selected", icon: "os-notes", short: t("files.commands.rename"), long: t("files.commands.rename") },
      { id: "delete-selected", icon: "os-x", short: t("files.commands.delete"), long: t("files.commands.delete") },
    ];
  }

  render() {
    if (this.variant === "compact") {
      const notice = this.selectMode ? t("files.selected", { count: this.selection.length }) : "";
      return html`<carlos-command-bar ?hidden=${!this.compact} notice=${notice} .items=${this._compact()} @command=${(/** @type {CustomEvent<CommandsEvent>} */ event) => this.$emit("carlos-files-commands", event.detail)}></carlos-command-bar>`;
    }
    return html`<carlos-command-bar ?hidden=${this.compact} .items=${this._desktop()} @command=${(/** @type {CustomEvent<CommandsEvent>} */ event) => this.$emit("carlos-files-commands", event.detail)}></carlos-command-bar>`;
  }
}

View.register("carlos-files-commands", FilesCommands);
