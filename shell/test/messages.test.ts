import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { defineApp } from "@lightstart/app";
import { openServedStore } from "@lightstart/app/serve";
import { models } from "@carlos/models/index.ts";
import { stores } from "@carlos/models/stores.ts";
import { Messages, RunResult, messagesService, type Incoming, type MessageProvider, type Run } from "../src/messages.ts";
import { carlosActions, type Keepers } from "../src/actions.ts";
import { Args } from "../host/service.ts";

const result = (stdout: string, code = 0, stderr = ""): RunResult => new RunResult(code, stdout, stderr, false);

const listed = (path: string): string => JSON.stringify({ "modem-list": [path] });
const MODEM = "/org/freedesktop/ModemManager1/Modem/0";
const SMS1 = "/org/freedesktop/ModemManager1/SMS/1";
const SMS2 = "/org/freedesktop/ModemManager1/SMS/2";
const SMS3 = "/org/freedesktop/ModemManager1/SMS/3";

const messaging = (paths: string[]): string => JSON.stringify({ "modem.messaging.sms": paths });

interface Detail {
  number: string;
  text: string;
  timestamp: string;
  pdu: string;
  state: string;
}

const detail = (value: Detail): string =>
  JSON.stringify({
    sms: {
      content: { number: value.number, text: value.text },
      properties: { timestamp: value.timestamp, "pdu-type": value.pdu, state: value.state },
    },
  });

const fakeModem = (): { run: Run; calls: { command: string; args: string[] }[] } => {
  const calls: { command: string; args: string[] }[] = [];
  const details = new Map<string, string>([
    [SMS1, detail({ number: "+15551230001", text: "First line\nsecond line", timestamp: "2026-11-22T10:00:00Z", pdu: "deliver", state: "received" })],
    [SMS2, detail({ number: "+15551230002", text: "Second number", timestamp: "2026-11-22T11:00:00Z", pdu: "deliver", state: "received" })],
    [SMS3, detail({ number: "+15551230001", text: "My reply", timestamp: "2026-11-22T12:00:00Z", pdu: "submit", state: "sent" })],
  ]);
  const run: Run = async (command, args) => {
    calls.push({ command, args });
    if (command !== "mmcli") return result("", 1, "unexpected command");
    if (args[0] === "-L") return result(listed(MODEM));
    if (args[0] === "-m" && args.includes("--messaging-list-sms")) return result(messaging([SMS1, SMS2, SMS3]));
    if (args[0] === "-s") return result(details.get(args[1]) ?? "", details.has(args[1]) ? 0 : 1);
    return result("", 1, "unexpected arguments");
  };
  return { run, calls };
};

/** A folder for the old store, and carlOS's models in memory, for one case. */
const withStore = async (run: (dir: string) => Promise<void>): Promise<void> => {
  const dir = mkdtempSync(join(tmpdir(), "os-messages-"));
  const store = await openServedStore({ app: defineApp({ name: "messages-test", host: "web", stores }), models, memoryOnly: true });
  try {
    await run(dir);
  } finally {
    await store.close();
    rmSync(dir, { recursive: true, force: true });
  }
};

