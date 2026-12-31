import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { navigate } from "@lightstart/app/web";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import whatsapp from "../src/controllers/whatsapp.js";

/** @param {() => unknown} check */
const until = async (check) => {
  for (let i = 0; i < 300 && !check(); i += 1) await new Promise((next) => setTimeout(next, 20));
  assert.ok(check(), String(check));
};
/** @param {string} name */
const row = (name) => [...document.querySelectorAll("lc-conversation-row")].find((one) => one.textContent?.includes(name));
/** @param {string} name */
const press = (name) => row(name)?.querySelector("button")?.click();

describe("the chats in a tab", () => {
  it("lists the chats, opens one, and sends what is written", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("Beach trip");
      press("Ana Souza");
      await page.shows("Already in my bag");
      const field = document.querySelector("lc-composer textarea");
      assert.ok(field instanceof HTMLTextAreaElement);
      field.value = "On my way";
      field.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise((next) => setTimeout(next, 50));
      const send = document.querySelector("lc-composer [part~=lc-composer-send]");
      assert.ok(send instanceof HTMLButtonElement);
      send.click();
      await page.shows("On my way");
      assert.equal(field.value, "", "the composer is empty again");
    } finally {
      await page.stop();
    }
  });

  it("shows a chat's picture, and fetches and plays a voice message when it is pressed", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("Beach trip");
      const trip = () => [...document.querySelectorAll("lc-conversation-row")].find((one) => one.textContent?.includes("Beach trip"));
      await until(() => trip()?.querySelector("img")?.src.startsWith("data:image/"));
      trip()?.querySelector("button")?.click();
      await until(() => document.querySelector("lc-audio"));
      assert.equal(document.querySelectorAll("lc-audio").length, 1);
      const button = () => /** @type {HTMLButtonElement} */ (document.querySelector("lc-audio [part~=lc-audio-button]"));
      assert.equal(document.querySelector("lc-audio [part~=lc-audio-time]")?.textContent, "0:02");
      button().click();
      await until(() => button().dataset.state === "on");
      await until(() => button().dataset.state === "off");
    } finally {
      await page.stop();
    }
  });

  it("shows only people or only groups, and is on the same tab after a chat", async () => {
    const page = await openPage(manifest, { path: "/" });
    const names = () => ["Ana Souza", "Beach trip", "Dentist"].filter((name) => row(name));
    /** @param {string} label */
    const tab = (label) => /** @type {HTMLElement | undefined} */ ([...document.querySelectorAll(".chats-tabs button, .chats-tabs [role=radio], .chats-tabs [role=tab]")].find((one) => one.textContent?.trim() === label))?.click();
    try {
      await until(() => names().length === 3);
      tab("People");
      await until(() => names().join() === "Ana Souza,Dentist");
      tab("Groups");
      await until(() => names().join() === "Beach trip");
      press("Beach trip");
      await page.shows("Who is driving?");
      navigate("/");
      await until(() => document.querySelector(".chats-tabs"));
      await until(() => names().join() === "Beach trip");
      tab("All");
      await until(() => names().length === 3);
    } finally {
      await page.stop();
    }
  });

  it("says who spoke last in a group, and not elsewhere", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await until(() => row("Beach trip")?.textContent?.includes("Bruno: Who is driving?"));
      const alone = row("Dentist")?.querySelector("[part~=lc-conversation-row-last]")?.textContent;
      assert.equal(alone, "Reminder: cleaning on Thursday at 16:00");
    } finally {
      await page.stop();
    }
  });

  it("shows a photo whole over the conversation, which stays as it was when Back closes it", async () => {
    const page = await openPage(manifest, { path: "/" });
    let backs = 0;
    history.back = () => {
      backs += 1;
      navigate("/chat/trip");
    };
    try {
      const style = document.createElement("style");
      style.textContent = "lc-message-list [part~=lc-message-list-viewport] { height: 600px; overflow-y: auto; } .chats-photo { display: block; width: 260px; }";
      document.head.append(style);
      await page.shows("Beach trip");
      press("Beach trip");
      await until(() => document.querySelector(".chats-photo"));
      document.querySelector(".chats-photo")?.scrollIntoView();
      await until(() => document.querySelector(".chats-photo img"));
      const view = document.querySelector("chats-conversation");
      const viewer = () => document.querySelector("lc-image-viewer dialog");
      assert.equal(viewer()?.hasAttribute("open"), false);
      /** @type {HTMLElement} */ (document.querySelector(".chats-photo")).click();
      await until(() => viewer()?.hasAttribute("open"));
      await until(() => document.querySelector("lc-image-viewer img:not([data-waiting])"));
      history.back();
      await until(() => !viewer()?.hasAttribute("open"));
      assert.equal(document.querySelector("chats-conversation"), view, "the same view goes on");
      /** @type {HTMLElement} */ (document.querySelector(".chats-photo")).click();
      await until(() => viewer()?.hasAttribute("open"));
      /** @type {HTMLElement} */ (document.querySelector("[part~=lc-image-viewer-close]")).click();
      await until(() => !viewer()?.hasAttribute("open"));
      assert.equal(backs, 2, "closing it is going back");
    } finally {
      Reflect.deleteProperty(history, "back");
      await page.stop();
    }
  });

  it("says it needs a carlOS device where WhatsApp's page cannot run", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("Beach trip");
      whatsapp.status.value = "unavailable";
      await page.shows("Chats needs a carlOS device");
      assert.equal(document.querySelector("button[aria-label='New chat']"), null);
      assert.equal(page.text().includes("Opening WhatsApp"), false);
    } finally {
      await page.stop();
    }
  });

  it("starts a chat with someone found by name", async () => {
    const page = await openPage(manifest, { path: "/" });
    try {
      await page.shows("Beach trip");
      /** @type {HTMLElement} */ (document.querySelector("button[aria-label='New chat']")).click();
      await until(() => row("João Dias"));
      const names = () => [...document.querySelectorAll("lc-conversation-row [part~=lc-conversation-row-name]")].map((one) => one.textContent);
      assert.deepEqual(names(), ["Ana Souza", "Dentist", "Bruno Reis", "Camila Prado", "Élisa Moreau", "João Dias"]);
      const field = document.querySelector(".chats-search input");
      assert.ok(field instanceof HTMLInputElement);
      field.value = "elisa";
      field.dispatchEvent(new Event("input", { bubbles: true }));
      await until(() => names().length === 1);
      press("Élisa Moreau");
      await until(() => document.querySelector("chats-conversation h1")?.textContent === "Élisa Moreau");
      navigate("/");
      await until(() => row("Beach trip"));
      assert.equal(row("Élisa Moreau"), undefined, "nothing was said yet");
    } finally {
      await page.stop();
    }
  });
});
