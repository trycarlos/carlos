/**
 * @file carlOS's models and the device for a tool that starts the native app: kept in memory and
 * served on the ChromiumApp's port as the backend serves them, by the demo's keeper (the page's
 * `lib/backend/demo/keeper.js`), seeded with the rows the tool gives (the demo's, from
 * `createDemoHandlers(...).rows()`, or its own), with the methods the tool handled on the app
 * (`app.handle`) answered on the same channel; the tool's `unlock` goes to the keeper as the demo's,
 * so one it answers ok takes the session reading, which starts unlocked, down. The page opens its stores
 * there before it says it is ready, so a tool serves them after its handlers and before `app.start()`.
 */
import { defineApp } from "@lightstart/app";
import { defineWorker, openServedStore, serveModels } from "@lightstart/app/serve";
import type { Port } from "@lightstart/rpc";
import { models } from "@carlos/models/index.ts";
import { stores } from "@carlos/models/stores.ts";
import type { ChromiumApp } from "../../src/app.ts";
import { demoKeeper } from "../../../shell/src/lib/backend/demo/keeper.js";
import type { DemoRows } from "../../../shell/src/lib/backend/demo/handlers.ts";

/** No rows: a tool that shows no collections. */
export const NO_ROWS: DemoRows = { projects: [], tasks: [], duties: [], contacts: [], calls: [], conversations: [], messages: [], photos: [], albums: [], tracks: [], installed: [] };

/** Serve the models and the device on the app's port, seeded with these rows; answers what stops it. */
export const serveDemoModels = async (app: ChromiumApp, rows: DemoRows = NO_ROWS, options: { onboarded?: boolean } = {}): Promise<() => Promise<void>> => {
  const modelApp = defineApp({ name: "carlos-os", host: "web", stores });
  const store = await openServedStore({ app: modelApp, models, memoryOnly: true });
  // A phone already set up, as the e2e tests seed it, so the first-use steps don't cover the shots.
  if (options.onboarded !== false) await store.add("setting", { id: "device", onboarded: true, booted: true, weather: { mode: "off", name: "", latitude: 0, longitude: 0 } });
  const calls = app.callTable();
  const unlock = calls["unlock"];
  const handlers = new Map<string, (args: unknown[]) => Promise<unknown>>(unlock === undefined ? [] : [["unlock", unlock]]);
  const keeper = demoKeeper(() => Promise.resolve({ handlers, rows }));
  const serve: Record<string, (payload: unknown) => unknown> = { ...keeper.serve, ...calls };
  const served = serveModels({ app: modelApp, models, port: app.port as unknown as Port, store, worker: defineWorker({ ...keeper, serve }) });
  return async () => {
    served.dispose();
    await store.close();
  };
};
