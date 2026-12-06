import assert from "node:assert/strict";
import test from "node:test";
import { runRuleOn } from "@lightstart/light/check/test-utils.js";
import rule from "./view-control-names.js";

/** @param {string} body */
const view = (body) => `import { html } from "@lightstart/light/html";

class V {
  render() {
    return html\`${body}\`;
  }
}
`;

test("fires on a button whose only child is an lc-icon", async () => {
  const findings = await runRuleOn(rule, { "src/views/carlos-x.js": view('<button type="button"><lc-icon name="os-x"></lc-icon></button>') });
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /<button>/);
  assert.match(findings[0].message, /aria-label/);
});

test("fires on an icon-only button drawn by an expression holding only an lc-icon", async () => {
  const findings = await runRuleOn(rule, { "src/views/carlos-x.js": view('<button type="button">${html`<lc-icon name="os-x"></lc-icon>`}</button>') });
  assert.equal(findings.length, 1);
});

test("silent on text, an expression that is text, aria-label or title", async () => {
  const findings = await runRuleOn(rule, {
    "src/views/carlos-x.js": view([
      '<button type="button">Close</button>',
      '<button type="button">${t("close")}</button>',
      '<button type="button" aria-label="Close"><lc-icon name="os-x"></lc-icon></button>',
      '<button type="button" title="Close"><lc-icon name="os-x"></lc-icon></button>',
    ].join("\n")),
  });
  assert.equal(findings.length, 0);
});

test("a button with an icon and readable text is named", async () => {
  const findings = await runRuleOn(rule, { "src/views/carlos-x.js": view('<button type="button"><lc-icon name="os-x"></lc-icon><span>Close</span></button>') });
  assert.equal(findings.length, 0);
});

test("fires on an icon-only a[href], but not on an a without href", async () => {
  const findings = await runRuleOn(rule, {
    "src/views/carlos-x.js": view('<a href="/x"><lc-icon name="os-x"></lc-icon></a><a>nothing</a>'),
  });
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /<a>/);
});

test("fires on an icon-only role control and reads a static role", async () => {
  const findings = await runRuleOn(rule, {
    "src/views/carlos-x.js": view('<span role="button"><lc-icon name="os-x"></lc-icon></span><span role="switch" aria-label="Wi-Fi"></span>'),
  });
  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /role="button"/);
});

test("fields need aria-label, aria-labelledby, title, a wrapping label or a for= label", async () => {
  const findings = await runRuleOn(rule, {
    "src/views/carlos-x.js": view([
      '<input placeholder="Name" />',
      '<input aria-label="Name" />',
      '<input title="Name" />',
      '<label>Name <input /></label>',
      '<label for="n">Name</label><input id="n" />',
      '<input type="hidden" value="x" />',
      '<select aria-label="Size"><option>A</option></select>',
      '<textarea></textarea>',
    ].join("\n")),
  });
  assert.equal(findings.length, 2);
  assert.match(findings[0].message, /<input>/);
  assert.match(findings[1].message, /<textarea>/);
});

test("lc-* controls take label, aria-label or text", async () => {
  const findings = await runRuleOn(rule, {
    "src/views/carlos-x.js": view([
      '<lc-switch label="Wi-Fi"></lc-switch>',
      '<lc-switch></lc-switch>',
      '<lc-nav-item label="Home" icon="home"></lc-nav-item>',
      '<lc-nav-item icon="home"></lc-nav-item>',
      '<lc-input aria-label="Name"></lc-input>',
      '<lc-input placeholder="Name"></lc-input>',
      '<label>Name <lc-input></lc-input></label>',
      '<lc-list-row static><span>Text</span></lc-list-row>',
      '<lc-button>Save</lc-button>',
      '<lc-button><lc-icon name="os-x"></lc-icon></lc-button>',
    ].join("\n")),
  });
  assert.equal(findings.length, 4);
  assert.match(findings[0].message, /<lc-switch>/);
  assert.match(findings[1].message, /<lc-nav-item>/);
  assert.match(findings[2].message, /<lc-input>/);
  assert.match(findings[3].message, /<lc-button>/);
});

test("ignores files outside src/views", async () => {
  const findings = await runRuleOn(rule, { "src/lib/x.js": view('<button type="button"><lc-icon name="os-x"></lc-icon></button>') });
  assert.equal(findings.length, 0);
});

test("reports each control on its own line", async () => {
  const findings = await runRuleOn(rule, {
    "src/views/carlos-x.js": view('<button type="button">a</button>\n<button type="button"><lc-icon name="os-x"></lc-icon></button>\n<button type="button"><lc-icon name="os-y"></lc-icon></button>'),
  });
  assert.equal(findings.length, 2);
  assert.equal(findings[1].line, findings[0].line + 1);
});
