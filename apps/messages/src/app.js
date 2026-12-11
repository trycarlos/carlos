import { defineApp } from "@lightstart/app";
import { whenCarlos } from "@carlos/host";
import { installDevCarlos } from "@carlos/host/dev";
import { registerAdapter } from "@lightstart/light/controller";
import { clearResume, resumeStorage, setResumeKey } from "@lightstart/light/controller/storage";
import { stores } from "@carlos/models/stores.ts";
import { followSystemTheme } from "@carlos/ui/theme/follow.js";
import { lightThemeOf, themeOf } from "@carlos/ui/theme/theme.js";

const dev = typeof window === "undefined"
  ? null
  : installDevCarlos({ id: "messages", name: "Messages" });

if (dev !== null) Reflect.set(window, "__dev", dev);

registerAdapter("resume", resumeStorage);

if (typeof window !== "undefined") {
  const carlos = await whenCarlos();
  if (carlos !== null) followSystemTheme(carlos);
  if (carlos !== null)
    try {
      const info = /** @type {{ window?: unknown, resumed?: unknown } | null} */ (await carlos.ready);
      const key = typeof info?.window === "string" ? info.window : "";
      setResumeKey(key);
      if (info?.resumed === false) clearResume(key);
    } catch (error) {
      console.warn("[messages] could not set its resume key", error);
    }
}

export default defineApp({
  name: "messages",
  host: "web",
  base: "/",
  scheme: "dark",
  root: "messages-root",
  locale: "en",
  focusOnNavigate: false,
  worker: true,
  stores,
  theme: lightThemeOf(themeOf("night", { accent: "#00aba9" })),
});
