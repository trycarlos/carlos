import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addRepository,
  compareVersions,
  isNewer,
  parseApkVersion,
  parseApkbuild,
  removeRepository,
  versionParts,
} from "./check-updates.mjs";

test("parseApkVersion reads the installed carlos version", () => {
  assert.equal(parseApkVersion("carlos-0.3.0-r1\n"), "0.3.0-r1");
  assert.equal(parseApkVersion("noise\n  carlos-0.2.0\nmore\n"), "0.2.0");
  assert.equal(parseApkVersion("WARNING: package not found\n"), null);
  assert.equal(parseApkVersion(""), null);
});

test("versionParts splits the version from its pkgrel", () => {
  assert.deepEqual(versionParts("0.3.0-r2"), { version: "0.3.0", pkgrel: 2 });
  assert.deepEqual(versionParts("0.2.0"), { version: "0.2.0", pkgrel: 0 });
  assert.deepEqual(versionParts("1.0.0_rc1-r12"), { version: "1.0.0_rc1", pkgrel: 12 });
});

test("compareVersions orders the pkgver and then the pkgrel", () => {
  assert.equal(compareVersions("0.3.0-r1", "0.3.0-r0"), 1);
  assert.equal(compareVersions("0.3.0-r0", "0.3.0-r1"), -1);
  assert.equal(compareVersions("0.3.0-r2", "0.3.0-r10"), -1);
  assert.equal(compareVersions("0.2.0-r13", "0.3.0-r0"), -1);
  assert.equal(compareVersions("0.10.0", "0.9.9"), 1);
  assert.equal(compareVersions("0.3.0-r1", "0.3.0-r1"), 0);
});

test("isNewer is true only for a higher build", () => {
  assert.equal(isNewer("0.3.0-r1", "0.3.0-r0"), true);
  assert.equal(isNewer("0.3.0-r0", "0.3.0-r1"), false);
  assert.equal(isNewer("0.3.0-r1", "0.3.0-r1"), false);
});

test("addRepository appends the URL once and keeps the other lines", () => {
  const url = "http://192.168.1.5:8000/carlos";
  assert.equal(addRepository("", url), url + "\n");
  assert.equal(addRepository("https://example.test/alpine\n", url), "https://example.test/alpine\n" + url + "\n");
  assert.equal(addRepository("https://example.test/alpine", url), "https://example.test/alpine\n" + url + "\n");
  const once = addRepository("https://example.test/alpine\n", url);
  assert.equal(addRepository(once, url), once);
});

test("removeRepository takes back exactly the line it added", () => {
  const url = "http://192.168.1.5:8000/carlos";
  const original = "# a comment\nhttps://example.test/alpine\n";
  assert.equal(removeRepository(addRepository(original, url), url), original);
  assert.equal(removeRepository(original, url), original);
  assert.equal(removeRepository(url + "\n", url), "");
  assert.equal(removeRepository("# keep\n" + url + "\n# after\n", url), "# keep\n# after\n");
});

test("parseApkbuild reads the version and pkgrel", () => {
  assert.deepEqual(parseApkbuild("pkgver=0.3.0\npkgrel=0\n"), { version: "0.3.0", pkgrel: 0 });
  assert.deepEqual(parseApkbuild("pkgrel=12\npkgver=1.2.3\n"), { version: "1.2.3", pkgrel: 12 });
  assert.deepEqual(parseApkbuild("pkgver=0.3.0\n"), { version: "0.3.0", pkgrel: 0 });
});
