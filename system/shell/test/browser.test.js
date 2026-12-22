import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { WEB_PARTITION, appForSiteNotification, colourFor, downloadIcon, downloadMeta, formatBytes, hostForTab, hostOf, isBlockedHost, letterFor, parseBlocklist, notifyHostsOf, opensInFrame, privatePartition, shortcutFor } from "../src/lib/browser.js";

/**
 * An installed record with only the fields these tests read.
 * @param {Record<string, unknown>} values
 * @returns {import("../../backend/contract.ts").Installed}
 */
const record = (values) => /** @type {import("../../backend/contract.ts").Installed} */ (/** @type {unknown} */ (values));

describe("hostOf", () => {
  it("reads the host name, lowercased", () => {
    assert.equal(hostOf("https://News.YCombinator.com/item?id=1"), "news.ycombinator.com");
    assert.equal(hostOf("http://10.0.2.2:8000/x"), "10.0.2.2");
  });

  it("is empty for what does not parse", () => {
    assert.equal(hostOf("not a url"), "");
    assert.equal(hostOf(""), "");
  });
});

describe("hostForTab", () => {
  it("names a tab by its host, else its URL, else New tab", () => {
    assert.equal(hostForTab("https://example.com/a"), "example.com");
    assert.equal(hostForTab("about:blank"), "about:blank");
    assert.equal(hostForTab(""), "New tab");
  });
});

