import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { openPage } from "@lightstart/app/web/test";
import manifest from "../.light/app.js";
import sessions from "../src/controllers/sessions.js";
import { setDevScenario } from "../src/lib/dev.js";

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = "/src/styles.css";
document.head.append(stylesheet);
await new Promise((resolve, reject) => {
  stylesheet.addEventListener("load", () => resolve(undefined), { once: true });
  stylesheet.addEventListener("error", () => reject(new Error("could not load src/styles.css")), { once: true });
});

/** @type {Awaited<ReturnType<typeof openPage>> | null} */
let page = null;

/** @param {number} width */
const setWidth = (width) => {
  Object.defineProperty(globalThis, "innerWidth", { configurable: true, value: width });
  globalThis.dispatchEvent(new Event("resize"));
};

const restoreWidth = () => {
  Reflect.deleteProperty(globalThis, "innerWidth");
  globalThis.dispatchEvent(new Event("resize"));
};

/**
 * @param {() => boolean} check
 * @param {number} [timeout]
 * @returns {Promise<void>}
 */
const until = async (check, timeout = 4000) => {
  const end = Date.now() + timeout;
  for (;;) {
    if (check()) return;
    if (Date.now() >= end) throw new Error("timed out waiting");
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};

/**
 * @param {string} path
 * @param {number} [width]
 * @returns {Promise<Awaited<ReturnType<typeof openPage>>>}
 */
const openAt = async (path, width = 390) => {
  setWidth(width);
  const opened = await openPage(manifest, { path });
  globalThis.dispatchEvent(new Event("resize"));
  await until(() => document.documentElement.dataset.size === (width < 600 ? "compact" : "expanded"));
  page = opened;
  return opened;
};

/** @param {Element} host @returns {boolean} */
const disabled = (host) => {
  if (host.hasAttribute("disabled") || Reflect.get(host, "disabled") === true) return true;
  const inner = host.querySelector("button");
  return inner instanceof HTMLButtonElement && inner.disabled;
};

/** @param {Element} host */
const click = (host) => {
  const inner = host.querySelector("[part~=lc-link-anchor]") ?? host;
  if (!(inner instanceof HTMLElement)) throw new Error("nothing to click");
  inner.click();
};

/** @returns {{ request: (method: string, args?: unknown[]) => Promise<unknown>, calls: Array<{ method: string, args: unknown[] | undefined }> }} */
const devHost = () => /** @type {{ request: (method: string, args?: unknown[]) => Promise<unknown>, calls: Array<{ method: string, args: unknown[] | undefined }> }} */ (
  Reflect.get(globalThis, "__lightcodeDev")
);

/** @param {Element} host @param {string} value */
const setInput = (host, value) => {
  const input = host.matches("input, textarea") ? host : host.querySelector("input, textarea");
  if (!(input instanceof HTMLInputElement) && !(input instanceof HTMLTextAreaElement)) throw new Error("no input to type in");
  input.focus();
  input.value = value;
  if (input instanceof HTMLTextAreaElement) input.setSelectionRange(value.length, value.length);
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

/** @param {Element} radio */
const clickRadio = (radio) => {
  const input = radio.querySelector("input");
  if (!(input instanceof HTMLInputElement)) throw new Error("no radio to click");
  input.click();
};

/** @param {Element} checkbox */
const clickCheckbox = (checkbox) => {
  const input = checkbox.querySelector('input[type="checkbox"]');
  if (!(input instanceof HTMLInputElement)) throw new Error("no checkbox to click");
  input.click();
};

/** @param {string} method @param {Array<{ method: string, args: unknown[] | undefined }>} calls */
const lastCall = (method, calls) => {
  const found = [...calls].reverse().find((call) => call.method === method);
  if (found === undefined) throw new Error("no " + method + " call");
  return found;
};

const watchUnavailable = () => {
  /** @type {string[]} */
  const seen = [];
  const check = () => {
    const text = document.body.textContent ?? "";
    if (text.includes("Session unavailable")) seen.push(text);
  };
  check();
  const observer = new MutationObserver(check);
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  return {
    seen,
    stop: () => observer.disconnect(),
    assertNone: () => {
      check();
      observer.disconnect();
      assert.equal(seen.length, 0, "Session unavailable must not appear");
    },
  };
};

const stopPage = async () => {
  const opened = page;
  page = null;
  if (opened !== null) await opened.stop();
};

afterEach(async () => {
  await stopPage();
  restoreWidth();
});

describe("the computers and their sessions list", () => {
  it("groups by computer, waiting first, and opens a session", async () => {
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("2 need you");
    await opened.shows("Write the release notes for v0.7");
    await opened.shows("Add the Redmi camera manifest");

    const groups = [...document.querySelectorAll("lightcode-sessions .lc-comphead .lc-compname")].map((el) => el.textContent ?? "");
    assert.deepEqual(groups, ["Studio", "alanleal-730QDA"]);
    const rows = [...document.querySelectorAll("lightcode-sessions .lc-srow")];
    const keys = rows.map((row) => row.querySelector("[data-key]")?.getAttribute("data-key"));
    assert.deepEqual(keys, ["web", "unix", "claude-b99bad22-bab3-494d-94ad-5e9b", "docs", "cam", "cli", "rev"]);
    assert.equal(document.querySelectorAll("lightcode-sessions .lc-srow.waiting").length, 2);
    assert.equal(document.querySelectorAll("lightcode-sessions .lc-srow.off").length, 0);
    assert.equal(document.querySelectorAll("lightcode-sessions .lc-mark").length, 0);
    assert.equal(document.querySelectorAll("lightcode-sessions .lc-rbody").length, 7);
    assert.match(rows[0]?.textContent ?? "", /Waiting for you/);
    assert.match(rows[0]?.textContent ?? "", /website · Codex/);
    assert.equal(rows[0]?.textContent?.includes("GPT-5.2"), false);
    assert.equal(rows[0]?.textContent?.includes("Wants to run"), false);
    const untitled = rows[2];
    assert.match(untitled?.textContent ?? "", /lightcode · Claude/);
    assert.equal(untitled?.textContent?.includes("claude-b99bad22-bab3-494d-94ad-5e9b"), false);
    assert.equal(untitled?.textContent?.includes("Opus 4.5"), false);
    assert.match(rows[4]?.textContent ?? "", /devices · light/);
    assert.match(rows[4]?.textContent ?? "", /Waiting for you/);

    const first = rows[0]?.querySelector("lc-list-row");
    assert.ok(first);
    assert.equal(first.getAttribute("href"), "/session/studio/web");
  });

  it("shows each computer's compact rate-limit windows in its heading and marks 85% as a warning", async () => {
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("Write the release notes for v0.7");
    const heads = [...document.querySelectorAll("lightcode-sessions .lc-comphead")];
    assert.equal(heads.length, 2);
    const studio = heads[0]?.querySelector(".lc-complimits")?.textContent ?? "";
    assert.match(studio, /Claude\s+5h 44%\s*·\s*week 24%/);
    assert.equal(studio.includes("resets"), false, "the heading shows the compact form");
    assert.equal(studio.includes("Codex"), false, "an agent with no known windows is left out");
    const linux = heads[1]?.querySelector(".lc-complimits")?.textContent ?? "";
    assert.match(linux, /opencode\s+5h 85%\s*·\s*week 40%/);
    assert.ok(heads[1]?.querySelector(".lc-complimits .lc-limit.warning"), "85% uses the warning colour");
  });

  it("shows the session agent's windows in the header, and none for an agent without them", async () => {
    setDevScenario("default");
    let opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    const limits = document.querySelector("lightcode-session .lc-shlimits");
    assert.ok(limits);
    assert.match(limits.textContent ?? "", /5h 44%/);
    assert.match(limits.textContent ?? "", /resets/);
    assert.match(limits.textContent ?? "", /week 24%/);
    assert.equal(limits.querySelector(".warning"), null);
    await stopPage();

    setDevScenario("default");
    opened = await openAt("/session/linux/cli", 390);
    await opened.shows("Split the design CLI renderer");
    const warned = document.querySelector("lightcode-session .lc-shlimits");
    assert.match(warned?.textContent ?? "", /5h 85%/);
    assert.ok(warned?.querySelector(".lc-limit.warning"), "85% uses the warning colour");
    await stopPage();

    setDevScenario("default");
    opened = await openAt("/session/studio/web", 390);
    await opened.shows("Write the release notes for v0.7");
    assert.equal(document.querySelector("lightcode-session .lc-shlimits"), null, "Codex has no known windows");
    await stopPage();

    setDevScenario("default");
    opened = await openAt("/session/studio/unix", 1440);
    await opened.shows("Fix the Backend e2e on the phone build");
    assert.match(document.querySelector("lightcode-session .lc-dhlimits")?.textContent ?? "", /5h 44%/);
  });

  it("shows no context meter when the session has not reported its context", async () => {
    setDevScenario("default");
    const host = devHost();
    const original = host.request.bind(host);
    host.request = async (method, args) => {
      const answer = await original(method, args);
      if (method === "computer.sessions") {
        const snapshot = /** @type {{ computers: Array<{ sessions: Array<Record<string, unknown>> }> }} */ (structuredClone(answer));
        for (const computer of snapshot.computers)
          for (const session of computer.sessions) {
            session["contextUsed"] = 0;
            session["contextSize"] = 200000;
          }
        return snapshot;
      }
      return answer;
    };
    try {
      const opened = await openAt("/session/studio/unix", 390);
      await opened.shows("Fix the Backend e2e on the phone build");
      assert.equal(document.querySelector("lightcode-session .lc-ctx"), null, "contextUsed 0 shows no meter");
      assert.match(document.querySelector("lightcode-session .lc-shstats")?.textContent ?? "", /\$0\.42/);
    } finally {
      host.request = original;
    }
  });

  it("collapses ended sessions into an Earlier row that opens and closes in place", async () => {
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("Write the release notes for v0.7");
    const earlier = [...document.querySelectorAll("lightcode-sessions lc-button.lc-earlier")];
    assert.equal(earlier.length, 2);
    assert.deepEqual(earlier.map((button) => (button.textContent ?? "").trim()), ["Earlier · 4", "Earlier · 4"]);
    assert.equal(earlier[0]?.getAttribute("aria-expanded"), "false");
    const before = document.querySelectorAll("lightcode-sessions .lc-srow").length;
    click(earlier[0] ?? document.body);
    await until(() => document.querySelectorAll("lightcode-sessions .lc-srow").length === before + 4);
    await opened.shows("Draft the v0.6 release notes");
    const keys = [...document.querySelectorAll("lightcode-sessions .lc-srow")]
      .map((row) => row.querySelector("[data-key]")?.getAttribute("data-key"))
      .filter((key) => key?.startsWith("old-"));
    assert.deepEqual(keys, ["old-notes", "old-build", "old-links", "old-settings"]);
    const endedRow = [...document.querySelectorAll("lightcode-sessions .lc-srow")].find(
      (row) => row.querySelector("[data-key]")?.getAttribute("data-key") === "old-notes",
    );
    assert.match(endedRow?.textContent ?? "", /Draft the v0.6 release notes/);
    assert.match(endedRow?.textContent ?? "", /website · Codex/);
    assert.equal(endedRow?.textContent?.includes("Working"), false);
    assert.equal(endedRow?.textContent?.includes("Finished"), false);
    assert.equal(document.querySelector("lightcode-sessions lc-button.lc-earlier")?.getAttribute("aria-expanded"), "true");
    click(document.querySelector("lightcode-sessions lc-button.lc-earlier") ?? document.body);
    await until(() => document.querySelectorAll("lightcode-sessions .lc-srow").length === before);
    assert.equal(document.querySelector("lightcode-sessions .lc-srow")?.textContent?.includes("Draft the v0.6 release notes"), false);
  });

  it("shows the loading, empty and error states", async () => {
    setDevScenario("loading");
    let opened = await openAt("/", 390);
    await opened.shows("Asking carlOS’s AI host for your computers…");
    await opened.find("lightcode-sessions lc-skeleton");
    assert.equal(document.querySelectorAll("lightcode-sessions .lc-srow").length, 0);
    await stopPage();

    setDevScenario("empty");
    const devHost = /** @type {{ request: (method: string, args?: unknown[]) => Promise<unknown> }} */ (Reflect.get(globalThis, "__lightcodeDev"));
    const originalRequest = devHost.request.bind(devHost);
    /** @type {Array<{ method: string, args: unknown[] | undefined }>} */
    const calls = [];
    devHost.request = (method, args) => {
      calls.push({ method, args });
      return originalRequest(method, args);
    };
    try {
      opened = await openAt("/", 390);
      await opened.shows("No computer paired yet");
      await opened.shows("Pair a computer");
      await opened.shows("Opens Settings › AI › Pair a computer.");
      assert.ok(document.querySelector("lightcode-sessions lc-empty-state"));
      const pair = document.querySelector("lightcode-sessions lc-button");
      assert.ok(pair);
      const inner = pair.querySelector("[part~=lc-link-anchor]") ?? pair;
      if (!(inner instanceof HTMLElement)) throw new Error("nothing to click");
      inner.click();
      await until(() => calls.some((call) => call.method === "apps.open"));
      const open = calls.find((call) => call.method === "apps.open");
      assert.deepEqual(open?.args, ["settings", "/ai"]);
    } finally {
      devHost.request = originalRequest;
      await stopPage();
    }

    setDevScenario("error");
    opened = await openAt("/", 390);
    await opened.shows("The AI host isn’t answering");
    await opened.shows("Try again");
    await opened.shows("Settings › AI");
    await opened.shows("Studio and alanleal-730QDA are not reachable right now.");
    await stopPage();

    setDevScenario("error");
    opened = await openAt("/", 1440);
    await opened.shows("The AI host isn’t answering");
    await opened.find(".lc-detail-pane .lc-dempty");
    assert.match(document.querySelector(".lc-detail-pane")?.textContent ?? "", /Sessions are unavailable/);
    await stopPage();

    setDevScenario("grant");
    opened = await openAt("/", 390);
    await opened.shows("Lightcode needs to see your paired computers' sessions");
    await opened.shows("Ask again");
    assert.equal(document.querySelector("lightcode-sessions")?.textContent?.includes("The AI host isn’t answering"), false);
    const host = /** @type {{ calls: Array<{ method: string }> }} */ (Reflect.get(globalThis, "__lightcodeDev"));
    const before = host.calls.filter((call) => call.method === "computer.computers").length;
    click(document.querySelector("lightcode-sessions lc-button") ?? document.body);
    await until(() => host.calls.filter((call) => call.method === "computer.computers").length > before);
  });

  it("keeps a computer out of reach with its last known sessions", async () => {
    setDevScenario("outofreach");
    const opened = await openAt("/", 390);
    await opened.shows("1 need you");
    const heads = [...document.querySelectorAll("lightcode-sessions .lc-comphead")];
    assert.equal(heads.length, 2);
    assert.equal(heads[0]?.querySelector(".lc-compmeta"), null);
    assert.match(heads[1]?.querySelector(".lc-compmeta")?.textContent ?? "", /^Out of reach · last seen \d{2}:\d{2}$/);
    assert.equal(document.querySelector("lightcode-sessions .lc-sub")?.textContent?.includes("reachable"), false);
    const cli = [...document.querySelectorAll("lightcode-sessions .lc-srow")].find(
      (row) => row.querySelector("[data-key]")?.getAttribute("data-key") === "cli",
    );
    assert.ok(cli?.classList.contains("off"));
    assert.match(document.querySelectorAll("lightcode-sessions .lc-comphead.off .lc-compname")[0]?.textContent ?? "", /alanleal-730QDA/);
  });

  it("truncates long names while keeping the state, cost and meter visible", async () => {
    setDevScenario("longnames");
    const opened = await openAt("/", 390);
    await opened.shows("1 need you");
    await opened.shows("alanleal-ThinkPad-X1-Carbon-Gen-9-Workstation");
    await opened.shows("carlos-camera-pipeline-for-redmi-note-9-pro-max");
    await opened.shows("Fix the Backend e2e on the phone build after the settings row refactor and update the docs");
    assert.equal(document.querySelectorAll("lightcode-sessions .lc-srow").length, 6);
    const app = document.querySelector(".lc-app");
    assert.ok(app instanceof HTMLElement);
    assert.ok(app.scrollWidth <= app.clientWidth + 1, "the long list does not scroll sideways");

    await opened.navigate("/session/long/long");
    await opened.shows("Working on a turn");
    await opened.shows("claude-sonnet-4-5-20260929");
    const stats = document.querySelector(".lc-shstats");
    assert.match(stats?.textContent ?? "", /\$0\.42/);
    assert.match(stats?.textContent ?? "", /Context\s*38%/);
    const sessionApp = document.querySelector(".lc-session");
    assert.ok(sessionApp instanceof HTMLElement);
    assert.ok(sessionApp.scrollWidth <= sessionApp.clientWidth + 1, "the long header does not scroll sideways");
  });
});

describe("one live session and its transcript", () => {
  it("reads the transcript from the bottom and opens tools into wells", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    await opened.shows("Working on a turn");
    await opened.shows("I’ll run the shell suite, then reproduce the Backend e2e failure.");
    await opened.shows("pnpm test --filter @carlos/backend");
    assert.ok(document.querySelector("lightcode-session .lc-caret"), "the streaming agent has a caret");
    assert.equal(document.querySelector("lightcode-session .lc-reason"), null);
    const composerInput = document.querySelector("lightcode-session .lc-composer-input");
    assert.ok(composerInput);
    assert.equal(disabled(composerInput), false);
    assert.ok(disabled(document.querySelector("lightcode-session .lc-send") ?? document.body));

    const edit = [...document.querySelectorAll("lightcode-session .lc-tool")].find((tool) =>
      tool.textContent?.includes("system/shell/src/views/carlos-settings.js"),
    );
    assert.ok(edit);
    click(edit.querySelector("lc-button") ?? edit);
    await opened.find("lightcode-session .lc-diff");
    assert.equal(document.querySelectorAll("lightcode-session .lc-dl.add").length, 2);
    assert.equal(document.querySelectorAll("lightcode-session .lc-dl.del").length, 1);

    const plan = [...document.querySelectorAll("lightcode-session .lc-tool")].find((tool) => tool.textContent?.includes("Plan"));
    assert.ok(plan);
    click(plan.querySelector("lc-button") ?? plan);
    await opened.find("lightcode-session .lc-todo");
    assert.equal(document.querySelectorAll("lightcode-session .lc-todoitem").length, 4);

    const subagent = document.querySelector("lightcode-session .lc-subcard");
    assert.match(subagent?.textContent ?? "", /Subagent · Explore/);
    assert.match(subagent?.textContent ?? "", /Haiku 4\.5 · 6 tool calls · 48 s/);
  });

  it("renders Markdown message text as elements, never raw syntax", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/docs", 390);
    await opened.shows("What changed");
    await opened.shows("Build the app with");
    const agentBody = document.querySelector("lightcode-session .lc-a .lc-abody");
    assert.ok(agentBody);
    const md = agentBody.querySelector("lc-markdown");
    assert.ok(md);
    assert.equal(Reflect.get(md, "unsafeHtml"), false);
    assert.equal(Reflect.get(md, "remoteImages"), false);
    assert.ok(md.querySelector("h2"));
    assert.equal(md.querySelectorAll("ul li").length, 3);
    assert.ok(md.querySelector("table thead th"));
    assert.ok(md.querySelector("lc-code-block"));
    assert.ok(md.querySelector("code"));
    const link = md.querySelector('a[href="https://example.com/light"]');
    assert.ok(link);
    assert.equal(link.textContent, "Light docs");
    const raw = md.textContent ?? "";
    assert.equal(raw.includes("## What changed"), false);
    assert.equal(raw.includes("| Step | Command |"), false);
    assert.equal(raw.includes("- Build the app"), false);
    assert.equal(raw.includes("]("), false);

    const userBody = document.querySelector("lightcode-session .lc-u .lc-ubody");
    assert.ok(userBody);
    assert.ok(userBody.querySelector("lc-markdown code"));
    assert.ok(userBody.querySelector('a[href="https://example.com/guide"]'));
    assert.equal((userBody.textContent ?? "").includes("`pnpm test`"), false);

    const sessionApp = document.querySelector(".lc-session");
    assert.ok(sessionApp instanceof HTMLElement);
    assert.ok(sessionApp.scrollWidth <= sessionApp.clientWidth + 1, "the markdown table and code stay inside the message");

    await opened.navigate("/session/studio/unix");
    await opened.shows("I’ll run the shell suite");
    assert.ok(document.querySelector("lightcode-session .lc-a .lc-abody lc-markdown"), "streaming text renders as Markdown too");
  });

  it("shows the waiting panels with their answers ready", async () => {
    setDevScenario("default");
    let opened = await openAt("/session/studio/web", 390);
    await opened.shows("Allow running this command?");
    const permission = await opened.find("carlos-sheet.lc-waitpanel[open]");
    await opened.shows("git push --force-with-lease origin main");
    assert.match(permission.textContent ?? "", /Codex · website · Studio/);
    const permissionButtons = [...permission.querySelectorAll(".lc-waitsheet lc-button")];
    assert.deepEqual(permissionButtons.map((button) => (button.textContent ?? "").trim()), ["Allow once", "Allow always", "Deny"]);
    for (const button of permissionButtons) assert.equal(disabled(button), false);
    assert.match(document.querySelector("lightcode-session .lc-reason")?.textContent ?? "", /Waiting for you: answer Codex’s permission request/);
    await stopPage();

    setDevScenario("default");
    opened = await openAt("/session/linux/cam", 390);
    await opened.shows("Which camera sensor is on this Redmi?");
    const question = await opened.find("carlos-sheet.lc-waitpanel[open]");
    assert.match(question.textContent ?? "", /light · devices · alanleal-730QDA/);
    assert.equal(question.querySelectorAll("lc-radio-group").length, 1);
    assert.deepEqual(
      [...question.querySelectorAll("lc-radio")].map((radio) => (radio.textContent ?? "").trim()),
      ["Sony IMX582", "Samsung ISOCELL GM1", "OmniVision OV48B"],
    );
    await opened.shows("Or type an answer:");
    assert.equal(disabled(question.querySelector("lc-input") ?? document.body), false);
    assert.equal(disabled(question.querySelector(".lc-waitsheet lc-button") ?? document.body), true);
    setInput(question.querySelector("lc-input") ?? question, "Use the IMX582 driver");
    await until(() => !disabled(document.querySelector(".lc-waitsheet lc-button") ?? document.body));
    await stopPage();

    setDevScenario("plan");
    opened = await openAt("/session/studio/web", 390);
    await opened.shows("Approve this plan?");
    const plan = await opened.find("carlos-sheet.lc-waitpanel[open]");
    assert.match(plan.textContent ?? "", /1\s*Read the v0\.6 notes/);
    assert.match(plan.textContent ?? "", /4\s*Commit and push/);
    const planButtons = [...plan.querySelectorAll(".lc-waitsheet lc-button")];
    assert.deepEqual(planButtons.map((button) => (button.textContent ?? "").trim()), ["Approve plan", "Ask for changes", "Deny"]);
    for (const button of planButtons) assert.equal(disabled(button), false);
    await stopPage();

    setDevScenario("access");
    opened = await openAt("/session/linux/cam", 390);
    await opened.shows("Grant write access");
    const access = await opened.find("carlos-sheet.lc-waitpanel[open]");
    assert.match(access.textContent ?? "", /light · devices · alanleal-730QDA/);
    assert.ok(access.querySelectorAll("lc-radio").length >= 2);
  });

  it("polls a live session's transcript and repaints when it changes", async () => {
    setDevScenario("default");
    const host = /** @type {{ request: (method: string, args?: unknown[]) => Promise<unknown> }} */ (Reflect.get(globalThis, "__lightcodeDev"));
    const original = host.request.bind(host);
    let polls = 0;
    host.request = async (method, args) => {
      const answer = await original(method, args);
      if (method === "computer.transcript") {
        polls += 1;
        if (polls >= 2) {
          const window = /** @type {{ rows: unknown[] }} */ (answer);
          return {
            .../** @type {Record<string, unknown>} */ (answer),
            revision: 4,
            seq: 10,
            rows: [
              ...window.rows,
              { id: "poll-1", kind: "message", role: "agent", at: Date.now(), text: "Polled update from the agent.", done: true },
            ],
            lastRowId: "poll-1",
          };
        }
      }
      return answer;
    };
    try {
      const opened = await openAt("/session/studio/unix", 390);
      await opened.shows("Polled update from the agent.", { timeout: 5000 });
      assert.ok(polls >= 2, "the open session is polled again");
    } finally {
      host.request = original;
    }
  });

  it("draws a subagent's child calls inside its flat card", async () => {
    setDevScenario("subagent");
    const opened = await openAt("/", 390);
    assert.match(document.querySelector("lightcode-sessions .lc-sub")?.textContent ?? "", /^1 working$/);
    await opened.navigate("/session/studio/unix");
    await opened.shows("Subagent · Explore");
    await opened.find("lightcode-session .lc-subchildren");
    assert.equal(document.querySelectorAll("lightcode-session .lc-subchild").length, 2);
    await opened.shows("system/shell/src/views/carlos-settings.js");
  });

  it("shows an ended session with its transcript and a composer to continue it", async () => {
    setDevScenario("ended");
    const opened = await openAt("/session/linux/ssh", 390);
    await opened.shows("Rotate the SSH config include");
    await opened.shows("Ended");
    await opened.shows("This session ended at");
    await opened.shows("Continue this session");
    assert.ok(document.querySelector("lightcode-session .lc-continuewrap"));
    const host = devHost();
    host.calls.length = 0;
    setInput(document.querySelector("lightcode-session .lc-continuewrap lc-textarea") ?? document.body, "Rotate it again");
    await opened.settle();
    click(document.querySelector("lightcode-session lc-button.lc-continue") ?? document.body);
    await until(() => host.calls.some((call) => call.method === "computer.start"));
    assert.deepEqual(lastCall("computer.start", host.calls).args, [
      {
        computer: "linux",
        folder: "/home/alan/dotfiles",
        agent: "light-agent",
        resume: "ssh-session",
        prompt: "Rotate it again",
      },
    ]);
    await opened.shows("Rotate it again");
    await until(() => document.querySelector("lightcode-session .lc-continuewrap") === null, 4000);
    assert.equal(document.querySelector("lightcode-session .lc-continuewrap"), null, "the resumed session is live again");
    const run = [...document.querySelectorAll("lightcode-session .lc-tool")].find((tool) => tool.textContent?.includes("ssh-add -l"));
    assert.ok(run);
    click(run.querySelector("lc-button") ?? run);
    await opened.shows("4096 SHA256");

    await opened.navigate("/");
    await opened.shows("Rotate the SSH config include");
    assert.equal(document.querySelectorAll("lightcode-sessions .lc-srow").length, 1);
    assert.equal(document.querySelector("lightcode-sessions lc-button.lc-earlier"), null, "the resumed session is live in the list");
  });

  it("keeps the last transcript and disables sending when the computer is out of reach", async () => {
    setDevScenario("outofreach");
    const opened = await openAt("/session/linux/cli", 390);
    await opened.shows("Split the design CLI renderer");
    await opened.shows("Out of reach");
    await opened.shows("I moved the render command into its own module and updated the imports.");
    const reason = document.querySelector("lightcode-session .lc-reason")?.textContent ?? "";
    assert.match(reason, /alanleal-730QDA is out of reach\./);
    assert.match(reason, /Last seen/);
    assert.ok(disabled(document.querySelector("lightcode-session .lc-composer-input") ?? document.body));
    assert.ok(disabled(document.querySelector("lightcode-session .lc-send") ?? document.body));
  });
});

