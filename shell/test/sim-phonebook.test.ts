/**
 * @file The SIM phonebook's decoding: a GSM and a UCS2 name, an international and a national
 * number, `*` and `#`, an empty record, a 0x81 record, the PBR's ADN file, and the helper's text.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decodeAdn, parsePbr, parseSimPhonebook } from "../src/sim-phonebook.ts";

/** A dialling character's BCD nibble. */
const nibble = (character: string): number => {
  if (/[0-9]/.test(character)) return Number(character);
  switch (character) {
    case "*":
      return 0x0a;
    case "#":
      return 0x0b;
    case "a":
      return 0x0c;
    case "b":
      return 0x0d;
    case "c":
      return 0x0e;
    default:
      return 0x0f;
  }
};

/** A number as ADN keeps it: nibbles low first, an F filler, and a leading F when odd. */
const numberBytes = (digits: string): number[] => {
  const characters = digits.split("");
  if (characters.length % 2 !== 0) characters.push("f");
  const bytes: number[] = [];
  for (let at = 0; at < characters.length; at += 2) {
    bytes.push(nibble(characters[at] ?? "f") | (nibble(characters[at + 1] ?? "f") << 4));
  }
  return bytes;
};

/** A 29-byte ADN record: a 15-byte alpha field, then TON/NPI, BCD number, CCP and extension. */
const adnRecord = (alpha: number[], digits: string, tonNpi: number): number[] => {
  const field = alpha.slice();
  while (field.length < 15) field.push(0xff);
  const number = numberBytes(digits);
  const record = [...field.slice(0, 15), 1 + number.length, tonNpi, ...number];
  while (record.length < 29) record.push(0xff);
  return record;
};

describe("sim-phonebook", () => {
  it("decodes a GSM 7-bit name with its accented letters", () => {
    const contact = decodeAdn(adnRecord([0x43, 0x61, 0x66, 0x05], "552155500164", 0x91));
    assert.deepEqual(contact, { name: "Café", number: "+552155500164" });
  });

  it("decodes a UCS2 name behind 0x80", () => {
    const contact = decodeAdn(adnRecord([0x80, 0x00, 0x4a, 0x00, 0x6f, 0x00, 0x73, 0x00, 0xe9], "552155500164", 0x91));
    assert.deepEqual(contact, { name: "José", number: "+552155500164" });
  });

  it("decodes a compressed UCS2 name behind 0x81", () => {
    const contact = decodeAdn(adnRecord([0x81, 0x00, 0x41, 0x00, 0x01, 0x02], "11999990000", 0x81));
    assert.deepEqual(contact, { name: "ABC", number: "11999990000" });
  });

  it("adds no plus to a national number", () => {
    const contact = decodeAdn(adnRecord([0x41, 0x4e, 0x41], "2133334444", 0x81));
    assert.deepEqual(contact, { name: "ANA", number: "2133334444" });
  });

  it("reads * and # from the BCD nibbles", () => {
    const contact = decodeAdn(adnRecord([0x56, 0x4f, 0x49], "*#123", 0x91));
    assert.deepEqual(contact, { name: "VOI", number: "+*#123" });
  });

  it("answers null for an empty record", () => {
    assert.equal(decodeAdn(new Array(29).fill(0xff)), null);
  });

  it("reads the ADN file id from a USIM PBR record", () => {
    const pbr = [
      0xa8, 0x0f, 0xc0, 0x03, 0x4f, 0x3a, 0x02, 0xc5, 0x03, 0x4f, 0x09, 0x01, 0xc9, 0x03, 0x4f, 0x21, 0x0c,
      0xaa, 0x05, 0xcb, 0x03, 0x4f, 0x3d, 0x10,
    ];
    assert.deepEqual(parsePbr(pbr), [0x4f3a]);
  });

  it("parses the helper's answer and its reason for having none", () => {
    const text = [
      "token abc",
      "ADN 1 41:4E:41:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:FF:07:91:55:12:55:05:10:46:FF:FF:FF:FF:FF:FF:FF",
      "USIM 2 " + "80:00:4A:00:6F:00:73:00:E9:FF:FF:FF:FF:FF:FF:07:91:55:12:55:05:10:46:FF:FF:FF:FF:FF:FF:FF",
      "",
    ].join("\n");
    const answer = parseSimPhonebook(text);
    assert.equal(answer.error, "");
    assert.equal(answer.entries.length, 2);
    assert.deepEqual(answer.entries[0], {
      phonebook: "ADN",
      record: 1,
      bytes: [0x41, 0x4e, 0x41, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x07, 0x91, 0x55, 0x12, 0x55, 0x05, 0x10, 0x46, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff],
    });
    assert.deepEqual(parseSimPhonebook("token x\nerror no-sim\n"), { entries: [], error: "no-sim" });
    assert.deepEqual(parseSimPhonebook("token x\n"), { entries: [], error: "" });
  });
});
