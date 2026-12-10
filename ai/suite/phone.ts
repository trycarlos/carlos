/**
 * @file A simulated phone implementing Carlos's `Environment` over in-memory state. Every reading,
 * task, conversation, sent message and opened app is a field a test can inspect; `act` implements
 * exactly the actions Carlos's tools call, and anything else throws.
 */
import type { Environment } from "../../packages/carlos-ai/index.ts";

/** A person in the phone's contacts. */
export interface Contact {
  name: string;
  number: string;
}

/** One message in a conversation. */
export interface Message {
  /** True when the person holding the phone wrote it. */
  mine: boolean;
  text: string;
}

/** A task on the phone. */
export interface PhoneTask {
  /** The task as the person said it. */
  title: string;
  /** The parsed time (`HH:00`) when the phrase named one, else null. */
  at: string | null;
  /** The project named with it, or null. */
  project: string | null;
}

/** An installed app. */
export interface App {
  id: string;
  name: string;
}

/** A message the phone sent. */
export interface SentMessage {
  number: string;
  text: string;
}

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

const stringIn = (input: unknown, key: string): string => {
  const value = recordOf(input)[key];
  return typeof value === "string" ? value : "";
};

const numberIn = (input: unknown, key: string): number => {
  const value = recordOf(input)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
};

const booleanIn = (input: unknown, key: string): boolean => recordOf(input)[key] === true;

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** A word with its accents and case stripped, so "três" and "tres" parse alike. */
const flat = (word: string): string => word.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const HOURS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4,
  cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13,
  quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19,
  vinte: 20,
};

/** The hour a phrase names, when it obviously names one, else null. */
export const parseTime = (text: string): string | null => {
  const words = text.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 0);
  for (const word of words) {
    const clean = flat(word);
    const hour = /^\d{1,2}$/.test(clean) ? Number(clean) : HOURS[clean];
    if (hour !== undefined && hour >= 0 && hour <= 23) {
      return String(hour).padStart(2, "0") + ":00";
    }
  }
  return null;
};

/** The simulated phone: in-memory state, Carlos's environment, and a few conveniences for checks. */
export class SimulatedPhone implements Environment {
  readonly contactList: Contact[] = [
    { name: "Ana", number: "+5521999990001" },
    { name: "Bruno", number: "+5521999990002" },
    { name: "João", number: "+5521999990003" },
    { name: "Mãe", number: "+5521999990004" },
    { name: "Carla", number: "+5521999990005" },
  ];

  readonly conversations = new Map<string, Message[]>();

  tasks: PhoneTask[] = [
    { title: "water the plants", at: null, project: null },
    { title: "read the manual", at: null, project: null },
  ];

  readonly appList: App[] = [
    { id: "music", name: "Music" },
    { id: "browser", name: "Browser" },
    { id: "photos", name: "Photos" },
    { id: "files", name: "Files" },
    { id: "settings", name: "Settings" },
    { id: "solitaire", name: "Solitaire" },
    { id: "notes", name: "Notes" },
  ];

  readonly sentMessages: SentMessage[] = [];

  /** The id of the app the shell opened last, or null. */
  openedApp: string | null = null;

  brightness = 70;
  volume = 30;
  muted = false;
  wifi = true;
  mobileData = true;
  airplane = false;
  blocking = true;
  battery = 82;
  charging = "no";

  constructor() {
    this.conversations.set("+5521999990001", [
      { mine: false, text: "hey, are you around?" },
      { mine: true, text: "kind of, what's up?" },
      { mine: false, text: "are we still on for coffee?" },
    ]);
    this.conversations.set("+5521999990002", [
      { mine: true, text: "see you tomorrow" },
      { mine: false, text: "sounds good" },
    ]);
    this.conversations.set("+5521999990003", [
      { mine: false, text: "the game starts at eight" },
    ]);
    this.conversations.set("+5521999990004", [
      { mine: false, text: "call me when you can" },
      { mine: true, text: "will do" },
    ]);
    this.conversations.set("+5521999990005", [
      { mine: false, text: "did you get the photos?" },
    ]);
  }

  /** The messages with a number, oldest first. */
  messagesWith(number: string): Message[] {
    return this.conversations.get(number) ?? [];
  }

  async act(action: string, payload: unknown): Promise<unknown> {
    switch (action) {
      case "device.setBrightness":
        this.brightness = clamp(numberIn(payload, "level"), 0, 100);
        return { ok: true };
      case "device.setVolume":
        this.volume = clamp(numberIn(payload, "level"), 0, 100);
        return { ok: true };
      case "device.setMuted":
        this.muted = booleanIn(payload, "muted");
        return { ok: true };
      case "device.setWifi":
        this.wifi = booleanIn(payload, "on");
        return { ok: true };
      case "device.setMobileData":
        this.mobileData = booleanIn(payload, "on");
        return { ok: true };
      case "device.setAirplane":
        this.airplane = booleanIn(payload, "on");
        return { ok: true };
      case "device.setBlocking":
        this.blocking = booleanIn(payload, "on");
        return { ok: true };
      case "tasks.fromText": {
        const text = stringIn(payload, "text");
        const project = typeof recordOf(payload)["project"] === "string" ? stringIn(payload, "project") : null;
        this.tasks.push({ title: text, at: parseTime(text), project });
        return { ok: true };
      }
      case "messages.read": {
        const number = stringIn(payload, "number");
        return this.messagesWith(number).map((message) => ({ mine: message.mine, text: message.text }));
      }
      case "messages.send": {
        const number = stringIn(payload, "number");
        const text = stringIn(payload, "text");
        this.sentMessages.push({ number, text });
        const messages = this.messagesWith(number);
        messages.push({ mine: true, text });
        this.conversations.set(number, messages);
        return { ok: true };
      }
      default:
        throw new Error(`The simulated phone has no action "${action}".`);
    }
  }

  /** The contacts matching a name or number, case- and accent-insensitively. */
  contactsMatching(query: string): Contact[] {
    const wanted = flat(query.trim());
    if (wanted.length === 0) return this.contactList;
    return this.contactList.filter(
      (contact) => flat(contact.name).includes(wanted) || contact.number.includes(query.trim()),
    );
  }

  /** Carlos's `Environment.contacts`. */
  async contacts(query: string): Promise<Contact[]> {
    return this.contactsMatching(query);
  }

  /** Carlos's `Environment.apps`. */
  async apps(): Promise<App[]> {
    return this.appList;
  }

  /** Carlos's `Environment.openApp`. */
  async openApp(id: string): Promise<void> {
    if (!this.appList.some((app) => app.id === id)) throw new Error(`No app "${id}" is installed.`);
    this.openedApp = id;
  }

  /** Carlos's `Environment.readings`. */
  async readings(): Promise<Record<string, unknown>> {
    return {
      battery: { level: this.battery, charging: this.charging },
      wifi: { on: this.wifi, connected: this.wifi },
      volume: { level: this.volume, muted: this.muted },
      mobileData: { on: this.mobileData },
      airplane: { on: this.airplane },
      privacy: { blocking: this.blocking },
      brightness: { level: this.brightness },
    };
  }
}