describe("favicon letter and colour", () => {
  it("takes the first letter after www", () => {
    assert.equal(letterFor("https://www.github.com"), "G");
    assert.equal(letterFor(""), "");
  });

  it("gives a host a stable colour", () => {
    assert.equal(colourFor("https://example.com"), colourFor("https://example.com/other"));
    assert.match(colourFor("https://example.com"), /^#[0-9a-f]{6}$/);
  });
});

describe("formatBytes", () => {
  it("uses the largest whole unit", () => {
    assert.equal(formatBytes(512), "512 B");
    assert.equal(formatBytes(2048), "2.0 KiB");
    assert.equal(formatBytes(3 * 1024 * 1024), "3.0 MiB");
  });
});

describe("downloads", () => {
  it("names a file's mark", () => {
    assert.deepEqual(downloadIcon("a.zip"), ["archive", "#6a00ff"]);
    assert.deepEqual(downloadIcon("photo.jpg"), ["image", "#008a00"]);
    assert.deepEqual(downloadIcon("README"), ["doc", "#4d5b70"]);
  });

  it("says what a download is doing", () => {
    assert.equal(downloadMeta({ id: "1", url: "", file: "a.zip", state: "done", received: 2048, total: 0 }), "2.0 KiB · Saved");
    assert.equal(downloadMeta({ id: "1", url: "", file: "a.zip", state: "progress", received: 1024, total: 2048 }), "1.0 KiB of 2.0 KiB");
  });
});

describe("shortcutFor", () => {
  it("maps the browser's keys", () => {
    assert.equal(shortcutFor({ key: "l", ctrlKey: true }), "address");
    assert.equal(shortcutFor({ key: "T", ctrlKey: true }), "new-tab");
    assert.equal(shortcutFor({ key: "N", ctrlKey: true, shiftKey: true }), "new-private-tab");
    assert.equal(shortcutFor({ key: "Tab", ctrlKey: true, shiftKey: true }), "previous-tab");
    assert.equal(shortcutFor({ key: "9", ctrlKey: true }), "last-tab");
    assert.equal(shortcutFor({ key: "ArrowLeft", altKey: true }), "back");
    assert.equal(shortcutFor({ key: "F5" }), "reload");
  });

  it("leaves other keys alone", () => {
    assert.equal(shortcutFor({ key: "a" }), "");
    assert.equal(shortcutFor({ key: "l" }), "");
  });
});

describe("private partitions", () => {
  it("names a private session without the persist prefix, and a new session differently", () => {
    assert.equal(WEB_PARTITION, "persist:web");
    assert.equal(privatePartition(0), "private-0");
    assert.equal(privatePartition(1), "private-1");
    assert.notEqual(privatePartition(0), privatePartition(1));
    assert.equal(privatePartition(0).startsWith("persist:"), false);
  });
});

describe("parseBlocklist", () => {
  it("reads the names after each address, lowercased, once each, without comments or a trailing dot", () => {
    const text = "# a list\n0.0.0.0 Ads.Example.\n\n127.0.0.1 tracker.example ads.example # two\n  0.0.0.0\t\tpixel.example\r\n";
    assert.deepEqual([...parseBlocklist(text)], ["ads.example", "tracker.example", "pixel.example"]);
    assert.equal(parseBlocklist("").size, 0);
  });
});

describe("isBlockedHost", () => {
  it("matches a host and its parent domains, but not its children", () => {
    const blocked = new Set(["example.com", "doubleclick.net"]);
    assert.equal(isBlockedHost("example.com", blocked), true);
    assert.equal(isBlockedHost("ads.example.com", blocked), true);
    assert.equal(isBlockedHost("tracker.doubleclick.net", blocked), true);
    assert.equal(isBlockedHost("notexample.com", blocked), false);
    assert.equal(isBlockedHost("example.org", blocked), false);
  });
});

describe("opensInFrame", () => {
  const hosts = ["lobste.rs", "en.wikipedia.org"];

  it("frames a site that allows it, and its subdomains", () => {
    assert.equal(opensInFrame("https://lobste.rs/t/linux", hosts), true);
    assert.equal(opensInFrame("https://en.wikipedia.org/wiki/Linux", hosts), true);
    assert.equal(opensInFrame("https://m.lobste.rs/", hosts), true);
  });

  it("does not frame a site it does not know", () => {
    assert.equal(opensInFrame("https://news.ycombinator.com/", hosts), false);
    assert.equal(opensInFrame("https://wikipedia.org/", hosts), false);
    assert.equal(opensInFrame("https://evil-lobste.rs/", hosts), false);
  });

  it("always frames an empty tab or a page that is not a web site", () => {
    assert.equal(opensInFrame("", hosts), true);
    assert.equal(opensInFrame("about:blank", hosts), true);
    assert.equal(opensInFrame("not a url", hosts), true);
  });
});

describe("site notification hosts", () => {
  it("holds the allowed sites and PWAs that declare notifications, by entry host", () => {
    const installed = [
      record({ id: "on", kind: "site", entry: "https://News.Example/inbox", uses: ["notifications"], granted: ["notifications"] }),
      record({ id: "off", kind: "pwa", entry: "https://off.example/", uses: ["notifications"], granted: [] }),
      record({ id: "undeclared", kind: "site", entry: "https://undeclared.example/", uses: [], granted: ["notifications"] }),
      record({ id: "light", kind: "light", entry: "https://light.example/", uses: ["notifications"], granted: ["notifications"] }),
      record({ id: "refused", kind: "pwa", entry: "https://refused.example/", uses: ["notifications"], granted: [], refused: ["notifications"] }),
    ];
    assert.deepEqual(notifyHostsOf(installed), ["news.example"]);
  });

  it("has the companion page's host of a Light app that may notify and may keep its page", () => {
    const page = { entry: "https://web.chat.example/", script: "page.js", hosts: ["web.chat.example"] };
    const one = { id: "chats", kind: /** @type {const} */ ("light"), entry: "bundle/", page, uses: ["notifications", "page"] };
    assert.deepEqual(notifyHostsOf([record({ ...one, granted: ["notifications", "page"] })]), ["web.chat.example"]);
    assert.deepEqual(notifyHostsOf([record({ ...one, granted: ["page"] })]), []);
    assert.deepEqual(notifyHostsOf([record({ ...one, granted: ["notifications"] })]), []);
  });

  it("is empty without an entry host", () => {
    assert.deepEqual(notifyHostsOf([record({ id: "a", kind: "site", entry: "not a url", uses: ["notifications"], granted: ["notifications"] })]), []);
  });
});

describe("appForSiteNotification", () => {
  const installed = [
    record({ id: "news", kind: "site", entry: "https://www.news.example/" }),
    record({ id: "chat", kind: "pwa", entry: "https://chat.example/" }),
    record({ id: "light", kind: "light", entry: "https://light.example/" }),
  ];

  it("finds the installed site or PWA whose entry host matches the origin", () => {
    assert.equal(appForSiteNotification("https://news.example", installed)?.id, "news");
    assert.equal(appForSiteNotification("https://www.chat.example", installed)?.id, "chat");
  });

  it("does not match another kind or origin", () => {
    assert.equal(appForSiteNotification("https://light.example", installed), null);
    assert.equal(appForSiteNotification("https://other.example", installed), null);
    assert.equal(appForSiteNotification("not an origin", installed), null);
  });
});
