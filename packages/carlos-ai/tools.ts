/**
 * @file Carlos's tools: what the shell can do today, each with a name a model API accepts, a
 * description, a small JSON Schema for its input, and whether it is personal data (behind the
 * lock it waits for the PIN) or needs a tap to confirm. A tool only asks the integrator's
 * `Environment`; it never touches the device itself.
 */

/** A tool's risk, as the phone treats it: undone at once, or never undone and so confirmed. */
export type ToolRisk = "none" | "confirm";

/** What a tool answers the loop and the model. */
export interface ToolOutcome {
  /** The result as short text the model reads. */
  text: string;
  /** True when the tool could not do what was asked. */
  isError?: boolean;
  /** How to undo the change, when the tool has an inverse. */
  undo?: { tool: string; input: unknown };
}

/** The small JSON Schema subset a tool's input uses. */
export interface ToolProperty {
  type: "string" | "number" | "boolean";
  description?: string;
  minimum?: number;
  maximum?: number;
}

/** A tool's input schema: an object with typed, sometimes required fields. */
export interface ToolInputSchema {
  type: "object";
  properties: Record<string, ToolProperty>;
  required?: string[];
}

/** Everything a tool needs from the shell, supplied by the integrator. */
export interface Environment {
  /** Ask the shell to run one of its actions (`@carlos/models/actions.ts`, `device.ts`). */
  act(action: string, payload: unknown): Promise<unknown>;
  /** The contacts matching a name or number. */
  contacts(query: string): Promise<{ name: string; number: string }[]>;
  /** Every installed app, by id and name. */
  apps(): Promise<{ id: string; name: string }[]>;
  /** Open an installed app. */
  openApp(id: string): Promise<void>;
  /** The device's current readings (`device.ts`). */
  readings(): Promise<Record<string, unknown>>;
}

/** One of Carlos's tools. */
export interface Tool {
  name: string;
  description: string;
  inputSchema: ToolInputSchema;
  risk: ToolRisk;
  personal: boolean;
  /**
   * Readies the input before the person is asked and the tool runs (a contact's name read into its
   * number and name), or answers why it cannot; a tool without it runs on its input as given.
   */
  prepare?(env: Environment, input: unknown): Promise<{ input: unknown } | { error: string }>;
  run(env: Environment, input: unknown): Promise<ToolOutcome>;
}

/** A record when the value is a plain object, {} otherwise. */
const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const stringIn = (input: unknown, key: string): string => {
  const value = recordOf(input)[key];
  return typeof value === "string" ? value : "";
};

const booleanIn = (input: unknown, key: string): boolean => recordOf(input)[key] === true;

const numberIn = (input: unknown, key: string): number => {
  const value = recordOf(input)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
};

/** A reading's value, or undefined when the reading is absent. */
const reading = (readings: Record<string, unknown>, name: string): Record<string, unknown> => recordOf(readings[name]);

/** A tool's schema's own problem, or null when it is a valid schema of the subset. */
export const schemaProblem = (schema: ToolInputSchema): string | null => {
  if (schema.type !== "object") return "The schema's type must be object.";
  for (const [name, property] of Object.entries(schema.properties)) {
    if (property.type !== "string" && property.type !== "number" && property.type !== "boolean") {
      return `"${name}" has an unknown type.`;
    }
    if (property.minimum !== undefined && typeof property.minimum !== "number") return `"${name}"'s minimum is not a number.`;
    if (property.maximum !== undefined && typeof property.maximum !== "number") return `"${name}"'s maximum is not a number.`;
  }
  for (const name of schema.required ?? []) {
    if (!(name in schema.properties)) return `Required "${name}" has no property.`;
  }
  return null;
};

/** An input's problem against a schema, or null when it is valid. */
export const validateInput = (schema: ToolInputSchema, input: unknown): string | null => {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return "The input must be an object.";
  const given = input as Record<string, unknown>;
  for (const name of schema.required ?? []) {
    if (given[name] === undefined || given[name] === null) return `"${name}" is required.`;
  }
  for (const [name, property] of Object.entries(schema.properties)) {
    const value = given[name];
    if (value === undefined || value === null) continue;
    if (property.type === "string") {
      if (typeof value !== "string") return `"${name}" must be a string.`;
    } else if (property.type === "number") {
      if (typeof value !== "number" || !Number.isFinite(value)) return `"${name}" must be a number.`;
      if (property.minimum !== undefined && value < property.minimum) return `"${name}" must be at least ${property.minimum}.`;
      if (property.maximum !== undefined && value > property.maximum) return `"${name}" must be at most ${property.maximum}.`;
    } else if (typeof value !== "boolean") {
      return `"${name}" must be true or false.`;
    }
  }
  return null;
};

