import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";
import type { ModelRow } from "@lightstart/light/model";
import type { Row } from "@lightstart/light/model/types.ts";

const person = defineModel("person", {
  $store: "device",
  $hooks: {
    /** A person's name is trimmed. */
    beforeAdd: (data: Row): Row => ({ ...data, name: typeof data["name"] === "string" ? data["name"].trim() : "" }),
    beforeEdit: (data: Row): Row => ({ ...data, ...("name" in data ? { name: typeof data["name"] === "string" ? data["name"].trim() : "" } : {}) }),
  },
  name: T.string({ defaultValue: "" }),
  sortName: T.string({ defaultValue: "" }),
  picture: T.string({ defaultValue: "" }),
  favorite: T.boolean({ defaultValue: false }),
  birthday: T.string({ defaultValue: "" }),
  notes: T.string({ defaultValue: "" }),
  me: T.boolean({ defaultValue: false }),
  createdAt: T.number({ defaultValue: 0 }),
  updatedAt: T.number({ defaultValue: 0 }),
});

/** A person the apps show, made of one or more records (shell/src/people.ts). */
export type PersonRow = ModelRow<typeof person>;

export default person;
