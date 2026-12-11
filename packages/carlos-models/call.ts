import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";
import type { ModelRow } from "@lightstart/light/model";

const call = defineModel("call", {
  $store: "device",
  provider: T.string({ defaultValue: "modem" }),
  handle: T.string({ defaultValue: "" }),
  person: T.string({ defaultValue: "" }),
  number: T.string({ defaultValue: "" }),
  name: T.string({ defaultValue: "" }),
  direction: T.string({ defaultValue: "out" }),
  missed: T.boolean({ defaultValue: false }),
  at: T.number({ defaultValue: 0 }),
  seconds: T.number({ defaultValue: 0 }),
});

/** A call in the log, newest first as the backend keeps it; read only. */
export type CallRow = ModelRow<typeof call>;

export default call;
