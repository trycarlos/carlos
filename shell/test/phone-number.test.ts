import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { matchNumbers, telHandle, toE164 } from "@carlos/models/phone-number.ts";

describe("toE164", () => {
  it("makes Brazilian mobiles with their 9 and landlines E.164", () => {
    assert.equal(toE164("(11) 91234-5678", "BR"), "+5511912345678");
    assert.equal(toE164("11 9 1234 5678", "BR"), "+5511912345678");
    assert.equal(toE164("11 3456-7890", "BR"), "+551134567890");
    assert.equal(toE164("1134567890", "BR"), "+551134567890");
  });

  it("drops Brazil's carrier-selection codes", () => {
    assert.equal(toE164("0 15 11 9 1234-5678", "BR"), "+5511912345678");
    assert.equal(toE164("0 21 11 91234-5678", "BR"), "+5511912345678");
    assert.equal(toE164("0 41 11 91234-5678", "BR"), "+5511912345678");
    assert.equal(toE164("0 15 11 3456-7890", "BR"), "+551134567890");
  });

  it("reads +55 and 0055 the same", () => {
    assert.equal(toE164("+55 (11) 91234-5678", "BR"), "+5511912345678");
    assert.equal(toE164("0055 11 91234-5678", "BR"), "+5511912345678");
    assert.equal(toE164("+351 912 345 678", "PT"), "+351912345678");
  });

  it("reads US numbers with and without the leading 1", () => {
    assert.equal(toE164("(202) 555-0143", "US"), "+12025550143");
    assert.equal(toE164("1-202-555-0143", "US"), "+12025550143");
    assert.equal(toE164("011 44 20 7946 0958", "US"), "+442079460958");
    assert.equal(toE164("1 202 555 0143", "CA"), "+12025550143");
  });

  it("reads the trunk prefixes of the table's countries", () => {
    assert.equal(toE164("020 7946 0958", "GB"), "+442079460958");
    assert.equal(toE164("912 345 678", "PT"), "+351912345678");
    assert.equal(toE164("06 12 34 56 78", "FR"), "+33612345678");
    assert.equal(toE164("612 34 56 78", "ES"), "+34612345678");
    assert.equal(toE164("04 1234 5678", "AU"), "+61412345678");
    assert.equal(toE164("09876543210", "IN"), "+919876543210");
    assert.equal(toE164("090-1234-5678", "JP"), "+819012345678");
    assert.equal(toE164("0170 1234567", "DE"), "+491701234567");
    assert.equal(toE164("011 1234-5678", "AR"), "+541112345678");
    assert.equal(toE164("55 1234 5678", "MX"), "+525512345678");
  });

  it("refuses short codes, USSD and junk", () => {
    assert.equal(toE164("190", "BR"), null);
    assert.equal(toE164("112", "GB"), null);
    assert.equal(toE164("*144#", "BR"), null);
    assert.equal(toE164("", "BR"), null);
    assert.equal(toE164("not a number", "BR"), null);
    assert.equal(toE164("+", "BR"), null);
    assert.equal(toE164("11 91234-5678", "ZZ"), null);
  });
});

describe("matchNumbers", () => {
  it("matches the same number written two ways", () => {
    assert.equal(matchNumbers("+55 11 91234-5678", "11 91234-5678", "BR"), true);
    assert.equal(matchNumbers("(202) 555-0143", "1-202-555-0143", "US"), true);
  });

  it("falls back to the last eight digits", () => {
    assert.equal(matchNumbers("12345678", "0012345678", "BR"), true);
    assert.equal(matchNumbers("+55 11 91234-5678", "11 91234-9999", "BR"), false);
  });
});

describe("telHandle", () => {
  it("writes E.164 when it can", () => {
    assert.equal(telHandle("11 91234-5678", "BR"), "tel:+5511912345678");
  });

  it("keeps a short code's digits and a USSD code as written", () => {
    assert.equal(telHandle("190", "BR"), "tel:190");
    assert.equal(telHandle("*144#", "BR"), "tel:*144#");
  });

  it("keeps whatever digits a number it cannot normalise has", () => {
    assert.equal(telHandle("abc 123", "BR"), "tel:123");
  });
});
