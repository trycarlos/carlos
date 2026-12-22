/**
 * carlOS's models for a test that starts the page: kept in memory and served on the ChromiumApp's
 * port as backend.ts serves them, since the page opens its stores there before it says it is ready,
 * with the device's state (fixed readings unless the test gives its own) mirrored beside them and the
 * methods the test handled on the app (`app.handle`) answered on the same channel; serve after them.
 * The shell's own service (`shellService`) is served too unless the test registered it, as backend.ts
 * does: the page sends its frame layers through it, and a frame waits for them.
 */
import { defineApp } from "@lightstart/app";
import { defineWorker, openServedStore, serveModels, type WorkerDefinition } from "@lightstart/app/serve";
import type { Store } from "@lightstart/light/model/types.ts";
import type { Port } from "@lightstart/rpc";
import { models } from "@carlos/models/index.ts";
import { stores } from "@carlos/models/stores.ts";
import { shellService, type ChromiumApp } from "../src/app.ts";
import { ServiceHost } from "../host/host.ts";
import { READING_NAMES } from "@carlos/models/device.ts";
import { DeviceState, type DeviceParts } from "../src/device.ts";

/** A device whose readings never change: a battery at 82 %, the radios on, nothing to set. */
export const fixedDevice = (): DeviceParts => {
  const refuse = (): Promise<never> => Promise.reject(new Error("the test's device changes nothing"));
  return {
    battery: () => Promise.resolve({ present: true, level: 82, charging: "no" }),
    modem: () => Promise.resolve({ present: true, signal: 71, tech: "4G", operator: "Operator", data: true }),
    network: () => Promise.resolve({ interfaces: [], dns: [], online: true }),
    wifi: () => Promise.resolve({ present: true, on: true, connected: true, network: "Home-5G" }),
    hotspot: () => Promise.resolve({ present: false, on: false, problem: "", name: "", autoOff: true, clients: [] }),
    mobileData: () => Promise.resolve({ present: false, on: false, problem: "", carrier: { name: "", code: "" }, apn: { mode: "auto", name: "", username: "", hasPassword: false, ipType: "" } }),
    airplane: () => Promise.resolve({ present: true, on: false }),
    volume: () => Promise.resolve({ present: true, level: 40, muted: false }),
    brightness: () => Promise.resolve({ present: true, level: 60 }),
    privacy: () => Promise.resolve({ blocking: true, hosts: 0 }),
    form: () => Promise.resolve({ chassis: "laptop", virtual: false, touch: false, keyboard: true, pointer: true, mode: "desktop" }),
    session: () => Promise.resolve({ locked: true }),
    setBrightness: refuse,
    setVolume: refuse,
    setMuted: refuse,
    setWifi: refuse,
    setHotspot: refuse,
    setHotspotConfig: refuse,
    setMobileData: refuse,
    setMobileApn: refuse,
    setAirplane: refuse,
    setBlocking: refuse,
  };
};

/** Open the models in memory and serve them, with the actions given (none by default) and the device's readings, on the app's port. */
export const serveModelsOn = async (app: ChromiumApp, serve: NonNullable<WorkerDefinition["serve"]> = {}, parts: DeviceParts = fixedDevice()): Promise<{ store: Store; device: DeviceState; dispose: () => Promise<void> }> => {
  const modelApp = defineApp({ name: "carlos-os", host: "web", stores });
  const store = await openServedStore({ app: modelApp, models, memoryOnly: true });
  const device = new DeviceState(parts);
  await device.refresh(READING_NAMES);
  if (!app.routes.has("setFrameLayers")) {
    // The test's own handlers (`app.handle`, made before this) win over the service's.
    const own = new Map(app.routes);
    new ServiceHost([shellService(app)]).register(app);
    for (const [name, route] of own) app.routes.set(name, route);
  }
  const table: Record<string, (payload: unknown) => unknown> = { ...app.callTable() };
  for (const name of Object.keys(serve)) {
    const handler = serve[name];
    if (handler !== undefined) table[name] = handler;
  }
  const served = serveModels({ app: modelApp, models, port: app.port as unknown as Port, store, worker: defineWorker({ serve: table, mirror: device.mirrors() }) });
  return {
    store,
    device,
    dispose: async () => {
      served.dispose();
      await store.close();
    },
  };
};

/** Serve a session without a PIN. The page waits for the reading after each state change. */
export const serveSessionOn = async (app: ChromiumApp, actions: NonNullable<WorkerDefinition["serve"]> = {}) => {
  let locked = true;
  app.handle("lock", async () => {
    locked = true;
    await served.device.refresh(["session"]);
  });
  app.handle("unlock", async () => {
    locked = false;
    await served.device.refresh(["session"]);
    return { ok: true, wait: 0 };
  });
  const served = await serveModelsOn(app, actions, { ...fixedDevice(), session: () => Promise.resolve({ locked }) });
  return served;
};
