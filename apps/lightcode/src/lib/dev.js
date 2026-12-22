/**
 * @file Lightcode's development stand-in: fixtures for two paired computers, their live, waiting,
 * out-of-reach and ended sessions and their transcripts. The app installs this in a tab opened on
 * its own and the browser tests use it, so the screens can be seen and checked without a phone or
 * a computer. `?state=<name>` picks one of the states below; `setDevScenario` does the same in a
 * test.
 */

import { icons } from "./icons.js";

/** @typedef {import("./sessions.js").Computer} Computer */
/** @typedef {import("./sessions.js").SessionSummary} SessionSummary */
/** @typedef {import("./sessions.js").OpenRequest} OpenRequest */
/** @typedef {import("./sessions.js").TranscriptRow} TranscriptRow */

const NOW = Date.now();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

/** @type {string} */
let scenarioName = "default";
let scenarioGeneration = 0;

/** @param {string} name */
export const setDevScenario = (name) => {
  scenarioName = name;
  scenarioGeneration += 1;
};

/** @returns {string} */
export const getDevScenario = () => scenarioName;

/**
 * @param {string} computer
 * @param {Partial<SessionSummary> & { key: string }} fields
 * @returns {SessionSummary}
 */
const session = (computer, fields) => ({
  key: fields.key,
  computer,
  live: fields.live !== false,
  pid: fields.pid ?? 0,
  folder: fields.folder ?? "",
  project: fields.project ?? "",
  projectName: fields.projectName ?? fields.project ?? "",
  agent: fields.agent ?? "",
  harness: fields.harness ?? "",
  session: fields.session ?? "",
  device: fields.device ?? "",
  state: fields.state ?? "idle",
  title: fields.title ?? "",
  task: fields.task ?? "",
  turns: fields.turns ?? 0,
  outcome: fields.outcome ?? "",
  assistant: fields.assistant === true,
  model: fields.model ?? "",
  costUsd: fields.costUsd ?? 0,
  contextUsed: fields.contextUsed ?? 0,
  contextSize: fields.contextSize ?? 0,
  activity: fields.activity ?? "",
  activitySince: fields.activitySince ?? 0,
  lastActivity: fields.lastActivity ?? "",
  startedMs: fields.startedMs ?? NOW - 10 * MIN,
  updatedMs: fields.updatedMs ?? NOW - 2 * MIN,
  endedMs: fields.endedMs ?? 0,
  ended: fields.ended === true || fields.state === "ended",
  approval: fields.approval ?? "ask",
});

/** @param {string} id @param {number} at @param {string} text @returns {TranscriptRow} */
const userRow = (id, at, text) => ({ id, kind: "message", role: "user", at, text, done: true });
/** @param {string} id @param {number} at @param {string} text @param {boolean} [done] @returns {TranscriptRow} */
const agentRow = (id, at, text, done = true) => ({ id, kind: "message", role: "agent", at, text, done });
/**
 * @param {string} id @param {number} at @param {string} name @param {string} category @param {string} summary
 * @param {Record<string, unknown>} [extra]
 * @returns {TranscriptRow}
 */
const toolRow = (id, at, name, category, summary, extra = {}) => ({
  id,
  kind: "tool",
  at,
  call: "call-" + id,
  name,
  category,
  summary,
  status: "done",
  ...extra,
});

const permissionChoices = ["Allow once", "Allow always", "Deny"];
const questionJson = JSON.stringify([
  {
    question: "Which camera sensor is on this Redmi?",
    header: "Camera sensor",
    multi: false,
    options: [{ label: "Sony IMX582" }, { label: "Samsung ISOCELL GM1" }, { label: "OmniVision OV48B" }],
  },
]);
const planDetail = [
  "1. Read the v0.6 notes and the changelog since v0.6.",
  "2. Write docs/releases/v0.7.md with the highlighted changes.",
  "3. Run pnpm build to check the site.",
  "4. Commit and push the branch when the notes are ready.",
].join("\n");
const multiQuestionJson = JSON.stringify([
  {
    question: "Which sensors should the manifest list?",
    header: "Camera sensors",
    multi: true,
    options: [
      { label: "Sony IMX582", description: "The main sensor named in the template." },
      { label: "Samsung ISOCELL GM1" },
      { label: "OmniVision OV48B" },
    ],
  },
  {
    question: "Which camera app should read it?",
    header: "Camera app",
    multi: false,
    options: [{ label: "Camera" }, { label: "Open camera" }],
  },
]);
const accessJson = JSON.stringify([
  {
    question: "Grant write access to /mnt/data? The agent needs it to save the export.",
    header: "Access",
    multi: false,
    options: [{ label: "Grant write access" }, { label: "Deny" }],
  },
]);

const liveRows = () => [
  userRow(
    "unix-u1",
    NOW - 3 * MIN,
    "The Backend e2e on the phone build fails after the settings refactor. Fix it and run the shell and backend suites.",
  ),
  agentRow("unix-a1", NOW - 3 * MIN + 1000, "I’ll run the shell suite, then reproduce the Backend e2e failure."),
  toolRow("unix-t1", NOW - 2 * MIN, "Search", "search", 'system/shell for "Pair a computer"', {
    result: { text: "src/views/carlos-settings-ai.js:38: Pair a computer\nsrc/controllers/apps.js:105: settings.openPage" },
  }),
  toolRow("unix-t2", NOW - 2 * MIN + 20000, "Run", "run", "pnpm --filter @carlos/shell test", {
    result: {
      text: "> @carlos/shell test\n> node --test src/lib/*.test.js src/views/*.test.js\n\nℹ tests 42\nℹ pass 42\nℹ fail 0\nℹ duration_ms 1214",
    },
  }),
  toolRow("unix-t3", NOW - 90 * 1000, "Edit", "edit", "system/shell/src/views/carlos-settings.js", {
    patch: [
      {
        oldStart: 60,
        newStart: 60,
        lines: [
          " export const pairRow = `<div class=\"arow\">",
          "-  <div class=\"grow\"><div class=\"nm\">${name}</div></div>",
          "+  <div class=\"lcs-grow\"><div class=\"lcs-nm\">${name}</div></div>",
          "+  <span class=\"val\">${icon(\"chevron\", 18)}</span>",
          " </div>`;",
        ],
      },
    ],
  }),
  {
    id: "unix-t4",
    kind: "plan",
    at: NOW - 80 * 1000,
    call: "call-unix-t4",
    name: "Plan",
    summary: "4 steps · 2 done",
    status: "done",
    steps: [
      { text: "Reproduce the Backend e2e failure", state: "done" },
      { text: "Find the Settings row the test expects", state: "done" },
      { text: "Update the e2e and view", state: "doing" },
      { text: "Run both suites and read the result", state: "todo" },
    ],
  },
  {
    id: "unix-s1",
    kind: "subagent",
    at: NOW - 20 * 1000,
    call: "call-unix-s1",
    name: "Task",
    category: "agent",
    summary: "Read the shell’s Settings views and the mobile canvas",
    status: "done",
    agent: "Explore",
    model: "Haiku 4.5",
    callCount: 6,
    durationMs: 48000,
    children: [],
  },
  agentRow(
    "unix-a2",
    NOW - 10 * 1000,
    "The shell suite passes. The Backend e2e still expects the old Settings row, so I’m updating that test and running both suites together to confirm the pairing sheet still opens.",
    false,
  ),
  toolRow("unix-t5", NOW - 5000, "Run", "run", "pnpm test --filter @carlos/backend", { status: "running" }),
];

