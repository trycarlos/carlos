import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { battery, gauge, watchPower } from "../src/power.ts";

/** A power_supply folder: each supply a name and its files. @param supplies */
const folder = (supplies: Record<string, Record<string, string>>): string => {
  const root = mkdtempSync(join(tmpdir(), "carlos-power-"));
  for (const [name, files] of Object.entries(supplies)) {
    mkdirSync(join(root, name));
    for (const [file, text] of Object.entries(files)) writeFileSync(join(root, name, file), text + "\n");
  }
  return root;
};

describe("power service", () => {
  it("reads the battery in the folder it is given", () => {
    const root = mkdtempSync(join(tmpdir(), "carlos-power-"));
    try {
      const base = join(root, "battery");
      mkdirSync(base);
      writeFileSync(join(base, "type"), "Battery\n");
      writeFileSync(join(base, "capacity"), "72\n");
      writeFileSync(join(base, "status"), "Charging\n");
      assert.deepEqual(battery(root), { present: true, level: 72, charging: "yes" });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("counts an online charger as charging when the battery cannot tell, and an offline one as not", () => {
    const unknown = { type: "Battery", capacity: "64", status: "Unknown" };
    const cases: [Record<string, Record<string, string>>, string][] = [
      [{ battery: unknown, usb: { type: "USB", online: "1" } }, "yes"],
      [{ battery: unknown, usb: { type: "USB", online: "0" } }, "no"],
      [{ battery: unknown }, "unknown"],
      [{ battery: { ...unknown, status: "Discharging" }, usb: { type: "USB", online: "1" } }, "no"],
      // The Type-C port kept its supply online after the cable was pulled; qcom_qg's own current
      // (positive while discharging) says the cell drains, so it is not charging.
      [{ qcom_qg: { ...unknown, current_now: "278625" }, usb: { type: "USB", online: "1" } }, "no"],
      [{ qcom_qg: { ...unknown, current_now: "-850000" }, usb: { type: "USB", online: "1" } }, "yes"],
      [{ qcom_qg: { ...unknown, current_now: "4000" }, usb: { type: "USB", online: "1" } }, "yes"],
    ];
    for (const [supplies, charging] of cases) {
      const root = folder(supplies);
      try {
        assert.equal(battery(root).charging, charging, JSON.stringify(supplies));
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    }
  });
});

describe("the qcom_qg estimate", () => {
  /** A qcom_qg supply with a status the driver cannot fill and the given averaged readings. */
  const qcom = (voltage: number, current: number): Record<string, Record<string, string>> => ({
    qcom_qg: {
      type: "Battery",
      status: "Unknown",
      capacity: "71",
      voltage_avg: String(voltage),
      current_avg: String(current),
      voltage_max_design: "4400000",
      voltage_min_design: "3400000",
      technology: "Li-ion",
    },
  });

  it("reads the two measured readings as the same level, about 79-80 %", () => {
    const unplugged = folder(qcom(4101400, 170000));
    const plugged = folder(qcom(4225200, -440700));
    try {
      const first = battery(unplugged).level;
      const second = battery(plugged).level;
      assert.ok(Math.abs(first - second) <= 1, `${first} and ${second}`);
      assert.ok(first >= 79 && first <= 80, String(first));
      assert.ok(second >= 79 && second <= 80, String(second));
    } finally {
      rmSync(unplugged, { recursive: true, force: true });
      rmSync(plugged, { recursive: true, force: true });
    }
  });

  it("ignores the current term for a supply not named qcom_qg", () => {
    const root = folder({
      battery: {
        type: "Battery",
        status: "Unknown",
        capacity: "71",
        voltage_avg: "4101400",
        current_avg: "170000",
        voltage_max_design: "4400000",
      },
    });
    try {
      assert.equal(battery(root).level, 76);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("clamps the curve at both ends", () => {
    for (const [voltage, level] of [
      [3300000, 0],
      [4500000, 100],
    ]) {
      const root = folder(qcom(voltage as number, 0));
      try {
        assert.equal(battery(root).level, level);
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    }
  });

  it("uses capacity when the status is not Unknown", () => {
    const root = folder({
      qcom_qg: {
        type: "Battery",
        status: "Discharging",
        capacity: "55",
        voltage_avg: "4101400",
        current_avg: "170000",
        voltage_max_design: "4400000",
      },
    });
    try {
      assert.equal(battery(root).level, 55);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("the gauge", () => {
  /** A plain battery whose files a test rewrites between reads. */
  const plain = (capacity: string, status: string): Record<string, Record<string, string>> => ({
    battery: { type: "Battery", capacity, status },
  });
  const set = (root: string, file: string, text: string): void => {
    writeFileSync(join(root, "battery", file), text + "\n");
  };

  it("shows the first reading as it is", () => {
    const root = folder(plain("72", "Discharging"));
    try {
      assert.equal(gauge(root)().level, 72);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("does not show a rise while discharging", () => {
    const root = folder(plain("80", "Discharging"));
    try {
      const read = gauge(root);
      assert.equal(read().level, 80);
      set(root, "capacity", "90");
      assert.equal(read().level, 80);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("does not show a fall while charging", () => {
    const root = folder(plain("80", "Charging"));
    try {
      const read = gauge(root);
      assert.equal(read().level, 80);
      set(root, "capacity", "70");
      assert.equal(read().level, 80);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("resets to the raw level when the charging state changes", () => {
    const root = folder(plain("80", "Discharging"));
    try {
      const read = gauge(root);
      assert.equal(read().level, 80);
      set(root, "capacity", "60");
      set(root, "status", "Charging");
      assert.equal(read().level, 60);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("resets after more than ten minutes", () => {
    const root = folder(plain("80", "Discharging"));
    try {
      let time = 0;
      const read = gauge(root, () => time);
      assert.equal(read().level, 80);
      set(root, "capacity", "70");
      time += 11 * 60 * 1000;
      assert.equal(read().level, 70);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("moves part of the way toward a lower raw level", () => {
    const root = folder(plain("80", "Discharging"));
    try {
      const read = gauge(root);
      assert.equal(read().level, 80);
      set(root, "capacity", "70");
      assert.equal(read().level, 77);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("shows 100 when the battery is Full", () => {
    const root = folder(plain("60", "Full"));
    try {
      assert.equal(gauge(root)().level, 100);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("the charger's events", () => {
  const plug = 'printf "KERNEL[1.0] change /devices/typec/power_supply/tcpm (power_supply)\\n"';

  it("reads the battery again once for a plug's burst of events", async () => {
    let reads = 0;
    const stop = watchPower(() => (reads += 1), ["sh", "-c", `${plug}; ${plug}; sleep 0.05; ${plug}; sleep 2`]);
    await new Promise((resolve) => setTimeout(resolve, 700));
    stop();
    assert.equal(reads, 1);
  });

  it("leaves other subsystems' events alone", async () => {
    let reads = 0;
    const stop = watchPower(() => (reads += 1), ["sh", "-c", 'printf "KERNEL[1.0] change /devices/input (input)\\n"; sleep 2']);
    await new Promise((resolve) => setTimeout(resolve, 600));
    stop();
    assert.equal(reads, 0);
  });

  it("does nothing without its monitor", () => {
    const stop = watchPower(() => assert.fail("no monitor, no reads"), ["/nonexistent/udevadm"]);
    stop();
  });
});
