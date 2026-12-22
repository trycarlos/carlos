/**
 * @file A message as the app keeps it. `chat` and `at` are one index: a conversation reads its newest rows and no more. `own`
 * is a message written in this app, the only kind it may call failed and send again. Media
 * is described here (kind, size, a small preview; a recording's length and shape) and its file is
 * fetched when the person opens it; a recording's is then a `sound`.
 */
import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";

const message = defineModel("message", {
  chat: T.string({ required: true, index: true }),
  at: T.number({ required: true }),
  mine: T.boolean({ defaultValue: false }),
  author: T.string({ defaultValue: "" }),
  kind: T.string({ defaultValue: "text" }),
  text: T.string({ defaultValue: "" }),
  state: T.string({ defaultValue: "", enum: ["", "sending", "sent", "delivered", "read", "failed"] }),
  own: T.boolean({ defaultValue: false }),
  edited: T.boolean({ defaultValue: false }),
  revoked: T.boolean({ defaultValue: false }),
  quote: T.string({ defaultValue: "" }),
  ratio: T.number({ defaultValue: 1 }),
  seconds: T.number({ defaultValue: 0 }),
  levels: T.array({ defaultValue: [] }),
  preview: T.string({ defaultValue: "" }),
  reactions: T.object({ defaultValue: {} }),
  $indexes: [{ fields: ["chat", "at"] }],
});

/** @typedef {import("@lightstart/light/model").ModelRow<typeof message>} Message */

export default message;