const permissionBehindRows = () => [
  userRow("web-u1", NOW - 5 * MIN, "Write the release notes for v0.7 and push the branch when the notes are ready."),
  agentRow("web-a1", NOW - 5 * MIN + 1000, "I’ll read the v0.6 notes and the changelog, then write v0.7 and build the site."),
  toolRow("web-t1", NOW - 4 * MIN, "Read", "read", "docs/releases/v0.6.md"),
  toolRow("web-t2", NOW - 3 * MIN, "Search", "search", "website for release notes"),
  toolRow("web-t3", NOW - 2 * MIN, "Edit", "edit", "docs/releases/v0.7.md"),
  agentRow("web-a2", NOW - 90 * 1000, "The notes are drafted. I’m checking the site build and the links before pushing the branch."),
  toolRow("web-t4", NOW - 80 * 1000, "Run", "run", "pnpm build", {
    result: { text: "> website build\n\n✓ built in 4.1s" },
  }),
  toolRow("web-t5", NOW - 60 * 1000, "Search", "search", "website for broken links"),
  agentRow(
    "web-a3",
    NOW - 20 * 1000,
    "The notes are written and the site builds. I want to update origin/main with the release branch before I finish.",
    false,
  ),
];

const questionBehindRows = () => [
  userRow("cam-u1", NOW - 8 * MIN, "Add the Redmi camera manifest for the new device package."),
  agentRow("cam-a1", NOW - 8 * MIN + 1000, "I’ll read the device package, find the camera list and add the sensor entry for the new Redmi."),
  toolRow("cam-t1", NOW - 7 * MIN, "Search", "search", "devices for redmi camera"),
  toolRow("cam-t2", NOW - 6 * MIN, "Read", "read", "devices/redmi-note-9-pro-max/deviceinfo"),
  agentRow("cam-a2", NOW - 5 * MIN, "The package lists the device and the manifest template, but the camera sensor is not named in any file."),
  toolRow("cam-t3", NOW - 4 * MIN, "Search", "search", "system/native for camera sensors"),
  toolRow("cam-t4", NOW - 3 * MIN, "Read", "read", "packages/carlos-ui/devices/redmi.json"),
  agentRow("cam-a3", NOW - 30 * 1000, "The deviceinfo does not name the sensor. I’ll ask before writing the manifest entry.", false),
];

const planBehindRows = () => [
  userRow("plan-u1", NOW - 6 * MIN, "Write the release notes for v0.7 and push the branch when the notes are ready."),
  agentRow("plan-a1", NOW - 6 * MIN + 1000, "I’ll read the release notes template and the changelog first, then write v0.7."),
  toolRow("plan-t1", NOW - 5 * MIN, "Read", "read", "docs/releases/v0.6.md"),
  toolRow("plan-t2", NOW - 4 * MIN, "Search", "search", 'website for "release notes"'),
  toolRow("plan-t3", NOW - 3 * MIN, "Read", "read", "docs/ROADMAP.md"),
  agentRow("plan-a2", NOW - 2 * MIN, "I have the list of changes and the tone of the v0.6 notes. I’ll write v0.7 from those."),
  agentRow("plan-a3", NOW - 20 * 1000, "I have the changes for v0.7. Here is the plan I’d like to follow before editing.", false),
];

const outOfReachRows = () => [
  userRow("cli-u1", NOW - 2 * HOUR, "Split the design CLI renderer into one file per command and keep the tests green."),
  agentRow("cli-a1", NOW - 2 * HOUR + 1000, "I’ll read the current CLI entry points and the command files before splitting them."),
  toolRow("cli-t1", NOW - 110 * MIN, "Search", "search", "packages/design/cli for commands"),
  toolRow("cli-t2", NOW - 100 * MIN, "Read", "read", "packages/design/cli/commands/design.ts"),
  toolRow("cli-t3", NOW - 90 * MIN, "Read", "read", "packages/design/cli/commands/design-render.ts"),
  agentRow("cli-a2", NOW - 80 * MIN, "The CLI has two commands, design:build and design:render, both in one file. I’ll give each its own module."),
  toolRow("cli-t4", NOW - 70 * MIN, "Edit", "edit", "packages/design/cli/commands/design.ts"),
  toolRow("cli-t5", NOW - 60 * MIN, "Edit", "edit", "packages/design/cli/commands/design-build.ts"),
  toolRow("cli-t6", NOW - 50 * MIN, "Edit", "edit", "packages/design/cli/commands/design-render.ts"),
  agentRow("cli-a3", NOW - 40 * MIN, "The split is in place. I’m updating the imports and running the design tests."),
  toolRow("cli-t7", NOW - 30 * MIN, "Search", "search", 'packages/design for "design-render"'),
  toolRow("cli-t8", NOW - 20 * MIN, "Edit", "edit", "packages/design/index.ts"),
  toolRow("cli-t9", NOW - 10 * MIN, "Run", "run", "pnpm --filter @lightstart/design test"),
  agentRow(
    "cli-a4",
    NOW - 9 * MIN,
    "I moved the render command into its own module and updated the imports. I’ll finish the build command next.",
  ),
];

const endedRows = () => [
  userRow("ssh-u1", NOW - 45 * MIN, "Rotate the SSH config include and check the keys still load."),
  agentRow("ssh-a1", NOW - 44 * MIN, "I’ll read ~/.ssh/config and the conf.d includes, then rotate the include and check the keys."),
  toolRow("ssh-t1", NOW - 43 * MIN, "Read", "read", "~/.ssh/config"),
  toolRow("ssh-t2", NOW - 42 * MIN, "Read", "read", "~/.ssh/config.d/work.conf"),
  toolRow("ssh-t3", NOW - 41 * MIN, "Search", "search", "~/.ssh for IdentityFile"),
  agentRow("ssh-a2", NOW - 40 * MIN, "The main config includes ~/.ssh/config.d/*.conf once; work.conf and personal.conf both load their keys."),
  toolRow("ssh-t4", NOW - 39 * MIN, "Edit", "edit", "~/.ssh/config"),
  toolRow("ssh-t5", NOW - 38 * MIN, "Run", "run", "ssh -T git@github.com"),
  toolRow("ssh-t6", NOW - 37 * MIN, "Edit", "edit", "~/.ssh/config.d/work.conf"),
  agentRow("ssh-a3", NOW - 32 * MIN, "I updated the include line in ~/.ssh/config and ran ssh-add -l. Both keys load, and git remote -v still uses the same host aliases."),
  toolRow("ssh-t7", NOW - 31 * MIN, "Edit", "edit", "~/.ssh/config"),
  toolRow("ssh-t8", NOW - 31 * MIN, "Run", "run", "ssh-add -l", {
    result: {
      text: "4096 SHA256:7Kc2… alan@studio (RSA)\n256 SHA256:9Pq4… alan@studio (ED25519)",
    },
  }),
  agentRow("ssh-a4", NOW - 31 * MIN, "Done. The config includes ~/.ssh/config.d/*.conf and both keys are loaded. This session is finished."),
];

const longRows = () => [
  userRow(
    "long-u1",
    NOW - 4 * MIN,
    "Fix the Backend e2e on the phone build after the settings row refactor and update the docs.",
  ),
  agentRow(
    "long-a1",
    NOW - 3 * MIN,
    "I reproduced the failure and I’m checking the Settings row and the docs that describe it.",
  ),
  toolRow("long-t1", NOW - 2 * MIN, "Search", "search", 'system/shell and docs for "Settings row"'),
  agentRow(
    "long-a2",
    NOW - 20 * 1000,
    "Running the Backend e2e with the long filter now; the row’s id is the only thing the test expects that changed.",
    false,
  ),
  toolRow("long-t2", NOW - 5 * 1000, "Run", "run", 'pnpm --filter @carlos/backend test -- --grep "settings row"', {
    status: "running",
  }),
];

/** @param {TranscriptRow[]} rows @returns {{ revision: number, seq: number, rows: TranscriptRow[], hasMore: boolean, lastRowId: string }} */
const windowOf = (rows) => ({
  revision: 3,
  seq: 9,
  rows,
  hasMore: false,
  lastRowId: rows.length > 0 ? rows[rows.length - 1].id : "",
});