describe("sending messages and answering requests", () => {
  it("grows the composer up to about five lines, wraps and scrolls with the caret, and Enter inserts a new line", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    const host = document.querySelector("lightcode-session .lc-composer-input");
    assert.ok(host);
    assert.equal(host.tagName.toLowerCase(), "lc-textarea");
    const field = host.querySelector("textarea");
    assert.ok(field);
    field.focus();
    assert.ok(parseFloat(getComputedStyle(field).fontSize) >= 16, "the phone does not zoom the field: " + getComputedStyle(field).fontSize + " / " + getComputedStyle(field).font);
    const longText =
      "ThisIsOneVeryLongUnbrokenTokenThatHasToWrapInsideTheField".repeat(2) +
      "\n" +
      Array.from({ length: 12 }, (_, index) => "line " + String(index + 2) + " of a long message that runs past five lines").join("\n");
    setInput(host, longText);
    await until(() => field.scrollHeight > field.clientHeight + 1);
    const lineHeight = parseFloat(getComputedStyle(field).lineHeight);
    assert.ok(field.getBoundingClientRect().height <= lineHeight * 5 + 30, "grows to about five lines");
    assert.equal(getComputedStyle(field).overflowWrap, "anywhere");
    assert.ok(field.scrollWidth <= field.clientWidth + 1, "a long word wraps instead of overflowing the field");
    assert.ok(field.scrollHeight > field.clientHeight, "past five lines it scrolls inside");
    assert.ok(field.scrollTop > 0);
    assert.ok(field.scrollTop + field.clientHeight >= field.scrollHeight - 1, "the caret's line is visible");
    const send = document.querySelector("lightcode-session .lc-send");
    assert.ok(send);
    const fieldRect = host.getBoundingClientRect();
    const sendRect = send.getBoundingClientRect();
    assert.ok(sendRect.left >= fieldRect.right - 1, "Send stays beside the field");
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    assert.equal(field.dispatchEvent(enter), true);
    assert.equal(enter.defaultPrevented, false, "Enter inserts a new line rather than sending");
  });

  it("sends the composer's text, shows the sending state, clears the input and refreshes the transcript", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    const host = devHost();
    host.calls.length = 0;
    const original = host.request.bind(host);
    /** @type {{ release: (() => void) | null }} */
    const pending = { release: null };
    host.request = (method, args) => {
      if (method === "computer.send")
        return new Promise((resolve) => {
          pending.release = () => resolve(original(method, args));
        });
      return original(method, args);
    };
    try {
      const input = document.querySelector("lightcode-session .lc-composer-input");
      assert.ok(input);
      setInput(input, "Please rerun the suite.");
      await until(() => {
        const button = document.querySelector("lightcode-session .lc-send");
        return button !== null && !disabled(button);
      });
      const send = document.querySelector("lightcode-session .lc-send");
      assert.ok(send);
      click(send);
      await until(() => (document.querySelector("lightcode-session .lc-send")?.textContent ?? "").includes("Sending…"));
      assert.equal(disabled(document.querySelector("lightcode-session .lc-send") ?? document.body), true);
      const releaseNow = pending.release;
      if (releaseNow === null) throw new Error("the send did not start");
      releaseNow();
      await opened.shows("Please rerun the suite.");
      const call = lastCall("computer.send", host.calls);
      assert.deepEqual(call.args, [{ computer: "studio", target: "unix", text: "Please rerun the suite." }]);
      await until(() => Reflect.get(document.querySelector("lightcode-session .lc-composer-input") ?? {}, "value") === "");
      assert.equal(document.querySelector("lightcode-session .lc-reason"), null);
    } finally {
      host.request = original;
    }
  });

  it("keeps the composer's text and shows the refusal reason when sending fails", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    const host = devHost();
    host.calls.length = 0;
    const original = host.request.bind(host);
    host.request = (method, args) => {
      if (method === "computer.send") {
        host.calls.push({ method, args });
        return Promise.resolve({ delivered: false, queued: false, why: "The session is busy." });
      }
      return original(method, args);
    };
    try {
      const input = document.querySelector("lightcode-session .lc-composer-input");
      assert.ok(input);
      setInput(input, "Hold on");
      await until(() => {
        const button = document.querySelector("lightcode-session .lc-send");
        return button !== null && !disabled(button);
      });
      click(document.querySelector("lightcode-session .lc-send") ?? document.body);
      await opened.shows("The session is busy.");
      assert.match(document.querySelector("lightcode-session .lc-reason")?.textContent ?? "", /The session is busy\./);
      assert.equal(Reflect.get(document.querySelector("lightcode-session .lc-composer-input") ?? {}, "value"), "Hold on");
      assert.equal((await opened.find("lightcode-session .lc-tr")).textContent?.includes("Hold on"), false);
      assert.deepEqual(lastCall("computer.send", host.calls).args, [{ computer: "studio", target: "unix", text: "Hold on" }]);
    } finally {
      host.request = original;
    }
  });

  it("shows a queued message as queued and clears the composer", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    const host = devHost();
    host.calls.length = 0;
    const original = host.request.bind(host);
    host.request = (method, args) => {
      if (method === "computer.send") {
        host.calls.push({ method, args });
        return Promise.resolve({ delivered: false, queued: true, why: "queued behind a turn" });
      }
      return original(method, args);
    };
    try {
      const input = document.querySelector("lightcode-session .lc-composer-input");
      assert.ok(input);
      setInput(input, "Queue this for later");
      await until(() => {
        const button = document.querySelector("lightcode-session .lc-send");
        return button !== null && !disabled(button);
      });
      click(document.querySelector("lightcode-session .lc-send") ?? document.body);
      await opened.shows("Message queued.");
      assert.match(document.querySelector("lightcode-session .lc-reason")?.textContent ?? "", /Message queued\./);
      assert.equal(Reflect.get(document.querySelector("lightcode-session .lc-composer-input") ?? {}, "value"), "");
      assert.deepEqual(lastCall("computer.send", host.calls).args, [
        { computer: "studio", target: "unix", text: "Queue this for later" },
      ]);
    } finally {
      host.request = original;
    }
  });

  it("answers a permission with the chosen button and closes the panel", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/web", 390);
    await opened.shows("Allow running this command?");
    const host = devHost();
    host.calls.length = 0;
    const sheet = await opened.find("carlos-sheet.lc-waitpanel[open]");
    const buttons = [...sheet.querySelectorAll(".lc-waitsheet lc-button")];
    click(buttons[0] ?? document.body);
    await until(() => !document.querySelector("carlos-sheet.lc-waitpanel[open]"));
    assert.deepEqual(lastCall("computer.answer", host.calls).args, [
      { computer: "studio", target: "web", id: "req-perm-1", choice: "Allow once" },
    ]);
    await opened.shows("Allowed: Allow once");
  });

  it("answers a question with a radio option and free text", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/linux/cam", 390);
    await opened.shows("Which camera sensor is on this Redmi?");
    const host = devHost();
    host.calls.length = 0;
    const sheet = await opened.find("carlos-sheet.lc-waitpanel[open]");
    const radio = sheet.querySelector("lc-radio");
    assert.ok(radio);
    clickRadio(radio);
    const waitInput = document.querySelector("carlos-sheet.lc-waitpanel[open] lc-input.lc-waitinput");
    assert.ok(waitInput);
    setInput(waitInput, "Use the IMX582 driver");
    await until(() => !disabled(document.querySelector(".lc-waitsheet lc-button") ?? document.body));
    click(document.querySelector(".lc-waitsheet lc-button") ?? document.body);
    await until(() => !document.querySelector("carlos-sheet.lc-waitpanel[open]"));
    const answers = [
      { question: "Which camera sensor is on this Redmi?", labels: ["Sony IMX582"], text: "Use the IMX582 driver" },
    ];
    assert.deepEqual(lastCall("computer.answer", host.calls).args, [
      { computer: "linux", target: "cam", id: "req-question-1", answers },
    ]);
    await opened.shows("Answered: Sony IMX582, Use the IMX582 driver");
  });

  it("answers a multi question with every picked checkbox in order and keeps Send disabled until each question is answered", async () => {
    setDevScenario("multi");
    const opened = await openAt("/session/linux/cam", 390);
    await opened.shows("Which sensors should the manifest list?");
    const host = devHost();
    host.calls.length = 0;
    await opened.find("carlos-sheet.lc-waitpanel[open]");
    const checkboxes = () => [...document.querySelectorAll("carlos-sheet.lc-waitpanel[open] lc-checkbox")];
    const radios = () => [...document.querySelectorAll("carlos-sheet.lc-waitpanel[open] lc-radio")];
    const inputs = () => [...document.querySelectorAll("carlos-sheet.lc-waitpanel[open] lc-input.lc-waitinput")];
    const send = () => document.querySelector(".lc-waitsheet lc-button") ?? document.body;
    assert.equal(checkboxes().length, 3);
    assert.equal(radios().length, 2, "the single-answer question keeps its radios");
    assert.equal(inputs().length, 2, "both questions keep the free-text field");
    assert.equal(disabled(send()), true, "Send starts disabled");
    /** @param {number} index */
    const checkedAt = (index) => {
      const input = checkboxes()[index]?.querySelector('input[type="checkbox"]');
      return input instanceof HTMLInputElement && input.checked;
    };
    clickCheckbox(checkboxes()[0] ?? document.body);
    await until(() => checkedAt(0));
    clickCheckbox(checkboxes()[2] ?? document.body);
    await until(() => checkedAt(2));
    assert.equal(disabled(send()), true, "the second question still needs an answer");
    setInput(inputs()[1] ?? document.body, "Camera");
    await until(() => !disabled(send()));
    click(send());
    await until(() => !document.querySelector("carlos-sheet.lc-waitpanel[open]"));
    const answers = [
      { question: "Which sensors should the manifest list?", labels: ["Sony IMX582", "OmniVision OV48B"], text: "" },
      { question: "Which camera app should read it?", labels: [], text: "Camera" },
    ];
    assert.deepEqual(lastCall("computer.answer", host.calls).args, [
      { computer: "linux", target: "cam", id: "req-multi-1", answers },
    ]);
    await opened.shows("Answered: Sony IMX582, OmniVision OV48B, Camera");
  });

  it("answers a plan by approving, asking for changes, or denying", async () => {
    setDevScenario("plan");
    let opened = await openAt("/session/studio/web", 390);
    await opened.shows("Approve this plan?");
    let host = devHost();
    host.calls.length = 0;
    let sheet = await opened.find("carlos-sheet.lc-waitpanel[open]");
    click([...sheet.querySelectorAll(".lc-waitsheet lc-button")][0] ?? document.body);
    await until(() => !document.querySelector("carlos-sheet.lc-waitpanel[open]"));
    assert.deepEqual(lastCall("computer.answer", host.calls).args, [
      { computer: "studio", target: "web", id: "req-plan-1", choice: "approve" },
    ]);
    await stopPage();

    setDevScenario("plan");
    opened = await openAt("/session/studio/web", 390);
    await opened.shows("Approve this plan?");
    host = devHost();
    host.calls.length = 0;
    sheet = await opened.find("carlos-sheet.lc-waitpanel[open]");
    click([...sheet.querySelectorAll(".lc-waitsheet lc-button")][1] ?? document.body);
    await opened.find("carlos-sheet.lc-waitpanel[open] lc-input.lc-waitinput");
    setInput(document.querySelector("carlos-sheet.lc-waitpanel[open] lc-input.lc-waitinput") ?? document.body, "Add a rollback step");
    await new Promise((resolve) => setTimeout(resolve, 20));
    const buttons = [...document.querySelectorAll("carlos-sheet.lc-waitpanel[open] .lc-waitsheet lc-button")];
    assert.deepEqual(buttons.map((button) => (button.textContent ?? "").trim()), ["Approve plan", "Send changes", "Deny"]);
    click(buttons[1] ?? document.body);
    await until(() => !document.querySelector("carlos-sheet.lc-waitpanel[open]"));
    assert.deepEqual(lastCall("computer.answer", host.calls).args, [
      { computer: "studio", target: "web", id: "req-plan-1", choice: "reject", message: "Add a rollback step" },
    ]);
    await opened.shows("Add a rollback step");
    await stopPage();

    setDevScenario("plan");
    opened = await openAt("/session/studio/web", 390);
    await opened.shows("Approve this plan?");
    host = devHost();
    host.calls.length = 0;
    sheet = await opened.find("carlos-sheet.lc-waitpanel[open]");
    click([...sheet.querySelectorAll(".lc-waitsheet lc-button")][2] ?? document.body);
    await until(() => !document.querySelector("carlos-sheet.lc-waitpanel[open]"));
    assert.deepEqual(lastCall("computer.answer", host.calls).args, [
      { computer: "studio", target: "web", id: "req-plan-1", choice: "reject", message: "Deny" },
    ]);
  });

  it("answers an access request in the same question panel", async () => {
    setDevScenario("access");
    const opened = await openAt("/session/linux/cam", 390);
    await opened.shows("Grant write access");
    const host = devHost();
    host.calls.length = 0;
    const sheet = await opened.find("carlos-sheet.lc-waitpanel[open]");
    const radio = sheet.querySelector("lc-radio");
    assert.ok(radio);
    clickRadio(radio);
    await until(() => !disabled(document.querySelector(".lc-waitsheet lc-button") ?? document.body));
    click(document.querySelector(".lc-waitsheet lc-button") ?? document.body);
    await until(() => !document.querySelector("carlos-sheet.lc-waitpanel[open]"));
    const answers = [
      {
        question: "Grant write access to /mnt/data? The agent needs it to save the export.",
        labels: ["Grant write access"],
        text: "",
      },
    ];
    assert.deepEqual(lastCall("computer.answer", host.calls).args, [
      { computer: "linux", target: "cam", id: "req-access-1", answers },
    ]);
    await opened.shows("Answered: Grant write access");
  });

  it("keeps the waiting panel open and shows the refusal reason when an answer is refused", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/web", 390);
    await opened.shows("Allow running this command?");
    const host = devHost();
    host.calls.length = 0;
    const original = host.request.bind(host);
    host.request = (method, args) => {
      if (method === "computer.answer") {
        host.calls.push({ method, args });
        return Promise.resolve({ ok: false, why: "This request was already answered." });
      }
      return original(method, args);
    };
    try {
      const sheet = await opened.find("carlos-sheet.lc-waitpanel[open]");
      click([...sheet.querySelectorAll(".lc-waitsheet lc-button")][0] ?? document.body);
      await opened.shows("This request was already answered.");
      assert.ok(document.querySelector("carlos-sheet.lc-waitpanel[open]"));
      assert.deepEqual(lastCall("computer.answer", host.calls).args, [
        { computer: "studio", target: "web", id: "req-perm-1", choice: "Allow once" },
      ]);
    } finally {
      host.request = original;
    }
  });
});

