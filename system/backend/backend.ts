/**
 * @file The os shell backend: serves the shell page, starts Chromium through chromium-launch
 * over its DevTools pipe, and answers the page through light's desktop bridge. Compiled by
 * scriptc into a native executable; never run under node.
 */
import { homedir } from "node:os";
import { readFileSync, renameSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { ServiceHost } from "./host/host.ts";
import { readPlatform } from "./host/platform.ts";
import type { Modem } from "./contract.ts";
import { composeServices } from "./services.ts";
import { ChromiumApp } from "./src/app.ts";
import { Files } from "./src/files.ts";
import { Photos } from "./src/photos.ts";
import { keyLines } from "./src/keys.ts";
import { Music } from "./src/music.ts";
import { Library } from "./src/library.ts";
import { Camera } from "./src/camera.ts";
import { Capture } from "./src/capture.ts";
import { Transcode } from "./src/transcode.ts";
import { Playable } from "./src/playable.ts";
import { NativePlayer, setNativePlayer } from "./src/native-player.ts";
import { Transcribe } from "./src/transcribe.ts";
import { Settings, readRootPolicy } from "./src/settings.ts";
import { Terminals } from "./src/terminal.ts";
import { AiRelay } from "./src/ai-relay.ts";
import { Voice } from "./src/voice.ts";
import { Security } from "./src/security.ts";
import { Messages } from "./src/messages.ts";
import { Contacts } from "./src/contacts.ts";
import { People } from "./src/people.ts";
import { CardDavAccounts } from "./src/carddav-accounts.ts";
import { Calls } from "./src/calls.ts";
import { Tasks } from "./src/tasks.ts";
import { Store } from "./src/store.ts";
import { Passwords } from "./src/passwords.ts";
import { setLightApps, setMediaLibrary, setPlayable } from "./src/loopback.ts";
import { watchScreen } from "./src/session.ts";
import { Auth, EXIT_RESTART, watchNotices } from "./src/auth.ts";
import { LockClient } from "./src/lock-client.ts";
import { LockGate } from "./src/lock-gate.ts";
import { whileLocked } from "@carlos/models/while-locked.ts";
import { TimeZones } from "./src/timezone.ts";
import { Me } from "./src/me.ts";
import { Devices } from "./src/devices.ts";
import { Network } from "./src/network.ts";
import { Hotspot } from "./src/hotspot.ts";
import { defineApp } from "@lightstart/app";
import { JsonlAdapterType } from "@lightstart/app/jsonl";
import { MemoryAdapterType } from "@lightstart/app/stores.ts";
import { defineWorker, openServedStore, serveModels } from "@lightstart/app/serve";
import type { Port } from "@lightstart/rpc";
import { onChange } from "@lightstart/light/model";
import { models } from "@carlos/models/index.ts";
import settingModel from "@carlos/models/setting.ts";
import { stores } from "@carlos/models/stores.ts";
import { carlosActions } from "./src/actions.ts";
import { DeviceState } from "./src/device.ts";
import { gauge, watchPower } from "./src/power.ts";
import { MemoryWatch } from "./src/memory.ts";
import { Workout } from "./src/workout.ts";
import { Activity } from "./src/activity.ts";
import { Heart } from "./src/heart.ts";
import { Bluetooth } from "./src/bluetooth.ts";
import { BluetoothGatt } from "./src/bluetooth-gatt.ts";
import { ProcessMemory } from "./src/process-memory.ts";
import { modem } from "./src/modem.ts";
import { choiceOf } from "./src/network.ts";
import { installJournal } from "./src/journal.ts";

// Before anything can write to stderr: every `carlos-shell:` line and the page's `$log` lines are
// teed into the persistent, capped journal ($XDG_STATE_HOME/carlos/journal.log).
installJournal();

const valueAfter = (args: string[], name: string): string => {
  const at = args.indexOf(name);
  return at >= 0 && at + 1 < args.length ? args[at + 1] : "";
};

const args = process.argv.slice(2);
const launcher = valueAfter(args, "--launcher") || "/usr/bin/chromium-launch";
const chromium = valueAfter(args, "--chromium") || "/usr/bin/chromium";
const userDataDir = valueAfter(args, "--user-data-dir") || "/tmp/carlos-profile";
const downloadsArg = valueAfter(args, "--downloads");
const home = valueAfter(args, "--home") || "/var/lib/carlos/home";
const blocklistArg = valueAfter(args, "--blocklist");
const filtersArg = valueAfter(args, "--filters");
// One state folder for everything carlOS keeps: the messages, contacts, calls, tasks, the Store's
// installed list, Me and settings. On the image the profile is /var/lib/carlos/chromium, so this is
// /var/lib/carlos; on the phone it is beside the person's profile under their home.
const stateArg = valueAfter(args, "--state");
const stateDir = stateArg.length > 0 ? stateArg : dirname(userDataDir);
const settingsArg = valueAfter(args, "--settings") || join(stateDir, "settings.json");
// The old NixOS runner's folder, which Security and the platform still name; updates go to
// carlos-root's (/run/carlos-root, Settings' own defaults) unless --requests or --update-state say
// otherwise: these defaults used to apply to updates too, so a check went where nothing listened.
const requestsArg = valueAfter(args, "--requests") || "/var/lib/carlos/requests";
const updateRequestsArg = valueAfter(args, "--requests");
const updateStateArg = valueAfter(args, "--update-state");
const webArg = valueAfter(args, "--web");
const web = webArg.length > 0 ? webArg : join(dirname(process.execPath), "web");
// The agent's own Unix socket when there is no VM: a container's (nixos/devvm.nix), or the phone's,
// which session.sh starts for the person.
const terminalSocketArg = valueAfter(args, "--terminal-socket");
const systemAppsArg = valueAfter(args, "--system-apps");
// Only the launcher supplies the connection to Identity.
const identityFdArg = valueAfter(args, "--identity-fd");
// --prepare: install the shell into the profile and stop, so an image is built with it in place
// (distribution/scripts/phone-image) and its first boot opens it as any later boot does. The page's first
// connection says the install is whole; Chromium is then closed cleanly, which writes it to disk.
const prepare = args.includes("--prepare");
const auth = new Auth({ identityFd: /^[0-9]+$/.test(identityFdArg) ? Number(identityFdArg) : null, preparing: prepare });
// Image preparation has no graphical session to lock.
const timeZones = new TimeZones();
const lockClient = prepare
  ? null
  : new LockClient(auth, () => timeZones.currentZone(), () => {
      void device.refresh(["session"]);
      if (lockClient?.locked === false) for (const frame of gate.replay(readingMirrors)) app.port.postMessage(frame);
    });
// Refresh the lock clock when the backend reads the new time zone.
if (lockClient !== null) timeZones.zoneRead = (zone) => lockClient.tellZone(zone);
const lockHeld = new Promise<void>((held) => {
  if (lockClient === null) held();
  else lockClient.start(held);
});
const systemAppsDir = systemAppsArg.length > 0 ? systemAppsArg : join(dirname(web), "apps");
// What this machine is (init, logind, network, audio, modem, root runner): the phone's services
// are started only where the hardware and its tools are, not on a desktop.
const platform = readPlatform({ requestsDir: requestsArg });
const dash = args.indexOf("--");
// Chromium's flags: those after `--`, then any in CARLOS_CHROMIUM_FLAGS (space-separated), which a
// development image's drop-in sets to try GPU and rendering options without a rebuild.
const extraFlags = (process.env.CARLOS_CHROMIUM_FLAGS ?? "").split(" ").filter((flag) => flag.length > 0);
// Sites see the language picked in Settings at the session's start; a change applies at the next
// session. The row is the last "device" line of the setting model's JSON Lines log; without one,
// no flag (Chromium's own default).
const languageFlags = (): string[] => {
  let language = "";
  try {
    for (const line of readFileSync(join(stateDir, "db", "setting.jsonl"), "utf8").split("\n")) {
      if (line.trim().length === 0) continue;
      let row: unknown = null;
      try {
        row = JSON.parse(line) as unknown;
      } catch {
        continue;
      }
      if (row === null || typeof row !== "object" || Array.isArray(row)) continue;
      const record = row as Record<string, unknown>;
      if (record["id"] === "device" && typeof record["language"] === "string") language = record["language"];
    }
  } catch {
    return [];
  }
  if (language === "pt") return ["--lang=pt-BR", "--accept-lang=pt-BR,pt,en-US,en"];
  if (language === "en") return ["--lang=en-US", "--accept-lang=en-US,en"];
  return [];
};
const flags = [...(dash >= 0 ? args.slice(dash + 1) : []), ...extraFlags, ...languageFlags()];
const iwa = !args.includes("--no-iwa");
// The phone's session places the window itself and wants no fullscreen request (see ChromiumApp).
const windowed = args.includes("--windowed");

// The shell's own loopback port: fixed, because the installed app remembers its origin.
const iwaPort = Number(valueAfter(args, "--iwa-port") || "8471");
const camera = new Camera();
const musicSystemArg = valueAfter(args, "--music-system");
const music = new Music(home, { system: musicSystemArg.length > 0 ? musicSystemArg : "/usr/share/carlos/music" });
const app = new ChromiumApp({ web, launcher, chromium, userDataDir, home, downloads: downloadsArg.length > 0 ? downloadsArg : undefined, blocklist: blocklistArg.length > 0 ? blocklistArg : undefined, filters: filtersArg.length > 0 ? filtersArg : undefined, settings: settingsArg, stateDir, flags, iwa, iwaPort, camera, music, windowed });

// The modules are built before the host exists; their emit callbacks look it up when an event
// actually happens, and the host checks the service declares that event.
let host: ServiceHost | null = null;
const route = (service: string, name: string, value: unknown): void => {
  if (host === null) return;
  host.emitter(service, (event, payload) => app.emit(event, payload))(name, value);
};

// A notice from the settings backend waits until the page is ready to hear it.
let pendingSleepNotice = "";
const postSleepNotice = (text: string): void => {
  if (app.ready && app.running) route("settings", "sleepNotice", text);
  else pendingSleepNotice = text;
};
const runtimeArg = process.env["XDG_RUNTIME_DIR"] ?? "";
const settings = new Settings({
  settingsFile: settingsArg,
  requestsDir: updateRequestsArg || undefined,
  updateState: updateStateArg || undefined,
  blocklist: blocklistArg.length > 0 ? blocklistArg : undefined,
  home,
  runtimeDir: runtimeArg.length > 0 ? join(runtimeArg, "carlos") : "",
  notice: postSleepNotice,
});
app.blocking = () => settings.blocking();
const devices = new Devices();
const network = new Network({ stateFile: join(stateDir, "mobile-apn.json") });
const hotspot = new Hotspot({ network, configFile: join(stateDir, "hotspot.json") });
const me = new Me({ home, stateDir });

// The one workout and the step counter: the workout keeps the route under the state folder and
// holds suspend while it runs; the counter reads the phone's IIO steps channel every minute.
const workout = new Workout({
  dir: stateDir,
  location: app.location,
  emit: (event, value) => route("workout", event, value),
});
const activity = new Activity({
  dir: stateDir,
  emit: (event, value) => route("activity", event, value),
});
// The media library: the images, videos and sounds under Pictures, Videos and Music by content hash.
const mediaSettings = { onOpen: true };
const library = new Library({
  home,
  dir: stateDir,
  emit: (event, value) => route("library", event, value),
});
setMediaLibrary(library);
const readBattery = gauge("/sys/class/power_supply");
// Playable copies of the media Chromium cannot show (H.264 videos, JPEG pictures), made on demand.
const playable = new Playable({
  dir: stateDir,
  library,
  onOpen: () => mediaSettings.onOpen,
});
setPlayable(playable);
/** Read the person's media settings from the setting row. */
const reloadMediaSettings = async (): Promise<void> => {
  try {
    const row = (await settingModel.get("device")) as Record<string, unknown> | null;
    mediaSettings.onOpen = row === null || row["convertOnOpen"] !== false;
  } catch {
    // The models are not open yet; the defaults stay on.
  }
};
const photos = new Photos(home, { playable });
// Files tells the library when it changes something, so an edit shows there without a scan.
const files = new Files(home, stateDir, library);
// The screen: screenshots and one recording at a time, told to the library and holding suspend.
const capture = new Capture({ home, library, emit: (event, value) => route("capture", event, value) });
// A video's sound re-encoded to AAC through GStreamer or ffmpeg, its video stream copied.
const transcode = new Transcode({ home, library, emit: (event, value) => route("transcode", event, value) });
// One native player window for Gallery's granted originals, a fullscreen Wayland window of its own.
const nativePlayer = new NativePlayer({ emit: (event, value) => route("nativePlayer", event, value) });
setNativePlayer(nativePlayer);
// Speech to text: a library item's sound becomes its transcript sidecar, one job at a time.
const transcribe = new Transcribe({ home, dir: stateDir, library, emit: (event, value) => route("transcribe", event, value) });
// The system's Bluetooth: BlueZ over D-Bus, and one bluetoothctl for pairing and discovery.
const bluetooth = new Bluetooth({
  emit: (event, value) => route("bluetooth", event, value),
});
// The Bluetooth core apps share: granted low-energy devices, their GATT services, reads, writes and
// notifications, and a connection held while an app subscribes or the workout runs.
const gatt = new BluetoothGatt({
  dir: stateDir,
  session: bluetooth.session,
  emit: (event, value) => route("bluetooth-gatt", event, value),
});
// The heart-rate sensors: paired through BlueZ, connected and subscribed through the core, scanning
// through Bluetooth's shared bluetoothctl, feeding readings to the running workout.
const heart = new Heart({
  dir: stateDir,
  workout,
  gatt,
  session: bluetooth.session,
  emit: (event, value) => route("heart", event, value),
});

// The persons, their records and the page's old contact view live in the state folder, and name
// every caller and sender the other services see.
const people = new People({ dir: stateDir, home });
// An app that provides messages or calls is asked to act through the page, which relays the
// occurrence to its frame.
// What the person does in an app provider's call or conversation goes back to that app, through
// the page, which relays it to the app's frame.
const forwardToApp =
  (service: string, event: string) =>
  (appId: string, value: unknown): void => {
    const record = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
    route(service, event, { app: appId, ...record });
  };
// carlOS's own copy of the SMS the modem holds lives in the state folder.
const messages = new Messages({
  dir: stateDir,
  sms: platform.modem,
  lookup: people,
  forwardToApp: forwardToApp("messages", "messageProvider") as import("./src/messages.ts").MessageForward,
  emitMessage: (message) => route("messages", "message", message),
  emitConversation: (conversation) => route("messages", "conversation", conversation),
});
// Contacts and the call log live there too, and a call's changes push events to the page.
const contacts = new Contacts({ dir: stateDir, home, people });
const calls = new Calls({
  dir: stateDir,
  providers: platform.modem ? undefined : [],
  lookup: people,
  forwardToApp: forwardToApp("calls", "callProvider") as import("./src/calls.ts").CallForward,
  emitCall: (call) => route("calls", "call", call),
  emitLog: (log) => route("calls", "callLog", log),
});
// The person's projects, tasks and duties live there too, and push reminder events.
const tasks = new Tasks({
  dir: stateDir,
  emitReminder: (reminder) => route("tasks", "reminder", reminder),
});

// The Store's installed list lives in the state folder; its catalogue cache stays under the
// person's home, and every change pushes the new list to the page.
const store = new Store({
  dir: stateDir,
  systemDir: systemAppsDir,
  cache: join(homedir(), ".cache", "carlos", "catalogue.json"),
  port: iwaPort,
  emitInstalled: (apps) => route("store", "installed", apps),
  clearSiteData: (origin) => app.clearSiteData(origin),
  clearPartition: (partition, url) => app.clearPartition(partition, url),
  onUninstall: async (id) => {
    await heart.forgetApp(id);
    await gatt.forgetApp(id);
  },
});
setLightApps({ dir: stateDir, systemDir: systemAppsDir, installed: (id) => store.isLightApp(id) });
app.pageOf = (id) => store.appPage(id);

// carlOS's own logins for sites live in the state folder, on the phone only.
const passwords = new Passwords({ dir: stateDir });
// The CardDAV accounts People syncs from; their passwords live in the password store, never here.
const carddavAccounts = new CardDavAccounts({ dir: stateDir, people, passwords });

// The development environment's agent: over cloud-hypervisor's vsock in a VM, or its own socket
// in the container (nixos/devvm.nix), or the phone's own, which session.sh starts for the person.
const security = new Security({ requestsDir: requestsArg });
const terminals = new Terminals({
  vsockPath: "/run/carlos-devvm/vsock",
  unixPath: terminalSocketArg.length > 0 ? terminalSocketArg : "/run/carlos-devvm/sock/agent.sock",
  emit: (value) => route("terminal", "terminal", value),
});
// The page's bytes to the paired AI host on the home network, which its Isolated Web App cannot
// reach itself; a streamed turn's lines come back as `ai` events.
const ai = new AiRelay({ emit: (value) => route("ai", "ai", value) });
// Carlos's voice: the helper beside this binary, the voice under the person's state, played by PipeWire.
const voice = new Voice({ home });
// The machine's memory, watched so the page can put the least recently used hidden app to sleep;
// Chromium's processes are mapped to their sites only when the switcher asks.
const processMemory = new ProcessMemory({ engine: () => app.memoryEngine, shellOrigin: () => app.origin });
const memory = new MemoryWatch({
  apps: () => processMemory.read(),
  emit: (value) => route("memory", "memory", value),
});

host = new ServiceHost(
  composeServices({
    app,
    files,
    photos,
    music,
    library,
    transcribe,
    camera,
    capture,
    transcode,
    nativePlayer,
    me,
    auth,
    messages,
    calls,
    tasks,
    workout,
    activity,
    heart,
    bluetooth,
    gatt,
    devices,
    hotspot,
    network,
    settings,
    security,
    store,
    terminals,
    ai,
    voice,
    passwords,
    memory,
    session: {},
    timeZones,
  }),
);
host.register(app);
const emitShell = host.emitter("shell", (name, value) => app.emit(name, value));
memory.start();
activity.start();

// The device's state: the backend reads it and the page mirrors it (@carlos/models/device.ts).
const absentModem: Modem = { present: false, signal: 0, tech: "", operator: "", data: false };
const device = new DeviceState({
  battery: () => Promise.resolve(readBattery()),
  modem: () => (platform.modem ? modem({}) : Promise.resolve(absentModem)),
  network: () => settings.network(),
  wifi: () => devices.wifi(),
  hotspot: () => hotspot.hotspot(),
  mobileData: () => network.mobileData(),
  airplane: () => network.airplane(),
  volume: () => devices.volume(),
  brightness: () => devices.brightness(),
  privacy: () => Promise.resolve(settings.privacy()),
  form: () => devices.form(),
  session: () => Promise.resolve({ locked: lockClient === null ? true : lockClient.locked }),
  setBrightness: async (level) => {
    const changed = await devices.setBrightness(level);
    if (changed.present) settings.saveBrightness(changed.level);
    return changed;
  },
  setVolume: async (level) => {
    const changed = await devices.setVolume(level);
    if (changed.present) settings.saveVolume(changed.level);
    return changed;
  },
  setMuted: (muted) => devices.setMuted(muted),
  setWifi: (on) => devices.setWifi(on),
  setHotspot: (on) => hotspot.setHotspot(on),
  setHotspotConfig: (name, password, autoOff) => hotspot.setHotspotConfig(name, password, autoOff),
  setMobileData: (on) => network.setMobileData(on),
  setMobileApn: (choice) => network.setMobileApn(choiceOf(choice)),
  setAirplane: (on) => network.setAirplane(on),
  setBlocking: (on) => settings.setBlocking(on),
});
void device.start();
// A charger plugged in or out shows at once, not at the next reading; a machine with no battery
// has no such event to wait for.
if (readBattery().present) {
  watchPower(() => {
    void device.refresh(["battery"]);
  });
}

/** carlOS's actions, the device's and the contract's methods (the services' on the app), one serve table. */
const servedActions = (): Record<string, (payload: unknown) => unknown> => {
  const table = carlosActions({ tasks, photos, music, messages, calls, contacts, people, accounts: carddavAccounts, store });
  const deviceActions = device.actions();
  for (const name of Object.keys(deviceActions)) {
    const action = deviceActions[name];
    if (action !== undefined) table[name] = (payload: unknown): unknown => action(payload);
  }
  const methods = app.callTable();
  for (const name of Object.keys(methods)) {
    const method = methods[name];
    if (method !== undefined) table[name] = (payload: unknown): unknown => method(payload);
  }
  return table;
};

app.on("shown", (value) => {
  if (typeof value === "string") process.stderr.write("carlos-shell: shown " + value + "\n");
});

if (prepare) {
  setTimeout(() => {
    process.stderr.write("carlos-shell: the shell was not installed within 4 minutes\n");
    process.exit(1);
  }, 240000).unref();
}

// The journal wants one GPU line, however many times the page reconnects.
let gpuReported = false;
app.onConnect = () => {
  process.stderr.write("carlos-shell: page ready\n");
  if (prepare) {
    setTimeout(() => shutdown("prepared"), 3000);
    return;
  }
  if (pendingSleepNotice.length > 0) {
    const text = pendingSleepNotice;
    pendingSleepNotice = "";
    route("settings", "sleepNotice", text);
  }
  if (!gpuReported) {
    gpuReported = true;
    app.gpuInfo().then(
      (gpu) => process.stderr.write("carlos-shell: gpu " + gpu.renderer + " (" + (gpu.hardware ? "hardware" : "software") + ")\n"),
      (error: Error) => process.stderr.write("carlos-shell: gpu unknown: " + error.message + "\n"),
    );
  }
  // Addresses to open at start, separated by spaces (a debug image's drop-in, the comparison).
  const open = process.env.CARLOS_OPEN;
  if (typeof open === "string") for (const url of open.split(" ")) if (url.length > 0) emitShell("open", url);
};

// Stopped (systemd sends SIGTERM): close Chromium first. The session's processes live in a logind
// scope that outlives the service, so a Chromium left running would answer the next start's launch
// ("Opening in existing browser session") and keep the shell's port.
let stopping = false;
const shutdown = (reason: string, code = 0): void => {
  if (stopping) return;
  stopping = true;
  process.stderr.write("carlos-shell: " + reason + ", stopping the backend\n");
  lockClient?.stop();
  nativePlayer.stop();
  bluetooth.stop();
  gatt.stop();
  app.quit();
  const child = app.child;
  const deadline = Date.now() + 5000;
  const wait = (): void => {
    const gone = child === null || child.exitCode !== null || child.signalCode !== null;
    if (gone || Date.now() > deadline) {
      if (!gone && child !== null) child.kill("SIGKILL");
      process.exit(code);
      return;
    }
    setTimeout(wait, 100);
  };
  wait();
};
// A gateway without its shell must give up the session.
if (!prepare) app.onClose = () => shutdown("Chromium closed", EXIT_RESTART);
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
// The power key's hold, sent by the session's power-key script; the page opens the power sheet.
process.on("SIGUSR1", () => emitShell("powerHold", true));
// A key the session's scripts tell of (platforms/phone/session.sh): they append a line to carlos-key, then
// SIGUSR2. A line is "volume" after a volume key stepped the sink (the page shows the level),
// "screenshot-take" with an optional slurp region (volume down with the power key, Print or
// Shift+Print), "screen-off" (the power key turns the screen off in a moment: the page fades it to
// black), or "shortcut NAME" from sway's desktop bindings (src/keys.ts). The file is moved aside before it is read, so a line
// appended meanwhile starts a new file and is never lost; signals that arrive together are read at
// once. A missing or empty file is the volume, as the oldest scripts wrote it.
const wait = (ms: number): Promise<void> => new Promise((settle) => setTimeout(settle, ms));

// The keys' screenshot goes through the capture service: the page first takes its passing banner
// and volume level off the screen, then grim writes into Pictures/Screenshots and the page hears
// where it went. A failure is logged and dropped, never thrown from the signal's handler.
const takeKeyScreenshot = async (region?: string): Promise<void> => {
  emitShell("screenshotPrepare", true);
  await wait(150);
  const shot = await capture.keyScreenshot(region);
  emitShell("screenshot", shot.path);
  photos.index().catch(() => undefined);
};

process.on("SIGUSR2", () => {
  const file = join(process.env["XDG_RUNTIME_DIR"] ?? "/tmp", "carlos-key");
  const taken = file + ".reading";
  let text = "";
  try {
    renameSync(file, taken);
    text = readFileSync(taken, "utf8");
    rmSync(taken, { force: true });
  } catch {
    text = "";
  }
  for (const event of keyLines(text)) {
    if (event.kind === "shortcut") emitShell("shortcut", event.name);
    else if (event.kind === "screenshot-take") {
      void takeKeyScreenshot(event.region).catch((error: unknown) => {
        process.stderr.write("carlos-shell: the screenshot failed: " + (error instanceof Error ? error.message : String(error)) + "\n");
      });
    }
    else if (event.kind === "screen-off") emitShell("screenFading", true);
    else void device.refresh(["volume"]).then(() => emitShell("volumeKey", device.reading("volume").value));
  }
});

// Lock if the output monitor exits. A replacement reports only subsequent changes.
watchScreen(
  (on) => {
    if (!on) auth.lock();
    emitShell("screen", on);
    if (on) activity.resume();
  },
  () => auth.lock(),
);
if (!prepare) watchNotices(() => route("auth", "approval", auth.pending()));


// One journal line says how the system around the shell looks, and the root policy its image was built with.
process.stderr.write("carlos-shell: " + platform.describe() + ", root policy " + (readRootPolicy() ?? "not set") + "\n");

// Wait for the compositor lock before showing the page.
const startPage = (): void => {
  void lockHeld.then(() => app.start());
};

// carlOS's models: their rows in JSON Lines files under the state folder, opened before the page so
// the backend's own work can write them, and served to the page over the bridge's port. A store
// that cannot open leaves the shell on the services alone.
const modelApp = defineApp({ name: "carlos-os", host: "web", stores });
// Opening the channel grants no access to the models it serves.
const readingMirrors = device.mirrors();
const modelWorker = whileLocked(defineWorker({ serve: servedActions(), mirror: readingMirrors }));
const gate = new LockGate({ unlocked: () => auth.unlocked(), declarationOf: (name) => app.declarationOf(name), worker: modelWorker });
app.port.gate = gate;
openServedStore({ app: modelApp, models, adapters: [new JsonlAdapterType(join(stateDir, "db")), new MemoryAdapterType()] }).then(
  (modelStore) => {
    serveModels({
      app: modelApp,
      models,
      port: app.port as unknown as Port,
      store: modelStore,
      worker: modelWorker,
    });
    process.stderr.write("carlos-shell: models served from " + join(stateDir, "db") + "\n");
    onChange("setting", undefined, () => void reloadMediaSettings());
    void reloadMediaSettings();
    // Each keeper brings its old file into the models once; tasks then reminds.
    const opened = (name: string, opening: Promise<void>): Promise<void> =>
      opening.catch((error: Error) => {
        process.stderr.write("carlos-shell: the " + name + " could not be brought in: " + error.message + "\n");
      });
    void opened("tasks", tasks.open()).then(() => tasks.start());
    void opened("contacts", contacts.open());
    void opened("CardDAV accounts", carddavAccounts.open());
    void opened("calls", calls.open());
    void opened("messages", messages.open()).then(() => messages.start());
    void opened("photos", photos.open());
    void opened("music", music.open());
    void opened("library", library.open());
    void opened("settings", settings.open().then(async () => {
      await settings.restoreLevels(devices);
      await device.refresh(["brightness", "volume"]);
    }));
    if (lockClient !== null) void opened("lock's wallpaper and hour format", lockClient.open());
    void opened("installed apps", store.open()).then(() =>
      store.installDefaults().catch((error: Error) => process.stderr.write("carlos-shell: the default apps could not be installed: " + error.message + "\n")),
    );
    startPage();
  },
  (error: Error) => {
    process.stderr.write("carlos-shell: the models' store did not open: " + error.message + "\n");
    startPage();
  },
);