/** @param {Computer[]} computers @param {SessionSummary[]} sessions @param {OpenRequest[]} requests @returns {Record<string, unknown>} */
const snapshotOf = (computers, sessions, requests) => ({
  computers: computers.map((computer) => ({
    ...computer,
    sessions: sessions.filter((entry) => entry.computer === computer.id),
    requests: requests.filter((request) => request.computer === computer.id),
  })),
  generatedMs: Date.now(),
});

const studios = () => {
  const nowMs = Date.now();
  const nowSec = Math.floor(nowMs / 1000);
  return {
    studio: {
      id: "studio",
      name: "Studio",
      online: true,
      lastSeenMs: nowMs - 5000,
      error: "",
      limits: [
        {
          agent: "claude",
          fiveHour: { usedPercent: 44, resetsAt: nowSec + 3 * HOUR / 1000 },
          sevenDay: { usedPercent: 24, resetsAt: nowSec + 3 * 24 * HOUR / 1000 },
          updatedMs: nowMs - MIN,
        },
        {
          agent: "codex",
          fiveHour: { usedPercent: -1, resetsAt: 0 },
          sevenDay: { usedPercent: -1, resetsAt: 0 },
          updatedMs: nowMs - MIN,
        },
      ],
    },
    linux: {
      id: "linux",
      name: "alanleal-730QDA",
      online: true,
      lastSeenMs: nowMs - 5000,
      error: "",
      limits: [
        {
          agent: "opencode",
          fiveHour: { usedPercent: 85, resetsAt: nowSec + 2 * HOUR / 1000 },
          sevenDay: { usedPercent: 40, resetsAt: nowSec + 2 * 24 * HOUR / 1000 },
          updatedMs: nowMs - MIN,
        },
      ],
    },
  };
};

const baseSessions = () => {
  const { studio, linux } = studios();
  const web = session(studio.id, {
    key: "web",
    project: "website",
    approval: "ask",
    folder: "/home/alan/Projects/website",
    title: "Write the release notes for v0.7",
    agent: "Codex",
    model: "GPT-5.2 Codex",
    state: "waiting",
    costUsd: 0.19,
    contextUsed: 42000,
    contextSize: 200000,
    updatedMs: NOW - 2 * MIN,
  });
  const unix = session(studio.id, {
    key: "unix",
    project: "lightos",
    approval: "auto",
    folder: "/home/alan/Projects/lightos",
    title: "Fix the Backend e2e on the phone build",
    agent: "Claude Code",
    model: "Opus 4.5",
    state: "working",
    activity: "Running pnpm test --filter @carlos/backend",
    lastActivity: "Read system/shell/src/views/carlos-settings.js",
    costUsd: 0.42,
    contextUsed: 76000,
    contextSize: 200000,
    updatedMs: NOW - 20 * 1000,
    startedMs: NOW - 3 * MIN,
  });
  const docs = session(studio.id, {
    key: "docs",
    project: "docs",
    approval: "full",
    folder: "/home/alan/Projects/docs",
    title: "Tidy the making guide",
    agent: "opencode",
    model: "Qwen3 Coder",
    state: "idle",
    lastActivity: "Read docs/apps/making.md",
    costUsd: 0.06,
    contextUsed: 18000,
    contextSize: 200000,
    updatedMs: NOW - 18 * MIN,
  });
  const cam = session(linux.id, {
    key: "cam",
    project: "devices",
    approval: "plan",
    folder: "/home/alan/Projects/devices",
    title: "Add the Redmi camera manifest",
    agent: "light",
    model: "light-1",
    state: "waiting",
    costUsd: 0.03,
    contextUsed: 28000,
    contextSize: 200000,
    updatedMs: NOW - 4 * MIN,
  });
  const cli = session(linux.id, {
    key: "cli",
    project: "light",
    approval: "auto",
    folder: "/home/alan/Projects/light",
    title: "Split the design CLI renderer",
    agent: "opencode",
    model: "Qwen3 Coder",
    state: "working",
    activity: "Editing packages/design/render.ts",
    costUsd: 0.11,
    contextUsed: 54000,
    contextSize: 200000,
    updatedMs: NOW - 1 * MIN,
  });
  const rev = session(linux.id, {
    key: "rev",
    project: "lightos",
    approval: "",
    folder: "/home/alan/Projects/lightos",
    title: "Review the AI host pairing change",
    agent: "Claude Code",
    model: "Sonnet 4.5",
    state: "idle",
    lastActivity: "Read docs/ARCHITECTURE.md",
    costUsd: 0.08,
    contextUsed: 38000,
    contextSize: 200000,
    updatedMs: NOW - 12 * MIN,
  });
  const ssh = session(linux.id, {
    key: "ssh",
    session: "ssh-session",
    approval: "",
    project: "dotfiles",
    folder: "/home/alan/dotfiles",
    title: "Rotate the SSH config include",
    agent: "light-agent",
    model: "light-1",
    state: "ended",
    ended: true,
    live: false,
    endedMs: NOW - 31 * MIN,
    updatedMs: NOW - 31 * MIN,
    costUsd: 0.04,
    contextUsed: 12000,
    contextSize: 200000,
  });
  const untitled = session(studio.id, {
    key: "claude-b99bad22-bab3-494d-94ad-5e9b",
    project: "lightcode",
    folder: "/home/alan/Projects/lightcode",
    title: "",
    task: "",
    agent: "Claude Code",
    model: "Opus 4.5",
    state: "idle",
    lastActivity: "Read apps/lightcode/src/views/lightcode-sessions.js",
    costUsd: 0.17,
    contextUsed: 34000,
    contextSize: 200000,
    updatedMs: NOW - 8 * MIN,
  });
  const earlier = [
    session(studio.id, {
      key: "old-notes",
      project: "website",
      folder: "/home/alan/Projects/website",
      title: "Draft the v0.6 release notes",
      agent: "Codex",
      model: "GPT-5.2 Codex",
      state: "ended",
      ended: true,
      live: false,
      endedMs: NOW - 2 * HOUR,
      updatedMs: NOW - 2 * HOUR,
      costUsd: 0.12,
      contextUsed: 22000,
      contextSize: 200000,
    }),
    session(studio.id, {
      key: "old-build",
      project: "website",
      folder: "/home/alan/Projects/website",
      title: "Check the website build on staging",
      agent: "Codex",
      model: "GPT-5.2 Codex",
      state: "ended",
      ended: true,
      live: false,
      endedMs: NOW - 5 * HOUR,
      updatedMs: NOW - 5 * HOUR,
      costUsd: 0.08,
      contextUsed: 18000,
      contextSize: 200000,
    }),
    session(studio.id, {
      key: "old-links",
      project: "docs",
      folder: "/home/alan/Projects/docs",
      title: "Fix broken links in the docs index",
      agent: "opencode",
      model: "Qwen3 Coder",
      state: "ended",
      ended: true,
      live: false,
      endedMs: NOW - 26 * HOUR,
      updatedMs: NOW - 26 * HOUR,
      costUsd: 0.05,
      contextUsed: 14000,
      contextSize: 200000,
    }),
    session(studio.id, {
      key: "old-settings",
      project: "lightos",
      folder: "/home/alan/Projects/lightos",
      title: "",
      agent: "Claude Code",
      model: "Sonnet 4.5",
      state: "ended",
      ended: true,
      live: false,
      endedMs: NOW - 2 * 24 * HOUR,
      updatedMs: NOW - 2 * 24 * HOUR,
      costUsd: 0.06,
      contextUsed: 16000,
      contextSize: 200000,
    }),
    session(linux.id, {
      key: "old-camera",
      project: "devices",
      folder: "/home/alan/Projects/devices",
      title: "Add the Redmi camera manifest",
      agent: "light",
      model: "light-1",
      state: "ended",
      ended: true,
      live: false,
      endedMs: NOW - 3 * HOUR,
      updatedMs: NOW - 3 * HOUR,
      costUsd: 0.03,
      contextUsed: 10000,
      contextSize: 200000,
    }),
    session(linux.id, {
      key: "old-render",
      project: "light",
      folder: "/home/alan/Projects/light",
      title: "Split the design CLI renderer",
      agent: "opencode",
      model: "Qwen3 Coder",
      state: "ended",
      ended: true,
      live: false,
      endedMs: NOW - 9 * HOUR,
      updatedMs: NOW - 9 * HOUR,
      costUsd: 0.07,
      contextUsed: 20000,
      contextSize: 200000,
    }),
    session(linux.id, {
      key: "old-pairing",
      project: "lightos",
      folder: "/home/alan/Projects/lightos",
      title: "Review the AI host pairing change",
      agent: "Claude Code",
      model: "Sonnet 4.5",
      state: "ended",
      ended: true,
      live: false,
      endedMs: NOW - 28 * HOUR,
      updatedMs: NOW - 28 * HOUR,
      costUsd: 0.09,
      contextUsed: 24000,
      contextSize: 200000,
    }),
  ];
  return { studio, linux, web, unix, docs, cam, cli, rev, ssh, untitled, earlier };
};