describe("the session's approval mode", () => {
  it("shows the current mode and changes it after the next snapshot", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    const host = devHost();
    host.calls.length = 0;
    const control = document.querySelector("lightcode-session lc-select.lc-approval-select");
    assert.ok(control);
    assert.equal(disabled(control), false);
    assert.equal(/** @type {HTMLSelectElement | null} */ (control.querySelector("select"))?.value, "auto");
    assert.match(control.textContent ?? "", /Edits allowed/);

    const select = /** @type {HTMLSelectElement | null} */ (control.querySelector("select"));
    assert.ok(select);
    select.value = "plan";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await until(() => host.calls.some((call) => call.method === "computer.approval"));
    assert.deepEqual(lastCall("computer.approval", host.calls).args, [
      { computer: "studio", target: "unix", mode: "plan" },
    ]);
    await opened.shows("Plan");
    assert.equal(
      /** @type {HTMLSelectElement | null} */ (document.querySelector("lightcode-session lc-select.lc-approval-select select"))?.value,
      "plan",
      "the mode shows after the next snapshot",
    );
  });

  it("asks once before allowing everything and confirms the change", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    const host = devHost();
    host.calls.length = 0;
    const select = /** @type {HTMLSelectElement | null} */ (document.querySelector("lightcode-session lc-select.lc-approval-select select"));
    assert.ok(select);
    select.value = "full";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await opened.shows("Everything this session does runs without asking you.");
    assert.equal(host.calls.some((call) => call.method === "computer.approval"), false, "nothing is sent before confirmation");
    const confirm = document.querySelector("lightcode-session .lc-approvalconfirm");
    assert.ok(confirm);
    const buttons = [...confirm.querySelectorAll("lc-button")];
    assert.deepEqual(buttons.map((button) => (button.textContent ?? "").trim()), ["Allow all", "Cancel"]);
    click(buttons[0] ?? document.body);
    await until(() => host.calls.some((call) => call.method === "computer.approval"));
    assert.deepEqual(lastCall("computer.approval", host.calls).args, [
      { computer: "studio", target: "unix", mode: "full" },
    ]);
    await opened.shows("Allow all");
    assert.equal(document.querySelector("lightcode-session .lc-approvalconfirm"), null);
    assert.equal(/** @type {HTMLSelectElement | null} */ (document.querySelector("lightcode-session lc-select.lc-approval-select select"))?.value, "full");
  });

  it("cancels the Allow all confirmation without sending", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    const host = devHost();
    host.calls.length = 0;
    const select = /** @type {HTMLSelectElement | null} */ (document.querySelector("lightcode-session lc-select.lc-approval-select select"));
    assert.ok(select);
    select.value = "full";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    await opened.shows("Everything this session does runs without asking you.");
    const buttons = [...document.querySelectorAll("lightcode-session .lc-approvalconfirm lc-button")];
    click(buttons[1] ?? document.body);
    await opened.settle();
    assert.equal(document.querySelector("lightcode-session .lc-approvalconfirm"), null);
    assert.equal(host.calls.some((call) => call.method === "computer.approval"), false);
  });

  it("shows the hub's reason when the mode is refused", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    const host = devHost();
    host.calls.length = 0;
    const original = host.request.bind(host);
    host.request = (method, args) => {
      if (method === "computer.approval") {
        host.calls.push({ method, args });
        return Promise.resolve({ ok: false, why: "This agent cannot change mode." });
      }
      return original(method, args);
    };
    try {
      const select = /** @type {HTMLSelectElement | null} */ (document.querySelector("lightcode-session lc-select.lc-approval-select select"));
      assert.ok(select);
      select.value = "plan";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await opened.shows("This agent cannot change mode.");
      await opened.settle();
      assert.ok(document.querySelector("lightcode-session .lc-approvalerror"));
    } finally {
      host.request = original;
    }
  });

  it("disables the control on an older session that has no approval field", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/linux/rev", 390);
    await opened.shows("Review the AI host pairing change");
    const control = document.querySelector("lightcode-session lc-select.lc-approval-select");
    assert.ok(control);
    assert.equal(disabled(control), true);
    assert.match(document.querySelector("lightcode-session .lc-approval")?.textContent ?? "", /Restart this session to change its mode from here/);
    assert.equal(/** @type {HTMLSelectElement | null} */ (control.querySelector("select"))?.value, "");
  });
});

