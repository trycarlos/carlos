/** @file A person the chats name: who wrote a message in a group, and their picture. */
import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";

const contact = defineModel("contact", {
  name: T.string({ defaultValue: "" }),
  picture: T.string({ defaultValue: "" }),
});

/** @typedef {import("@lightstart/light/model").ModelRow<typeof contact>} Contact */

export default contact;
