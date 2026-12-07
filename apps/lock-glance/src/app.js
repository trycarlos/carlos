/**
 * @file Glance's app record, and the stand-in that answers for carlOS when the look is opened on
 * its own: the same made-up theme and glance, and a theme switch in the console.
 */
import { defineApp } from "@lightstart/app";
import { installDevCarlos } from "@carlos/host/dev";
import { lightThemeOf } from "@carlos/host";
import { WALLPAPER } from "./controllers/lock.js";

const theme = { id: "wallpaper", name: "Wallpaper", ground: "#101114", ink: "#ffffff", inkDim: "#c8ccd6", accent: "#2d7dff", font: "Selawik, sans-serif", fontUrl: "" };
const glance = {
  person: { name: "Jane Doe", picture: null },
  today: { done: 3, total: 7, next: { title: "Book the flat", time: "16:00", project: { name: "Lisbon trip", color: "#c8553d" } } },
  projects: [
    { name: "carlOS", color: "#5b4ee8", open: 4, next: "Tasks: the app and Today" },
    { name: "Phone guides", color: "#0f766e", open: 3, next: "Guide: your own session" },
    { name: "Lisbon trip", color: "#c8553d", open: 5, next: "Book the flat" },
    { name: "Taxes 2026", color: "#475569", open: 2, next: null },
  ],
  hub: { total: 4, apps: [{ count: 4, mark: { image: "", glyph: "/.carlos/icons/os-app-messages.svg", text: "", color: "#00807e", ink: false } }] },
  weather: { temp: 28, icon: "sun", place: "Rio de Janeiro" },
  wallpaper: "/.carlos/wallpapers/dunes-mist.jpg",
};
const dev = typeof window === "undefined" ? null : installDevCarlos({
  id: "lock-glance",
  name: "Glance",
  answers: {
    "lock.info": () => ({ theme, privacy: { messages: "count", task: "title", weather: true, music: true }, pinRequired: false, language: "en", now: Date.now() }),
    "lock.glance": () => glance,
    "lock.theme": () => ({ ...theme }),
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

export default defineApp({ name: "lock-glance", host: "web", base: "/", scheme: "dark", root: "lock-root", theme: lightThemeOf(WALLPAPER) });