/** @param {string} computer @returns {OpenRequest} */
const permissionRequest = (computer) => ({
  session: "web",
  computer,
  id: "req-perm-1",
  category: "permission",
  name: "Bash",
  summary: "git push --force-with-lease origin main",
  detail: JSON.stringify({ command: "git push --force-with-lease origin main" }),
  questions: "[]",
  choices: permissionChoices,
  openedMs: NOW - 2 * MIN,
});

/** @param {string} computer @returns {OpenRequest} */
const questionRequest = (computer) => ({
  session: "cam",
  computer,
  id: "req-question-1",
  category: "question",
  name: "AskUserQuestion",
  summary: "Which camera sensor is on this Redmi?",
  detail: "",
  questions: questionJson,
  choices: [],
  openedMs: NOW - 2 * MIN,
});

/** @param {string} computer @returns {OpenRequest} */
const multiRequest = (computer) => ({
  session: "cam",
  computer,
  id: "req-multi-1",
  category: "question",
  name: "AskUserQuestion",
  summary: "Which sensors should the manifest list?",
  detail: "",
  questions: multiQuestionJson,
  choices: [],
  openedMs: NOW - 2 * MIN,
});

/** @param {string} computer @returns {OpenRequest} */
const planRequest = (computer) => ({
  session: "web",
  computer,
  id: "req-plan-1",
  category: "plan",
  name: "ExitPlanMode",
  summary: "Write the release notes for v0.7",
  detail: planDetail,
  questions: "[]",
  choices: [],
  openedMs: NOW - 2 * MIN,
});

/** @param {string} computer @returns {OpenRequest} */
const accessRequest = (computer) => ({
  session: "cam",
  computer,
  id: "req-access-1",
  category: "access",
  name: "RequestAccess",
  summary: "Grant write access to /mnt/data",
  detail: JSON.stringify({ path: "/mnt/data", reason: "The agent needs it to save the export." }),
  questions: accessJson,
  choices: [],
  openedMs: NOW - 2 * MIN,
});

const markdownRows = () => [
  userRow(
    "docs-u1",
    NOW - 20 * MIN,
    "Tidy the making guide once the new app steps are in. Use `pnpm test` and check [the guide](https://example.com/guide).",
  ),
  toolRow("docs-t1", NOW - 18 * MIN, "Read", "read", "docs/apps/making.md"),
  agentRow(
    "docs-a1",
    NOW - 16 * MIN,
    [
      "## What changed",
      "",
      "The making guide now covers the steps in order:",
      "",
      "- Build the app with `pnpm build`",
      "- Test it with `pnpm test`",
      "- Read the [Light docs](https://example.com/light)",
      "",
      "| Step | Command |",
      "| --- | --- |",
      "| Build | `pnpm build` |",
      "| Test | `pnpm test` |",
      "",
      "```js",
      "export const answer = 42;",
      "export const longLine = \"this is a deliberately long line of code that has to wrap inside the message on a phone instead of scrolling sideways\";",
      "```",
    ].join("\n"),
  ),
];

const baseTranscripts = () => ({
  "studio/web": windowOf(permissionBehindRows()),
  "studio/unix": windowOf(liveRows()),
  "studio/docs": windowOf(markdownRows()),
  "studio/claude-b99bad22-bab3-494d-94ad-5e9b": windowOf([
    userRow("untitled-u1", NOW - 9 * MIN, "Show me why the sessions list feels crowded."),
    agentRow("untitled-a1", NOW - 8 * MIN, "I read the list view and it still shows the age, project and agent on every row."),
  ]),
  "linux/cam": windowOf(questionBehindRows()),
  "linux/cli": windowOf(outOfReachRows()),
  "linux/rev": windowOf([
    toolRow("rev-t1", NOW - 14 * MIN, "Read", "read", "docs/ARCHITECTURE.md"),
  ]),
  "linux/ssh": windowOf(endedRows()),
});

/**
 * @param {string} name
 * @returns {{ pending?: boolean, computersError?: string, sessionsError?: string, transcriptError?: string, computers: Computer[], sessions: SessionSummary[], requests: OpenRequest[], transcripts: Record<string, { revision: number, seq: number, rows: TranscriptRow[], hasMore: boolean, lastRowId: string }> }}
 */