/** Validate an input and run the tool, answering an error outcome instead of throwing. */
export const runTool = async (tool: Tool, env: Environment, input: unknown): Promise<ToolOutcome> => {
  const problem = validateInput(tool.inputSchema, input);
  if (problem !== null) return { text: `Invalid input for ${tool.name}: ${problem}`, isError: true };
  try {
    return await tool.run(env, input);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { text: `${tool.name} failed: ${message}`, isError: true };
  }
};

const addTask: Tool = {
  name: "add_task",
  description: "Add a task from a spoken phrase, with its day and time read from the phrase.",
  inputSchema: {
    type: "object",
    properties: {
      text: { type: "string", description: "The task, as the person said it." },
      project: { type: "string", description: "The project's name, when one was named." },
    },
    required: ["text"],
  },
  risk: "none",
  personal: true,
  async run(env, input) {
    const text = stringIn(input, "text");
    const project = typeof recordOf(input)["project"] === "string" ? stringIn(input, "project") : null;
    await env.act("tasks.fromText", { text, project });
    return { text: `Added the task "${text}".` };
  },
};

const findContact: Tool = {
  name: "find_contact",
  description: "Find a person in the contacts, by name or number.",
  inputSchema: {
    type: "object",
    properties: { name: { type: "string", description: "The name or number to look for." } },
    required: ["name"],
  },
  risk: "none",
  personal: true,
  async run(env, input) {
    const query = stringIn(input, "name");
    const matches = await env.contacts(query);
    if (matches.length === 0) return { text: `No contact matches "${query}".` };
    const lines = matches.slice(0, 10).map((contact) => `${contact.name}: ${contact.number}`);
    return { text: lines.join("\n") };
  },
};

/** A phone number as a person might write it: digits, spaces, a leading plus, dashes and brackets. */
const NUMBER = /^\+?[\d\s()-]{5,}$/;

/** A word lowercased and without its accents, as speech to text may spell it either way. */
const plain = (word: string): string => word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** How many letters to add, drop or change to make one word the other. */
const distance = (a: string, b: string): number => {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    row = next;
  }
  return row[b.length];
};

/**
 * The contacts whose name sounds like what was heard, one person each: speech to text writes a name
 * as it sounds ("Anna" for Ana), so a word of the name a letter away (two for a longer one) counts.
 */
const soundingLike = (contacts: { name: string; number: string }[], heard: string): { name: string; number: string }[] => {
  const wanted = plain(heard.trim());
  const near = contacts.filter((contact) =>
    [plain(contact.name), ...plain(contact.name).split(/\s+/)].some((word) => distance(word, wanted) <= (wanted.length <= 4 ? 1 : 2)),
  );
  return [...new Map(near.map((contact) => [contact.name, contact])).values()];
};

/**
 * The contact a person named, as the input's `number` and `name`: a number stands for itself (named
 * when a contact has it); a name must match one contact, or the answer says why not.
 */
const withContact = async (env: Environment, input: unknown, key: string): Promise<{ input: unknown } | { error: string }> => {
  const fields = recordOf(input);
  if (typeof fields["number"] === "string" && fields["number"].length > 0) return { input };
  const who = stringIn(input, key).trim();
  if (who.length === 0) return { error: `Say who: a contact's name or a phone number.` };
  if (NUMBER.test(who)) {
    const number = who.replace(/[^\d+]/g, "");
    const known = (await env.contacts(number)).find((contact) => contact.number === number);
    return { input: { ...fields, number, name: known?.name ?? number } };
  }
  const found = await env.contacts(who);
  const exact = found.filter((contact) => contact.name.toLowerCase() === who.toLowerCase());
  const matches = exact.length > 0 ? exact : found;
  const people = [...new Map(matches.map((contact) => [contact.name, contact])).values()];
  if (people.length === 0) {
    const near = soundingLike(await env.contacts(""), who);
    if (near.length === 1) return { input: { ...fields, number: near[0].number, name: near[0].name } };
    if (near.length > 1) return { error: `Several contacts sound like "${who}": ${near.map((contact) => contact.name).join(", ")}. Ask the person which one.` };
    return { error: `No contact matches "${who}".` };
  }
  if (people.length > 1) return { error: `Several contacts match "${who}": ${people.map((contact) => contact.name).join(", ")}. Ask the person which one.` };
  const [contact] = people;
  return { input: { ...fields, number: contact.number, name: contact.name } };
};

/** Runs a contact tool on its prepared input, preparing it first when it was not. */
const onContact = async (env: Environment, input: unknown, key: string, work: (number: string, name: string, fields: Record<string, unknown>) => Promise<ToolOutcome>): Promise<ToolOutcome> => {
  const ready = await withContact(env, input, key);
  if ("error" in ready) return { text: ready.error, isError: true };
  const fields = recordOf(ready.input);
  const number = typeof fields["number"] === "string" ? fields["number"] : "";
  return work(number, typeof fields["name"] === "string" ? fields["name"] : number, fields);
};

