/**
 * @file The one door between the app and what speaks to WhatsApp. The app knows this shape only, so
 * the wa-js engine, the demo's and a test's are interchangeable. Everything crosses as plain JSON.
 */

/** @typedef {{ id: string, name: string, picture?: string, group: boolean, last?: string | undefined, lastKind?: string | undefined, lastAuthor?: string | undefined, lastMine?: boolean | undefined, at: number, unread: number, pinned: boolean, muted: boolean, archived: boolean }} ToldChat */
/** @typedef {{ id: string, chat: string, at: number, mine: boolean, author: string, kind: string, text: string, state: string, edited?: boolean, revoked?: boolean, quote?: string, preview?: string, ratio?: number | undefined, seconds?: number | undefined, levels?: number[] | undefined, reactions?: Record<string, string> }} ToldMessage */
/** @typedef {{ id: string, name: string, short?: string }} ToldContact */
/** @typedef {ToldContact & { number: string }} ToldPerson */
/**
 * What happened, as it happens. `id` and `ids` are messages'.
 * @typedef {{ kind: "message", message: ToldMessage }
 *   | { kind: "edit", id: string, text: string }
 *   | { kind: "revoke", id: string }
 *   | { kind: "ack", ids: string[], ack: number }
 *   | { kind: "reaction", id: string, author: string, emoji: string }
 *   | { kind: "chat", chat: ToldChat }
 *   | { kind: "unread", chat: string, unread: number }
 *   | { kind: "logout" }
 *   | { kind: "state", state: EngineState, code: string }} EngineEvent
 */
/**
 * How far the account has got: its page cannot run here at all (carlOS in a browser tab), it is loading, it waits to be linked (`code` is what its QR
 * code says), its chats are arriving, or it is ready.
 * @typedef {"unavailable" | "loading" | "link" | "syncing" | "ready"} EngineState
 */
/**
 * @typedef {object} Engine
 * @property {Promise<void>} ready resolves once the account is linked and its chats are loaded; a new promise each time that is lost
 * @property {(tell: (event: EngineEvent) => void) => (() => void)} listen
 * @property {() => Promise<ToldChat[]>} chats
 * @property {(person: string) => Promise<ToldChat>} find the chat with a person, made when there is none yet; it is empty until something is said
 * @property {(ids: string[]) => Promise<ToldContact[]>} contacts the names of these people, those it knows
 * @property {() => Promise<ToldPerson[]>} people everyone saved in the account's address book who has WhatsApp
 * @property {(chat: string, options: { count: number, before?: string, quiet?: boolean }) => Promise<{ messages: ToldMessage[], more: boolean }>} messages oldest first; `more` when older ones remain; `quiet` for work nobody is waiting for
 * @property {(id: string) => Promise<string>} preview a photo made small, as a data URL
 * @property {(chat: string) => Promise<string>} picture the chat's small picture as a data URL, "" when it has none to show
 * @property {(id: string, part: number) => Promise<{ type: string, parts: number, data: string }>} file a message's file (a recording, a photo whole) in base64, in as many parts as the wire needs, from 0
 * @property {(chat: string) => Promise<string>} newId the id a message about to be sent will have
 * @property {(chat: string, id: string, text: string) => Promise<{ ack: number }>} send
 * @property {(chat: string) => Promise<void>} seen the person has read this chat; the others see it as they would from any WhatsApp
 */

/** Every call the engine answers: what the wire carries, and what each engine must have. */
export const CALLS = /** @type {const} */ (["chats", "find", "seen", "messages", "preview", "picture", "file", "contacts", "people", "newId", "send"]);