describe("the desktop window layout", () => {
  it("keeps the list beside the selected session and the waiting dialog at 480 px", async () => {
    setDevScenario("default");
    const opened = await openAt("/", 1440);
    await opened.shows("2 need you");
    assert.ok(document.querySelector(".lc-app.wide"));
    assert.ok(document.querySelector(".lc-list-pane"));
    assert.ok(document.querySelector(".lc-detail-pane .lc-dempty"));
    assert.match(document.querySelector(".lc-detail-pane")?.textContent ?? "", /No session open/);

    await opened.navigate("/session/studio/unix");
    await opened.find(".lc-detail-pane lightcode-session .lc-dhead");
    await opened.shows("The Backend e2e on the phone build fails");
    const selected = document.querySelector(".lc-list-pane .lc-srow.sel [data-key]");
    assert.equal(selected?.getAttribute("data-key"), "unix");
    assert.match(document.querySelector(".lc-detail-pane .lc-dhead")?.textContent ?? "", /on Studio/);

    await opened.navigate("/session/studio/web");
    await opened.find(".lc-detail-pane carlos-sheet.lc-waitpanel[open] .lc-dactions");
    const labels = [...document.querySelectorAll(".lc-detail-pane carlos-sheet[open] .lc-dactions lc-button")].map((button) =>
      (button.textContent ?? "").trim(),
    );
    assert.deepEqual(labels, ["Deny", "Allow always", "Allow once"]);
    for (const button of document.querySelectorAll(".lc-detail-pane carlos-sheet[open] .lc-dactions lc-button"))
      assert.equal(disabled(button), false);
  });

  it("shows the paired empty desktop state in both panes", async () => {
    setDevScenario("empty");
    const opened = await openAt("/", 1440);
    await opened.shows("No computer paired yet");
    await opened.shows("Pair a computer to see its sessions");
    assert.ok(document.querySelector(".lc-list-pane lc-empty-state"));
    assert.match(document.querySelector(".lc-detail-pane")?.textContent ?? "", /Pair a computer to see its sessions/);
  });
});

