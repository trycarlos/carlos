import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { parseGVariant } from "../src/gvariant.ts";
import { kindOfDevice } from "../src/bluetooth.ts";
import { recordOf } from "../host/check.ts";

const fixture = (): string => readFileSync(new URL("./fixtures/bluez-managed-scan.txt", import.meta.url), "utf8");

const record = (value: unknown): Record<string, unknown> => {
  const found = recordOf(value);
  assert.ok(found !== null, "expected an object");
  return found;
};

describe("GVariant text", () => {
  it("reads strings, numbers and booleans", () => {
    assert.equal(parseGVariant("'hello'"), "hello");
    assert.equal(parseGVariant('"a \\"quoted\\" word"'), 'a "quoted" word');
    assert.equal(parseGVariant("'it\\'s'"), "it's");
    assert.equal(parseGVariant("42"), 42);
    assert.equal(parseGVariant("-7"), -7);
    assert.equal(parseGVariant("1.5"), 1.5);
    assert.equal(parseGVariant("true"), true);
    assert.equal(parseGVariant("false"), false);
  });

  it("reads the typed literals gdbus prints", () => {
    assert.equal(parseGVariant("uint16 76"), 76);
    assert.equal(parseGVariant("byte 0x10"), 16);
    assert.equal(parseGVariant("int16 -60"), -60);
    assert.equal(parseGVariant("uint32 7077888"), 7077888);
    assert.equal(parseGVariant("objectpath '/org/bluez/hci0'"), "/org/bluez/hci0");
  });

  it("reads arrays, dictionaries, variants and tuples", () => {
    assert.deepEqual(parseGVariant("['a', 'b']"), ["a", "b"]);
    assert.deepEqual(parseGVariant("[]"), []);
    assert.deepEqual(parseGVariant("{'a': <uint16 1>, uint16 2: <'b'>}"), { a: 1, "2": "b" });
    assert.deepEqual(parseGVariant("<[byte 0x01, byte 0x02]>"), [1, 2]);
    assert.deepEqual(parseGVariant("(true, 'x',)"), [true, "x"]);
    assert.deepEqual(parseGVariant("()"), []);
  });

  it("ignores type annotations before a value", () => {
    assert.deepEqual(parseGVariant("@a{sv} {}"), {});
    assert.deepEqual(parseGVariant("@as []"), []);
    assert.deepEqual(parseGVariant("@ay [byte 0x01, byte 0x02]"), [1, 2]);
  });

  it("parses the managed objects captured during a real scan", () => {
    const parsed = parseGVariant(fixture());
    assert.ok(Array.isArray(parsed));
    const objects = record((parsed as unknown[])[0]);
    const adapter = record(record(objects["/org/bluez/hci0"])["org.bluez.Adapter1"]);
    assert.equal(adapter["Alias"], "BlueZ 5.86");
    assert.equal(adapter["Powered"], true);
    assert.equal(adapter["Discovering"], true);

    const found: Record<string, unknown>[] = [];
    for (const entry of Object.entries(objects)) {
      if (!entry[0].startsWith("/org/bluez/hci0/")) continue;
      const device = recordOf(record(entry[1])["org.bluez.Device1"]);
      if (device !== null) found.push(device);
    }
    assert.ok(found.length >= 20, "the captured scan found twenty or more devices");

    const headphones = found.find((device) => device["Address"] === "02:00:00:00:00:1F");
    assert.ok(headphones !== undefined, "the QCY H3 is among them");
    assert.equal(headphones["Name"], "QCY H3");
    assert.equal(headphones["Icon"], "audio-headset");
    assert.equal(headphones["Class"], 2360324);
    assert.equal(headphones["Paired"], false);
    assert.equal(headphones["RSSI"], -45);
    assert.equal(kindOfDevice(headphones), "headset");
  });
});

describe("parseGVariant's byte strings", () => {
  it("reads b'...' as its bytes, octal and letter escapes included, inside a dictionary", () => {
    const text = "({'org.bluez.MediaEndpoint1': {'UUID': <'0000110a-0000-1000-8000-00805f9b34fb'>, 'Codec': <byte 0x02>, 'Capabilities': <b'\\200\\001\\004\\202\\356'>, 'Device': <objectpath '/org/bluez/hci0/dev_D8_E3_74_12_4C_68'>}},)";
    const parsed = parseGVariant(text) as [Record<string, Record<string, unknown>>];
    const endpoint = parsed[0]["org.bluez.MediaEndpoint1"];
    assert.deepEqual(endpoint?.["Capabilities"], [128, 1, 4, 130, 238]);
    assert.equal(endpoint?.["Codec"], 2);
    assert.deepEqual(parseGVariant("b''"), []);
    assert.deepEqual(parseGVariant('b"ab\\n\\\\"'), [97, 98, 10, 92]);
  });
});
