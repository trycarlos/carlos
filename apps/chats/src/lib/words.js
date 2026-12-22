/** @file What a message says in one line: its own words, or what it is. */
import { t } from "@lightstart/i18n";

/** @type {Record<string, string>} */
const KINDS = { image: "chats.kind.image", video: "chats.kind.video", voice: "chats.kind.voice", audio: "chats.kind.audio", document: "chats.kind.document", sticker: "chats.kind.sticker", location: "chats.kind.location", contact: "chats.kind.contact", poll: "chats.kind.poll", other: "chats.kind.other", deleted: "chats.deleted" };

/** @param {string} text @param {string} kind @returns {string} */
export const lineOf = (text, kind) => {
  const word = KINDS[kind];
  return text.length > 0 || word === undefined ? text : t(word);
};