const readMessages: Tool = {
  name: "read_messages",
  description: "Read the last messages of a conversation with a contact.",
  inputSchema: {
    type: "object",
    properties: { from: { type: "string", description: "The contact's name as the person said it, or a phone number." } },
    required: ["from"],
  },
  risk: "none",
  personal: true,
  prepare: (env, input) => withContact(env, input, "from"),
  run: (env, input) =>
    onContact(env, input, "from", async (number, name) => {
      const answer = await env.act("messages.read", { number });
      const messages = Array.isArray(answer) ? answer : [];
      const recent = messages.slice(-10);
      if (recent.length === 0) return { text: `No messages with ${name}.` };
      const lines = recent.map((entry) => {
        const message = recordOf(entry);
        const text = typeof message["text"] === "string" ? message["text"] : "";
        return `${message["mine"] === true ? "me" : name}: ${text}`;
      });
      return { text: lines.join("\n") };
    }),
};

const sendMessage: Tool = {
  name: "send_message",
  description: "Send a text message to a contact. The phone finds the contact and asks the person before it sends.",
  inputSchema: {
    type: "object",
    properties: {
      to: { type: "string", description: "The contact's name as the person said it, or a phone number." },
      text: { type: "string", description: "The message's text." },
    },
    required: ["to", "text"],
  },
  risk: "confirm",
  personal: true,
  prepare: (env, input) => withContact(env, input, "to"),
  run: (env, input) =>
    onContact(env, input, "to", async (number, name, fields) => {
      const text = typeof fields["text"] === "string" ? fields["text"] : "";
      const answer = recordOf(await env.act("messages.send", { number, text }));
      if (answer["ok"] === true) return { text: `Message sent to ${name}.` };
      const reason = typeof answer["error"] === "string" && answer["error"].length > 0 ? answer["error"] : "unknown reason";
      return { text: `Message not sent: ${reason}.`, isError: true };
    }),
};

const setBrightness: Tool = {
  name: "set_brightness",
  description: "Set the screen's brightness, 0 to 100 percent.",
  inputSchema: {
    type: "object",
    properties: { level: { type: "number", minimum: 0, maximum: 100, description: "The brightness, percent." } },
    required: ["level"],
  },
  risk: "none",
  personal: false,
  async run(env, input) {
    const level = numberIn(input, "level");
    const before = reading(await env.readings(), "brightness")["level"];
    await env.act("device.setBrightness", { level });
    return {
      text: `Brightness set to ${level}%.`,
      ...(typeof before === "number" ? { undo: { tool: "set_brightness", input: { level: before } } } : {}),
    };
  },
};

const setVolume: Tool = {
  name: "set_volume",
  description: "Set the volume, 0 to 100 percent.",
  inputSchema: {
    type: "object",
    properties: { level: { type: "number", minimum: 0, maximum: 100, description: "The volume, percent." } },
    required: ["level"],
  },
  risk: "none",
  personal: false,
  async run(env, input) {
    const level = numberIn(input, "level");
    const before = reading(await env.readings(), "volume")["level"];
    await env.act("device.setVolume", { level });
    return {
      text: `Volume set to ${level}%.`,
      ...(typeof before === "number" ? { undo: { tool: "set_volume", input: { level: before } } } : {}),
    };
  },
};

const setMuted: Tool = {
  name: "set_muted",
  description: "Mute or unmute the sound.",
  inputSchema: {
    type: "object",
    properties: { muted: { type: "boolean", description: "True to mute, false to unmute." } },
    required: ["muted"],
  },
  risk: "none",
  personal: false,
  async run(env, input) {
    const muted = booleanIn(input, "muted");
    const before = reading(await env.readings(), "volume")["muted"];
    await env.act("device.setMuted", { muted });
    return {
      text: muted ? "Sound muted." : "Sound unmuted.",
      ...(typeof before === "boolean" ? { undo: { tool: "set_muted", input: { muted: before } } } : {}),
    };
  },
};

const setWifi: Tool = {
  name: "set_wifi",
  description: "Turn the Wi-Fi radio on or off.",
  inputSchema: {
    type: "object",
    properties: { on: { type: "boolean", description: "True for on, false for off." } },
    required: ["on"],
  },
  risk: "none",
  personal: true,
  async run(env, input) {
    const on = booleanIn(input, "on");
    const before = reading(await env.readings(), "wifi")["on"];
    await env.act("device.setWifi", { on });
    return {
      text: on ? "Wi-Fi on." : "Wi-Fi off.",
      ...(typeof before === "boolean" ? { undo: { tool: "set_wifi", input: { on: before } } } : {}),
    };
  },
};