const dataFor = (name) => {
  const base = baseSessions();
  if (name === "loading") return { pending: true, computers: [], sessions: [], requests: [], transcripts: {} };
  if (name === "empty") return { computers: [], sessions: [], requests: [], transcripts: {} };
  if (name === "grant")
    return {
      computersError: "Lightcode may not use computer:sessions",
      computers: [base.studio, base.linux],
      sessions: [],
      requests: [],
      transcripts: {},
    };
  if (name === "error")
    return {
      computersError: "",
      sessionsError: "carlOS’s AI host stopped answering.",
      computers: [base.studio, base.linux],
      sessions: [],
      requests: [],
      transcripts: {},
    };
  if (name === "subagent") {
    const rows = liveRows().map((row) =>
      row.id === "unix-s1"
        ? {
            ...row,
            children: [
              {
                id: "unix-s1-c1",
                kind: "tool",
                at: NOW - 25 * 1000,
                call: "call-unix-s1-c1",
                name: "Read",
                category: "read",
                summary: "system/shell/src/views/carlos-settings.js",
                status: "done",
                result: { text: "export const pairRow = ...", isError: false, truncated: false },
              },
              {
                id: "unix-s1-c2",
                kind: "tool",
                at: NOW - 24 * 1000,
                call: "call-unix-s1-c2",
                name: "Search",
                category: "search",
                summary: "system/shell for Pair a computer",
                status: "done",
              },
            ],
          }
        : row,
    );
    return {
      computers: [base.studio],
      sessions: [base.unix],
      requests: [],
      transcripts: { "studio/unix": windowOf(rows) },
    };
  }
  if (name === "plan") {
    const cam = { ...base.cam, state: "idle" };
    const sessions = [base.web, base.unix, base.docs, cam, base.cli];
    const transcripts = baseTranscripts();
    transcripts["studio/web"] = windowOf(planBehindRows());
    return {
      computers: [base.studio, base.linux],
      sessions,
      requests: [planRequest(base.studio.id)],
      transcripts,
    };
  }
  if (name === "access") {
    const linux = { ...base.linux };
    const cam = { ...base.cam, state: "waiting" };
    return {
      computers: [linux],
      sessions: [cam],
      requests: [accessRequest(linux.id)],
      transcripts: { "linux/cam": windowOf(questionBehindRows()) },
    };
  }
  if (name === "multi") {
    const linux = { ...base.linux };
    const cam = { ...base.cam, state: "waiting" };
    return {
      computers: [linux],
      sessions: [cam],
      requests: [multiRequest(linux.id)],
      transcripts: { "linux/cam": windowOf(questionBehindRows()) },
    };
  }
  if (name === "ended")
    return {
      computers: [base.linux],
      sessions: [base.ssh],
      requests: [],
      transcripts: { "linux/ssh": windowOf(endedRows()) },
    };
  if (name === "outofreach") {
    const linux = {
      ...base.linux,
      online: false,
      lastSeenMs: NOW - (4 * HOUR + 51 * MIN),
      error: "Out of reach",
    };
    const sessions = [base.web, base.unix, base.docs, base.cli];
    return {
      computers: [base.studio, linux],
      sessions,
      requests: [permissionRequest(base.studio.id)],
      transcripts: {
        ...baseTranscripts(),
        "linux/cli": windowOf(outOfReachRows()),
      },
    };
  }
  if (name === "longnames") {
    const long = {
      id: "long",
      name: "alanleal-ThinkPad-X1-Carbon-Gen-9-Workstation",
      online: true,
      lastSeenMs: Date.now() - 5000,
      error: "",
      limits: [],
    };
    const longSession = session(long.id, {
      key: "long",
      project: "carlos-camera-pipeline-for-redmi-note-9-pro-max",
      projectName: "carlos-camera-pipeline-for-redmi-note-9-pro-max",
      folder: "/home/alan/Projects/carlos-camera-pipeline-for-redmi-note-9-pro-max",
      title: "Fix the Backend e2e on the phone build after the settings row refactor and update the docs",
      agent: "Claude Code",
      model: "claude-sonnet-4-5-20260929",
      state: "working",
      activity: 'Running pnpm --filter @carlos/backend test -- --grep "settings row"',
      costUsd: 0.42,
      contextUsed: 76000,
      contextSize: 200000,
      updatedMs: NOW - 20 * 1000,
    });
    const rev = session(long.id, {
      key: "rev-long",
      project: "lightos",
      title: "Review the AI host pairing change",
      agent: "Claude Code",
      model: "Sonnet 4.5",
      state: "idle",
      lastActivity: "Read docs/ARCHITECTURE.md",
      costUsd: 0.08,
      contextUsed: 38000,
      contextSize: 200000,
      updatedMs: NOW - 12 * MIN,
    });
    const cli = session(long.id, {
      key: "cli-long",
      project: "light",
      title: "Split the design CLI renderer",
      agent: "opencode",
      model: "Qwen3 Coder",
      state: "working",
      activity: "Editing packages/design/render.ts",
      costUsd: 0.11,
      contextUsed: 54000,
      contextSize: 200000,
      updatedMs: NOW - 1 * MIN,
    });
    return {
      computers: [long, base.studio],
      sessions: [longSession, rev, cli, base.web, base.unix, base.docs],
      requests: [permissionRequest(base.studio.id)],
      transcripts: {
        ...baseTranscripts(),
        "long/long": windowOf(longRows()),
      },
    };
  }
  return {
    computers: [base.studio, base.linux],
    sessions: [base.web, base.unix, base.untitled, base.docs, base.cam, base.cli, base.rev, base.ssh, ...base.earlier],
    requests: [permissionRequest(base.studio.id), questionRequest(base.linux.id)],
    transcripts: baseTranscripts(),
  };
};

const MAX_COMPUTER_ID = 100;
const MAX_SESSION_TARGET = 300;
const MAX_SESSION_ID = 300;
const MAX_SESSION_TEXT = 16000;
const MAX_SESSION_CHOICE = 300;
const MAX_SESSION_QUESTION = 2000;
const MAX_SESSION_ANSWERS = 50;
const MAX_SESSION_LABELS = 32;

/** @param {unknown} value @returns {value is Record<string, unknown>} */
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * A `computer.send` call's arguments as the shell's `readComputerSend` checks them.
 * @param {unknown[] | undefined} args
 * @returns {{ value: { computer: string, target: string, text: string } } | { error: string }}
 */
const readDevComputerSend = (args) => {
  if (!Array.isArray(args) || args.length !== 1 || !isRecord(args[0])) return { error: "computer.send takes one object" };
  const record = args[0];
  const computer = record["computer"];
  if (typeof computer !== "string" || computer.length < 1 || computer.length > MAX_COMPUTER_ID)
    return { error: "computer.send's computer is an id of 1 to " + String(MAX_COMPUTER_ID) + " characters" };
  const target = record["target"];
  if (typeof target !== "string" || target.length < 1 || target.length > MAX_SESSION_TARGET)
    return { error: "computer.send's target is 1 to " + String(MAX_SESSION_TARGET) + " characters" };
  const text = record["text"];
  if (typeof text !== "string" || text.trim().length < 1 || text.length > MAX_SESSION_TEXT)
    return { error: "computer.send's text is 1 to " + String(MAX_SESSION_TEXT) + " characters" };
  return { value: { computer, target, text } };
};

/**
 * A `computer.approval` call's arguments as the shell's `readComputerApproval` checks them.
 * @param {unknown[] | undefined} args
 * @returns {{ value: { computer: string, target: string, mode: string } } | { error: string }}
 */
const readDevComputerApproval = (args) => {
  if (!Array.isArray(args) || args.length !== 1 || !isRecord(args[0])) return { error: "computer.approval takes one object" };
  const record = args[0];
  const computer = record["computer"];
  if (typeof computer !== "string" || computer.length < 1 || computer.length > MAX_COMPUTER_ID)
    return { error: "computer.approval's computer is an id of 1 to " + String(MAX_COMPUTER_ID) + " characters" };
  const target = record["target"];
  if (typeof target !== "string" || target.length < 1 || target.length > MAX_SESSION_TARGET)
    return { error: "computer.approval's target is 1 to " + String(MAX_SESSION_TARGET) + " characters" };
  const mode = record["mode"];
  if (mode !== "ask" && mode !== "auto" && mode !== "plan" && mode !== "full")
    return { error: "computer.approval's mode is ask, auto, plan or full" };
  return { value: { computer, target, mode } };
};

/**
 * A `computer.answer` call's arguments as the shell's `readComputerAnswer` checks them.
 * @param {unknown[] | undefined} args
 * @returns {{ value: { computer: string, target: string, id: string, state?: "answered" | "cancelled", choice?: string, answers?: Array<{ question: string, labels: string[], text: string }>, message?: string } } | { error: string }}
 */
