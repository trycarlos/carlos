import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";
import type { ModelRow } from "@lightstart/light/model";

const message = defineModel("message", {
  $store: "device",
  number: T.string({ required: true, index: true }),
  text: T.string({ defaultValue: "" }),
  at: T.number({ defaultValue: 0 }),
  mine: T.boolean({ defaultValue: false }),
  state: T.string({ defaultValue: "" }),
  read: T.boolean({ defaultValue: false }),
  /** Which provider the message came through; rows from before providers were SMS. */
  provider: T.string({ defaultValue: "sms" }),
});

/** A text message, sent or received, by its id (what it is: the number, the time and a hash of the text); kept by the backend (shell/src/messages.ts) from the modem. */
export type MessageRow = ModelRow<typeof message>;

export default message;
