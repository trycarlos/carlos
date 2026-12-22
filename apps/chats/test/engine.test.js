import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ENGINE_SOURCE } from "../src/engine/page.js";

const memory = { getItem: () => null, setItem: () => {} };

/** @param {Record<string, unknown>} WPP */
const engineOver = (WPP) => /** @type {import("../src/lib/engine.js").Engine} */ ((0, eval)(ENGINE_SOURCE)(WPP, { memory }));

describe("the engine in WhatsApp's page", () => {
  it("hands a long recording over in parts, downloading it once", async () => {
    const bytes = Uint8Array.from({ length: 1_200_000 }, (_, i) => i % 251);
    let downloads = 0;
    const engine = engineOver({ chat: { downloadMedia: async () => {
      downloads += 1;
      return new Blob([bytes], { type: "audio/ogg; codecs=opus" });
    } } });
    const first = await engine.file("m", 0);
    assert.deepEqual([first.type, first.parts], ["audio/ogg", 3]);
    const all = first.data + (await engine.file("m", 1)).data + (await engine.file("m", 2)).data;
    assert.ok(Buffer.from(all, "base64").equals(Buffer.from(bytes)));
    assert.equal(downloads, 1);
  });

  it("tells a voice message's length and shape", async () => {
    const m = { id: { _serialized: "a", remote: "ana", fromMe: false }, t: 1, type: "ptt", duration: "4", waveform: new Uint8Array([1, 79]) };
    const engine = engineOver({ chat: { getMessages: async () => [m] } });
    const [told] = (await engine.messages("ana", { count: 5 })).messages;
    assert.deepEqual([told?.kind, told?.seconds, told?.levels], ["voice", 4, [1, 79]]);
  });

  it("answers no picture for a chat that shows none", async () => {
    const engine = engineOver({ contact: { getProfilePictureUrl: async () => undefined } });
    assert.equal(await engine.picture("ana"), "");
  });

  it("offers each saved person once, by the id WhatsApp uses now", async () => {
    const wid = (/** @type {string} */ user, /** @type {string} */ server) => ({ user, server, _serialized: `${user}@${server}` });
    const saved = [
      { id: wid("55", "c.us"), name: "Ana Lima", shortName: "Ana" },
      { id: wid("900", "lid"), phoneNumber: wid("55", "c.us"), name: "Ana Lima", shortName: "Ana" },
      { id: wid("56", "c.us"), name: "Bia" },
      { id: wid("57", "c.us"), name: "No WhatsApp", isWAContact: false },
    ];
    const engine = engineOver({ contact: { list: async () => saved } });
    assert.deepEqual(await engine.people(), [{ id: "900@lid", name: "Ana Lima", short: "Ana", number: "55" }, { id: "56@c.us", name: "Bia", short: "", number: "56" }]);
  });

  it("says who a group's last message is from", async () => {
    const last = { id: { _serialized: "m", remote: "g@g.us", fromMe: false }, author: "900@lid", t: 5, type: "chat", body: "hi" };
    const engine = engineOver({ chat: { list: async () => [{ id: { _serialized: "g@g.us", server: "g.us" }, t: 5, msgs: { last: () => last } }] } });
    const [group] = await engine.chats();
    assert.deepEqual([group?.group, group?.last, group?.lastAuthor, group?.lastMine], [true, "hi", "900@lid", false]);
  });
});
