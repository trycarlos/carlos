import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";
import type { ModelRow } from "@lightstart/light/model";

const conversation = defineModel("conversation", {
  $store: "device",
  number: T.string({ defaultValue: "" }),
  /** The other side as People names them, kept beside the number for the page. */
  name: T.string({ defaultValue: "" }),
  last: T.string({ defaultValue: "" }),
  at: T.number({ defaultValue: 0 }),
  unread: T.number({ defaultValue: 0 }),
  /** Which provider the conversation belongs to; rows from before providers were SMS. */
  provider: T.string({ defaultValue: "sms" }),
  /** The other side in the system's handle grammar (`tel:+…`, `app:whatsapp:…`). */
  handle: T.string({ defaultValue: "" }),
  /** The person People links the handle to, for the page. */
  person: T.string({ defaultValue: "" }),
  /** What the person typed and did not send yet. */
  draft: T.string({ defaultValue: "" }),
});

/** A text conversation, by the other side's number (its id); read only. */
export type ConversationRow = ModelRow<typeof conversation>;

export default conversation;
