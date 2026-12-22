/**
 * @file Writes `public/page.js`, the script carlOS runs in the app's hidden WhatsApp Web: wa-js as
 * published, the engine with its guard, and the wire to the app. `pnpm build` runs it first.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pageScript } from "../src/engine/page.js";

const SHA256 = "7083613c1b5da452b13952ab9a3ca2479a737e447f3348d5e801326f890c42db";

const file = createRequire(import.meta.url).resolve("@wppconnect/wa-js");
const wajs = readFileSync(file, "utf8");
const found = createHash("sha256").update(wajs).digest("hex");
if (found !== SHA256) throw new Error(`wa-js is not the one reviewed: ${found}`);
mkdirSync(new URL("../public/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/page.js", import.meta.url), pageScript(wajs));
