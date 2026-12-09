/**
 * @file Demo albums and tracks for the sleep check only. `apps/check --sleep` runs the built bundle
 * through the host API's stand-in with `window.__carlosDev` set; a tab opened by hand, the tests and
 * carlOS itself leave it unset, so the app starts with no music there.
 */

/** @returns {import("@carlos/models/album.ts").AlbumRow[]} */
const demoAlbums = () => {
  const names = [
    ["Águas de Março", "Elis & Tom", 1974],
    ["Construção", "Chico Buarque", 1971],
    ["Clube da Esquina", "Milton Nascimento", 1972],
    ["Acabou Chorare", "Novos Baianos", 1972],
    ["A Tábua de Esmeralda", "Jorge Ben", 1974],
    ["Transa", "Caetano Veloso", 1972],
    ["Gal a Todo Vapor", "Gal Costa", 1971],
    ["Cartola", "Cartola", 1976],
    ["África Brasil", "Jorge Ben", 1976],
    ["Elis Regina", "Elis Regina", 1973],
    ["Samba Esquema Novo", "Jorge Ben", 1963],
    ["Roberto Carlos", "Roberto Carlos", 1969],
  ];
  return names.map(([name, artist, year], index) => ({
    id: "demo-" + String(index + 1),
    name: /** @type {string} */ (name),
    artist: /** @type {string} */ (artist),
    year: /** @type {number} */ (year),
    system: false,
  }));
};

/** @returns {import("@carlos/models/track.ts").TrackRow[]} */
const demoTracks = () => {
  const titles = ["Águas de Março", "Corcovado", "Só Tinha de Ser com Você", "Modinha", "Inútil Paisagem", "Se Todos Fossem Iguais a Você"];
  const rows = [];
  for (let album = 1; album <= 12; album += 1)
    for (let index = 0; index < titles.length; index += 1)
      rows.push({
        id: "demo-" + String(album) + "-" + String(index + 1),
        album: "demo-" + String(album),
        title: titles[index] + (album > 1 ? " (" + String(album) + ")" : ""),
        artist: "Elis & Tom",
        track: index + 1,
        duration: 180 + index * 17,
      });
  return rows;
};

const asked = typeof globalThis !== "undefined" ? Reflect.get(globalThis, "__carlosDev") : undefined;

/** @type {Readonly<Record<string, readonly Record<string, unknown>[]>>} */
const seed = asked === undefined || asked === null ? {} : { album: demoAlbums(), track: demoTracks() };

export default seed;
