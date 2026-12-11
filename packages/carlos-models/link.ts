import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";
import type { ModelRow } from "@lightstart/light/model";
import type { Row } from "@lightstart/light/model/types.ts";

const link = defineModel("link", {
  $store: "device",
  $hooks: {
    /** A link is either "same" (by hand) or "apart" (never joined again). */
    beforeAdd: (data: Row): Row => ({ ...data, kind: data["kind"] === "apart" ? "apart" : "same" }),
    beforeEdit: (data: Row): Row => ({ ...data, ...("kind" in data ? { kind: data["kind"] === "apart" ? "apart" : "same" } : {}) }),
  },
  person: T.string({ defaultValue: "" }),
  record: T.string({ defaultValue: "" }),
  kind: T.string({ defaultValue: "same" }),
});

/** Which records make a person, and an unlink that keeps them apart (shell/src/people.ts). */
export type LinkRow = ModelRow<typeof link>;

export default link;