describe("starting sessions, the assistant and saved folders", () => {
  it("starts a live assistant from the pinned row and opens it", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("Start the assistant");
    const host = devHost();
    host.calls.length = 0;
    const buttons = [...document.querySelectorAll("lightcode-sessions .lc-arow lc-button.lc-startassistant")];
    assert.equal(buttons.length, 2, "one assistant row per computer");
    click(buttons[0] ?? document.body);
    await until(() => host.calls.some((call) => call.method === "computer.start"));
    assert.deepEqual(lastCall("computer.start", host.calls).args, [{ computer: "studio", assistant: true }]);
    await opened.find("lightcode-session");
    await opened.shows("Assistant");
  });

  it("opens the New session sheet, picks a folder and agent, and starts a session", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("New session");
    click(document.querySelector("lightcode-sessions .lc-newbtn") ?? document.body);
    await opened.find("carlos-sheet.lc-startpanel[open]");
    const sheet = await opened.find("carlos-sheet.lc-startpanel[open]");
    assert.match(sheet.textContent ?? "", /Recent folders/);
    assert.match(sheet.textContent ?? "", /website/);
    setInput(sheet.querySelector("lc-input.lc-startinput") ?? document.body, "/home/alan/Projects/website");
    await opened.settle();
    const radios = [...sheet.querySelectorAll("lc-radio")];
    assert.equal(radios.length, 4);
    clickRadio(radios[1] ?? document.body);
    setInput(sheet.querySelector("lc-textarea.lc-startprompt") ?? document.body, "Add a new test");
    await opened.settle();
    const host = devHost();
    host.calls.length = 0;
    click(document.querySelector("carlos-sheet.lc-startpanel[open] lc-button.lc-startgo") ?? document.body);
    await until(() => host.calls.some((call) => call.method === "computer.start"));
    assert.deepEqual(lastCall("computer.start", host.calls).args, [
      { computer: "studio", folder: "/home/alan/Projects/website", prompt: "Add a new test", agent: "codex" },
    ]);
    await opened.find("lightcode-session");
    await opened.shows("Add a new test");
  });

  it("saves a folder from the sheet and a session header, lists it by name with its path, and removes it in edit mode", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Save this folder");
    click(document.querySelector("lightcode-session lc-button.lc-savefolder") ?? document.body);
    await until(() => (localStorage.getItem("lightcode.savedFolders") ?? "").includes("lightos"));
    await opened.navigate("/");
    await opened.shows("New session");
    click(document.querySelector("lightcode-sessions .lc-newbtn") ?? document.body);
    await opened.find("carlos-sheet.lc-startpanel[open]");
    let sheet = await opened.find("carlos-sheet.lc-startpanel[open]");
    await opened.shows("Saved folders");
    const savedRow = [...sheet.querySelectorAll(".lc-folderrow")].find((row) => row.textContent?.includes("lightos"));
    assert.ok(savedRow);
    assert.match(savedRow.querySelector(".lc-folderpath")?.textContent ?? "", /\/home\/alan\/Projects\/lightos/);
    click(savedRow.querySelector("lc-button.lc-folderchoice") ?? savedRow);
    await opened.settle();
    assert.ok(document.querySelector("carlos-sheet.lc-startpanel[open] .lc-folderchoice.sel"));

    setInput(document.querySelector("carlos-sheet.lc-startpanel[open] lc-input.lc-startinput") ?? document.body, "/home/me/custom");
    await opened.settle();
    click(document.querySelector("carlos-sheet.lc-startpanel[open] lc-button.lc-savefolderbtn") ?? document.body);
    await until(() => (localStorage.getItem("lightcode.savedFolders") ?? "").includes("custom"));
    sheet = await opened.find("carlos-sheet.lc-startpanel[open]");
    const customRow = [...sheet.querySelectorAll(".lc-folderrow")].find((row) => row.textContent?.includes("custom"));
    assert.ok(customRow);
    assert.equal(customRow.querySelector(".lc-foldername")?.textContent, "custom");
    assert.equal(customRow.querySelector(".lc-folderpath")?.textContent, "/home/me/custom");

    click(document.querySelector("carlos-sheet.lc-startpanel[open] lc-button.lc-folderedit") ?? document.body);
    await opened.find("carlos-sheet.lc-startpanel[open] lc-button.lc-folderremove");
    const remove = document.querySelector('carlos-sheet.lc-startpanel[open] lc-button.lc-folderremove[aria-label="Remove custom"]');
    assert.ok(remove);
    click(remove);
    await until(() => !(localStorage.getItem("lightcode.savedFolders") ?? "").includes("custom"));
    await opened.settle();
    const removed = [...document.querySelectorAll("carlos-sheet.lc-startpanel[open] .lc-folderrow")].find((row) =>
      row.textContent?.includes("custom"),
    );
    assert.equal(removed?.querySelector(".lc-folderremove") ?? null, null);
  });
});

