// Builds the switcher canvas from directions.mjs with the design system's tokens, then prerenders its
// boards so the shell's own tags are drawn before the static page is written.
import { css } from "../system/tokens.mjs";
import { layoutCanvas } from "@lightstart/design";
import { prerenderBoards } from "../system/prerender.mjs";
import directions from "./directions.mjs";

const n = layoutCanvas(".", directions(css("night")));
const prerendered = await prerenderBoards(".", { theme: "night" });
console.log(`${n} boards${prerendered.length ? `; ${prerendered.length} prerendered` : ""}`);
