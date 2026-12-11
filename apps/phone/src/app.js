import { defineApp } from "@lightstart/app";
import { whenCarlos } from "@carlos/host";
import { installDevCarlos } from "@carlos/host/dev";
import { stores } from "@carlos/models/stores.ts";
import { followSystemTheme } from "@carlos/ui/theme/follow.js";
import { lightThemeOf, themeOf } from "@carlos/ui/theme/theme.js";

const dev = typeof window === "undefined"
  ? null
  : installDevCarlos({ id: "phone", name: "Phone" });

if (dev !== null) Reflect.set(window, "__dev", dev);

if (typeof window !== "undefined") {
  const carlos = await whenCarlos();
  if (carlos !== null) followSystemTheme(carlos);
}

export default defineApp({
  name: "phone",
  host: "web",
  base: "/",
  scheme: "dark",
  root: "phone-root",
  locale: "en",
  focusOnNavigate: false,
  worker: true,
  stores,
  theme: lightThemeOf(themeOf("night", { accent: "#60a917" })),
});
