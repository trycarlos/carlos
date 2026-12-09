/**
 * @file The Mustache lock's app record, and the stand-in that answers for carlOS when the look is
 * opened on its own: the same made-up theme, lines and music, and a theme switch in the console.
 */
import { defineApp } from "@lightstart/app";
import { installDevCarlos } from "@carlos/host/dev";
import { lightThemeOf } from "@carlos/host";
import { COBALT } from "./controllers/lock.js";

const theme = { id: "cobalt", name: "Cobalt", ground: "#2457c5", ink: "#f3ead8", inkDim: "#e3dcd4", accent: "#f3ead8", font: "Selawik, sans-serif", fontUrl: "" };
const lines = [
  { kind: "messages", label: "Messages", text: "Ana, João", detail: "3 new" },
  { kind: "next", label: "Next", text: "Book the flat", detail: "14:00" },
  { kind: "weather", label: "Weather", text: "27° clear", detail: "Rio" },
  { kind: "playing", label: "Playing", text: "Águas de Março", detail: "Elis & Tom" },
];
const music = { title: "Águas de Março", artist: "Elis & Tom", playing: true, position: 84, duration: 245, at: Date.now() };
/** @param {number} now */
const playedTo = (now) => (music.playing ? music.position + (now - music.at) / 1000 : music.position);

const dev = typeof window === "undefined" ? null : installDevCarlos({
  id: "lock-mustache",
  name: "Mustache",
  answers: {
    "lock.info": () => ({ theme, privacy: { messages: "names", task: "title", weather: true, music: true }, pinRequired: false, language: "en", now: Date.now() }),
    "lock.lines": () => lines,
    "lock.music": () => ({ ...music }),
    "lock.theme": () => ({ ...theme }),
    "lock.music.toggle": () => {
      const now = Date.now();
      Object.assign(music, { position: playedTo(now), at: now, playing: !music.playing });
      return { ...music };
    },
    "lock.music.next": () => Object.assign(music, { title: "Garota de Ipanema", artist: "Stan Getz & João Gilberto", position: 0, duration: 324, at: Date.now() }) && { ...music },
    "lock.music.previous": () => Object.assign(music, { position: 0, at: Date.now() }) && { ...music },
    "lock.unlock": () => "open",
    "lock.opened": () => null,
    "lock.shown": () => null,
  },
});

if (dev !== null)
  Reflect.set(window, "__dev", {
    ...Reflect.get(window, "__dev"),
    /** @param {Partial<typeof theme>} changes */
    theme: (changes) => {
      Object.assign(theme, changes);
      dev.emit("lock.theme", { ...theme });
    },
  });

export default defineApp({ name: "lock-mustache", host: "web", base: "/", scheme: "dark", root: "lock-root", theme: /** @type {import("@lightstart/light/theme").ThemeData} */ (lightThemeOf(COBALT)) });
