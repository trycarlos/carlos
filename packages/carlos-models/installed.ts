import T from "@lightstart/light/types";
import { defineModel } from "@lightstart/light/model";
import type { ModelRow } from "@lightstart/light/model";

const installed = defineModel("installed", {
  $store: "device",
  kind: T.string({ defaultValue: "site" }),
  name: T.string({ defaultValue: "" }),
  granted: T.array({ defaultValue: [] }),
  refused: T.array({ defaultValue: [] }),
  start: T.boolean({ defaultValue: false }),
  notifications: T.boolean({ defaultValue: false }),
  addedAt: T.number({ defaultValue: 0 }),
  updatedAt: T.number({ defaultValue: 0 }),
});

/** An installed app: its record (shell/contract.ts `App`, every field kept) and what it was allowed. Adding one installs it, editing it changes what it may do, removing it uninstalls it. */
export type InstalledRow = ModelRow<typeof installed>;

export default installed;
