/**
 * @file carlos-os/view-control-names: every control a view draws has an accessible name, so a
 * screen reader can say what it is. A control named only by an icon is the one this catches most.
 */
import { defineRule } from "@lightstart/light/check";
import { elements } from "@lightstart/light/check/parse/markup.js";

const ROLES = new Set(["button", "switch", "tab", "menuitem"]);

const FORM_CONTROLS = new Set(["lc-input", "lc-textarea", "lc-select", "lc-search"]);

const CONTROLS = new Set([
  "lc-switch",
  "lc-nav-item",
  "lc-tile",
  "lc-slider",
  "lc-segmented",
  "lc-list-row",
  "lc-button",
  "lc-link",
  ...FORM_CONTROLS,
]);

const LABELED = new Set([
  "lc-switch",
  "lc-nav-item",
  "lc-tile",
  "lc-slider",
  "lc-segmented",
  "lc-list-row",
  "lc-input",
  "lc-textarea",
  "lc-select",
  "lc-button",
  "lc-link",
]);

/** @param {import("@lightstart/light/check/types.ts").MarkupElement} el @param {string} name */
const attr = (el, name) => el.attrs.find((a) => a.name === name);

/** @param {import("@lightstart/light/check/types.ts").MarkupElement} el @param {string} name */
const hasAttr = (el, name) => attr(el, name) !== undefined;

/** @param {import("@lightstart/light/check/types.ts").MarkupElement} el */
const isHidden = (el) => {
  const hidden = attr(el, "aria-hidden");
  return hidden?.kind === "attr" && hidden.value === "true";
};

/**
 * The kind of accessible name this element needs: "input" for a field named by a label, "content"
 * for a control named by its text, or null when it is not a control.
 * @param {import("@lightstart/light/check/types.ts").MarkupElement} el
 * @returns {"input" | "content" | null}
 */
const controlKind = (el) => {
  if (el.tag === "input") return attr(el, "type")?.value === "hidden" ? null : "input";
  if (el.tag === "select" || el.tag === "textarea") return "input";
  if (el.tag === "button") return "content";
  if (el.tag === "a" && hasAttr(el, "href")) return "content";
  const role = attr(el, "role");
  if (role?.kind === "attr" && role.value !== null && ROLES.has(role.value)) return "content";
  if (el.tag === "lc-list-row" && hasAttr(el, "static")) return null;
  if (!CONTROLS.has(el.tag)) return null;
  return FORM_CONTROLS.has(el.tag) ? "input" : "content";
};

/** @param {import("@lightstart/light/check/types.ts").MarkupNode} node @param {string} source */
const expressionIsIcon = (node, source) => {
  if (node.kind !== "expression") return false;
  const inner = source.slice(node.offset + 2, node.end - 1).trim();
  return /^(?:html|svg)`\s*<lc-icon\b[\s\S]*<\/lc-icon>\s*`$/.test(inner)
    || /^<lc-icon\b[\s\S]*<\/lc-icon>$/.test(inner);
};

/**
 * Whether a control draws readable text of its own. An icon alone is not text; an expression is,
 * unless it is a template holding only an `<lc-icon>`.
 * @param {import("@lightstart/light/check/types.ts").MarkupElement} el
 * @param {string} source
 * @returns {boolean}
 */
const hasText = (el, source) => {
  for (const child of el.children) {
    if (child.kind === "text") {
      if (child.text.trim()) return true;
      continue;
    }
    if (child.kind === "expression") {
      if (!expressionIsIcon(child, source)) return true;
      continue;
    }
    if (child.tag === "lc-icon" || child.tag === "svg") continue;
    if (child.tag === "img" && (attr(child, "alt")?.value ?? "").trim()) return true;
    if (hasText(child, source)) return true;
  }
  return false;
};

/** @param {import("@lightstart/light/check/types.ts").MarkupElement} el */
const wrappedInLabel = (el) => {
  for (let parent = el.parent; parent !== null; parent = parent.parent)
    if (parent.tag === "label") return true;
  return false;
};

/**
 * Whether a `<label for>` in the same template names this field.
 * @param {import("@lightstart/light/check/types.ts").MarkupElement} el
 * @param {Set<string>} forValues
 */
const hasForLabel = (el, forValues) => {
  if (!["input", "select", "textarea"].includes(el.tag)) return false;
  const id = attr(el, "id")?.value;
  return id !== null && id !== undefined && forValues.has(id);
};

/**
 * Whether the control has a name a screen reader can announce.
 * @param {import("@lightstart/light/check/types.ts").MarkupElement} el
 * @param {"input" | "content"} kind
 * @param {Set<string>} forValues
 * @param {string} source
 */
const hasName = (el, kind, forValues, source) => {
  if (hasAttr(el, "aria-label") || hasAttr(el, "aria-labelledby") || hasAttr(el, "title")) return true;
  if (el.tag.startsWith("lc-") && LABELED.has(el.tag) && hasAttr(el, "label")) return true;
  if (kind === "input") return wrappedInLabel(el) || hasForLabel(el, forValues);
  return hasText(el, source);
};

/** @param {import("@lightstart/light/check/types.ts").MarkupElement} el */
const describe = (el) => {
  const role = attr(el, "role");
  const roleText = role?.kind === "attr" && role.value !== null ? ` role="${role.value}"` : "";
  return `<${el.tag}${roleText}>`;
};

export default defineRule({
  severity: "error",
  description: "A control a view draws has an accessible name",
  why: "a button or field named only by an icon is silent to a screen reader; visible text, aria-label, aria-labelledby, a title or a component's label names it, and a field may take a wrapping or for= label",
  check(ctx) {
    for (const file of ctx.files()) {
      if (!/^src\/views\/[^/]+\.[jt]s$/.test(file)) continue;
      const source = ctx.read(file) || "";
      for (const template of ctx.markup(file)) {
        const forValues = new Set();
        for (const el of elements(template)) {
          if (el.tag !== "label") continue;
          const value = attr(el, "for")?.value;
          if (value) forValues.add(value);
        }
        for (const el of elements(template)) {
          const kind = controlKind(el);
          if (kind === null || isHidden(el) || hasName(el, kind, forValues, source)) continue;
          const message = kind === "input"
            ? `this ${describe(el)} has no accessible name; give it aria-label, aria-labelledby or a wrapping or for= <label>`
            : `this ${describe(el)} has no accessible name; give it visible text, aria-label or aria-labelledby`;
          ctx.report({ file, offset: el.offset, message });
        }
      }
    }
  },
});
