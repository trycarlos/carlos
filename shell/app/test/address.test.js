import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SEARCH, SEARCH_ENGINES, resolveAddress, searchUrl, splitAddress } from "../src/lib/address.js";

describe("resolveAddress", () => {
  it("adds https to a bare host", () => {
    assert.equal(resolveAddress("example.com"), "https://example.com/");
  });

  it("keeps a URL that has a scheme", () => {
    assert.equal(resolveAddress("https://x.y/z"), "https://x.y/z");
    assert.equal(resolveAddress("https://example.com/a/b?q=1#top"), "https://example.com/a/b?q=1#top");
  });

  it("opens localhost and a host with a port", () => {
    assert.equal(resolveAddress("localhost:8000"), "https://localhost:8000/");
    assert.equal(resolveAddress("10.0.2.2:8000/perm.html"), "https://10.0.2.2:8000/perm.html");
  });

  it("searches for words", () => {
    assert.equal(resolveAddress("nix flakes"), SEARCH + "nix%20flakes");
    assert.equal(resolveAddress("what is 2+2"), SEARCH + "what%20is%202%2B2");
  });

  it("searches for a file name without a dot", () => {
    assert.equal(resolveAddress("README"), SEARCH + "README");
    assert.equal(resolveAddress("notes"), SEARCH + "notes");
  });

  it("encodes a space in a URL that already has a scheme", () => {
    assert.equal(resolveAddress("https://example.com/a b"), "https://example.com/a%20b");
  });

  it("leaves an already-https URL as it is", () => {
    assert.equal(resolveAddress("https://github.com/NixOS/nixpkgs"), "https://github.com/NixOS/nixpkgs");
  });

  it("has nothing to open for empty input", () => {
    assert.equal(resolveAddress("   "), "");
  });
});

describe("searchUrl", () => {
  it("uses each engine's template and encodes the words", () => {
    assert.equal(searchUrl("duckduckgo", "nix flakes"), SEARCH_ENGINES.duckduckgo + "nix%20flakes");
    assert.equal(searchUrl("google", "what is 2+2"), "https://www.google.com/search?q=what%20is%202%2B2");
    assert.equal(searchUrl("kagi", "nix flakes"), "https://kagi.com/search?q=nix%20flakes");
  });

  it("falls back to DuckDuckGo for an unknown engine", () => {
    assert.equal(searchUrl("nope", "x"), SEARCH + "x");
  });

  it("sends resolveAddress to the chosen engine", () => {
    assert.equal(resolveAddress("nix flakes", "google"), "https://www.google.com/search?q=nix%20flakes");
    assert.equal(resolveAddress("example.com", "google"), "https://example.com/");
  });
});

describe("splitAddress", () => {
  it("puts the host and the rest apart and marks https secure", () => {
    assert.deepEqual(splitAddress("https://github.com/NixOS/nixpkgs?tab=code"), {
      scheme: "https",
      host: "github.com",
      rest: "/NixOS/nixpkgs?tab=code",
      secure: true,
    });
  });

  it("marks http as not secure", () => {
    const parts = splitAddress("http://10.0.2.2:8000/perm.html");
    assert.equal(parts?.secure, false);
    assert.equal(parts?.host, "10.0.2.2:8000");
  });

  it("returns null for what is not a URL", () => {
    assert.equal(splitAddress(""), null);
    assert.equal(splitAddress("nix flakes"), null);
  });
});
