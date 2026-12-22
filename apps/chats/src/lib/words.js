/** @file What a message says in one line: its own words, or what it is; and a chat's line in the list. */
import { t } from "@lightstart/i18n";

/** @import { Chat } from "../models/chat.js" */

/** @type {Record<string, string>} */
const KINDS = { image: "chats.kind.image", video: "chats.kind.video", voice: "chats.kind.voice", audio: "chats.kind.audio", document: "chats.kind.document", sticker: "chats.kind.sticker", location: "chats.kind.location", contact: "chats.kind.contact", poll: "chats.kind.poll", other: "chats.kind.other", deleted: "chats.deleted" };

/** @param {string} text @param {string} kind @returns {string} */
export const lineOf = (text, kind) => {
  const word = KINDS[kind];
  return text.length > 0 || word === undefined ? text : t(word);
};

/**
 * A chat's line in the list: the draft, or what was said last and, in a group, by whom.
 * @param {Chat} row
 * @param {(author: string) => string} nameOf
 * @returns {string}
 */
export const lastOf = (row, nameOf) => {
  if (row.draft.trim().length > 0) return `${t("chats.draft")} ${row.draft}`;
  const line = lineOf(row.last, row.lastKind);
  if (!row.group || line.length === 0) return line;
  const who = row.lastMine ? t("chats.you") : nameOf(row.lastAuthor);
  return who.length > 0 ? `${who}: ${line}` : line;
};