describe("polling, pausing and pairing changes", () => {
  it("pauses on app.paused and hidden, resumes with a refresh, and only rereads computers on a pairing change", async () => {
    setDevScenario("default");
    const opened = await openAt("/session/studio/unix", 390);
    await opened.shows("Fix the Backend e2e on the phone build");
    const host = devHost();
    await until(() => typeof Reflect.get(host, "emit") === "function");
    const emit = /** @type {(name: string, value?: unknown) => void} */ (Reflect.get(host, "emit"));
    host.calls.length = 0;

    await sessions.refresh();
    await sessions.refresh();
    assert.equal(
      host.calls.filter((call) => call.method === "computer.computers").length,
      0,
      "ordinary refreshes only ask computer.sessions",
    );
    assert.ok(host.calls.some((call) => call.method === "computer.sessions"));
    assert.equal(sessions._transcriptDelay(), 2500, "a working session's transcript polls every 2.5 s");

    emit("app.paused", null);
    assert.equal(sessions._listTimer, null);
    assert.equal(sessions._transcriptTimer, null);
    host.calls.length = 0;
    await new Promise((resolve) => setTimeout(resolve, 60));
    assert.equal(host.calls.length, 0, "nothing polls while app.paused");

    emit("app.resumed", null);
    await until(() => host.calls.some((call) => call.method === "computer.sessions"));
    await until(() => host.calls.some((call) => call.method === "computer.transcript"));
    await until(() => sessions._listTimer !== null && sessions._transcriptTimer !== null);
    assert.ok(sessions._transcriptDelay() === 2500);

    host.calls.length = 0;
    emit("computer.sessions", { changed: true });
    await until(() => host.calls.some((call) => call.method === "computer.sessions"));

    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    try {
      document.dispatchEvent(new Event("visibilitychange"));
      assert.equal(sessions._listTimer, null);
      assert.equal(sessions._transcriptTimer, null);
      host.calls.length = 0;
      await new Promise((resolve) => setTimeout(resolve, 60));
      assert.equal(host.calls.length, 0, "nothing polls while document.hidden");
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
      document.dispatchEvent(new Event("visibilitychange"));
      await until(() => host.calls.some((call) => call.method === "computer.sessions"));
    } finally {
      Reflect.deleteProperty(document, "visibilityState");
    }

    host.calls.length = 0;
    setDevScenario("empty");
    await sessions.refresh();
    assert.ok(
      host.calls.some((call) => call.method === "computer.computers"),
      "a pairing change rereads the computer list",
    );
  });
});

