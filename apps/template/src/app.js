import { defineApp } from "@lightstart/app";
import { installDevCarlos } from "@carlos/host/dev";
import { lightThemeOf, themeOf } from "@carlos/ui/theme/theme.js";

const dev = typeof window === "undefined" ? null : installDevCarlos({
  id: "hello",
  name: "Hello",
  answers: {
    "app.info": () => ({ id: "hello", name: "Hello", version: "dev", capabilities: ["notifications"] }),
    notify: () => null,
  },
});

if (dev !== null) Reflect.set(window, "__dev", dev);

export default defineApp({
  name: "hello",
  host: "web",
  base: "/",
  scheme: "dark",
  root: "hello-root",
  theme: lightThemeOf(themeOf("night", { accent: "#f0a30a" })),
});
