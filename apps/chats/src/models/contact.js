/**
 * @file A person the chats name: who wrote a message in a group, or someone in the account's address
 * book (`saved`), whom a chat can be started with. `short` is the first name.
 */
import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";

const contact = defineModel("contact", {
  name: T.string({ defaultValue: "" }),
  short: T.string({ defaultValue: "" }),
  number: T.string({ defaultValue: "" }),
  saved: T.boolean({ defaultValue: false }),
});

/** @typedef {import("@lightstart/light/model").ModelRow<typeof contact>} Contact */

export default contact;