const clock = (): number => Date.parse("2026-11-22T12:30:00Z");

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe("messages", () => {
  it("imports the modem's messages into conversations grouped by number", async () => {
    await withStore(async (dir) => {
      const fake = fakeModem();
      const messages = new Messages({ dir, run: fake.run, clock });
      const list = await messages.conversations();
      assert.deepEqual(list, [
        { number: "+15551230001", last: "My reply", at: Date.parse("2026-11-22T12:00:00Z"), unread: 1, provider: "sms", handle: "tel:+15551230001", person: "", draft: "" },
        { number: "+15551230002", last: "Second number", at: Date.parse("2026-11-22T11:00:00Z"), unread: 1, provider: "sms", handle: "tel:+15551230002", person: "", draft: "" },
      ]);
      assert.deepEqual(
        (await messages.conversation("+15551230001")).map((message) => [message.text, message.mine, message.read]),
        [
          ["First line\nsecond line", false, true],
          ["My reply", true, true],
        ],
      );
    });
  });

  it("marks a conversation read, and a new instance on the same store keeps it read", async () => {
    await withStore(async (dir) => {
      const first = new Messages({ dir, run: fakeModem().run, clock });
      assert.equal((await first.conversations())[0]?.unread, 1);
      await first.conversation("+15551230001");

      const second = new Messages({ dir, run: fakeModem().run, clock });
      const list = await second.conversations();
      assert.equal(list.find((entry) => entry.number === "+15551230001")?.unread, 0);
      assert.equal(list.find((entry) => entry.number === "+15551230002")?.unread, 1);
    });
  });

  it("reads the nested messaging shape too", async () => {
    await withStore(async (dir) => {
      const run: Run = async (_command, args) => {
        if (args[0] === "-L") return result(listed(MODEM));
        if (args[0] === "-m" && args.includes("--messaging-list-sms")) {
          return result(JSON.stringify({ modem: { messaging: { sms: [SMS1] } } }));
        }
        if (args[0] === "-s") {
          return result(detail({ number: "+15551230001", text: "Nested", timestamp: "2026-11-22T10:00:00Z", pdu: "deliver", state: "received" }));
        }
        return result("", 1, "unexpected arguments");
      };
      const messages = new Messages({ dir, run, clock });
      const list = await messages.conversations();
      assert.equal(list[0]?.last, "Nested");
    });
  });

  it("parses an hours-only offset", async () => {
    await withStore(async (dir) => {
      const run: Run = async (_command, args) => {
        if (args[0] === "-L") return result(listed(MODEM));
        if (args[0] === "-m" && args.includes("--messaging-list-sms")) return result(messaging([SMS1]));
        if (args[0] === "-s") {
          return result(detail({ number: "+15551230001", text: "Offset", timestamp: "2026-11-28T15:45:36-03", pdu: "deliver", state: "received" }));
        }
        return result("", 1, "unexpected arguments");
      };
      const messages = new Messages({ dir, run, clock });
      const list = await messages.conversations();
      assert.equal(list[0]?.at, Date.parse("2026-11-28T18:45:36Z"));
    });
  });

  it("stores a message once across a restart with an hours-only offset", async () => {
    await withStore(async (dir) => {
      const run: Run = async (_command, args) => {
        if (args[0] === "-L") return result(listed(MODEM));
        if (args[0] === "-m" && args.includes("--messaging-list-sms")) return result(messaging([SMS1]));
        if (args[0] === "-s") {
          return result(detail({ number: "+15551230001", text: "Restart", timestamp: "2026-11-28T15:45:36-03", pdu: "deliver", state: "received" }));
        }
        return result("", 1, "unexpected arguments");
      };
      const first = new Messages({ dir, run, clock: () => Date.parse("2026-11-29T00:00:00Z") });
      await first.conversations();
      const second = new Messages({ dir, run, clock: () => Date.parse("2026-11-30T00:00:00Z") });
      const stored = await second.conversation("+15551230001");
      assert.equal(stored.length, 1);
    });
  });

  it("stores a message once when ModemManager gives it a new path after a restart", async () => {
    await withStore(async (dir) => {
      const runAt = (path: string): Run => async (_command, args) => {
        if (args[0] === "-L") return result(listed(MODEM));
        if (args[0] === "-m" && args.includes("--messaging-list-sms")) return result(messaging([path]));
        if (args[0] === "-s" && args[1] === path) {
          return result(detail({ number: "+15551230001", text: "Same message", timestamp: "2026-11-28T15:45:36-03", pdu: "deliver", state: "received" }));
        }
        return result("", 1, "unexpected arguments");
      };
      await new Messages({ dir, run: runAt(SMS1) }).conversations();
      const stored = await new Messages({ dir, run: runAt(SMS3) }).conversation("+15551230001");
      assert.equal(stored.length, 1);
      assert.equal(stored[0]?.text, "Same message");
    });
  });

  it("retries a message whose details failed to read", async () => {
    await withStore(async (dir) => {
      let reads = 0;
      const run: Run = async (_command, args) => {
        if (args[0] === "-L") return result(listed(MODEM));
        if (args[0] === "-m" && args.includes("--messaging-list-sms")) return result(messaging([SMS1]));
        if (args[0] === "-s") {
          reads += 1;
          if (reads === 1) return result("", 1, "failed");
          return result(detail({ number: "+15551230001", text: "Retried", timestamp: "2026-11-22T10:00:00Z", pdu: "deliver", state: "received" }));
        }
        return result("", 1, "unexpected arguments");
      };
      const messages = new Messages({ dir, run, clock });
      assert.deepEqual(await messages.conversations(), []);
      const list = await messages.conversations();
      assert.equal(list[0]?.last, "Retried");
    });
  });

  it("skips a receiving message until it is received", async () => {
    await withStore(async (dir) => {
      let state = "receiving";
      const run: Run = async (_command, args) => {
        if (args[0] === "-L") return result(listed(MODEM));
        if (args[0] === "-m" && args.includes("--messaging-list-sms")) return result(messaging([SMS1]));
        if (args[0] === "-s") {
          const text = state === "receiving" ? "First part" : "First part and second part";
          return result(detail({ number: "+15551230001", text, timestamp: "2026-11-22T10:00:00Z", pdu: "deliver", state }));
        }
        return result("", 1, "unexpected arguments");
      };
      const messages = new Messages({ dir, run, clock });
      assert.deepEqual(await messages.conversations(), []);
      state = "received";
      const list = await messages.conversations();
      assert.equal(list[0]?.last, "First part and second part");
      const stored = await messages.conversation("+15551230001");
      assert.equal(stored.length, 1);
      assert.equal(stored[0]?.text, "First part and second part");
    });
  });

  it("sends with mmcli's create-sms and send, and stores the sent message", async () => {
    await withStore(async (dir) => {
      const calls: { command: string; args: string[] }[] = [];
      const run: Run = async (command, args) => {
        calls.push({ command, args });
        if (args[0] === "-L") return result(listed(MODEM));
        if (args[0] === "-m" && args.includes("--messaging-list-sms")) return result(messaging([]));
        if (args[0] === "-m" && args.some((arg) => arg.startsWith("--messaging-create-sms="))) {
          return result("Successfully created new SMS: /org/freedesktop/ModemManager1/SMS/9");
        }
        if (args[0] === "-s" && args[2] === "--send") return result("");
        return result("", 1, "unexpected arguments");
      };
      const messages = new Messages({ dir, run, clock });
      assert.deepEqual(await messages.send("+15551230001", "Hello"), { ok: true, error: "" });

      const create = calls.find((call) => call.args.some((arg) => arg.startsWith("--messaging-create-sms=")));
      assert.ok(create !== undefined);
      assert.deepEqual(create?.args, [
        "-m",
        "0",
        "--messaging-create-sms=number='+15551230001',text='Hello'",
      ]);
      const sent = calls.find((call) => call.args[0] === "-s");
      assert.deepEqual(sent?.args, ["-s", "/org/freedesktop/ModemManager1/SMS/9", "--send"]);

      const second = new Messages({ dir, run: fakeModem().run, clock });
      const list = await second.conversations();
      assert.equal(list[0]?.number, "+15551230001");
      assert.equal(list[0]?.last, "Hello");
      const stored = await second.conversation("+15551230001");
      assert.equal(stored[stored.length - 1]?.mine, true);
      assert.equal(stored[stored.length - 1]?.state, "sent");
    });
  });

  it("turns a quote in the text into a typographic apostrophe", async () => {
    await withStore(async (dir) => {
      const calls: string[][] = [];
      const run: Run = async (_command, args) => {
        calls.push(args);
        if (args[0] === "-L") return result(listed(MODEM));
        if (args.some((arg) => arg.startsWith("--messaging-create-sms="))) {
          return result("Successfully created new SMS: /org/freedesktop/ModemManager1/SMS/9");
        }
        if (args[0] === "-s") return result("");
        return result("", 1, "unexpected arguments");
      };
      const messages = new Messages({ dir, run, clock });
      assert.deepEqual(await messages.send("+15551230001", "It's fine"), { ok: true, error: "" });
      const create = calls.find((args) => args.some((arg) => arg.startsWith("--messaging-create-sms=")));
      assert.deepEqual(create, ["-m", "0", "--messaging-create-sms=number='+15551230001',text='It\u2019s fine'"]);
    });
  });

  it("refuses a bad number without running mmcli", async () => {
    await withStore(async (dir) => {
      const fake = fakeModem();
      const messages = new Messages({ dir, run: fake.run, clock });
      assert.equal((await messages.send("12ab", "Hello")).ok, false);
      assert.equal((await messages.send("+55 55 123", "Hello")).ok, false);
      assert.equal(fake.calls.length, 0);
    });
  });

  it("answers empty and unavailable without a modem", async () => {
    await withStore(async (dir) => {
      const run: Run = async () => result("", 1, "spawn mmcli ENOENT");
      const messages = new Messages({ dir, run, clock });
      assert.equal(await messages.available(), false);
      assert.deepEqual(await messages.conversations(), []);
      assert.deepEqual(await messages.conversation("+15551230001"), []);
      assert.deepEqual(await messages.send("+15551230001", "Hello"), { ok: false, error: "No modem" });
    });
  });

  it("runs two calls at once without one waiting for the other", async () => {
    await withStore(async (dir) => {
      const fake = fakeModem();
      const slow: Run = async (command, args) => {
        await delay(50);
        return fake.run(command, args);
      };
      const messages = new Messages({ dir, run: slow, clock });
      const started = Date.now();
      const [first, second] = await Promise.all([messages.available(), messages.available()]);
      const elapsed = Date.now() - started;
      assert.equal(first, true);
      assert.equal(second, true);
      assert.ok(elapsed < 180, "two concurrent calls took " + String(elapsed) + " ms, about one call's two waits");
    });
  });

  it("creates a <provider>:<handle> conversation from a registered provider's message", async () => {
    await withStore(async (dir) => {
      const hear = { deliver: null as ((message: Incoming) => void) | null };
      const sent: { handle: string; text: string }[] = [];
      const fake: MessageProvider = {
        id: "chat",
        send: async (handle, text) => {
          sent.push({ handle, text });
          return { id: "out-1", state: "sent" };
        },
        start: (onMessage) => {
          hear.deliver = onMessage;
          return () => {
            hear.deliver = null;
          };
        },
      };
      const messages = new Messages({ dir, run: async () => result("", 1), clock });
      messages.addProvider(fake);
      assert.ok(hear.deliver !== null);
      hear.deliver?.({ provider: "chat", handle: "friend-1", text: "Hello", at: 5, id: "in-1" });
      await delay(20);
      const list = await messages.conversations();
      assert.equal(list[0]?.number, "chat:friend-1");
      assert.equal(list[0]?.provider, "chat");
      assert.equal(list[0]?.handle, "friend-1");
      const thread = await messages.conversation("chat:friend-1");
      assert.equal(thread[0]?.text, "Hello");
      assert.equal(thread[0]?.provider, "chat");

      assert.deepEqual(await messages.send("chat:friend-1", "Back"), { ok: true, error: "" });
      assert.deepEqual(sent, [{ handle: "friend-1", text: "Back" }]);
      messages.removeProvider("chat");
      assert.equal(hear.deliver, null);
    });
  });

  it("keeps an app's message and forwards a send back to it", async () => {
    await withStore(async (dir) => {
      const forwarded: unknown[] = [];
      const messages = new Messages({ dir, run: async () => result("", 1), clock, forwardToApp: (app, request) => forwarded.push({ app, ...request }) });
      await messages.deliver("chat", { id: "in-1", handle: "friend-1", text: "Hello", at: 5 });
      const list = await messages.conversations();
      assert.equal(list[0]?.number, "app:chat:friend-1");
      assert.equal(list[0]?.provider, "app:chat");
      assert.equal(list[0]?.last, "Hello");
      assert.deepEqual(await messages.send("app:chat:friend-1", "Back"), { ok: true, error: "" });
      assert.deepEqual(forwarded, [{ app: "chat", action: "send", id: "app:chat:1", handle: "friend-1", text: "Back" }]);
      const thread = await messages.conversation("app:chat:friend-1");
      assert.equal(thread[thread.length - 1]?.text, "Back");
      assert.equal(thread[thread.length - 1]?.mine, true);
    });
  });

  it("takes a pushed SMS from the watch without waiting for the poll", async () => {
    await withStore(async (dir) => {
      let pushed = false;
      const heard = { trigger: null as (() => void) | null };
      const watch = (changed: () => void): (() => void) => {
        heard.trigger = changed;
        return () => {
          heard.trigger = null;
        };
      };
      const run: Run = async (_command, args) => {
        if (args[0] === "-L") return result(listed(MODEM));
        if (args[0] === "-m" && args.includes("--messaging-list-sms")) return result(messaging(pushed ? [SMS1] : []));
        if (args[0] === "-s" && args[1] === SMS1) {
          return result(detail({ number: "+15551230001", text: "Pushed", timestamp: "2026-11-22T10:00:00Z", pdu: "deliver", state: "received" }));
        }
        return result("", 1, "unexpected arguments");
      };
      const emitted: string[] = [];
      const messages = new Messages({ dir, run, clock, watch, emitMessage: (message) => emitted.push(message.text) });
      messages.start();
      await delay(20);
      assert.deepEqual(emitted, []);
      pushed = true;
      heard.trigger?.();
      await delay(20);
      assert.deepEqual(emitted, ["Pushed"]);
      const list = await messages.conversations();
      assert.equal(list[0]?.number, "+15551230001");
      assert.equal(list[0]?.provider, "sms");
      messages.stop();
    });
  });

  it("answers the messages actions: send, draft, mark read and remove", async () => {
    await withStore(async (dir) => {
      const run: Run = async (_command, args) => {
        if (args[0] === "-L") return result(listed(MODEM));
        if (args[0] === "-m" && args.includes("--messaging-list-sms")) return result(messaging([]));
        if (args[0] === "-m" && args.some((arg) => arg.startsWith("--messaging-create-sms="))) {
          return result("Successfully created new SMS: /org/freedesktop/ModemManager1/SMS/9");
        }
        if (args[0] === "-s" && args[2] === "--send") return result("");
        return result("", 1, "unexpected arguments");
      };
      const messages = new Messages({ dir, run, clock });
      const actions = carlosActions({ messages } as unknown as Keepers);
      assert.deepEqual(await actions["messages.send"]({ number: "+15551230001", text: "Hello" }), { ok: true, error: "" });
      assert.deepEqual((await messages.conversations()).map((entry) => entry.last), ["Hello"]);

      assert.equal(await actions["messages.draft"]({ conversation: "+15551230001", text: "Not yet" }), null);
      assert.equal((await messages.conversations())[0]?.draft, "Not yet");

      const thread = (await actions["messages.read"]({ number: "+15551230001" })) as unknown[];
      assert.equal(thread.length, 1);
      assert.equal((await messages.conversations())[0]?.unread, 0);

      assert.equal(await actions["messages.remove"]({ conversation: "+15551230001" }), null);
      assert.deepEqual(await messages.conversations(), []);
      assert.deepEqual(await messages.conversation("+15551230001"), []);
    });
  });
});

