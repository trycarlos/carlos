import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";
import type { ModelRow } from "@lightstart/light/model";
import type { Row } from "@lightstart/light/model/types.ts";

const record = defineModel("record", {
  $store: "device",
  $hooks: {
    /** A record's name is trimmed and its text kept as it came. */
    beforeAdd: (data: Row): Row => ({ ...data, name: typeof data["name"] === "string" ? data["name"].trim() : "" }),
    beforeEdit: (data: Row): Row => ({ ...data, ...("name" in data ? { name: typeof data["name"] === "string" ? data["name"].trim() : "" } : {}) }),
  },
  source: T.string({ defaultValue: "" }),
  sourceId: T.string({ defaultValue: "" }),
  person: T.string({ defaultValue: "" }),
  name: T.string({ defaultValue: "" }),
  /** How to reach the person from this card: `{ kind, value, label }`, a `tel:` value in E.164. */
  handles: T.array({ defaultValue: [] }),
  /** `{ value, label }`, the card's mail addresses. */
  emails: T.array({ defaultValue: [] }),
  picture: T.string({ defaultValue: "" }),
  birthday: T.string({ defaultValue: "" }),
  notes: T.string({ defaultValue: "" }),
  etag: T.string({ defaultValue: "" }),
  updatedAt: T.number({ defaultValue: 0 }),
});

/** One source's card as it came, before or after the system links it to a person (shell/src/people.ts). */
export type RecordRow = ModelRow<typeof record>;

export default record;
