import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { describe, it } from "node:test";
import { AiRelay, addressOf, checkTarget, isPrivateHost, splitLines } from "../src/ai-relay.ts";
import type { AiEvent } from "../contract.ts";

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (check: () => boolean, ms = 2000): Promise<void> => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (check()) return;
    await delay(5);
  }
  throw new Error("timed out waiting for the relay");
};

interface Running {
  server: Server;
  port: number;
  close: () => Promise<void>;
}

const start = async (handler: (request: IncomingMessage, response: ServerResponse) => void): Promise<Running> => {
  const server = createServer(handler);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  const port = typeof address === "object" && address !== null ? address.port : 0;
  return {
    server,
    port,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
};

describe("the AI relay's address check", () => {
  it("allows private IPv4 and loopback over http under /v2/", () => {
    for (const url of ["http://10.0.0.2:8765", "http://172.16.0.1", "http://172.31.255.255", "http://192.168.15.57:8765", "http://169.254.1.1", "http://127.0.0.1", "http://localhost:8765"]) {
      assert.equal(checkTarget(url, "/v2/turn"), "", url);
    }
  });

  it("refuses public addresses, https and foreign paths", () => {
    assert.match(checkTarget("http://8.8.8.8:8765", "/v2/turn"), /home network/);
    assert.match(checkTarget("http://172.15.0.1", "/v2/turn"), /home network/);
    assert.match(checkTarget("http://172.32.0.1", "/v2/turn"), /home network/);
    assert.match(checkTarget("http://192.169.0.1", "/v2/turn"), /home network/);
    assert.match(checkTarget("https://192.168.1.2", "/v2/turn"), /must be http/);
    assert.match(checkTarget("http://192.168.1.2", "/v1/turn"), /under \/v2\//);
    assert.match(checkTarget("http://192.168.1.2", "/v2"), /under \/v2\//);
    assert.match(checkTarget("http://192.168.1.2", "/v2/../v1/turn"), /under \/v2\//);
    assert.match(checkTarget("not a url", "/v2/turn"), /not a URL/);
  });

  it("knows the private ranges", () => {
    assert.equal(isPrivateHost("10.1.2.3"), true);
    assert.equal(isPrivateHost("127.0.0.1"), true);
    assert.equal(isPrivateHost("169.254.0.9"), true);
    assert.equal(isPrivateHost("11.0.0.1"), false);
    assert.equal(isPrivateHost("192.168.1.300"), false);
    assert.equal(isPrivateHost("example.com"), false);
  });

  it("joins the base and the path without a double slash", () => {
    assert.equal(addressOf("http://192.168.1.2:8765/", "/v2/turn"), "http://192.168.1.2:8765/v2/turn");
  });
});

describe("splitting the stream's lines", () => {
  it("keeps a line split across chunks and strips a CR", () => {
    const first = splitLines("", '{"a":1}\n{"b"');
    assert.deepEqual(first.lines, ['{"a":1}']);
    assert.equal(first.rest, '{"b"');
    const second = splitLines(first.rest, ':2}\r\nlast');
    assert.deepEqual(second.lines, ['{"b":2}']);
    assert.equal(second.rest, "last");
  });

  it("takes several lines from one chunk", () => {
    const taken = splitLines("", "one\ntwo\nthree\nfour");
    assert.deepEqual(taken.lines, ["one", "two", "three"]);
    assert.equal(taken.rest, "four");
  });
});

describe("the AI relay's requests", () => {
  it("answers a plain request's status and body", async () => {
    const seen: { url: string; method: string; body: string }[] = [];
    const server = await start((request, response) => {
      let body = "";
      request.on("data", (chunk: Buffer) => {
        body += chunk.toString("utf8");
      });
      request.on("end", () => {
        seen.push({ url: request.url ?? "", method: request.method ?? "", body });
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ ok: true }));
      });
    });
    try {
      const relay = new AiRelay({ emit: () => undefined });
      const answer = await relay.request("http://127.0.0.1:" + String(server.port), "/v2/pair/1", '{"m":"x"}');
      assert.equal(answer.status, 200);
      assert.deepEqual(JSON.parse(answer.body), { ok: true });
      assert.deepEqual(seen, [{ url: "/v2/pair/1", method: "POST", body: '{"m":"x"}' }]);
      await assert.rejects(relay.notices('{"op":"snapshot"}'), /invalid notice request/);
      assert.equal(seen.length, 1);
    } finally {
      await server.close();
    }
  });

  it("refuses a public address without a request", async () => {
    const relay = new AiRelay({ emit: () => undefined });
    await assert.rejects(relay.request("http://8.8.8.8:8765", "/v2/turn", "{}"), /home network/);
    assert.throws(() => relay.open("http://8.8.8.8:8765", "/v2/turn", "{}"), /home network/);
  });

  it("follows no redirect, so a device on the home network cannot send it elsewhere", async () => {
    let elsewhere = 0;
    const target = await start((_request, response) => {
      elsewhere += 1;
      response.end("{}");
    });
    const server = await start((_request, response) => {
      response.writeHead(307, { location: "http://127.0.0.1:" + String(target.port) + "/v2/elsewhere" });
      response.end();
    });
    try {
      const relay = new AiRelay({ emit: () => undefined });
      await assert.rejects(relay.request("http://127.0.0.1:" + String(server.port), "/v2/pair/1", "{}"));
      const events: AiEvent[] = [];
      const ended = new Promise<void>((resolve) => {
        const check = setInterval(() => {
          if (events.some((event) => "end" in event)) {
            clearInterval(check);
            resolve();
          }
        }, 10);
      });
      const streaming = new AiRelay({ emit: (event) => events.push(event) });
      streaming.open("http://127.0.0.1:" + String(server.port), "/v2/turn", "{}");
      await ended;
      const end = events.find((event) => "end" in event);
      assert.ok(end !== undefined && "error" in end && typeof end.error === "string");
      assert.equal(elsewhere, 0, "the redirect's target was never asked");
    } finally {
      await server.close();
      await target.close();
    }
  });

  it("streams several chunks as ordered line events and an end", async () => {
    const server = await start((_request, response) => {
      response.writeHead(200, { "content-type": "application/x-ndjson" });
      response.write('{"m":"a"}\n{"m"');
      setTimeout(() => {
        response.write(':"b"}\n');
        setTimeout(() => response.end('{"done":true}\n'), 5);
      }, 5);
    });
    try {
      const events: AiEvent[] = [];
      const relay = new AiRelay({ emit: (value) => events.push(value) });
      const id = relay.open("http://127.0.0.1:" + String(server.port), "/v2/turn", "{}");
      await waitFor(() => events.some((event) => event.end === true));
      assert.deepEqual(
        events.filter((event) => event.line !== undefined).map((event) => event.line),
        ['{"m":"a"}', '{"m":"b"}', '{"done":true}'],
      );
      const end = events.find((event) => event.end === true);
      assert.equal(end?.id, id);
      assert.equal(end?.status, 200);
      assert.equal(end?.error, undefined);
    } finally {
      await server.close();
    }
  });

  it("sends a line with no trailing newline at the end", async () => {
    const server = await start((_request, response) => {
      response.writeHead(200, { "content-type": "application/x-ndjson" });
      response.end('{"last":true}');
    });
    try {
      const events: AiEvent[] = [];
      const relay = new AiRelay({ emit: (value) => events.push(value) });
      relay.open("http://127.0.0.1:" + String(server.port), "/v2/turn", "{}");
      await waitFor(() => events.some((event) => event.end === true));
      assert.deepEqual(
        events.filter((event) => event.line !== undefined).map((event) => event.line),
        ['{"last":true}'],
      );
    } finally {
      await server.close();
    }
  });

  it("stops a cancelled stream without an end", async () => {
    let open = false;
    const server = await start((_request, response) => {
      open = true;
      response.writeHead(200, { "content-type": "application/x-ndjson" });
      response.write('{"m":"a"}\n');
    });
    try {
      const events: AiEvent[] = [];
      const relay = new AiRelay({ emit: (value) => events.push(value) });
      const id = relay.open("http://127.0.0.1:" + String(server.port), "/v2/turn", "{}");
      await waitFor(() => open && events.some((event) => event.line !== undefined));
      relay.cancel(id);
      await delay(50);
      assert.equal(events.some((event) => event.end === true), false);
      assert.equal(events.filter((event) => event.line !== undefined).length, 1);
    } finally {
      await server.close();
    }
  });
});

describe("the AI relay's learned pairing endpoints", () => {
  it("accepts a registered http or https public origin under /v2/ and still refuses others", () => {
    const endpoints = [
      "https://pc.trycarlos.dev:8766",
      "http://203.0.113.7:8765",
    ];
    for (const url of endpoints) {
      assert.equal(checkTarget(url, "/v2/turn", endpoints), "", url);
    }
    assert.match(checkTarget("https://pc.trycarlos.dev:8766", "/v1/turn", endpoints), /under \/v2\//);
    assert.match(checkTarget("http://other.trycarlos.dev:8766", "/v2/turn", endpoints), /home network/);
    assert.match(checkTarget("http://pc.trycarlos.dev:9999", "/v2/turn", endpoints), /home network/);
    assert.match(checkTarget("http://8.8.8.8:8765", "/v2/turn", endpoints), /home network/);
    assert.match(checkTarget("https://8.8.8.8:8765", "/v2/turn"), /must be http/);
  });

  it("relays a request to a registered public origin and refuses an unregistered one", async () => {
    const calls: string[] = [];
    const fakeFetch: typeof fetch = async (input) => {
      calls.push(String(input));
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } });
    };
    const relay = new AiRelay({ emit: () => undefined, fetch: fakeFetch });
    relay.registerEndpoints(["https://pc.trycarlos.dev:8766", "ftp://ignored.example", "https://mac.trycarlos.dev:8766"]);
    const answer = await relay.request("https://pc.trycarlos.dev:8766", "/v2/endpoints", "{}");
    assert.equal(answer.status, 200);
    assert.equal(calls[0], "https://pc.trycarlos.dev:8766/v2/endpoints");
    await assert.rejects(() => relay.request("https://elsewhere.example:8766", "/v2/turn", "{}"), /must be http/);
    const events: AiEvent[] = [];
    const streaming = new AiRelay({ emit: (value) => events.push(value), fetch: fakeFetch });
    streaming.registerEndpoints(["https://pc.trycarlos.dev:8766"]);
    streaming.open("https://pc.trycarlos.dev:8766", "/v2/turn", "{}");
    await waitFor(() => events.some((event) => "end" in event));
    const end = events.find((event) => "end" in event);
    assert.equal(end?.end, true);
    assert.equal(end?.error, undefined);
  });
});
