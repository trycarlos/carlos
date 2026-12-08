/**
 * @file The time zone backend's pure parts (the MCC table, the zone table, the modem's offset and
 * the link's name) and its whole reading, against a temporary tree and a fake mmcli.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { RunResult, type Runner } from "../host/run.ts";
import {
  countryFromMcc,
  countryFromOperator,
  countryZonesOf,
  entriesToZones,
  parseNetworkOffset,
  parseZoneTab,
  readZoneName,
  TimeZones,
} from "../src/timezone.ts";

const ZONE_TAB = `# country codes	coordinates	TZ	comments
BR	-2332-04637	America/Sao_Paulo	Brazil (southeast)
BR	-0351-03225	America/Noronha	Brazil (Fernando de Noronha)
BR	-0306-06015	America/Boa_Vista	Brazil (west)
PT,ES	+3843-00908	Europe/Lisbon	Portugal
GB,GG,IM,JE	+513030-0000731	Europe/London	Britain and Northern Ireland
US	+404251-0740023	America/New_York	Eastern Time
`;

const withRoot = (body: (root: string) => Promise<void> | void): Promise<void> => {
  const root = mkdtempSync(join(tmpdir(), "carlos-timezone-"));
  return Promise.resolve(body(root)).finally(() => rmSync(root, { recursive: true, force: true }));
};

const write = (path: string, body: string): void => {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, body);
};

describe("time zone data", () => {
  it("maps the mobile country codes to countries, and an operator id to its MCC", () => {
    assert.equal(countryFromMcc("724"), "BR");
    for (const mcc of ["310", "311", "312", "313", "314", "315", "316"]) assert.equal(countryFromMcc(mcc), "US");
    assert.equal(countryFromMcc("234"), "GB");
    assert.equal(countryFromMcc("235"), "GB");
    assert.equal(countryFromMcc("268"), "PT");
    assert.equal(countryFromMcc("999"), "", "an unknown or international code names no country");
    assert.equal(countryFromOperator("72405"), "BR");
    assert.equal(countryFromOperator("310260"), "US");
    assert.equal(countryFromOperator("23415"), "GB");
    assert.equal(countryFromOperator("26801"), "PT");
    assert.equal(countryFromOperator(""), "");
    assert.equal(countryFromOperator("nope"), "");
  });

  it("parses zone1970.tab's lines, countries and order", () => {
    const entries = parseZoneTab(ZONE_TAB);
    assert.deepEqual(entries[0], { zone: "America/Sao_Paulo", countries: ["BR"] });
    assert.deepEqual(entries[3], { zone: "Europe/Lisbon", countries: ["PT", "ES"] });
    assert.deepEqual(entries[4], { zone: "Europe/London", countries: ["GB", "GG", "IM", "JE"] });
    assert.deepEqual(countryZonesOf(entries, "BR"), ["America/Sao_Paulo", "America/Noronha", "America/Boa_Vista"]);
    assert.deepEqual(countryZonesOf(entries, ""), []);
  });

  it("merges a zone's countries, adds UTC and sorts by zone", () => {
    const entries = parseZoneTab(ZONE_TAB + "US\t+404251-0740023\tAmerica/New_York\tagain\n");
    const zones = entriesToZones(entries);
    const names = zones.map((entry) => entry.zone);
    assert.deepEqual(names, [...names].sort());
    assert.deepEqual(zones.find((entry) => entry.zone === "America/New_York")?.countries, ["US"]);
    assert.deepEqual(zones.find((entry) => entry.zone === "UTC"), { zone: "UTC", countries: [] });
  });

  it("reads the modem's offset, preferring the time line and falling back to the timezone one", () => {
    assert.equal(parseNetworkOffset("  Time | time: 2024-01-01T12:00:00-03:00\n | timezone: -03:00\n"), -180);
    assert.equal(parseNetworkOffset("time: 2024-01-01T12:00:00+05:30"), 330);
    assert.equal(parseNetworkOffset("timezone: -04:00"), -240);
    assert.equal(parseNetworkOffset("time: 2024-01-01T12:00:00"), null);
    assert.equal(parseNetworkOffset("no time here"), null);
    assert.equal(parseNetworkOffset(""), null);
  });

  it("takes the zone name from the link's target, else /etc/timezone", () => {
    const prefix = "/usr/share/zoneinfo/";
    assert.equal(readZoneName("/usr/share/zoneinfo/America/Sao_Paulo", "", prefix), "America/Sao_Paulo");
    assert.equal(readZoneName("", "America/Sao_Paulo\n", prefix), "America/Sao_Paulo");
    assert.equal(readZoneName("/etc/localtime", "UTC\n", prefix), "UTC");
    assert.equal(readZoneName("", "", prefix), "");
  });
});

describe("TimeZones", () => {
  const modem = (operator: string, offset: string): Runner => (command, args) => {
    if (command !== "mmcli") return Promise.resolve(new RunResult(1, "", "missing", false));
    if (args.includes("--time")) return Promise.resolve(new RunResult(0, offset, "", false));
    return Promise.resolve(new RunResult(0, JSON.stringify({ modem: { "3gpp": { "operator-id": operator } } }), "", false));
  };

  it("reads the zone, the network's country and offset, its zones and carlos-root's answer", () =>
    withRoot(async (root) => {
      const zoneInfo = join(root, "zoneinfo");
      const localtime = join(root, "localtime");
      const timezoneFile = join(root, "timezone");
      const answer = join(root, "run", "timezone.json");
      write(join(zoneInfo, "zone1970.tab"), ZONE_TAB);
      write(join(zoneInfo, "America", "Sao_Paulo"), "BR\n");
      mkdirSync(join(root, "run"), { recursive: true });
      symlinkSync(join(zoneInfo, "America", "Sao_Paulo"), localtime);
      writeFileSync(timezoneFile, "America/Sao_Paulo\n");
      writeFileSync(answer, JSON.stringify({ state: "error", message: "Could not set.", zone: "", at: 1 }));

      const zones = new TimeZones({
        zoneInfo,
        localtime,
        timezoneFile,
        answerFile: answer,
        requestsDir: join(root, "requests"),
        run: modem("72405", "  Time | time: 2024-01-01T12:00:00-03:00\n | timezone: -03:00\n"),
      });
      assert.equal(zones.currentZone(), "America/Sao_Paulo");
      const state = await zones.timeZone();
      assert.equal(state.zone, "America/Sao_Paulo");
      assert.equal(state.networkCountry, "BR");
      assert.equal(state.networkOffset, -180);
      assert.deepEqual(state.countryZones, ["America/Sao_Paulo", "America/Noronha", "America/Boa_Vista"]);
      assert.equal(state.state, "error");
      assert.equal(state.message, "Could not set.");

      const list = zones.timeZones();
      assert.deepEqual(list.map((entry) => entry.zone), [...list.map((entry) => entry.zone)].sort());
      assert.deepEqual(list.find((entry) => entry.zone === "UTC"), { zone: "UTC", countries: [] });
    }));

  it("falls back to zone.tab and to /etc/timezone when zone1970.tab and the link are missing", () =>
    withRoot(async (root) => {
      const zoneInfo = join(root, "zoneinfo");
      write(join(zoneInfo, "zone.tab"), ZONE_TAB);
      const zones = new TimeZones({
        zoneInfo,
        localtime: join(root, "localtime"),
        timezoneFile: join(root, "timezone"),
        answerFile: join(root, "timezone.json"),
        requestsDir: join(root, "requests"),
        run: modem("", ""),
      });
      writeFileSync(join(root, "timezone"), "Europe/Lisbon\n");
      assert.equal(zones.currentZone(), "Europe/Lisbon");
      assert.deepEqual(zones.countryZones("BR"), ["America/Sao_Paulo", "America/Noronha", "America/Boa_Vista"]);
      const state = await zones.timeZone();
      assert.equal(state.networkCountry, "");
      assert.equal(state.networkOffset, null);
      assert.deepEqual(state.countryZones, []);
    }));

  it("writes a new timezone request and answers setting", () =>
    withRoot(async (root) => {
      const requests = join(root, "requests");
      const zones = new TimeZones({
        zoneInfo: join(root, "zoneinfo"),
        localtime: join(root, "localtime"),
        timezoneFile: join(root, "timezone"),
        answerFile: join(root, "timezone.json"),
        requestsDir: requests,
        run: modem("72405", ""),
      });
      const state = await zones.setTimeZone("America/Sao_Paulo");
      assert.equal(state.state, "setting");
      assert.equal(state.message, "");
      assert.equal(readFileSync(join(requests, "timezone"), "utf8"), "America/Sao_Paulo\n");
      assert.equal(existsSync(join(requests, ".timezone.tmp")), false);
    }));

  it("refuses a zone name that could leave the database, writing nothing", () =>
    withRoot(async (root) => {
      const requests = join(root, "requests");
      const zones = new TimeZones({ requestsDir: requests, run: modem("", "") });
      for (const bad of ["../etc/passwd", "America/../../etc/passwd", "/etc/passwd", "not a zone", ""]) {
        await assert.rejects(() => zones.setTimeZone(bad));
      }
      assert.equal(existsSync(join(requests, "timezone")), false);
    }));
});
