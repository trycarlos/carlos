import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { exitText, resumeSession, tokenOf } from "../src/lib/terminal.js";

describe("the terminal's text", () => {
  it("prints the shell's exit status as the shell shows it", () => {
    assert.equal(exitText(0), "\r\n[process exited with status 0]\r\n");
    assert.equal(exitText(1), "\r\n[process exited with status 1]\r\n");
    assert.equal(exitText(-1), "\r\n[process exited with status -1]\r\n");
  });

  it("reads a theme token, or its fallback before it loads", () => {
    const styles = { getPropertyValue: (/** @type {string} */ name) => (name === "--text-color" ? "  #eef0f4 " : "") };
    assert.equal(tokenOf(styles, "--text-color", "#000000"), "#eef0f4");
    assert.equal(tokenOf(styles, "--color-surface", "#1b1e26"), "#1b1e26");
  });
});

describe("resuming a session", () => {
  it("reuses the stored id only when the backend still has that session", () => {
    assert.equal(resumeSession("session-1", true), true);
    assert.equal(resumeSession("session-1", false), false);
    assert.equal(resumeSession("", true), false);
    assert.equal(resumeSession("", false), false);
  });
});
