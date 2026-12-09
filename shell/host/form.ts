/**
 * @file What kind of machine carlOS runs on: the chassis from postmarketOS's deviceinfo or the
 * firmware's SMBIOS type, whether it is a virtual machine, and whether it has a touchscreen, a
 * keyboard and a pointer (`/proc/bus/input/devices`). The reading is pure, its file reader given in,
 * so tests run it against fixtures.
 */

export type Chassis = "handset" | "tablet" | "laptop" | "desktop" | "convertible" | "unknown";

export interface Form {
  chassis: Chassis;
  virtual: boolean;
  touch: boolean;
  keyboard: boolean;
  pointer: boolean;
}

/** The mode the form means: a handset or tablet is a phone, an unknown chassis is a phone only when it touches and cannot type. */
export const formMode = (form: Form): "phone" | "desktop" => {
  if (form.chassis === "handset" || form.chassis === "tablet") return "phone";
  if (form.chassis === "unknown" && form.touch && !form.keyboard) return "phone";
  return "desktop";
};

/** A file's text, "" when it cannot be read. */
export type ReadText = (path: string) => string;

/** The deviceinfo chassis words, and an embedded board, which carlOS cannot tell from a desktop. */
const chassisOf = (value: string): Chassis => {
  const word = value.trim().toLowerCase();
  if (word === "handset" || word === "tablet" || word === "laptop" || word === "desktop" || word === "convertible") return word;
  return "unknown";
};

/** SMBIOS chassis types: laptops 8-11, 14 and 30; tablet 30; convertible 31 and detachable 32. */
const chassisTypeOf = (raw: string): Chassis => {
  const number = Number(raw.trim());
  if (number === 8 || number === 9 || number === 10 || number === 14) return "laptop";
  if (number === 30) return "tablet";
  if (number === 31 || number === 32) return "convertible";
  if (number === 3 || number === 4 || number === 5 || number === 6 || number === 7 || number === 15 || number === 16 || number === 24) return "desktop";
  return "unknown";
};

/** The chassis from deviceinfo first, else the firmware's SMBIOS type; unknown without either. */
export const readChassis = (read: ReadText): Chassis => {
  for (const path of ["/etc/deviceinfo", "/usr/share/deviceinfo/deviceinfo"]) {
    const found = /^\s*deviceinfo_chassis\s*=\s*"?([^"\n]+)"?/m.exec(read(path));
    if (found !== null) return chassisOf(found[1] ?? "");
  }
  return chassisTypeOf(read("/sys/class/dmi/id/chassis_type"));
};

/** The makers and products a virtual machine's firmware names. */
const VIRTUAL_MAKERS = ["qemu", "kvm", "virtualbox", "vmware", "innotek", "bochs", "parallels"];
const VIRTUAL_PRODUCTS = ["virtual machine", "virtualbox"];

export const virtualMachine = (read: ReadText): boolean => {
  const vendor = read("/sys/class/dmi/id/sys_vendor").toLowerCase();
  const product = read("/sys/class/dmi/id/product_name").toLowerCase();
  if (VIRTUAL_MAKERS.some((maker) => vendor.includes(maker) || product.includes(maker))) return true;
  if (product === "virtual machine" || VIRTUAL_PRODUCTS.some((name) => product.includes(name))) return true;
  if (vendor.includes("microsoft corporation") && product.includes("virtual machine")) return true;
  return /^\s*flags\s*:.*\bhypervisor\b/m.test(read("/proc/cpuinfo"));
};

/** One block of `/proc/bus/input/devices`, as its N:, H: and B: lines give it. */
interface Block {
  name: string;
  handlers: string;
  ev: string;
  abs: string;
  key: string;
  prop: string;
}

const blocksOf = (raw: string): Block[] => {
  const blocks: Block[] = [];
  let block: Block = { name: "", handlers: "", ev: "", abs: "", key: "", prop: "" };
  const flush = () => {
    if (block.name.length > 0 || block.handlers.length > 0) blocks.push(block);
    block = { name: "", handlers: "", ev: "", abs: "", key: "", prop: "" };
  };
  for (const rawLine of raw.split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0) {
      flush();
      continue;
    }
    const named = /^N:\s*Name="(.*)"$/.exec(line);
    if (named !== null) {
      block.name = named[1] ?? "";
      continue;
    }
    const handlers = /^H:\s*Handlers=(.*)$/.exec(line);
    if (handlers !== null) {
      block.handlers = handlers[1] ?? "";
      continue;
    }
    const field = /^B:\s*(EV|ABS|KEY|PROP)=(.*)$/.exec(line);
    if (field === null) continue;
    const key = field[1];
    const value = field[2] ?? "";
    if (key === "EV") block.ev = value;
    else if (key === "ABS") block.abs = value;
    else if (key === "KEY") block.key = value;
    else if (key === "PROP") block.prop = value;
  }
  flush();
  return blocks;
};

/** Whether `bit` is set in a kernel bitmap as /proc prints it: hex words, the highest first. */
const bitSet = (raw: string, bit: number): boolean => {
  const words = raw.trim().split(/\s+/).filter((word) => word.length > 0);
  const fromStart = words.length - 1 - Math.floor(bit / 64);
  if (fromStart < 0) return false;
  let value = 0n;
  try {
    value = BigInt("0x" + (words[fromStart] ?? "0"));
  } catch {
    return false;
  }
  return ((value >> BigInt(bit % 64)) & 1n) === 1n;
};

/** The letters' keys: 16 to 25 (Q to P) and 30 to 38 (A to L) are set on a real keyboard. */
const hasLetterKeys = (key: string): boolean => {
  for (let bit = 16; bit <= 25; bit += 1) if (!bitSet(key, bit)) return false;
  for (let bit = 30; bit <= 38; bit += 1) if (!bitSet(key, bit)) return false;
  return true;
};

/** Names of keys that never make a keyboard: power, volume, the video bus, gpio buttons. */
const NOT_A_KEYBOARD = ["power button", "power", "gpio-keys", "video bus", "volume"];

const isKeyboardBlock = (block: Block): boolean => {
  if (!block.handlers.split(/\s+/).includes("kbd")) return false;
  if (!hasLetterKeys(block.key)) return false;
  const name = block.name.toLowerCase();
  return !NOT_A_KEYBOARD.some((word) => name.includes(word));
};

/** Whether a block's handlers carry a mouse or touchpad (mouse0, mouse1, ...). */
const hasMouseHandler = (block: Block): boolean => block.handlers.split(/\s+/).some((handler) => handler.startsWith("mouse"));

/** A touchscreen: a name or handler that says so, the direct property (INPUT_PROP_DIRECT, bit 1), or multitouch without a mouse handler. */
const isTouchBlock = (block: Block): boolean => {
  const name = block.name.toLowerCase();
  const handlers = block.handlers.toLowerCase();
  if (name.includes("touchscreen") || handlers.includes("touchscreen")) return true;
  if (bitSet(block.prop, 1)) return true;
  return bitSet(block.abs, 53) && !hasMouseHandler(block);
};

const isPointerBlock = (block: Block): boolean => hasMouseHandler(block);

/** The form a machine has, read from its files. */
export const readForm = (read: ReadText): Form => {
  const input = blocksOf(read("/proc/bus/input/devices"));
  return {
    chassis: readChassis(read),
    virtual: virtualMachine(read),
    touch: input.some(isTouchBlock),
    keyboard: input.some(isKeyboardBlock),
    pointer: input.some(isPointerBlock),
  };
};
