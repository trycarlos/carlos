import { defineApp } from "@lightstart/app";
import { whenCarlos } from "@carlos/host";
import { installDevCarlos } from "@carlos/host/dev";
import { followSystemTheme } from "@carlos/ui/theme/follow.js";
import { lightThemeOf, themeOf } from "@carlos/ui/theme/theme.js";

const dev = typeof window === "undefined" ? null : installDevCarlos({
  id: "chats",
  name: "Chats",
  answers: {
    "app.info": () => ({ id: "chats", name: "Chats", version: "dev", capabilities: ["notifications"] }),
    notify: () => null,
  },
});

if (dev !== null) Reflect.set(window, "__dev", dev);

if (typeof window !== "undefined") {
  const carlos = await whenCarlos();
  if (carlos !== null) followSystemTheme(carlos);
}

export default defineApp({
  name: "chats",
  host: "web",
  base: "/",
  scheme: "dark",
  locale: "en",
  focusOnNavigate: false,
  root: "chats-root",
  theme: lightThemeOf(themeOf("night", { accent: "#25a35a" })),
});
