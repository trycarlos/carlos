/**
 * @file Every service the backend offers, composed in one place. The backend constructs the
 * modules; this only lists their services so a missing or duplicated method is found before the
 * page can connect.
 */
import type { ChromiumApp } from "./src/app.ts";
import { shellService } from "./src/app.ts";
import { Reset, resetService } from "./src/reset.ts";
import { Export, exportService, stateDirOf } from "./src/export.ts";
import { accessService } from "./src/access.ts";
import type { Files } from "./src/files.ts";
import { filesService } from "./src/files.ts";
import type { Photos } from "./src/photos.ts";
import { photosService } from "./src/photos.ts";
import type { Music } from "./src/music.ts";
import { musicService } from "./src/music.ts";
import type { Camera } from "./src/camera.ts";
import { cameraService } from "./src/camera.ts";
import type { Me } from "./src/me.ts";
import { meService } from "./src/me.ts";
import type { Auth } from "./src/auth.ts";
import { authService } from "./src/auth.ts";
import type { Messages } from "./src/messages.ts";
import { messagesService } from "./src/messages.ts";
import type { Calls } from "./src/calls.ts";
import { callsService } from "./src/calls.ts";
import type { Tasks } from "./src/tasks.ts";
import { tasksService } from "./src/tasks.ts";
import type { Devices } from "./src/devices.ts";
import { devicesService } from "./src/devices.ts";
import type { Network } from "./src/network.ts";
import { networkService } from "./src/network.ts";
import type { SessionOptions } from "./src/session.ts";
import { sessionService } from "./src/session.ts";
import type { Settings } from "./src/settings.ts";
import { settingsService } from "./src/settings.ts";
import { TimeZones, timeZoneService } from "./src/timezone.ts";
import type { Security } from "./src/security.ts";
import { securityService } from "./src/security.ts";
import type { Store } from "./src/store.ts";
import { storeService } from "./src/store.ts";
import type { Terminals } from "./src/terminal.ts";
import { terminalService } from "./src/terminal.ts";
import type { AiRelay } from "./src/ai-relay.ts";
import { aiService } from "./src/ai-relay.ts";
import type { Voice } from "./src/voice.ts";
import { voiceService } from "./src/voice.ts";
import type { Passwords } from "./src/passwords.ts";
import { passwordsService } from "./src/passwords.ts";
import type { MemoryWatch } from "./src/memory.ts";
import { memoryService } from "./src/memory.ts";
import { reportService } from "./src/report.ts";
import type { Service } from "./host/service.ts";

/** Everything the backend constructs, named so this file does no construction. */
export interface Parts {
  app: ChromiumApp;
  files: Files;
  photos: Photos;
  music: Music;
  camera: Camera;
  me: Me;
  auth: Auth;
  messages: Messages;
  calls: Calls;
  tasks: Tasks;
  devices: Devices;
  network: Network;
  settings: Settings;
  security: Security;
  store: Store;
  terminals: Terminals;
  ai: AiRelay;
  voice: Voice;
  passwords: Passwords;
  memory: MemoryWatch;
  session: SessionOptions;
}

export const composeServices = (parts: Parts): Service[] => [
  shellService(parts.app),
  accessService(parts.app),
  filesService(parts.files),
  photosService(parts.photos),
  musicService(parts.music),
  cameraService(parts.camera, parts.photos),
  meService(parts.me),
  authService(parts.auth),
  messagesService(parts.messages),
  callsService(parts.calls),
  tasksService(parts.tasks),
  devicesService(parts.devices),
  networkService(parts.network),
  sessionService(parts.session),
  settingsService(parts.settings),
  timeZoneService(new TimeZones()),
  securityService(parts.security),
  storeService(parts.store),
  terminalService(parts.terminals),
  aiService(parts.ai),
  voiceService(parts.voice),
  passwordsService(parts.passwords),
  memoryService(parts.memory),
  reportService(parts.app),
  resetService(new Reset()),
  exportService(new Export({ stateDir: stateDirOf(parts.app.userDataDir), downloads: parts.app.downloadsDir })),
];