describe("opening a session that has just started", () => {
  const wait = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const routePath = (/** @type {Awaited<ReturnType<typeof openPage>>} */ opened) => opened.run.router?.currentRoute?.path ?? "";

  /** @param {Awaited<ReturnType<typeof openPage>>} opened @param {string} folder @param {string} prompt */
  const openStartSheet = async (opened, folder, prompt) => {
    click(document.querySelector("lightcode-sessions .lc-newbtn") ?? document.body);
    await opened.find("carlos-sheet.lc-startpanel[open]");
    const sheet = await opened.find("carlos-sheet.lc-startpanel[open]");
    setInput(sheet.querySelector("lc-input.lc-startinput") ?? document.body, folder);
    if (prompt.length > 0) setInput(sheet.querySelector("lc-textarea.lc-startprompt") ?? document.body, prompt);
    await opened.settle();
    return sheet;
  };

  it("opens a started session with its message, then takes over with the real key and Back reaches the list", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("New session");
    opened.run.router?.adapter.pushState({ path: "/" }, "/");
    const host = devHost();
    host.calls.length = 0;
    const watch = watchUnavailable();
    try {
      const sheet = await openStartSheet(opened, "/home/me/newapp", "Build the new app");
      click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
      await until(() => host.calls.some((call) => call.method === "computer.start"));
      await until(() => /^\/session\/studio\/\d+$/.test(routePath(opened)));
      const pidPath = routePath(opened);
      await opened.shows("Starting Claude…");
      await opened.shows("Build the new app");
      assert.match(document.querySelector("lightcode-session .lc-folder")?.textContent ?? "", /newapp/);
      assert.match(document.querySelector("lightcode-session .lc-ag")?.textContent ?? "", /Claude/);
      assert.equal(document.querySelectorAll("lightcode-session .lc-u").length, 1);
      await until(() => /^\/session\/studio\/claude-/.test(routePath(opened)), 4000);
      assert.notEqual(routePath(opened), pidPath);
      await opened.shows("Build the new app");
      await until(() => !(document.querySelector("lightcode-session")?.textContent ?? "").includes("Starting Claude…"));
      assert.equal(document.querySelectorAll("lightcode-session .lc-u").length, 1, "the first message is shown once");
      assert.equal(document.querySelector("lightcode-session .lc-u")?.textContent?.match(/Build the new app/g)?.length, 1);
      opened.run.router?.back();
      await opened.settle();
      await opened.shows("sessions");
      assert.equal(routePath(opened), "/", "Back goes to the list, not to the pid route");
    } finally {
      watch.assertNone();
    }
  });

  it("opens a started session without a message and sends its first message while pending", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("New session");
    const host = devHost();
    host.calls.length = 0;
    const watch = watchUnavailable();
    try {
      const sheet = await openStartSheet(opened, "/home/me/empty", "");
      click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
      await until(() => host.calls.some((call) => call.method === "computer.start"));
      await until(() => /^\/session\/studio\/\d+$/.test(routePath(opened)));
      const pidKey = routePath(opened).split("/").pop() ?? "";
      assert.equal(document.querySelectorAll("lightcode-session .lc-u").length, 0);
      const input = document.querySelector("lightcode-session .lc-composer-input");
      assert.ok(input);
      setInput(input, "Start with this");
      await until(() => {
        const button = document.querySelector("lightcode-session .lc-send");
        return button !== null && !disabled(button);
      });
      click(document.querySelector("lightcode-session .lc-send") ?? document.body);
      await until(() => host.calls.some((call) => call.method === "computer.send"));
      assert.deepEqual(lastCall("computer.send", host.calls).args, [
        { computer: "studio", target: pidKey, text: "Start with this" },
      ]);
      await until(() => /^\/session\/studio\/claude-/.test(routePath(opened)), 4000);
      await opened.shows("Start with this");
      await until(() => !(document.querySelector("lightcode-session")?.textContent ?? "").includes("Starting Claude…"));
      assert.equal(document.querySelectorAll("lightcode-session .lc-u").length, 1);
      assert.equal(document.querySelector("lightcode-session .lc-u")?.textContent?.match(/Start with this/g)?.length, 1);
    } finally {
      watch.assertNone();
    }
  });

  it("opens the assistant as soon as it starts and lands on its key", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("Start the assistant");
    const host = devHost();
    host.calls.length = 0;
    const watch = watchUnavailable();
    try {
      const buttons = [...document.querySelectorAll("lightcode-sessions .lc-arow lc-button.lc-startassistant")];
      click(buttons[0] ?? document.body);
      await until(() => host.calls.some((call) => call.method === "computer.start"));
      await until(() => /^\/session\/studio\/\d+$/.test(routePath(opened)));
      await opened.shows("Assistant");
      await until(() => routePath(opened) === "/session/studio/assistant", 4000);
      await opened.shows("Assistant");
      assert.equal((document.querySelector("lightcode-session")?.textContent ?? "").includes("Starting Claude…"), false);
    } finally {
      watch.assertNone();
    }
  });

  it("continues an ended session with the transcript kept and the new message under it", async () => {
    localStorage.clear();
    setDevScenario("ended");
    const opened = await openAt("/session/linux/ssh", 390);
    await opened.shows("Rotate the SSH config include");
    await opened.shows("Continue this session");
    const host = devHost();
    host.calls.length = 0;
    const watch = watchUnavailable();
    try {
      setInput(document.querySelector("lightcode-session .lc-continuewrap lc-textarea") ?? document.body, "Rotate it again");
      await opened.settle();
      click(document.querySelector("lightcode-session lc-button.lc-continue") ?? document.body);
      await until(() => host.calls.some((call) => call.method === "computer.start"));
      await opened.shows("Starting light agent…");
      await opened.shows("Rotate it again");
      assert.ok(document.querySelector("lightcode-session .lc-tool"), "the ended transcript stays on screen");
      assert.equal(routePath(opened), "/session/linux/ssh");
      await until(() => document.querySelector("lightcode-session .lc-continuewrap") === null, 4000);
      await opened.shows("Rotate it again");
      assert.equal([...document.querySelectorAll("lightcode-session .lc-u")].filter((row) => row.textContent?.includes("Rotate it again")).length, 1);
      assert.equal(document.querySelectorAll("lightcode-session .lc-tool").length > 0, true);
    } finally {
      watch.assertNone();
    }
  });

  it("opens two sessions started in the same folder each on its own key", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("New session");
    const host = devHost();
    const watch = watchUnavailable();
    try {
      host.calls.length = 0;
      let sheet = await openStartSheet(opened, "/home/me/same", "First one");
      click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
      await until(() => /^\/session\/studio\/claude-/.test(routePath(opened)), 4000);
      const firstRoute = routePath(opened);
      await opened.shows("First one");
      await opened.navigate("/");
      await opened.shows("New session");
      sheet = await openStartSheet(opened, "/home/me/same", "Second one");
      click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
      await until(() => /^\/session\/studio\/claude-/.test(routePath(opened)), 4000);
      await opened.shows("Second one");
      const secondRoute = routePath(opened);
      assert.notEqual(secondRoute, firstRoute);
      assert.equal((document.querySelector("lightcode-session")?.textContent ?? "").includes("First one"), false);
      assert.equal(document.querySelectorAll("lightcode-session .lc-u").length, 1);
    } finally {
      watch.assertNone();
    }
  });

  it("accepts a hub summary whose key is the pid text while the session has no id", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("New session");
    const host = devHost();
    const original = host.request.bind(host);
    host.request = async (method, args) => {
      const answer = await original(method, args);
      if (method === "computer.sessions") {
        const snapshot = /** @type {{ computers: Array<{ sessions: Array<Record<string, unknown>> }> }} */ (structuredClone(answer));
        for (const computer of snapshot.computers)
          for (const row of computer.sessions)
            if (row["session"] === "" && Number(row["pid"]) > 0) row["key"] = String(row["pid"]);
        return snapshot;
      }
      return answer;
    };
    const watch = watchUnavailable();
    try {
      const sheet = await openStartSheet(opened, "/home/me/hub", "Hub form");
      click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
      await until(() => /^\/session\/studio\/\d+$/.test(routePath(opened)));
      await opened.shows("Starting Claude…");
      await opened.shows("Hub form");
      await until(() => /^\/session\/studio\/claude-/.test(routePath(opened)), 4000);
      await opened.shows("Hub form");
      assert.equal(document.querySelectorAll("lightcode-session .lc-u").length, 1);
    } finally {
      host.request = original;
      watch.assertNone();
    }
  });

  it("keeps the typed text and stays on the sheet or ended session when a start is refused", async () => {
    localStorage.clear();
    setDevScenario("default");
    let opened = await openAt("/", 390);
    await opened.shows("New session");
    let host = devHost();
    let original = host.request.bind(host);
    host.request = (method, args) => {
      if (method === "computer.start") {
        host.calls.push({ method, args });
        return Promise.resolve({ started: false, pid: 0, why: "The folder is busy." });
      }
      return original(method, args);
    };
    try {
      const sheet = await openStartSheet(opened, "/home/me/refused", "Keep this message");
      click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
      await opened.shows("The folder is busy.");
      const still = await opened.find("carlos-sheet.lc-startpanel[open]");
      assert.equal(Reflect.get(still.querySelector("lc-input.lc-startinput") ?? {}, "value"), "/home/me/refused");
      assert.equal(Reflect.get(still.querySelector("lc-textarea.lc-startprompt") ?? {}, "value"), "Keep this message");
      assert.equal(opened.run.router?.currentRoute?.path ?? "/", "/");
      await stopPage();
    } finally {
      host.request = original;
    }

    setDevScenario("ended");
    opened = await openAt("/session/linux/ssh", 390);
    await opened.shows("Continue this session");
    host = devHost();
    original = host.request.bind(host);
    host.request = (method, args) => {
      if (method === "computer.start") {
        host.calls.push({ method, args });
        return Promise.resolve({ started: false, pid: 0, why: "The agent did not resume." });
      }
      return original(method, args);
    };
    try {
      setInput(document.querySelector("lightcode-session .lc-continuewrap lc-textarea") ?? document.body, "Keep this too");
      await opened.settle();
      click(document.querySelector("lightcode-session lc-button.lc-continue") ?? document.body);
      await opened.shows("The agent did not resume.");
      assert.equal(Reflect.get(document.querySelector("lightcode-session .lc-continuewrap lc-textarea") ?? {}, "value"), "Keep this too");
      assert.ok(document.querySelector("lightcode-session .lc-continuewrap"));
      assert.ok(document.querySelector("lightcode-session .lc-tool"));
    } finally {
      host.request = original;
    }
  });

  it("pauses the one-second pending refresh while hidden and resumes it", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("New session");
    const host = devHost();
    const original = host.request.bind(host);
    let hide = true;
    host.request = async (method, args) => {
      const answer = await original(method, args);
      if (hide && method === "computer.sessions") {
        const snapshot = /** @type {{ computers: Array<{ sessions: Array<Record<string, unknown>> }> }} */ (structuredClone(answer));
        for (const computer of snapshot.computers)
          computer.sessions = computer.sessions.filter((row) => !(String(row["folder"] ?? "").startsWith("/home/me/hidden") && row["session"] === ""));
        return snapshot;
      }
      return answer;
    };
    try {
      const sheet = await openStartSheet(opened, "/home/me/hidden", "Hidden start");
      click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
      await until(() => host.calls.some((call) => call.method === "computer.start"));
      await opened.shows("Starting Claude…");
      assert.ok(sessions._listDelay() === 1000, "a pending start polls the list every second");
      const emit = /** @type {(name: string, value?: unknown) => void} */ (Reflect.get(host, "emit"));
      emit("app.paused", null);
      host.calls.length = 0;
      await wait(1150);
      assert.equal(host.calls.filter((call) => call.method === "computer.sessions").length, 0, "nothing refreshes while app.paused");
      emit("app.resumed", null);
      await until(() => host.calls.some((call) => call.method === "computer.sessions"));
      assert.ok(sessions._listTimer !== null);
    } finally {
      hide = false;
      host.request = original;
    }
  });

  it("times out a start that never appears with Try again without starting another session", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("New session");
    const host = devHost();
    const original = host.request.bind(host);
    host.request = async (method, args) => {
      const answer = await original(method, args);
      if (method === "computer.sessions") {
        const snapshot = /** @type {{ computers: Array<{ sessions: Array<Record<string, unknown>> }> }} */ (structuredClone(answer));
        for (const computer of snapshot.computers)
          computer.sessions = computer.sessions.filter((row) => String(row["folder"] ?? "") !== "/home/me/never");
        return snapshot;
      }
      if (method === "computer.transcript") {
        const request = /** @type {Array<Record<string, unknown>>} */ (args ?? [])[0] ?? {};
        if (String(request["computer"]) === "studio" && /^\d+$/.test(String(request["target"] ?? "")))
          return Promise.resolve({ revision: 0, seq: 0, rows: [], hasMore: false, lastRowId: "" });
      }
      return answer;
    };
    try {
      const sheet = await openStartSheet(opened, "/home/me/never", "Never shows");
      click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
      await until(() => host.calls.some((call) => call.method === "computer.start"));
      await opened.shows("Starting Claude…");
      const map = new Map(sessions.pendingStarts.value);
      for (const [id, pending] of map) map.set(id, { ...pending, startedAt: Date.now() - 31000 });
      sessions.pendingStarts.value = map;
      await sessions.refresh();
      await opened.shows("Claude is taking longer than usual to start");
      await opened.find("lightcode-session lc-button.lc-retrystart");
      const startsBefore = host.calls.filter((call) => call.method === "computer.start").length;
      host.calls.length = 0;
      click(document.querySelector("lightcode-session lc-button.lc-retrystart") ?? document.body);
      await until(() => host.calls.some((call) => call.method === "computer.sessions"));
      assert.equal(host.calls.filter((call) => call.method === "computer.start").length, 0, "Try again never starts another session");
      assert.equal(startsBefore, 1);
    } finally {
      host.request = original;
    }
  });

  it("is ready once a start without a message is up, and slows the refresh after 30 seconds", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("New session");
    const sheet = await openStartSheet(opened, "/home/me/quiet", "");
    click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
    await until(() => /^\/session\/studio\/\d+$/.test(routePath(opened)));
    await until(() => [...sessions.pendingStarts.value.values()].some((pending) => pending.appeared), 4000);
    await opened.shows("No transcript yet.");
    assert.equal((document.querySelector("lightcode-session")?.textContent ?? "").includes("Starting Claude…"), false);
    assert.equal(sessions._listDelay(), 1000);
    sessions.pendingStarts.value = new Map([...sessions.pendingStarts.value].map(([id, pending]) => [id, { ...pending, startedAt: Date.now() - 31000 }]));
    assert.equal(sessions._listDelay(), 15000, "an idle session with no message does not poll every second");
  });

  it("keeps a pending start when the start sheet opens and closes", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("New session");
    const sheet = await openStartSheet(opened, "/home/me/kept", "Keep me");
    click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
    await until(() => sessions.pendingStarts.value.size === 1);
    sessions.openStart("studio");
    sessions.closeStart();
    assert.equal(sessions.pendingStarts.value.size, 1);
    assert.ok(sessions.snapshotAt.value > 0);
  });

  it("does not move the screen when a start resolves behind another session", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 1200);
    await opened.shows("New session");
    const other = sessions.sessions.value.find((session) => session.computer === "studio" && !session.ended);
    assert.ok(other);
    const sheet = await openStartSheet(opened, "/home/me/behind", "Behind");
    click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
    await until(() => sessions.pendingStarts.value.size === 1);
    await opened.navigate("/session/studio/" + encodeURIComponent(other.key));
    const shown = routePath(opened);
    await until(() => sessions.sessions.value.some((session) => session.folder === "/home/me/behind" && session.session.length > 0), 6000);
    await sessions.refresh();
    await opened.settle();
    assert.equal(routePath(opened), shown);
  });

  it("stops waiting for a start that came up and then went away", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/", 390);
    await opened.shows("New session");
    const host = devHost();
    const original = host.request.bind(host);
    let gone = false;
    host.request = async (method, args) => {
      const answer = await original(method, args);
      if (method !== "computer.sessions") return answer;
      const snapshot = /** @type {{ computers: Array<{ sessions: Array<Record<string, unknown>> }> }} */ (structuredClone(answer));
      for (const computer of snapshot.computers)
        computer.sessions = computer.sessions.filter((row) => !(gone && String(row["folder"] ?? "") === "/home/me/dies"));
      return snapshot;
    };
    try {
      const sheet = await openStartSheet(opened, "/home/me/dies", "");
      click(sheet.querySelector("lc-button.lc-startgo") ?? document.body);
      await until(() => [...sessions.pendingStarts.value.values()].some((pending) => pending.appeared), 4000);
      gone = true;
      await sessions.refresh();
      await opened.shows("Session unavailable");
      assert.equal(sessions.pendingStarts.value.size, 0);
    } finally {
      host.request = original;
    }
  });

  it("shows Session unavailable only after a fresh snapshot lacks it, with Back to sessions, and says out of reach when offline", async () => {
    localStorage.clear();
    setDevScenario("default");
    const opened = await openAt("/session/studio/missing", 390);
    await opened.shows("Session unavailable");
    await opened.shows("This session is not on any paired computer now.");
    click(document.querySelector("lightcode-session lc-button.lc-back") ?? document.body);
    await opened.settle();
    await opened.shows("sessions");
    assert.equal(opened.run.router?.currentRoute?.path ?? "/", "/");
    await stopPage();

    setDevScenario("outofreach");
    const offline = await openAt("/session/linux/missing", 390);
    await offline.shows("alanleal-730QDA is out of reach.");
    assert.equal((document.querySelector("lightcode-session")?.textContent ?? "").includes("Session unavailable"), false);
  });
});
