import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mirror, type Port } from "@lightstart/rpc";
import { DEVICE_ACTION_NAMES, READING_NAMES, readingSignal, type Reading } from "@carlos/models/device.ts";
import { DeviceState, type DeviceParts } from "../src/device.ts";
import { fixedDevice } from "./served-models.ts";

type Listener = (message: { data: unknown }) => void;

/** Two ends of an in-memory channel, as the bridge's port and the page's. */
const pair = (): [Port, Port] => {
  const heard: [Listener[], Listener[]] = [[], []];
  const end = (mine: Listener[], theirs: Listener[]): Port =>
    ({
      postMessage: (data: unknown) => {
        const copy: unknown = JSON.parse(JSON.stringify(data));
        void Promise.resolve().then(() => {
          for (const listener of theirs) listener({ data: copy });
        });
      },
      addEventListener: (name: string, listener: Listener) => {
        if (name === "message") mine.push(listener);
      },
      removeEventListener: () => undefined,
    }) as unknown as Port;
  return [end(heard[0], heard[1]), end(heard[1], heard[0])];
};

/** A page-side signal the mirror sets. */
const follower = (): { value: unknown; peek: () => unknown; subscribe: () => () => void } => {
  const signal = { value: null as unknown, peek: () => signal.value, subscribe: () => () => undefined };
  return signal;
};

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 10));

describe("the device's state", () => {
  it("reads every reading, and keeps the last value with the error when a read fails", async () => {
    let level = 82;
    let failing = false;
    const parts: DeviceParts = {
      ...fixedDevice(),
      battery: () => (failing ? Promise.reject(new Error("no power_supply")) : Promise.resolve({ present: true, level, charging: "no" })),
    };
    const device = new DeviceState(parts);
    await device.refresh(READING_NAMES);
    for (const name of READING_NAMES) assert.notEqual(device.reading(name).value, null, name + " was read");
    level = 75;
    await device.refresh(["battery"]);
    assert.deepEqual(device.reading("battery"), { value: { present: true, level: 75, charging: "no" }, error: "" });
    failing = true;
    await device.refresh(["battery"]);
    assert.deepEqual(device.reading("battery"), { value: { present: true, level: 75, charging: "no" }, error: "no power_supply" });
  });

  it("serves every device action, each answering once its reading holds the new state", async () => {
    let wifiOn = true;
    const parts: DeviceParts = {
      ...fixedDevice(),
      setVolume: (level) => Promise.resolve({ present: true, level, muted: false }),
      wifi: () => Promise.resolve({ present: true, on: wifiOn, connected: wifiOn, network: wifiOn ? "Home-5G" : "" }),
      setAirplane: (on) => {
        wifiOn = !on;
        return Promise.resolve({ present: true, on });
      },
    };
    const device = new DeviceState(parts);
    await device.refresh(READING_NAMES);
    const actions = device.actions();
    assert.deepEqual(Object.keys(actions).sort(), [...DEVICE_ACTION_NAMES].sort());
    assert.equal(await actions["device.setVolume"]?.({ level: 25 }), null);
    assert.deepEqual(device.reading("volume").value, { present: true, level: 25, muted: false });
    await assert.rejects(Promise.resolve(actions["device.setVolume"]?.({ level: "loud" })), /a level is a number/);
    await actions["device.setAirplane"]?.({ on: true });
    assert.deepEqual(device.reading("airplane").value, { present: true, on: true });
    assert.deepEqual(device.reading("wifi").value, { present: true, on: false, connected: false, network: "" }, "the radios airplane mode turns off are read again");
    await assert.rejects(Promise.resolve(actions["device.setBrightness"]?.({ level: 10 })), /changes nothing/);
    assert.deepEqual(device.reading("brightness").value, { present: true, level: 60 }, "a refused change leaves the reading as it was");
  });

  it("mirrors each reading to the page: once when the page says hello, then on each change", async () => {
    let level = 82;
    const device = new DeviceState({ ...fixedDevice(), battery: () => Promise.resolve({ present: true, level, charging: "no" }) });
    await device.refresh(READING_NAMES);
    const [backendEnd, pageEnd] = pair();
    const owned = device.mirrors();
    const installed = Object.keys(owned).map((name) => {
      const entry = owned[name];
      if (entry === undefined) throw new Error("no " + name);
      return mirror(backendEnd, name, entry.signal, { owner: true });
    });
    const battery = follower();
    const followed = mirror(pageEnd, readingSignal("battery"), battery, { owner: false });
    await settle();
    assert.equal((battery.value as Reading<{ level: number }>).value?.level, 82);
    level = 64;
    await device.refresh(["battery"]);
    await settle();
    assert.equal((battery.value as Reading<{ level: number }>).value?.level, 64);
    followed.dispose();
    for (const each of installed) each.dispose();
  });
});