const readDevComputerAnswer = (args) => {
  if (!Array.isArray(args) || args.length !== 1 || !isRecord(args[0])) return { error: "computer.answer takes one object" };
  const record = args[0];
  const computer = record["computer"];
  if (typeof computer !== "string" || computer.length < 1 || computer.length > MAX_COMPUTER_ID)
    return { error: "computer.answer's computer is an id of 1 to " + String(MAX_COMPUTER_ID) + " characters" };
  const target = record["target"];
  if (typeof target !== "string" || target.length < 1 || target.length > MAX_SESSION_TARGET)
    return { error: "computer.answer's target is 1 to " + String(MAX_SESSION_TARGET) + " characters" };
  const id = record["id"];
  if (typeof id !== "string" || id.length < 1 || id.length > MAX_SESSION_ID)
    return { error: "computer.answer's id is 1 to " + String(MAX_SESSION_ID) + " characters" };
  /** @type {{ computer: string, target: string, id: string, state?: "answered" | "cancelled", choice?: string, answers?: Array<{ question: string, labels: string[], text: string }>, message?: string }} */
  const value = { computer, target, id };
  if (record["state"] !== undefined) {
    const state = record["state"];
    if (state !== "answered" && state !== "cancelled") return { error: "computer.answer's state is answered or cancelled" };
    value.state = state;
  }
  if (record["choice"] !== undefined) {
    const choice = record["choice"];
    if (typeof choice !== "string" || choice.length > MAX_SESSION_CHOICE)
      return { error: "computer.answer's choice is text of at most " + String(MAX_SESSION_CHOICE) + " characters" };
    value.choice = choice;
  }
  if (record["message"] !== undefined) {
    const message = record["message"];
    if (typeof message !== "string" || message.length > MAX_SESSION_TEXT)
      return { error: "computer.answer's message is text of at most " + String(MAX_SESSION_TEXT) + " characters" };
    value.message = message;
  }
  if (record["answers"] !== undefined) {
    const raw = record["answers"];
    if (!Array.isArray(raw) || raw.length > MAX_SESSION_ANSWERS)
      return { error: "computer.answer's answers is an array of at most " + String(MAX_SESSION_ANSWERS) + " answers" };
    /** @type {Array<{ question: string, labels: string[], text: string }>} */
    const answers = [];
    for (const entry of raw) {
      if (!isRecord(entry)) return { error: "computer.answer's answers are objects with question, labels and text" };
      const question = entry["question"];
      if (typeof question !== "string" || question.length > MAX_SESSION_QUESTION)
        return { error: "computer.answer's answer question is text of at most " + String(MAX_SESSION_QUESTION) + " characters" };
      /** @type {string[]} */
      const labels = [];
      if (entry["labels"] !== undefined) {
        if (!Array.isArray(entry["labels"]) || entry["labels"].length > MAX_SESSION_LABELS)
          return { error: "computer.answer's answer labels are at most " + String(MAX_SESSION_LABELS) + " strings" };
        for (const label of entry["labels"]) {
          if (typeof label !== "string" || label.length > MAX_SESSION_ID)
            return { error: "computer.answer's answer labels are strings of at most " + String(MAX_SESSION_ID) + " characters" };
          labels.push(label);
        }
      }
      const textValue = entry["text"] === undefined ? "" : entry["text"];
      if (typeof textValue !== "string" || textValue.length > MAX_SESSION_TEXT)
        return { error: "computer.answer's answer text is text of at most " + String(MAX_SESSION_TEXT) + " characters" };
      answers.push({ question, labels, text: textValue });
    }
    value.answers = answers;
  }
  return { value };
};

/**
 * A `computer.start` call's arguments as the shell's `readComputerStart` checks them.
 * @param {unknown[] | undefined} args
 * @returns {{ value: { computer: string, folder?: string, prompt?: string, agent?: string, resume?: string, assistant?: boolean } } | { error: string }}
 */
const readDevComputerStart = (args) => {
  if (!Array.isArray(args) || args.length !== 1 || !isRecord(args[0])) return { error: "computer.start takes one object" };
  const record = args[0];
  const computer = record["computer"];
  if (typeof computer !== "string" || computer.length < 1 || computer.length > MAX_COMPUTER_ID)
    return { error: "computer.start's computer is an id of 1 to " + String(MAX_COMPUTER_ID) + " characters" };
  let assistant = false;
  if (record["assistant"] !== undefined) {
    if (typeof record["assistant"] !== "boolean") return { error: "computer.start's assistant is true or false" };
    assistant = record["assistant"];
  }
  /** @type {{ computer: string, folder?: string, prompt?: string, agent?: string, resume?: string, assistant?: boolean }} */
  const value = { computer };
  if (record["folder"] !== undefined) {
    const folder = record["folder"];
    if (typeof folder !== "string" || folder.length < 1 || folder.length > 4096 || folder.includes("\u0000"))
      return { error: "computer.start's folder is 1 to 4096 characters, with no NUL" };
    if (!folder.startsWith("/")) return { error: "computer.start's folder must be an absolute path" };
    if (assistant) return { error: "computer.start takes no folder for the assistant" };
    value.folder = folder;
  } else if (!assistant) return { error: "computer.start's folder is 1 to 4096 characters, with no NUL" };
  if (assistant) value.assistant = true;
  if (record["prompt"] !== undefined) {
    const prompt = record["prompt"];
    if (typeof prompt !== "string" || prompt.length > MAX_SESSION_TEXT)
      return { error: "computer.start's prompt is text of at most " + String(MAX_SESSION_TEXT) + " characters" };
    value.prompt = prompt;
  }
  const agents = ["claude", "codex", "opencode", "light-agent"];
  if (record["agent"] !== undefined) {
    const agent = record["agent"];
    if (typeof agent !== "string") return { error: "computer.start's agent must be a string" };
    if (agent.length > 0 && !agents.includes(agent))
      return { error: "computer.start's agent is claude, codex, opencode, light-agent or empty" };
    value.agent = agent;
  }
  if (record["resume"] !== undefined) {
    const resume = record["resume"];
    if (typeof resume !== "string" || resume.length > MAX_SESSION_TARGET)
      return { error: "computer.start's resume is at most " + String(MAX_SESSION_TARGET) + " characters" };
    value.resume = resume;
  }
  return { value };
};

/** @param {string} agent @returns {string} */
const startAgentDisplay = (agent) => {
  if (agent === "claude") return "Claude Code";
  if (agent === "codex") return "Codex";
  if (agent === "opencode") return "opencode";
  if (agent === "light-agent" || agent === "light") return "light";
  return agent;
};

/** @param {string} agent @returns {string} */
const startAgentModel = (agent) => {
  if (agent === "claude") return "Opus 4.5";
  if (agent === "codex") return "GPT-5.2 Codex";
  if (agent === "opencode") return "Qwen3 Coder";
  return "light-1";
};

/** @param {Computer[]} computers @returns {Record<string, unknown>[]} */
const computersAnswer = (computers) =>
  computers.map((computer) => ({
    id: computer.id,
    name: computer.name,
    online: computer.online,
    lastSeenMs: computer.lastSeenMs,
    error: computer.error,
  }));

/**
 * The stand-in client the app's controller talks to when no carlOS client is on the page.
 * It records every call it receives in `calls` and changes its fixture state on `computer.send`
 * and `computer.answer` so the transcript, waiting panel and session list update.
 * @returns {{ calls: Array<{ method: string, args: unknown[] | undefined }>, request: (method: string, args?: unknown[]) => Promise<unknown>, on: (name: string, fn: (value: unknown) => void) => () => void, emit: (name: string, value?: unknown) => void }}
 */
