import { defineApp } from "@lightstart/app";
import { whenCarlos } from "@carlos/host";
import { installDevCarlos } from "@carlos/host/dev";
import { stores } from "@carlos/models/stores.ts";
import { followSystemTheme } from "@carlos/ui/theme/follow.js";
import { lightThemeOf, themeOf } from "@carlos/ui/theme/theme.js";

const dev = typeof window === "undefined"
  ? null
  : installDevCarlos({ id: "people", name: "People" });

if (dev !== null) Reflect.set(window, "__dev", dev);

if (typeof window !== "undefined") {
  const carlos = await whenCarlos();
  if (carlos !== null) followSystemTheme(carlos);
}

export default defineApp({
  name: "people",
  host: "web",
  base: "/",
  scheme: "dark",
  root: "people-root",
  locale: "en",
  focusOnNavigate: false,
  worker: true,
  stores,
  theme: lightThemeOf(themeOf("night", { accent: "#6a00ff" })),
});
