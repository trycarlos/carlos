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
});

/** A text conversation, by the other side's number (its id); read only. */
export type ConversationRow = ModelRow<typeof conversation>;

export default conversation;
