/**
 * @file An app's mark on the page's theme: the rule is `@carlos/ui/app-mark/mark.js`, and this
 * hands it the page's `tint` so a palette colour becomes the theme's own.
 */

import { markOf as markOfIn } from "@carlos/ui/app-mark/mark.js";
import { tint } from "./theme.js";

export { inkOn, luminance, MARK_FALLBACK } from "@carlos/ui/app-mark/mark.js";

/** @import { App } from "../../../contract.ts" */

/**
 * An app's mark: its picture, the icon its record names, its letters, or its name's first letter.
 * @param {App} record
 * @returns {ReturnType<typeof markOfIn>}
 */
export const markOf = (record) => markOfIn(record, tint);
