/**
 * @file Demo rows for the sleep check only. `apps/check --sleep` runs the built bundle through the
 * host API's stand-in with `window.__carlosDev` set; a tab opened by hand, the tests and carlOS
 * itself leave it unset, so the app starts with no photos there.
 */

/** @returns {import("@carlos/models/photo.ts").PhotoRow[]} */
const demoPhotos = () => {
  const rows = [];
  for (let index = 0; index < 40; index += 1) {
    const day = Math.floor(index / 16);
    const hour = 20 - (index % 16);
    const stamp = Date.UTC(2026, 11, 6 - day, hour, 30, 0);
    /** @param {number} value @returns {string} */
    const pad = (value) => String(value).padStart(2, "0");
    const name = "IMG_202612" + pad(6 - day) + "_" + pad(hour) + "3000.jpg";
    rows.push({ id: name, name, takenAt: stamp, width: 4000, height: 3000, camera: "Ultrawide · 8 MP", bytes: 2400000 + index * 1000 });
  }
  return rows;
};

const asked = typeof globalThis !== "undefined" ? Reflect.get(globalThis, "__carlosDev") : undefined;

/** @type {Readonly<Record<string, readonly Record<string, unknown>[]>>} */
const seed = asked === undefined || asked === null ? {} : { photo: demoPhotos() };

export default seed;