describe("messages.jsonl", () => {
  it("is brought into the models once, with a conversation per number, and kept as messages.jsonl.bak", async () => {
    await withStore(async (dir) => {
      writeFileSync(join(dir, "messages.jsonl"), [
        JSON.stringify({ id: "a", number: "+15551230001", text: "Hello\nthere", at: 100, mine: false, state: "received", read: false }),
        JSON.stringify({ id: "b", number: "+15551230001", text: "Hi", at: 200, mine: true, state: "sent", read: true }),
        "not json",
      ].join("\n") + "\n");
      const messages = new Messages({ dir, run: async () => result("", 1), clock });
      await messages.open();
      assert.deepEqual(await messages.conversations(), [{ number: "+15551230001", last: "Hi", at: 200, unread: 1, provider: "sms", handle: "tel:+15551230001", person: "", draft: "" }]);
      assert.equal(existsSync(join(dir, "messages.jsonl")), false);
      assert.equal(existsSync(join(dir, "messages.jsonl.bak")), true);
    });
  });
});

describe("messages service", () => {
  it("answers its name, methods, and a call reaches the module", async () => {
    await withStore(async (dir) => {
      const fake = fakeModem();
      const service = messagesService(new Messages({ dir, run: fake.run, clock }));
      assert.equal(service.name, "messages");
      assert.deepEqual(service.methods.map((entry) => entry.name), ["messagesAvailable"]);
      assert.deepEqual(service.events, ["message", "conversation", "messageProvider"]);
      assert.equal(await service.methods[0]?.invoke(new Args([])), true);
    });
  });
});
