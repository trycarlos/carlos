/**
 * @file Every service the backend offers, composed in one place. The backend constructs the
 * modules; this only lists their services so a missing or duplicated method is found before the
 * page can connect.
 */
import { join } from "node:path";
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
import { Library, libraryService } from "./src/library.ts";
import { Transcribe, transcribeService } from "./src/transcribe.ts";
import { Importers, importersService } from "./src/importers.ts";
import type { Camera } from "./src/camera.ts";
import { cameraService } from "./src/camera.ts";
import { Capture, captureService } from "./src/capture.ts";
import { Transcode, transcodeService } from "./src/transcode.ts";
import { NativePlayer, nativePlayerService } from "./src/native-player.ts";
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
import { Workout, workoutService } from "./src/workout.ts";
import { Activity, activityService } from "./src/activity.ts";
import { Heart, heartService } from "./src/heart.ts";
import { Bluetooth, bluetoothService } from "./src/bluetooth.ts";
import { BluetoothGatt, bluetoothGattService } from "./src/bluetooth-gatt.ts";
import type { Devices } from "./src/devices.ts";
import { devicesService } from "./src/devices.ts";
import type { Network } from "./src/network.ts";
import { networkService } from "./src/network.ts";
import { Hotspot } from "./src/hotspot.ts";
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
import { webmcpService } from "./src/webmcp.ts";
import { reportService } from "./src/report.ts";
import type { Service } from "./host/service.ts";

/** Everything the backend constructs, named so this file does no construction. */
export interface Parts {
  app: ChromiumApp;
  files: Files;
  photos: Photos;
  music: Music;
  library?: Library;
  transcribe?: Transcribe;
  importers?: Importers;
  camera: Camera;
  capture?: Capture;
  transcode?: Transcode;
  nativePlayer?: NativePlayer;
  me: Me;
  auth: Auth;
  messages: Messages;
  calls: Calls;
  tasks: Tasks;
  workout?: Workout;
  activity?: Activity;
  heart?: Heart;
  bluetooth?: Bluetooth;
  gatt?: BluetoothGatt;
  devices: Devices;
  network: Network;
  hotspot?: Hotspot;
  settings: Settings;
  security: Security;
  store: Store;
  terminals: Terminals;
  ai: AiRelay;
  voice: Voice;
  passwords: Passwords;
  memory: MemoryWatch;
  session: SessionOptions;
  timeZones?: TimeZones;
}

export const composeServices = (parts: Parts): Service[] => {
  const stateDir = stateDirOf(parts.app.userDataDir);
  const workout = parts.workout ?? new Workout({ dir: stateDir, location: parts.app.location, emit: (event, value) => parts.app.emit(event, value) });
  const activity = parts.activity ?? new Activity({ dir: stateDir, emit: (event, value) => parts.app.emit(event, value) });
  const library = parts.library ?? new Library({ home: parts.files.home, dir: stateDir, emit: (event, value) => parts.app.emit(event, value) });
  const transcribe = parts.transcribe ?? new Transcribe({ home: parts.files.home, dir: stateDir, library, emit: (event, value) => parts.app.emit(event, value) });
  const importers = parts.importers ?? new Importers({ home: parts.files.home, passwords: parts.passwords, library });
  const capture = parts.capture ?? new Capture({ home: parts.files.home, library, emit: (event, value) => parts.app.emit(event, value) });
  const transcode = parts.transcode ?? new Transcode({ home: parts.files.home, library, emit: (event, value) => parts.app.emit(event, value) });
  const nativePlayer = parts.nativePlayer ?? new NativePlayer({ emit: (event, value) => parts.app.emit(event, value) });
  const gatt = parts.gatt ?? new BluetoothGatt({ dir: stateDir, emit: (event, value) => parts.app.emit(event, value) });
  const heart = parts.heart ?? new Heart({ dir: stateDir, workout, gatt, emit: (event, value) => parts.app.emit(event, value) });
  const bluetooth = parts.bluetooth ?? new Bluetooth({ emit: (event, value) => parts.app.emit(event, value) });
  const hotspot = parts.hotspot ?? new Hotspot({ network: parts.network, configFile: join(stateDir, "hotspot.json"), run: parts.network.run });
  return [
    shellService(parts.app),
    accessService(parts.app),
    filesService(parts.files),
    photosService(parts.photos),
    musicService(parts.music),
    libraryService(library),
    transcribeService(transcribe),
    importersService(importers),
    cameraService(parts.camera, parts.photos),
    captureService(capture),
    transcodeService(transcode),
    nativePlayerService(nativePlayer),
    meService(parts.me),
    authService(parts.auth),
    messagesService(parts.messages),
    callsService(parts.calls),
    tasksService(parts.tasks),
    workoutService(workout),
    activityService(activity),
    heartService(heart),
    bluetoothService(bluetooth),
    bluetoothGattService(gatt),
    devicesService(parts.devices),
    networkService(parts.network, hotspot),
    sessionService(parts.session),
    settingsService(parts.settings),
    timeZoneService(parts.timeZones ?? new TimeZones()),
    securityService(parts.security),
    storeService(parts.store),
    terminalService(parts.terminals),
    aiService(parts.ai),
    webmcpService(parts.app.webmcp),
    voiceService(parts.voice),
    passwordsService(parts.passwords),
    memoryService(parts.memory),
    reportService(parts.app),
    resetService(new Reset()),
    exportService(new Export({ stateDir, downloads: parts.app.downloadsDir })),
  ];
};
