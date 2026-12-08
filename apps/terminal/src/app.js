import { defineApp } from "@lightstart/app";
import { whenCarlos } from "@carlos/host";
import { installDevCarlos } from "@carlos/host/dev";
import { registerAdapter } from "@lightstart/light/controller";
import { clearResume, resumeStorage, setResumeKey } from "@lightstart/light/controller/storage";
import { lightThemeOf, themeOf } from "@carlos/ui/theme/theme.js";

const dev = typeof window === "undefined"
  ? null
  : installDevCarlos({
      id: "terminal",
      name: "Terminal",
      answers: {
        "app.info": () => ({
          id: "terminal",
          name: "Terminal",
          version: "dev",
          capabilities: [],
          api: 2,
          served: 2,
          window: "dev",
          resumed: false,
        }),
      },
    });

if (dev !== null) Reflect.set(window, "__dev", dev);

registerAdapter("resume", resumeStorage);

if (typeof window !== "undefined") {
  const carlos = await whenCarlos();
  if (carlos !== null)
    try {
      const info = /** @type {{ window?: unknown, resumed?: unknown } | null} */ (await carlos.ready);
      const key = typeof info?.window === "string" ? info.window : "";
      setResumeKey(key);
      if (info?.resumed === false) clearResume(key);
    } catch (error) {
      console.warn("[terminal] could not set its resume key", error);
    }
}

export default defineApp({
  name: "terminal",
  host: "web",
  base: "/",
  scheme: "dark",
  root: "terminal-root",
  theme: lightThemeOf(themeOf("night")),
});