const setMobileData: Tool = {
  name: "set_mobile_data",
  description: "Turn mobile data on or off.",
  inputSchema: {
    type: "object",
    properties: { on: { type: "boolean", description: "True for on, false for off." } },
    required: ["on"],
  },
  risk: "none",
  personal: true,
  async run(env, input) {
    const on = booleanIn(input, "on");
    const before = reading(await env.readings(), "mobileData")["on"];
    await env.act("device.setMobileData", { on });
    return {
      text: on ? "Mobile data on." : "Mobile data off.",
      ...(typeof before === "boolean" ? { undo: { tool: "set_mobile_data", input: { on: before } } } : {}),
    };
  },
};

const setAirplane: Tool = {
  name: "set_airplane",
  description: "Turn airplane mode on or off.",
  inputSchema: {
    type: "object",
    properties: { on: { type: "boolean", description: "True for on, false for off." } },
    required: ["on"],
  },
  risk: "none",
  personal: true,
  async run(env, input) {
    const on = booleanIn(input, "on");
    const before = reading(await env.readings(), "airplane")["on"];
    await env.act("device.setAirplane", { on });
    return {
      text: on ? "Airplane mode on." : "Airplane mode off.",
      ...(typeof before === "boolean" ? { undo: { tool: "set_airplane", input: { on: before } } } : {}),
    };
  },
};

const setBlocking: Tool = {
  name: "set_blocking",
  description: "Turn the blocking of sites' ads and trackers on or off.",
  inputSchema: {
    type: "object",
    properties: { on: { type: "boolean", description: "True for on, false for off." } },
    required: ["on"],
  },
  risk: "none",
  personal: true,
  async run(env, input) {
    const on = booleanIn(input, "on");
    const before = reading(await env.readings(), "privacy")["blocking"];
    await env.act("device.setBlocking", { on });
    return {
      text: on ? "Blocking on." : "Blocking off.",
      ...(typeof before === "boolean" ? { undo: { tool: "set_blocking", input: { on: before } } } : {}),
    };
  },
};

const listApps: Tool = {
  name: "list_apps",
  description: "List the apps installed on the phone.",
  inputSchema: { type: "object", properties: {} },
  risk: "none",
  personal: true,
  async run(env) {
    const apps = await env.apps();
    if (apps.length === 0) return { text: "No apps are installed." };
    return { text: apps.map((app) => `${app.name} (${app.id})`).join("\n") };
  },
};

const openApp: Tool = {
  name: "open_app",
  description: "Open an app, by the id list_apps answers.",
  inputSchema: {
    type: "object",
    properties: { id: { type: "string", description: "The app's id." } },
    required: ["id"],
  },
  risk: "none",
  personal: true,
  async run(env, input) {
    const id = stringIn(input, "id");
    await env.openApp(id);
    return { text: `Opened ${id}.` };
  },
};

const deviceStatus: Tool = {
  name: "device_status",
  description: "Read the phone's battery, Wi-Fi, volume and brightness.",
  inputSchema: { type: "object", properties: {} },
  risk: "none",
  personal: false,
  async run(env) {
    const readings = await env.readings();
    const parts: string[] = [];
    const battery = reading(readings, "battery");
    if (typeof battery["level"] === "number") {
      const charging = battery["charging"] === "yes" ? ", charging" : "";
      parts.push(`Battery ${battery["level"]}%${charging}`);
    }
    const wifi = reading(readings, "wifi");
    if (typeof wifi["on"] === "boolean") {
      parts.push(wifi["on"] ? (wifi["connected"] === true ? "Wi-Fi on and connected" : "Wi-Fi on") : "Wi-Fi off");
    }
    const volume = reading(readings, "volume");
    if (typeof volume["level"] === "number") {
      parts.push(volume["muted"] === true ? "sound muted" : `volume ${volume["level"]}%`);
    }
    const brightness = reading(readings, "brightness");
    if (typeof brightness["level"] === "number") parts.push(`brightness ${brightness["level"]}%`);
    return { text: parts.length > 0 ? `${parts.join(", ")}.` : "The phone did not answer its readings." };
  },
};

/** Every tool Carlos has today. */
export const TOOLS: Tool[] = [
  addTask,
  findContact,
  readMessages,
  sendMessage,
  setBrightness,
  setVolume,
  setMuted,
  setWifi,
  setMobileData,
  setAirplane,
  setBlocking,
  listApps,
  openApp,
  deviceStatus,
];

/** A tool by its name, or undefined when Carlos has none. */
export const toolNamed = (name: string): Tool | undefined => TOOLS.find((tool) => tool.name === name);
