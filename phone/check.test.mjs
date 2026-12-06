import assert from "node:assert/strict";
import { test } from "node:test";
import { crashedServices, journalErrors, parseApkVersion, pssMiB, summarize } from "./check.mjs";

test("parseApkVersion reads the installed carlos version", () => {
  assert.equal(parseApkVersion("carlos-0.3.0-r13\n"), "0.3.0-r13");
  assert.equal(parseApkVersion("noise\n  carlos-0.2.0\nmore\n"), "0.2.0");
  assert.equal(parseApkVersion("WARNING: package not found\n"), null);
  assert.equal(parseApkVersion(""), null);
});

test("crashedServices names only the services in the crashed state", () => {
  const status = [
    "Runlevel: default",
    " dbus                    [  started  ]",
    " greetd                  [  started  ]",
    " NetworkManager          [  crashed  ]",
    " sshd                    [  stopped  ]",
    "",
    "Dynamic Runlevel: hotplugged",
    " wpa_supplicant          [  crashed  ]",
    "Dynamic Runlevel: needed/wanted",
    "Dynamic Runlevel: manual",
  ].join("\n");
  assert.deepEqual(crashedServices(status), ["NetworkManager", "wpa_supplicant"]);
  assert.deepEqual(crashedServices(" dbus [ started ]\n"), []);
});

test("journalErrors finds error lines in the last 200", () => {
  const text = [
    "2026-12-06T10:00:00.000Z info started",
    "2026-12-06T10:00:01.000Z warn the keyboard gave way",
    "2026-12-06T10:00:02.000Z error could not read the panel",
  ].join("\n");
  assert.deepEqual(journalErrors(text), ["2026-12-06T10:00:02.000Z error could not read the panel"]);
});

test("journalErrors ignores errors older than its window", () => {
  const lines = Array.from({ length: 205 }, (_, index) => "2026-12-06T10:00:00.000Z info line " + String(index));
  lines[0] = "2026-12-06T10:00:00.000Z error old";
  lines[204] = "2026-12-06T10:00:00.000Z error new";
  assert.deepEqual(journalErrors(lines.join("\n")), ["2026-12-06T10:00:00.000Z error new"]);
  assert.deepEqual(journalErrors(lines.join("\n"), 10), ["2026-12-06T10:00:00.000Z error new"]);
});

test("pssMiB sums Pss: across processes and ignores the other Pss lines", () => {
  const smaps = [
    "7f0000-7f1000 r-xp 00000000 00:00 0 /usr/lib/chromium/chromium",
    "Size:                  4096 kB",
    "Rss:                   2048 kB",
    "Pss:                   1024 kB",
    "Pss_Anon:               512 kB",
    "Pss_File:               512 kB",
    "Pss_Shmem:                0 kB",
    "",
    "7f2000-7f3000 r-xp 00000000 00:00 0 /usr/lib/chromium/chromium",
    "Pss:                    512 kB",
  ].join("\n");
  assert.equal(pssMiB(smaps), 1.5);
  assert.equal(pssMiB(""), 0);
});

test("summarize counts the steps and fails the run only on a failed step", () => {
  assert.deepEqual(
    summarize([
      { name: "a", status: "ok" },
      { name: "b", status: "skip" },
      { name: "c", status: "fail" },
    ]),
    { passed: 1, failed: 1, skipped: 1, total: 3, exitCode: 1 },
  );
  assert.deepEqual(summarize([{ name: "a", status: "ok" }]), { passed: 1, failed: 0, skipped: 0, total: 1, exitCode: 0 });
  assert.deepEqual(summarize([]), { passed: 0, failed: 0, skipped: 0, total: 0, exitCode: 0 });
});