export const createDevHost = () => {
  /** @param {unknown[] | undefined} args @returns {Record<string, unknown>} */
  const firstObject = (args) => {
    const value = Array.isArray(args) && args.length > 0 ? args[0] : undefined;
    return value !== null && typeof value === "object" && !Array.isArray(value) ? /** @type {Record<string, unknown>} */ (value) : {};
  };
  /** @param {Record<string, unknown>} record @param {string} key @returns {string} */
  const textOf = (record, key) => (typeof record[key] === "string" ? String(record[key]) : "");
  /** @type {ReturnType<typeof dataFor> | null} */
  let state = null;
  let stateFor = "";
  let stateGeneration = -1;
  let nextRow = 1;
  let nextPid = 9100;
  /** @type {Array<{ at: number, run: () => void }>} */
  let scheduled = [];
  const getState = () => {
    if (state === null || stateFor !== scenarioName || stateGeneration !== scenarioGeneration) {
      state = dataFor(scenarioName);
      stateFor = scenarioName;
      stateGeneration = scenarioGeneration;
      scheduled = [];
    }
    return state;
  };
  /** @param {() => void} run @param {number} ms */
  const later = (ms, run) => {
    scheduled.push({ at: Date.now() + ms, run });
  };
  const advance = () => {
    const now = Date.now();
    const due = scheduled.filter((entry) => entry.at <= now).sort((left, right) => left.at - right.at);
    if (due.length === 0) return;
    scheduled = scheduled.filter((entry) => entry.at > now);
    for (const entry of due) entry.run();
  };
  /** @param {{ transcripts: Record<string, { revision: number, seq: number, rows: TranscriptRow[], hasMore: boolean, lastRowId: string }> }} data @param {string} computer @param {string} target @param {TranscriptRow} row */
  const pushRow = (data, computer, target, row) => {
    const window = data.transcripts[computer + "/" + target];
    if (window === undefined) return;
    window.rows = [...window.rows, row];
    window.revision += 1;
    window.seq += 1;
    window.lastRowId = row.id;
  };
  /** @param {ReturnType<typeof dataFor>} data @param {string} computer @param {SessionSummary} target @param {TranscriptRow} row */
  const pushRowFor = (data, computer, target, row) => {
    if (data.transcripts[computer + "/" + target.key] === undefined)
      data.transcripts[computer + "/" + target.key] = windowOf([]);
    pushRow(data, computer, target.key, row);
  };
  /** @param {ReturnType<typeof dataFor>} data @param {string} computer @param {string} from @param {string} to */
  const moveTranscript = (data, computer, from, to) => {
    if (from === to) return;
    const found = data.transcripts[computer + "/" + from];
    if (found !== undefined) {
      data.transcripts[computer + "/" + to] = found;
      delete data.transcripts[computer + "/" + from];
    }
  };
  /** @param {ReturnType<typeof dataFor>} data @param {string} computer @param {string} target @returns {SessionSummary | undefined} */
  const findForTarget = (data, computer, target) => {
    const exact = data.sessions.filter((entry) => entry.computer === computer && entry.key === target);
    if (exact.length > 0) return exact.find((entry) => !entry.ended) ?? exact[0];
    if (/^\d+$/.test(target)) {
      const pid = Number(target);
      if (pid > 0) {
        const byPid = data.sessions.filter((entry) => entry.computer === computer && entry.pid === pid);
        if (byPid.length > 0) return byPid.find((entry) => !entry.ended) ?? byPid[0];
      }
    }
    return undefined;
  };
  /** @param {ReturnType<typeof dataFor>} data @param {string} computer @param {string} target */
  const transcriptFor = (data, computer, target) => {
    const found = findForTarget(data, computer, target);
    if (found !== undefined)
      return data.transcripts[computer + "/" + found.key] ?? data.transcripts[computer + "/" + String(found.pid)];
    return data.transcripts[computer + "/" + target];
  };
  /** @param {number} pid @returns {string} */
  const uuidFor = (pid) => "00000000-0000-4000-8000-" + String(pid).padStart(12, "0");
  /** @type {Array<{ method: string, args: unknown[] | undefined }>} */
  const calls = [];
  /** @type {Map<string, Set<(value: unknown) => void>>} */
  const listeners = new Map();
  /** @param {string} name @param {(value: unknown) => void} fn @returns {() => void} */
  const on = (name, fn) => {
    const set = listeners.get(name) ?? new Set();
    set.add(fn);
    listeners.set(name, set);
    return () => {
      set.delete(fn);
    };
  };
  /** @param {string} name @param {unknown} [value] */
  const emit = (name, value) => {
    for (const fn of [...(listeners.get(name) ?? [])]) fn(value);
  };
  return {
    calls,
    emit,
    request: (method, args) => {
      calls.push({ method, args });
      const data = getState();
      advance();
      if (data.pending === true) return new Promise(() => {});
      if (method === "computer.computers") {
        if (data.computersError !== undefined && data.computersError.length > 0) return Promise.reject(new Error(data.computersError));
        return Promise.resolve(computersAnswer(data.computers));
      }
      if (method === "computer.sessions") {
        if (data.sessionsError !== undefined && data.sessionsError.length > 0) return Promise.reject(new Error(data.sessionsError));
        const wanted = textOf(firstObject(args), "computer");
        const snapshot = snapshotOf(data.computers, data.sessions, data.requests);
        if (wanted.length > 0) {
          const all = /** @type {Array<Record<string, unknown>>} */ (snapshot["computers"]);
          snapshot["computers"] = all.filter((computer) => computer["id"] === wanted);
        }
        return Promise.resolve(snapshot);
      }
      if (method === "computer.transcript") {
        if (data.transcriptError !== undefined && data.transcriptError.length > 0) return Promise.reject(new Error(data.transcriptError));
        const request = firstObject(args);
        const computer = textOf(request, "computer");
        const target = textOf(request, "target");
        const found = transcriptFor(data, computer, target);
        if (found === undefined) return Promise.reject(new Error("No transcript for " + computer + "/" + target));
        const limit = typeof request["limit"] === "number" && request["limit"] > 0 ? Math.floor(request["limit"]) : 80;
        const rows = found.rows.slice(-limit);
        return Promise.resolve({
          revision: found.revision,
          seq: found.seq,
          rows,
          hasMore: found.hasMore,
          lastRowId: rows.length > 0 ? rows[rows.length - 1].id : "",
        });
      }
      if (method === "computer.send") {
        const read = readDevComputerSend(args);
        if ("error" in read) return Promise.reject(new Error(read.error));
        const { computer, target, text } = read.value;
        const computerRow = data.computers.find((entry) => entry.id === computer);
        if (computerRow === undefined) return Promise.reject(new Error("no paired computer " + computer));
        if (!computerRow.online) return Promise.reject(new Error(computerRow.name + " is out of reach"));
        const found = findForTarget(data, computer, target);
        if (found === undefined) return Promise.resolve({ delivered: false, queued: false, why: "No session " + target + "." });
        if (found.ended || found.state === "ended")
          return Promise.resolve({ delivered: false, queued: false, why: "This session has ended." });
        const now = Date.now();
        const messageRow = {
          id: "dev-send-" + String(nextRow++),
          kind: "message",
          role: "user",
          at: now,
          text,
          done: true,
        };
        if (found.pid > 0 && found.session.trim().length === 0) {
          const targetSession = found;
          const pid = found.pid;
          later(150, () => {
            targetSession.session = uuidFor(pid);
            const oldKey = targetSession.key;
            targetSession.key = "claude-" + targetSession.session;
            moveTranscript(data, computer, oldKey, targetSession.key);
            moveTranscript(data, computer, String(pid), targetSession.key);
          });
          later(300, () => {
            pushRowFor(data, computer, targetSession, messageRow);
            targetSession.updatedMs = Date.now();
          });
        } else {
          pushRowFor(data, computer, found, messageRow);
          found.updatedMs = now;
        }
        return Promise.resolve({ delivered: true, queued: false, why: "" });
      }
      if (method === "computer.start") {
        const read = readDevComputerStart(args);
        if ("error" in read) return Promise.reject(new Error(read.error));
        const { computer, folder = "", prompt = "", agent = "", resume = "", assistant } = read.value;
        const computerRow = data.computers.find((entry) => entry.id === computer);
        if (computerRow === undefined) return Promise.reject(new Error("no paired computer " + computer));
        if (!computerRow.online) return Promise.reject(new Error(computerRow.name + " is out of reach"));
        const now = Date.now();
        const run = "dev-start-" + String(nextRow++);
        const pid = nextPid++;
        if (assistant) {
          const live = data.sessions.find((entry) => entry.computer === computer && entry.assistant === true && !entry.ended);
          if (live === undefined) {
            const created = session(computer, {
              key: "assistant",
              session: "",
              pid,
              title: "Assistant",
              assistant: true,
              agent: startAgentDisplay(agent || "claude"),
              model: startAgentModel(agent || "claude"),
              state: "idle",
              project: "assistant",
              projectName: "Assistant",
              folder: "",
              startedMs: now,
              updatedMs: now,
            });
            data.sessions.push(created);
            data.transcripts[computer + "/" + String(pid)] = windowOf([]);
            const target = created;
            later(150, () => {
              target.session = "assistant-session";
              moveTranscript(data, computer, String(pid), target.key);
              if (data.transcripts[computer + "/" + target.key] === undefined)
                data.transcripts[computer + "/" + target.key] = windowOf([]);
            });
            if (prompt.trim().length > 0)
              later(300, () => {
                pushRowFor(data, computer, target, userRow(run, Date.now(), prompt));
                target.updatedMs = Date.now();
              });
          } else {
            live.updatedMs = now;
            live.state = "idle";
            if (!data.transcripts[computer + "/" + live.key]) data.transcripts[computer + "/" + live.key] = windowOf([]);
            if (prompt.trim().length > 0) pushRow(data, computer, live.key, userRow(run, now, prompt));
            return Promise.resolve({ started: true, pid: live.pid || pid, why: "" });
          }
          return Promise.resolve({ started: true, pid, why: "" });
        }
        if (resume.length > 0) {
          let found = data.sessions.find(
            (entry) => entry.computer === computer && !entry.ended && (entry.session === resume || entry.key === resume),
          );
          if (found === undefined)
            found = data.sessions.find(
              (entry) => entry.computer === computer && entry.ended && entry.session === resume,
            );
          if (found === undefined)
            found = data.sessions.find(
              (entry) => entry.computer === computer && entry.ended && entry.folder === folder && (agent.length === 0 || startAgentDisplay(agent) === entry.agent),
            );
          if (found === undefined) return Promise.resolve({ started: false, pid: 0, why: "No session to resume." });
          if (!found.session) found.session = resume;
          if (found.pid === 0) found.pid = pid;
          if (!data.transcripts[computer + "/" + found.key]) data.transcripts[computer + "/" + found.key] = windowOf([]);
          const target = found;
          const promptText = prompt;
          later(150, () => {
            target.ended = false;
            target.live = true;
            target.state = promptText.trim().length > 0 ? "working" : "idle";
            target.endedMs = 0;
            target.updatedMs = Date.now();
            target.activity = "";
          });
          if (prompt.trim().length > 0)
            later(300, () => {
              pushRowFor(data, computer, target, userRow(run, Date.now(), promptText));
              target.updatedMs = Date.now();
            });
          return Promise.resolve({ started: true, pid: target.pid, why: "" });
        }
        const parts = folder.replace(/\/+$/, "").split("/").filter((part) => part.length > 0);
        const name = parts.length > 0 ? parts[parts.length - 1] : folder;
        const chosen = agent.length > 0 ? agent : "claude";
        const titleLine = prompt.trim().split(/\r?\n/)[0].trim();
        const created = session(computer, {
          key: "claude-",
          session: "",
          pid,
          folder,
          project: name,
          projectName: name,
          title: titleLine.length > 0 ? titleLine.slice(0, 80) : "",
          agent: startAgentDisplay(chosen),
          model: startAgentModel(chosen),
          state: prompt.trim().length > 0 ? "working" : "idle",
          startedMs: now,
          updatedMs: now,
          live: true,
        });
        data.sessions.push(created);
        data.transcripts[computer + "/" + String(pid)] = windowOf([]);
        if (prompt.trim().length > 0) {
          const target = created;
          later(150, () => {
            target.session = uuidFor(pid);
            const oldKey = target.key;
            target.key = "claude-" + target.session;
            moveTranscript(data, computer, oldKey, target.key);
            moveTranscript(data, computer, String(pid), target.key);
          });
          later(300, () => {
            pushRowFor(data, computer, target, userRow(run, Date.now(), prompt));
            target.updatedMs = Date.now();
          });
        }
        return Promise.resolve({ started: true, pid, why: "" });
      }
      if (method === "computer.approval") {
        const read = readDevComputerApproval(args);
        if ("error" in read) return Promise.reject(new Error(read.error));
        const { computer, target, mode } = read.value;
        const row = data.computers.find((entry) => entry.id === computer);
        if (row === undefined) return Promise.reject(new Error("no paired computer " + computer));
        if (!row.online) return Promise.reject(new Error(row.name + " is out of reach"));
        const found = findForTarget(data, computer, target);
        if (found === undefined) return Promise.resolve({ ok: false, why: "No session " + target + "." });
        if (found.ended || found.state === "ended") return Promise.resolve({ ok: false, why: "This session has ended." });
        if (found.approval === "") return Promise.resolve({ ok: false, why: "Restart this session to change its mode from here." });
        found.approval = mode;
        return Promise.resolve({ ok: true, why: "" });
      }
      if (method === "computer.answer") {
        const read = readDevComputerAnswer(args);
        if ("error" in read) return Promise.reject(new Error(read.error));
        const request = read.value;
        const { computer, target, id } = request;
        const row = data.computers.find((entry) => entry.id === computer);
        if (row === undefined) return Promise.reject(new Error("no paired computer " + computer));
        if (!row.online) return Promise.reject(new Error(row.name + " is out of reach"));
        const answerSession = findForTarget(data, computer, target);
        const index = data.requests.findIndex(
          (entry) =>
            entry.id === id &&
            entry.computer === computer &&
            (entry.session === target ||
              (answerSession !== undefined &&
                (entry.session === answerSession.key || entry.session === answerSession.session))),
        );
        if (index < 0) return Promise.resolve({ ok: false, why: "No open request " + id + "." });
        const open = data.requests[index];
        const stateName = request.state ?? "answered";
        const choice = request.choice ?? "";
        const message = request.message ?? "";
        let answered = "";
        if (stateName !== "cancelled")
          if (open.category === "permission") {
            const choices = open.choices.length > 0 ? open.choices : permissionChoices;
            if (!choices.includes(choice)) return Promise.resolve({ ok: false, why: "no choice " + choice });
            answered = choice;
          } else if (open.category === "plan") {
            if (choice !== "approve" && choice !== "reject") return Promise.resolve({ ok: false, why: "a plan needs approve or reject" });
            answered = choice === "approve" ? "Approved the plan" : message || "Rejected the plan";
          } else if (open.category === "question" || open.category === "access" || open.questions !== "[]") {
            const entries = request.answers ?? [];
            if (entries.length === 0) return Promise.resolve({ ok: false, why: "a question needs answers" });
            const parts = [];
            for (const entry of entries) {
              for (const label of entry.labels) if (label.length > 0) parts.push(label);
              const typed = entry.text.trim();
              if (typed.length > 0) parts.push(typed);
            }
            if (parts.length === 0) return Promise.resolve({ ok: false, why: "a question needs answers" });
            answered = parts.join(", ");
          } else answered = choice || message || "Answered";
        data.requests.splice(index, 1);
        const found = findForTarget(data, open.computer, open.session);
        const now = Date.now();
        if (found !== undefined) {
          if (stateName !== "cancelled" && found.state === "waiting") found.state = "working";
          found.updatedMs = now;
        }
        if (stateName !== "cancelled") {
          const text =
            open.category === "permission"
              ? "Allowed: " + answered
              : open.category === "plan"
                ? answered
                : "Answered: " + answered;
          pushRowFor(data, open.computer, found ?? /** @type {SessionSummary} */ (/** @type {unknown} */ ({ key: open.session })), {
            id: "dev-answer-" + String(nextRow++),
            kind: "notice",
            at: now,
            text,
          });
        }
        return Promise.resolve({ ok: true, why: "" });
      }
      if (method === "apps.open") return Promise.resolve(null);
      return Promise.reject(new Error("lightcode dev host has no method " + method));
    },
    on,
  };
};

/** The icon names the fixture transcript uses at run time. */
export const fixtureIcons = icons;
