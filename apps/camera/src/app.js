import { defineApp } from "@lightstart/app";
import { whenCarlos } from "@carlos/host";
import { installDevCarlos } from "@carlos/host/dev";
import { registerAdapter } from "@lightstart/light/controller";
import { clearResume, resumeStorage, setResumeKey } from "@lightstart/light/controller/storage";
import { lightThemeOf, themeOf } from "@carlos/ui/theme/theme.js";

const dev = typeof window === "undefined"
  ? null
  : installDevCarlos({
      id: "camera",
      name: "Camera",
      answers: {
        "app.info": () => ({
          id: "camera",
          name: "Camera",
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
      console.warn("[camera] could not set its resume key", error);
    }
}

export default defineApp({
  name: "camera",
  host: "web",
  base: "/",
  scheme: "dark",
  root: "camera-root",
  locale: "en",
  theme: lightThemeOf(themeOf("night", { accent: "#fa6800" })),
});
