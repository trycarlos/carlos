import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formMode, readChassis, readForm, virtualMachine, type ReadText } from "../host/form.ts";

/** A reader over the files a fixture names; every other file is empty. */
const files = (contents: Record<string, string>): ReadText => (path) => contents[path] ?? "";

/** The letters' keys set in the first key bitmap word (KEY_A to KEY_Z ranges). */
const LETTERS = "7fc3ff0000";

const PHONE_INPUT = `I: Bus=0018 Vendor=0000 Product=0000 Version=0000
N: Name="fts_ts Touchscreen"
P: Phys=
S: Sysfs=/devices/platform/soc/1c2ac00.i2c/i2c-1/1-0038/input/input2
H: Handlers=event2
B: PROP=2
B: EV=b
B: KEY=400 0 0 0 0 0
B: ABS=6a0000000000003

I: Bus=0019 Vendor=0001 Product=0001 Version=0100
N: Name="gpio-keys"
P: Phys=gpio-keys/input0
S: Sysfs=/devices/platform/gpio-keys/input/input1
H: Handlers=kbd event0
B: PROP=0
B: EV=3
B: KEY=${LETTERS}
`;

const LAPTOP_INPUT = `I: Bus=0011 Vendor=0001 Product=0001 Version=ab41
N: Name="AT Translated Set 2 keyboard"
P: Phys=isa0060/serio0/input0
S: Sysfs=/devices/platform/i8042/serio0/input/input3
H: Handlers=sysrq kbd event3 leds
B: PROP=0
B: EV=120013
B: KEY=${LETTERS}

I: Bus=0011 Vendor=0002 Product=0008 Version=0000
N: Name="SynPS/2 Synaptics TouchPad"
P: Phys=isa0060/serio1/input0
S: Sysfs=/devices/platform/i8042/serio1/input/input5
H: Handlers=mouse0 event5
B: PROP=1
B: EV=b
B: KEY=e520 10000 0 0 0 0
B: ABS=660800011000003

I: Bus=0019 Vendor=0000 Product=0001 Version=0000
N: Name="Power Button"
P: Phys=PNP0C0C/button/input0
S: Sysfs=/devices/LNXSYSTM:00/LNXSYBUS:00/PNP0C0C:00/input/input0
H: Handlers=kbd event0
B: PROP=0
B: EV=3
B: KEY=${LETTERS}
`;

const QEMU_INPUT = `I: Bus=0010 Vendor=0627 Product=0001 Version=0000
N: Name="QEMU Virtio Keyboard"
P: Phys=
S: Sysfs=/devices/pci0000:00/0000:00:05/0000:00:05.0/virtio1/input/input2
H: Handlers=kbd event2
B: PROP=0
B: EV=120013
B: KEY=${LETTERS}

I: Bus=0010 Vendor=0627 Product=0001 Version=0000
N: Name="QEMU Virtio Tablet"
P: Phys=
S: Sysfs=/devices/pci0000:00/0000:00:05/0000:00:05.0/virtio2/input/input3
H: Handlers=event3
B: PROP=2
B: EV=b
B: KEY=1c03 0 0 0 0 0
B: ABS=260800000000003

I: Bus=0011 Vendor=0002 Product=0001 Version=0000
N: Name="ImExPS/2 Generic Explorer Mouse"
P: Phys=isa0060/serio1/input0
S: Sysfs=/devices/platform/i8042/serio1/input/input4
H: Handlers=mouse0 event4
B: PROP=0
B: EV=7
B: KEY=1f0000 0 0 0 0
`;

describe("the machine's form", () => {
  it("reads a phone: a handset, its touchscreen and its gpio keys", () => {
    const form = readForm(files({
      "/etc/deviceinfo": 'deviceinfo_chassis="handset"\ndeviceinfo_name="xiaomi-curtana"\n',
      "/proc/bus/input/devices": PHONE_INPUT,
    }));
    assert.deepEqual(form, { chassis: "handset", virtual: false, touch: true, keyboard: false, pointer: false });
    assert.equal(formMode(form), "phone");
  });

  it("reads a laptop: its keyboard and touchpad, and the power button is no keyboard", () => {
    const form = readForm(files({
      "/sys/class/dmi/id/chassis_type": "10\n",
      "/proc/bus/input/devices": LAPTOP_INPUT,
    }));
    assert.deepEqual(form, { chassis: "laptop", virtual: false, touch: false, keyboard: true, pointer: true });
    assert.equal(formMode(form), "desktop");
  });

  it("reads a QEMU virtual machine from its firmware and its keyboard", () => {
    const form = readForm(files({
      "/sys/class/dmi/id/chassis_type": "1\n",
      "/sys/class/dmi/id/sys_vendor": "QEMU\n",
      "/sys/class/dmi/id/product_name": "Standard PC (Q35 + ICH9, 2009)\n",
      "/proc/bus/input/devices": QEMU_INPUT,
    }));
    assert.deepEqual(form, { chassis: "unknown", virtual: true, touch: true, keyboard: true, pointer: true });
    assert.equal(formMode(form), "desktop");
  });

  it("takes the chassis from the SMBIOS type when deviceinfo has none", () => {
    assert.equal(readChassis(files({ "/sys/class/dmi/id/chassis_type": "30\n" })), "tablet");
    assert.equal(readChassis(files({ "/sys/class/dmi/id/chassis_type": "31\n" })), "convertible");
    assert.equal(readChassis(files({ "/sys/class/dmi/id/chassis_type": "32\n" })), "convertible");
    assert.equal(readChassis(files({ "/sys/class/dmi/id/chassis_type": "9\n" })), "laptop");
    assert.equal(readChassis(files({ "/sys/class/dmi/id/chassis_type": "3\n" })), "desktop");
    assert.equal(readChassis(files({ "/sys/class/dmi/id/chassis_type": "1\n" })), "unknown");
  });

  it("calls an embedded board unknown, and a tablet a phone", () => {
    assert.equal(readChassis(files({ "/usr/share/deviceinfo/deviceinfo": 'deviceinfo_chassis="embedded"\n' })), "unknown");
    assert.equal(formMode({ chassis: "tablet", virtual: false, touch: true, keyboard: false, pointer: false }), "phone");
    assert.equal(formMode({ chassis: "unknown", virtual: false, touch: true, keyboard: true, pointer: false }), "desktop");
    assert.equal(formMode({ chassis: "unknown", virtual: false, touch: true, keyboard: false, pointer: false }), "phone");
    assert.equal(formMode({ chassis: "unknown", virtual: false, touch: false, keyboard: true, pointer: true }), "desktop");
  });

  it("sees a hypervisor in the CPU's flags", () => {
    assert.equal(virtualMachine(files({ "/proc/cpuinfo": "processor\t: 0\nflags\t\t: fpu vme hypervisor smep\n" })), true);
    assert.equal(virtualMachine(files({ "/proc/cpuinfo": "processor\t: 0\nflags\t\t: fpu vme smep\n" })), false);
  });
});
