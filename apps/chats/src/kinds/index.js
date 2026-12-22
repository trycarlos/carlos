/**
 * @file What each kind of message draws inside its bubble. A kind with more than words has a file
 * here; the others say what they are in a line.
 */
import { nothing } from "@lightstart/light/html";
import { t } from "@lightstart/i18n";
import { lineOf } from "../lib/words.js";
import { photo } from "./photo.js";
import { sound } from "./sound.js";

/** @import { Message } from "../models/message.js" */

/** @typedef {{ text: (row: Message) => string, draw: (row: Message) => import("@lightstart/light/html").TemplateValue }} Kind `text` for the bubble's words, `draw` for the rest of it */

/** @type {Kind} */
const words = { text: (row) => lineOf(row.text, row.kind), draw: () => nothing };
/** @type {Kind} */
const deleted = { text: () => t("chats.deleted"), draw: () => nothing };

/** @type {Record<string, Kind>} */
const KINDS = { image: photo, voice: sound, audio: sound };

/** @param {Message} row @returns {Kind} */
export const kindOf = (row) => row.revoked ? deleted : KINDS[row.kind] ?? words;
