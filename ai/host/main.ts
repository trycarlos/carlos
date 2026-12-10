/**
 * @file The AI host's entry point: read the port from the command line, take the bearer token from
 * the environment or `~/.config/carlos-ai-host/token` (created once, mode 0600), start the server on
 * 127.0.0.1, and print its address and the token file's path. The token itself is never printed.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { createHost, type Host } from "./server.ts";
import { SERVER_NAME, startHostAgent } from "./factory.ts";

const TOKEN_DIR = join(homedir(), ".config", "carlos-ai-host");
const TOKEN_FILE = join(TOKEN_DIR, "token");

const usage = "usage: node main.ts [--port <number>]";

const parsePort = (args: string[]): number => {
  let port = 8765;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--port") {
      const value = args[i + 1];
      if (value === undefined) throw new Error("--port needs a number");
      port = Number(value);
      i += 1;
    } else if (arg.startsWith("--port=")) {
      port = Number(arg.slice("--port=".length));
    } else if (arg === "--help" || arg === "-h") {
      process.stdout.write(usage + "\n");
      process.exit(0);
    } else {
      throw new Error("unknown argument: " + arg);
    }
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("the port must be between 0 and 65535");
  }
  return port;
};

const tokenFileToken = (): string => {
  if (!existsSync(TOKEN_FILE)) {
    mkdirSync(TOKEN_DIR, { recursive: true, mode: 0o700 });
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

const run = async (): Promise<void> => {
  let port: number;
  try {
    port = parsePort(process.argv.slice(2));
  } catch (error: unknown) {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n" + usage + "\n");
    process.exitCode = 2;
    return;
  }
  const fromEnvironment = process.env["CARLOS_AI_HOST_TOKEN"];
  const token = fromEnvironment !== undefined && fromEnvironment.length > 0 ? fromEnvironment : tokenFileToken();
  const host: Host = await createHost({ token, start: startHostAgent, port, serverName: SERVER_NAME });

  process.stdout.write(
    "carlOS AI host listening on " + host.url + "\ntoken file: " + TOKEN_FILE + "\n",
  );

  const stop = async (): Promise<void> => {
    await host.close();
    process.exit(0);
  };
  process.once("SIGINT", () => void stop());
  process.once("SIGTERM", () => void stop());
};

void run().catch((error: unknown) => {
  process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
