/**
 * @file The AI host's entry point: read the port and the `--lan`/`--pair` flags from the command
 * line, take the bearer token from the environment or `~/.config/carlos-ai-host/token` (created
 * once, mode 0600), load the host's static key, and start the server. With `--lan` it also prints
 * the home-network addresses; with `--pair` it opens the pairing window and prints the QR code of
 * a one-time pairing link. The `phones` and `forget` commands list and remove paired phones without
 * starting the server. No key or token is printed.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { hostname, networkInterfaces } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { createInterface, type Interface } from "node:readline";
import { exportPublicKey, pairLink } from "@carlos/pair";
import { encode, toTerminal } from "@lightstart/qr";
import { createHost, type Host } from "./server.ts";
import { SERVER_NAME, startHostAgent } from "./factory.ts";
import { defaultConfigDir, loadOrCreateHostKey } from "./keys.ts";
import { PairingWindow, PhoneStore } from "./pairing.ts";
import { internetAddress, readCloudflareToken, readInternetConfig, startInternetUpdater, type InternetUpdater } from "./internet.ts";

const CONFIG_DIR = process.env["CARLOS_AI_HOST_CONFIG"] ?? defaultConfigDir();
const TOKEN_FILE = join(CONFIG_DIR, "token");
const PHONES_FILE = join(CONFIG_DIR, "phones.json");

const usage =
  "usage: node main.ts [--port <number>] [--lan] [--pair]\n" +
  "       node main.ts phones\n" +
  "       node main.ts forget <id>";

interface ServeCommand {
  mode: "serve";
  port: number;
  lan: boolean;
  pair: boolean;
}

type Command = ServeCommand | { mode: "phones" } | { mode: "forget"; id: string };

const parseCommand = (args: string[]): Command => {
  if (args[0] === "phones") {
    if (args.length > 1) throw new Error("phones takes no arguments");
    return { mode: "phones" };
  }
  if (args[0] === "forget") {
    const id = args[1];
    if (id === undefined) throw new Error("forget needs a phone id");
    if (args.length > 2) throw new Error("forget takes one phone id");
    return { mode: "forget", id };
  }
  let port = 8765;
  let lan = false;
  let pair = false;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--port") {
      const value = args[i + 1];
      if (value === undefined) throw new Error("--port needs a number");
      port = Number(value);
      i += 1;
    } else if (arg.startsWith("--port=")) {
      port = Number(arg.slice("--port=".length));
    } else if (arg === "--lan") {
      lan = true;
    } else if (arg === "--pair") {
      pair = true;
    } else if (arg === "--help" || arg === "-h") {
      process.stdout.write(usage + "\n");
      process.exit(0);
    } else {
      throw new Error("unknown argument: " + arg);
    }
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("the port must be between 0 and 65535");
  }
  return { mode: "serve", port, lan, pair };
};

const tokenFileToken = (): string => {
  if (!existsSync(TOKEN_FILE)) {
    mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
    writeFileSync(TOKEN_FILE, randomBytes(32).toString("hex") + "\n", { mode: 0o600 });
  }
  chmodSync(TOKEN_FILE, 0o600);
  const token = readFileSync(TOKEN_FILE, "utf8").trim();
  if (token.length === 0) {
    const fresh = randomBytes(32).toString("hex");
    writeFileSync(TOKEN_FILE, fresh + "\n", { mode: 0o600 });
    return fresh;
  }
  return token;
};

const phoneStore = (): PhoneStore => new PhoneStore(PHONES_FILE);

const listPhones = (): void => {
  const phones = phoneStore().list();
  if (phones.length === 0) {
    process.stdout.write("no phones paired\n");
    return;
  }
  for (const phone of phones) {
    process.stdout.write(phone.id + "\t" + phone.name + "\t" + phone.pairedAt + "\n");
  }
};

const forgetPhone = (id: string): void => {
  if (!phoneStore().forget(id)) {
    process.stderr.write("no phone with id " + id + "\n");
    process.exitCode = 1;
    return;
  }
  process.stdout.write("Forgot " + id + ".\n");
};

const homeAddresses = (): string[] => {
  const addresses: string[] = [];
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal) addresses.push(entry.address);
    }
  }
  return addresses;
};

const serve = async (command: ServeCommand): Promise<void> => {
  if (command.pair && !command.lan) {
    throw new Error("--pair needs --lan: a phone cannot reach 127.0.0.1");
  }
  const fromEnvironment = process.env["CARLOS_AI_HOST_TOKEN"];
  const token = fromEnvironment !== undefined && fromEnvironment.length > 0 ? fromEnvironment : tokenFileToken();
  const name = hostname();
  const hostKey = await loadOrCreateHostKey(CONFIG_DIR);
  const phones = phoneStore();
  const addresses = command.lan ? homeAddresses() : [];
  if (command.pair && addresses.length === 0) {
    throw new Error("--pair needs a home-network address, and none was found");
  }

  let readline: Interface | null = null;
  const askCode = (phoneName: string): Promise<string> =>
    new Promise<string>((resolve) => {
      if (readline === null) {
        readline = createInterface({ input: process.stdin, output: process.stdout });
      }
      readline.question("Phone '" + phoneName + "' wants to pair. Type the code it shows: ", (answer) => {
        resolve(answer.trim());
      });
    });

  const internetConfig = readInternetConfig(CONFIG_DIR);
  const internet = internetConfig === null ? "" : internetAddress(internetConfig);
  const pairing = new PairingWindow({
    hostKey,
    phones,
    hostName: name,
    internet,
    askCode,
    say: (message: string) => process.stdout.write(message + "\n"),
  });
  if (command.pair) pairing.open();

  const host: Host = await createHost({
    token,
    start: startHostAgent,
    port: command.port,
    bind: command.lan ? "0.0.0.0" : "127.0.0.1",
    name,
    serverName: SERVER_NAME,
    v2: { hostKey, phones, pairing, internet },
  });
  let updater: InternetUpdater | null = null;
  const cloudflareToken = internetConfig === null ? null : readCloudflareToken(CONFIG_DIR);
  if (internetConfig !== null && cloudflareToken !== null) {
    updater = startInternetUpdater({
      config: internetConfig,
      token: cloudflareToken,
      log: (line: string) => process.stdout.write(line + "\n"),
    });
  }

  process.stdout.write("carlOS AI host listening on " + host.url + "\n");
  for (const address of addresses) {
    process.stdout.write("home network: http://" + address + ":" + String(host.port) + "\n");
  }
  process.stdout.write("token file: " + TOKEN_FILE + "\n");
  if (internet.length > 0) process.stdout.write("internet address: " + internet + "\n");

  if (command.pair) {
    const address = addresses[0];
    const secret = pairing.qrSecret;
    if (address === undefined || secret === null) {
      throw new Error("--pair needs a home-network address and an open window");
    }
    const link = pairLink({
      address: "http://" + address + ":" + String(host.port),
      hostKey: await exportPublicKey(hostKey.publicKey),
      secret,
      hostName: name,
    });
    process.stdout.write("\n" + toTerminal(encode(link), { margin: 2 }) + "\n");
    process.stdout.write("Or paste this link on the phone:\n" + link + "\n");
    process.stdout.write("Scan it in Settings › AI › Pair a computer.\n");
  }

  const stop = async (): Promise<void> => {
    updater?.stop();
    if (readline !== null) readline.close();
    await host.close();
    process.exit(0);
  };
  process.once("SIGINT", () => void stop());
  process.once("SIGTERM", () => void stop());
};

const run = async (): Promise<void> => {
  let command: Command;
  try {
    command = parseCommand(process.argv.slice(2));
  } catch (error: unknown) {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n" + usage + "\n");
    process.exitCode = 2;
    return;
  }
  if (command.mode === "phones") {
    listPhones();
    return;
  }
  if (command.mode === "forget") {
    forgetPhone(command.id);
    return;
  }
  await serve(command);
};

void run().catch((error: unknown) => {
  process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
