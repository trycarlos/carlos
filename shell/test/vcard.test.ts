import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseVCards, writeVCard, type CardInput } from "../src/vcard.ts";

/** A base64 photo folded the way a card folds it: the first line with its head, the rest one space in. */
const photoLines = (head: string, data: string, width = 40): string[] => {
  const lines = [head + data.slice(0, width)];
  for (let i = width; i < data.length; i += width) lines.push(" " + data.slice(i, i + width));
  return lines;
};

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

describe("parseVCards", () => {
  it("reads a Google Contacts export: groups, TEL and EMAIL types, a folded PNG", () => {
    const text = [
      "BEGIN:VCARD",
      "VERSION:3.0",
      "PRODID:-//Google Inc//Google Contacts//EN",
      "N:Silva;Ana;;;",
      "FN:Ana Silva",
      "item1.TEL;TYPE=CELL:+55 11 91234-5678",
      "item1.X-ABLabel:_$!<Mobile>!$_",
      "EMAIL;TYPE=INTERNET;TYPE=HOME:ana@example.com",
      "BDAY:1990-05-04",
      "NOTE:Amiga da escola",
      "UID:google-ana-001",
      ...photoLines("PHOTO;ENCODING=b;TYPE=PNG:", PNG),
      "END:VCARD",
      "",
    ].join("\r\n");
    const cards = parseVCards(text);
    assert.equal(cards.length, 1);
    assert.deepEqual(cards[0], {
      uid: "google-ana-001",
      name: "Ana Silva",
      tels: [{ value: "+55 11 91234-5678", label: "mobile" }],
      emails: [{ value: "ana@example.com", label: "home" }],
      photo: "data:image/png;base64," + PNG,
      birthday: "1990-05-04",
      notes: "Amiga da escola",
    });
  });

  it("reads an iCloud vCard 4.0: TEL URIs, home types, a data URL photo", () => {
    const text = [
      "BEGIN:VCARD",
      "VERSION:4.0",
      "N:Silva;Ana;;;",
      "FN:Ana Silva",
      "TEL;TYPE=cell;VALUE=uri:tel:+55-11-91234-5678",
      "TEL;TYPE=home:+55 11 3456-7890",
      "EMAIL;TYPE=home:ana@example.com",
      "PHOTO:data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      "BDAY:--05-04",
      "NOTE:Amiga da escola",
      "UID:urn:uuid:apple-ana-001",
      "END:VCARD",
      "",
    ].join("\r\n");
    const cards = parseVCards(text);
    assert.equal(cards.length, 1);
    assert.equal(cards[0]?.name, "Ana Silva");
    assert.equal(cards[0]?.uid, "urn:uuid:apple-ana-001");
    assert.deepEqual(cards[0]?.tels, [
      { value: "+55-11-91234-5678", label: "mobile" },
      { value: "+55 11 3456-7890", label: "home" },
    ]);
    assert.deepEqual(cards[0]?.emails, [{ value: "ana@example.com", label: "home" }]);
    assert.equal(cards[0]?.photo, "data:image/jpeg;base64,/9j/4AAQSkZJRg==");
    assert.equal(cards[0]?.birthday, "--05-04");
  });

  it("reads vCard 2.1 in Portuguese: QUOTED-PRINTABLE UTF-8, iso-8859-1 and a soft break", () => {
    const text = [
      "BEGIN:VCARD",
      "VERSION:2.1",
      "N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Silva;Jos=C3=A9;;;",
      "FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Jos=C3=A9 Silva",
      "TEL;CELL:+55 21 5550-0101",
      "TEL;HOME;VOICE:+55 21 5550-0102",
      "EMAIL;PREF;INTERNET:jose@example.com",
      "NOTE;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Amigo da escola.=",
      "Continua aqui.",
      "BDAY:1985-09-10",
      "UID:old-jose",
      "END:VCARD",
      "BEGIN:VCARD",
      "VERSION:2.1",
      "N;CHARSET=ISO-8859-1;ENCODING=QUOTED-PRINTABLE:Oliveira;Jo=E3o;;;",
      "FN;CHARSET=ISO-8859-1;ENCODING=QUOTED-PRINTABLE:Jo=E3o Oliveira",
      "TEL;CELL:+55 21 5550-0202",
      "END:VCARD",
      "",
    ].join("\r\n");
    const cards = parseVCards(text);
    assert.equal(cards.length, 2);
    assert.equal(cards[0]?.name, "José Silva");
    assert.deepEqual(cards[0]?.tels, [
      { value: "+55 21 5550-0101", label: "mobile" },
      { value: "+55 21 5550-0102", label: "home" },
    ]);
    assert.deepEqual(cards[0]?.emails, [{ value: "jose@example.com", label: "other" }]);
    assert.equal(cards[0]?.notes, "Amigo da escola.Continua aqui.");
    assert.equal(cards[0]?.birthday, "1985-09-10");
    assert.equal(cards[1]?.name, "João Oliveira");
  });

  it("stops at 5,000 cards and refuses more than 5 MB", () => {
    const one = "BEGIN:VCARD\r\nVERSION:4.0\r\nFN:X\r\nEND:VCARD\r\n";
    assert.equal(parseVCards(one.repeat(5001)).length, 5000);
    assert.deepEqual(parseVCards("A".repeat(5 * 1024 * 1024 + 1)), []);
  });
});

describe("writeVCard", () => {
  it("writes vCard 4.0 folded at 75 octets and reads it back", () => {
    const card: CardInput = {
      uid: "round-trip-1",
      name: "Ana, Silva; Jr",
      tels: [
        { value: "+55 11 91234-5678", label: "mobile" },
        { value: "+55 11 3456-7890", label: "other" },
      ],
      emails: [{ value: "ana@example.com", label: "home" }],
      photo: "data:image/png;base64," + PNG,
      birthday: "1990-05-04",
      notes: "Line one\nLine two, with; punctuation",
    };
    const text = writeVCard(card);
    assert.match(text, /^BEGIN:VCARD\r\nVERSION:4\.0\r\n/);
    assert.match(text, /^FN:Ana\\, Silva\\; Jr\r$/m);
    for (const line of text.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
    assert.deepEqual(parseVCards(text), [card]);
  });
});
