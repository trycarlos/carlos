/**
 * @file The messages between the shell page and the backend. Both sides import this for its
 * types only. The device's readings and actions are `@carlos/models/device.ts`'s, re-exported here.
 */
import type { MobileCarrier, Volume } from "@carlos/models/device.ts";

export type { Airplane, Battery, Brightness, MobileApn, MobileApnChoice, MobileCarrier, MobileData, Modem, Network, NetworkInterface, Privacy, Volume, Wifi } from "@carlos/models/device.ts";

/** What the page may call. */
export interface Api {
  systemInfo(): SystemInfo;
  /** The person at the machine: their full name and their picture, if there is one. */
  me(): Me;
  /** Remember the name and picture chosen during setup; the picture is a data URL or null. */
  setMe(input: MeInput): Me;
  /**
   * A piece of the image's hosts-format blocklist as text, from byte `from` up to a line's end: the
   * next piece starts at `from` plus this one's UTF-8 length, and the page asks until a piece comes
   * back empty, then parses the whole. "" from 0 means none (or blocking off).
   */
  blocklist(from: number): string;
  /** A piece of the image's filter list (EasyList/uBO-style), read like the blocklist. */
  filters(from: number): string;
  /** The page's scriptlets for controlled frames' main world, by page host. */
  setPageScripts(scripts: PageScript[]): boolean;
  /**
   * The page's main-world layers, installed in every controlled frame before its first document;
   * the page sends them at start and whenever they change.
   */
  setFrameLayers(layers: FrameLayer[]): boolean;
  /** The Chrome identities frames may present: the machine's default and both phone/desktop variants. */
  frameIdentities(): FrameIdentities;
  /** Set a controlled frame's identity (by its shell frame marker) before the shell navigates it. */
  setFrameAgent(tag: string, mode: "mobile" | "desktop"): boolean;
  /** Install a Light app's companion page script into the tagged frame while it is still on about:blank; false when anything is missing. */
  openAppPage(tag: string, app: string): boolean;
  /** Deliver a message to an app's companion page frame; false when there is none, the text is over 1 MiB, or it throws. */
  sendAppPage(app: string, text: string): boolean;
  /** The hosts of the sites the person pinned on Start, whose notifications the shell catches. */
  setNotifyHosts(hosts: string[]): boolean;
  /**
   * Set a frame origin's web permission to granted or denied in every browser context controlled
   * frames live in (and remember it for contexts that appear later). `permission` is carlOS's
   * "location", "clipboard-read" or "notifications"; anything else is refused with an error.
   */
  framePermission(origin: string, permission: "location" | "clipboard-read" | "notifications", setting: "granted" | "denied"): void;
  /** The system's time zone, the mobile network's country and its zones, and carlos-root's last answer. */
  timeZone(): TimeZoneState;
  /** Every zone the system knows (zone1970.tab) with the countries it covers, for a picker. */
  timeZones(): TimeZoneEntry[];
  /** Ask carlos-root to set the system's zone (a name under /usr/share/zoneinfo); poll timeZone() for the answer. */
  setTimeZone(zone: string): TimeZoneState;
  /**
   * A frame started (`true`) or stopped (`false`) using location. The modem's GPS runs only while
   * any frame uses it, and goes off 30 s after the last; framed positions are fed over CDP.
   */
  locationInUse(on: boolean): void;
  /**
   * One position from the modem's GPS for carlOS itself (the weather's "here"), or null when no
   * fix comes within `timeoutMs` (or at once while Location is off). The source is started and
   * stopped around the reading.
   */
  locateOnce(timeoutMs: number): { latitude: number; longitude: number } | null;
  /** Turn the system's Location switch on or off; off powers the GPS off at once and clears frames' positions. */
  setLocation(on: boolean): void;
  /** Choose the position source: the modem's GPS, or a fixed place the person set (null clears it). */
  setLocationSource(input: LocationSourceChoice): void;
  /** The Location switch, its source mode, whether this machine has a GPS source, and whether the GPS is powered now. */
  locationStatus(): LocationStatus;
  /** What Chromium reports about the GPU; `chrome://gpu` cannot open in a controlled frame. */
  gpuInfo(): GpuInfo;
  /** The places Files shows, those that exist under the home. */
  places(): Place[];
  /** A folder's entries; `path` is relative to the home ("" is the home itself), and `scope` the folder ("Videos") it must stay inside, "" for the home. */
  listDir(path: string, scope?: string): Listing;
  /** Make a folder at `path` (its parent must exist); answers the parent's new listing. */
  makeDir(path: string, scope?: string): Listing;
  /** Give the file or folder at `path` the name `name` in the same folder; answers that folder's listing. */
  rename(path: string, name: string, scope?: string): Listing;
  /** Delete the file or folder (with what it holds) at `path`; answers the parent's listing. */
  remove(path: string, scope?: string): Listing;
  /** A file's contents: its UTF-8 text (`as` "text") or its bytes as base64 (`as` "bytes"). */
  readFile(path: string, as: string, scope?: string, range?: { offset: number; length: number } | null): FileRead;
  /** Write a file atomically, making its folders inside `scope`; exactly one of `text` or `data` (base64). */
  writeFile(path: string, text: string | null, data: string | null, scope?: string, part?: { id: string; index: number; last: boolean } | null): boolean;
  /** What is at `path`: a file or a folder with its size and modification time, or null when nothing is. */
  stat(path: string, scope?: string): FileStat | null;
  /** Move each path into `folder`, naming one that is taken with the next free name; answers the folder's listing. */
  move(paths: string[], folder: string): Listing;
  /** Copy each path (a folder with what it holds) into `folder`, naming one that is taken with the next free name; answers the folder's listing. */
  copy(paths: string[], folder: string): Listing;
  /** The space of the filesystem the home is on. */
  storage(): Storage;
  /** Keep an app's save at Games/<id>/save.json, written atomically and signed; `data` is its JSON text. */
  saveGame(id: string, data: string): boolean;
  /** The app's save's value, and whether its signature still matches, or null when there is none. */
  loadGame(id: string): GameRead | null;
  /** Keep an app's progress at Games/<id>/progress.json, written atomically and signed; `data` is its JSON text. */
  saveProgress(id: string, data: string): boolean;
  /** The app's progress's value, and whether its signature still matches, or null when there is none. */
  loadProgress(id: string): GameRead | null;
  /** The Camera app's viewfinder page, served by the shell's own loopback server. */
  cameraUrl(): string;
  /** Take a photo with the camera at its full size and save it to Pictures: its path relative to
   * the home, and the viewfinder's last frame as a JPEG data URL for a thumbnail. */
  takePhoto(): Photo;
  /** Small square-ish thumbnails (the long side 256 px) as JPEG data URLs, for these names. */
  photoThumbs(names: string[]): PhotoThumb[];
  /** A photo at screen size (the long side 1600 px at most) as a JPEG data URL. */
  photoView(name: string): string;
  /** Small covers (the long side 512 px) as JPEG data URLs, for these album ids. */
  musicCovers(albumIds: string[]): MusicCover[];
  /** A loopback URL the page's <audio> can load for this track; "" when it is not there. */
  musicStream(trackId: string): string;
  /**
   * The track's bytes, for the page to play from a blob: URL: the installed app cannot load media
   * from an http: address, the loopback's included. Empty data when it is not there.
   */
  musicTrack(trackId: string): MusicTrackData;
  /** The library's items under Pictures, Videos and Music, filtered, sorted and paged. */
  libraryList(options: LibraryListOptions): LibraryList;
  /** One library item with every path and its notes, or null. */
  libraryGet(hash: string): LibraryItemDetail | null;
  /** The item a file under the home is, by its path relative to the home, or null. */
  libraryLookup(path: string): LibraryItemDetail | null;
  /** The library ranked by where the words matched: title and tags, then the name, then a transcript. */
  librarySearch(query: string, limit: number): LibraryItem[];
  /** Set an item's title, tags or notes, writing its sidecar; answers the item. */
  libraryUpdate(hash: string, fields: LibraryUpdate): LibraryItemDetail;
  /** An item's transcript JSON, or null. */
  libraryTranscript(hash: string): LibraryTranscript | null;
  /** Small thumbnails (long side 256 px) as JPEG data URLs for these hashes, images only. */
  libraryThumbs(hashes: string[]): PhotoThumb[];
  /** Keep a transcriber's words beside an item, `<hash>.transcript.json`. */
  librarySetTranscript(hash: string, transcript: LibraryTranscript): boolean;
  /** Scan the library now; answers how many items were added, removed or changed. */
  libraryScan(): LibraryChange;
  /** The item's current absolute path, or null when it is gone or leaves the home. */
  libraryResolve(hash: string): string | null;
  /** What an app may read from `/.carlos/media/`: its hashes, and "*" when it may read any item. */
  libraryGrants(app: string, hashes: string[]): boolean;
  /** Queue a library item's sound for transcription; answers the job's id. */
  transcribeItem(hash: string): { id: string };
  /** Cancel a queued transcription job, or a running one at its next step. */
  transcribeCancel(id: string): boolean;
  /** The transcription queue: whether an engine is there, which, and each job's state. */
  transcribeState(): TranscribeState;
  /** Search one stock provider's catalogue: a page of items, or why it cannot answer (no key, offline). */
  importSearch(provider: string, query: string, page: number): ImportSearchAnswer;
  /** Download one item (a search result's id, or an https URL) into the kind's Imported folder. */
  importItem(provider: string, idOrUrl: string): ImportResult;
  /** The speech model and the engine that reads it: what is there, what is downloading, what is missing. */
  speechModelState(): SpeechModelState;
  /** Download a speech model over HTTPS from Hugging Face; progress arrives as `speechModel` events. */
  speechModelDownload(which: SpeechModelKind): boolean;
  /** Stop the running speech model download; the part is kept to resume. */
  speechModelCancel(): boolean;
  /** Remove the downloaded speech model, so the engine is unavailable until it is downloaded again. */
  speechModelRemove(): boolean;
  /** Which screen tools this machine has: a screenshot tool and a recording tool. */
  captureAvailable(): CaptureAvailable;
  /** Take a screenshot as a PNG, in Pictures/Screenshots by default; answers its path relative to the home. */
  captureScreenshot(options?: CaptureFileInput): CaptureResult;
  /** Start the one screen recording, an H.264 MP4 in Videos/Screen recordings by default; answers its id. */
  captureStart(options?: CaptureStartInput): { id: string };
  /** Stop the recording cleanly (SIGINT, then wait for the file to finish). */
  captureStop(): CaptureStopResult;
  /** The recording running now, or null. */
  captureState(): CaptureState | null;
  /** Play, pause, seek or close the one native player; false when none is open. */
  nativePlayerControl(command: "play" | "pause" | "seek" | "close", ms?: number): boolean;
  /** The native player's state now, or null when none has been opened. */
  nativePlayerState(): NativePlayerState | null;
  /** The phone's cameras and the one in use. */
  cameras(): Cameras;
  /** Use another camera; the viewfinder comes back on it. */
  selectCamera(id: string): Cameras;
  /** Re-encode a video's audio to AAC in MP4, copying its video stream without re-encoding it;
    * answers the file written. Both paths are relative to the home. */
  transcodeAudio(input: string, output: string): TranscodeResult;
  /** Start the viewfinder for a scan (as a watching page does); a second start does not attach twice. */
  scanStart(): void;
  /** The next viewfinder frame after `after`, its JPEG base64, or null when none came within about
   * two seconds; asking keeps the scan watching, and a scan nobody asks of for ten seconds stops. */
  scanFrame(after: number): ScanFrame | null;
  /** Stop the scan's viewfinder. */
  scanStop(): void;
  /** Type text into what has focus, as a hardware keyboard would (the shell's own keyboard on a
   * phone): a field in the shell's page or in a tab. */
  insertText(text: string): boolean;
  /**
   * Press one key there: any KeyName, or a single printable character, with the modifiers bitmask
   * (Alt 1, Ctrl 2, Meta 4, Shift 8).
   */
  pressKey(key: string, modifiers: number): boolean;
  /**
   * Paste what was copied into what has focus there, as the Paste key of a keyboard: the engine
   * does it, so the page gets its own paste event and nobody else reads the clipboard.
   */
  paste(): boolean;
  /** Speak a sentence aloud with Carlos's voice; a new say stops what plays and replaces the queue. */
  say(text: string): void;
  /** Stop speaking and drop what was queued. */
  sayStop(): void;
  /** Whether Carlos's voice can speak now, and plain words for why not when it cannot. */
  voiceStatus(): VoiceStatus;
  /** Start the one workout; a second fails with "a workout is already running in <app>". */
  workoutStart(app: string, kind: WorkoutKind, gps: boolean, heart: string): { id: string };
  /** What the lock and the home show of the workout: a title and up to four figures, at most once a second. */
  workoutUpdate(app: string, id: string, title: string, figures: WorkoutFigure[]): boolean;
  /** Pause, resume, lap or end it, from the app, the lock or the home. */
  workoutControl(app: string, id: string, action: "pause" | "resume" | "lap" | "end", from: "app" | "lock" | "home"): boolean;
  /** The route's samples the system kept after `since` (ms), at most 5,000, for a frame that died. */
  workoutSamples(app: string, id: string, since: number): WorkoutSample[];
  /** Say a line on the lock, at most once every 30 s; false when it was too soon. */
  workoutAnnounce(app: string, id: string, text: string): boolean;
  /** The current workout, or null. */
  workoutState(): WorkoutState | null;
  /** Today's steps and active minutes, or unavailable and zero without a step counter. */
  activityToday(): ActivityToday;
  /** The kept days from `from` to `to` (YYYY-MM-DD), at most 366; a longer span is refused. */
  activityDays(from: string, to: string): ActivityDay[];
  /** Scan for Heart Rate sensors for 1 to 30 seconds; empty without Bluetooth. */
  heartScan(seconds: number): HeartDevice[];
  /** Pair and subscribe to a sensor; the first app to connect it owns it. */
  heartConnect(app: string, id: string): HeartResult;
  /** Stop listening to a sensor; its app keeps owning it. */
  heartDisconnect(id: string): boolean;
  /** Remove the app's ownership and the pairing; another app's device is refused. */
  heartForget(app: string, id: string): boolean;
  /** The sensors an app owns, with whether each is connected now. */
  heartDevices(app: string): HeartOwnedDevice[];
  // Bluetooth for apps: the backend's core for a granted low-energy device (docs/bluetooth.md,
  // "Apps: one core, two APIs"). The page passes the app id, as heart's calls do.
  /** The devices an app has been granted, with whether each is connected now. */
  bluetoothAppDevices(app: string): BluetoothAppDevice[];
  /**
   * Grant an app a device (its address), a name to show, and the services it may use (full
   * lower-case UUIDs, added to what it had); answers the app's new device list.
   */
  bluetoothAppGrant(app: string, device: string, name: string, services: string[]): BluetoothAppDevice[];
  /** Take a device back from an app; false when it had not been granted. */
  bluetoothAppForget(app: string, device: string): boolean;
  /** Connect a granted device and answer its services, with the blocklisted ones left out. */
  bluetoothAppConnect(app: string, device: string): BluetoothAppConnectResult;
  /** Drop what the app left open on a device and let go once nothing else needs it. */
  bluetoothAppDisconnect(app: string, device: string): BluetoothAppResult;
  /** Read a characteristic; the value is its bytes in base64. */
  bluetoothAppRead(app: string, device: string, service: string, characteristic: string): BluetoothAppReadResult;
  /** Write base64 bytes to a characteristic, with or without a response. */
  bluetoothAppWrite(app: string, device: string, service: string, characteristic: string, value: string, withResponse: boolean): BluetoothAppResult;
  /** Start or stop a characteristic's notifications; its values then arrive as bluetoothAppValue. */
  bluetoothAppNotify(app: string, device: string, service: string, characteristic: string, on: boolean): BluetoothAppResult;
  /**
   * Scan for low-energy devices for 1 to 30 s for an app's picker, advertising any of `services`
   * (full lower-case UUIDs; every device when empty). The list grows through bluetoothAppFound and
   * the final one is the answer; another scan, or bluetoothAppScanStop, ends this one early.
   */
  bluetoothAppScan(services: string[], seconds: number): BluetoothAppFound[];
  /** End the picker's scan early (the person picked or closed it); false when none ran. */
  bluetoothAppScanStop(): boolean;
  /** The system's Bluetooth: whether it is on, its name, a scan, and the devices BlueZ knows. */
  bluetoothState(): BluetoothState;
  /** Turn the system's Bluetooth on or off through BlueZ; answers the new state. */
  bluetoothSetPowered(on: boolean): BluetoothStateResult;
  /** Set the name other devices see (the adapter's Alias); answers the new state. */
  bluetoothSetName(name: string): BluetoothStateResult;
  /** Start or stop a scan (it stops by itself after 30 s); answers the new state. */
  bluetoothScan(on: boolean): BluetoothStateResult;
  /** Pair with a device by address, then trust it; answers plainly. */
  bluetoothPair(id: string): BluetoothResult;
  /** Connect to a device by address. */
  bluetoothConnect(id: string): BluetoothResult;
  /** Disconnect a device by address. */
  bluetoothDisconnect(id: string): BluetoothResult;
  /** Remove a device's pairing by address. */
  bluetoothForget(id: string): BluetoothResult;
  /** Answer the pairing question `askId`: accept or decline, with a PIN or passkey when one is asked. */
  bluetoothAnswer(askId: string, accept: boolean, pin?: string): void;
  /** Whether a modem with messaging is available (mmcli and a modem). */
  messagesAvailable(): boolean;
  /** The current call, the recent calls (newest first) and the call audio. */
  calls(): CallsState;
  /** Place a call; an invalid number answers a call that never started. */
  dial(number: string): CallInfo;
  /** Answer the ringing call. */
  answer(): void;
  /** Hang up the current call; a ringing one is declined. */
  hangup(): void;
  /** Send DTMF tones, one digit at a time; only 0-9, * and #. */
  sendTones(digits: string): void;
  /** Set the call's audio; the loudspeaker stays the only route. */
  setCallAudio(speaker: boolean, muted: boolean): CallAudio;
  // Tasks. Each change answers the whole store and the backend emits "tasks" with it.
  // Store. The catalogue is cached for an hour; every change answers the installed list and the
  // backend emits "installed" with it.
  /** The apps the catalogue offers, from the hour's cache or the network; refresh fetches again. */
  storeCatalogue(refresh: boolean): Catalogue;
  /** The installed app's phone layout, for the page to inject into its frame. */
  appAdapter(id: string): AdapterCode;
  /** Where an installed Light app is served, for the page to open in its frame; "" when it is not one */
  appOrigin(id: string): string;
  /** Every lockscreen package this machine has: the system's first, then the person's, each once. */
  lockLooks(): App[];
  /** Every home package this machine has: the system's first, then the person's, each once. */
  homeLooks(): App[];
  /** Every keyboard package this machine has: the system's first, then the person's, each once. */
  keyboardLooks(): App[];
  /** A layout keyboard's layout and word lists, read from its bundle; null when it has none. */
  keyboardLayout(id: string): KeyboardLayoutFile | null;
  /** What "Add a site" learns from a page: kind "pwa" when it has a web manifest, "site" otherwise. */
  inspectSite(url: string): App;
  /** Install or reinstall a Light app from an http(s) folder holding app.json and files.json; unsigned, marked "developer". */
  installDeveloper(address: string): Installed[];
  /** Turn the screen off or on (the power key, idle); false without a sway session. */
  setScreen(on: boolean): boolean;
  /** End the graphical session: back to the login screen; false without a sway session. */
  leaveSession(): boolean;
  /** Restart the machine through logind; false when it refused. */
  restart(): boolean;
  /** Power the machine off through logind; false when it refused. */
  powerOff(): boolean;
  /** Whether the lock asks for a PIN: the user has a password and unix_chkpwd is installed. */
  pinRequired(): boolean;
  /** Check a PIN against the user's password, with the backend's rate limit. */
  unlock(pin: string): Unlock;
  /** What the root helper last reported about the account's PIN (the lock's); idle until it has. */
  pinState(): PinState;
  /**
   * Set the account's PIN, the lock's, checking `current` first; `next` "" removes it and the lock
   * is a swipe. Answers "working" at once, and the page polls pinState() until done or error.
   */
  setAccountPin(current: string, next: string): PinState;

  // Quick settings. The device's readings and their changes are @carlos/models/device.ts's.
  /** A short vibration for a touch on the shell's own buttons (feedbackd's carlos-tap, which the phone's theme defines); false when none went. */
  haptic(): boolean;
  /** A named haptic effect ("tap", "drop" or "win"): carlos-tap played once, twice or three times; false when none went. */
  vibrate(effect: "tap" | "drop" | "win"): boolean;
  /** The Wi-Fi networks in reach; names are private and never logged. */
  wifiNetworks(): WifiNetworks;
  /** Join a network; a password goes to nmcli's stdin, never its command line. */
  joinWifi(ssid: string, password: string): WifiJoin;
  /** The access points the provider database lists for the SIM's home carrier. */
  mobileApns(): MobileApns;
  /** The hotspot's password, for Share and Change only; private: never logged. The rest of the hotspot is the device's hotspot reading. */
  hotspotPassword(): string;

  // Passwords: carlOS's own store, on the phone only (docs/passwords.md). The page gets a password
  // only by asking for one login's, to fill it into its site or show it in Settings.
  /** The saved logins for `origin` (as location.origin: scheme, host, port), or every one when `origin` is "", sorted by origin then username; never their passwords. */
  logins(origin: string): SavedLogin[];
  /** One login's password, null when the id is unknown; marks the login used now. */
  loginPassword(id: string): string | null;
  /** Save a login; one with the same origin and username gets the new password and keeps its id. */
  saveLogin(origin: string, username: string, password: string): SavedLogin;
  /** What to ask about a login a site's form just sent (LoginOffer). */
  offerLogin(origin: string, username: string, password: string): LoginOffer;
  /** Remove a saved login; false when the id is unknown. */
  removeLogin(id: string): boolean;
  /** The origins whose logins carlOS never offers to save. */
  neverSaveLogins(): string[];
  /** Add an origin to neverSaveLogins (`never` true) or take it back; answers the new list. */
  setNeverSaveLogin(origin: string, never: boolean): string[];

  // Settings. Every page answers its whole state; a change answers the page's new state.
  /** The outputs the compositor drives, with their modes (from sway's IPC). */
  display(): Display;
  /** Scale an output (1, 1.25, 1.5, 1.75, 2); answers the new state. */
  setScale(output: string, scale: number): Display;
  /** Set an output's mode to one of its modes; answers the new state. */
  setMode(output: string, width: number, height: number): Display;
  /** Screen off after (a choice or the machine's own) and Lock, as kept across restarts. */
  screenSettings(): ScreenSettings;
  /** Screen off after this many seconds untouched (0, 30, 60, 120, 300 or 600); answers the new state. */
  setScreenOffSeconds(seconds: number): ScreenSettings;
  /** Sleep after the screen has been off this many seconds (0, 30, 60, 300 or 900; 0 is never); answers the new state. */
  setSleepAfterSeconds(seconds: number): ScreenSettings;
  /** Follow the machine's own timeout (a phone's minute, a desktop's never while plugged in and ten minutes on battery). */
  setScreenOffAuto(automatic: boolean): ScreenSettings;
  /** Lock when the screen turns off ("screen-off") or only with the power key ("power-key"); answers the new state. */
  setLockOn(lockOn: string): ScreenSettings;
  /** The machine's mode ("auto", "phone" or "desktop"), which a page pins for the interface; answers the new state. */
  setDeviceMode(mode: string): ScreenSettings;
  /** The system's version and its updates (systemd-sysupdate, A/B). */
  updates(): Updates;
  /** The release notes of `version` from the package repository's notes/ folder; "" when missing. */
  updateNotes(version: string): Promise<string>;
  /** Ask the update server whether a newer version exists; answers at once with state
   * "checking" and the page polls updates() until it settles. */
  checkUpdates(): Updates;
  /** Download and install the newer version into the other slot; same polling as a check. */
  installUpdate(): Updates;
  /** Put back the carlos package kept before the last install; same polling as a check. */
  rollbackUpdate(): Updates;
  /** Make updates come from "stable" or "testing"; answers the state with that channel. */
  setUpdateChannel(channel: string): Updates;
  /** The machine's memory and its pressure now, as the page needs it to decide what to put to sleep. */
  memory(): MemoryEvent;
  /** What each open app's site holds in memory now, and the shell's page and everything else; bytes. */
  memoryApps(): ProcessMemoryReading;
  /** What the About page shows. */
  about(): About;
  /** Write a bug report (versions, the journal, the crash record) into Downloads; answers its file name. */
  saveReport(): string;
  /** Whether this session came up in safe mode after crashing, and how many crashes are recorded. */
  safeMode(): SafeMode;
  /** Put the person's settings back to their defaults, keeping the name and whether setup is done. */
  resetSettings(): boolean;
  /** Write the erase marker (`files` adds Pictures, Music, Downloads and Documents) and end the session. */
  eraseEverything(files: boolean): boolean;
  /** Save the person's data as carlos-export-<date>.tar in Downloads, encrypted with the passphrase when one is given; answers its file name. */
  exportData(passphrase: string): string;
  /** The carlOS exports in Downloads, by file name. */
  exportFiles(): string[];
  /** Restore an export by file name, replacing the stores, and restart; false when logind refused. */
  importData(name: string, passphrase: string): boolean;
  // Terminal: a login shell in the development environment (nixos/devvm.nix); its output and
  // its end arrive as "terminal" events.
  terminalStatus(): TerminalStatus;
  terminalOpen(cols: number, rows: number): string;
  terminalWrite(id: string, data: string): void;
  terminalResize(id: string, cols: number, rows: number): void;
  terminalClose(id: string): void;
  // The AI relay: the page's bytes to the paired AI host on the home network or at the internet
  // origin the shell learned through the sealed channel, which an Isolated Web App cannot reach
  // itself. Private http: addresses and registered pairing origins, paths under /v2/; a streamed
  // turn's lines and its end arrive as "ai" events.
  /** A POST whose answer is its status and text. */
  aiRequest(url: string, path: string, body: string): AiAnswer;
  /** A POST whose answer is streamed as "ai" events; answers the stream's id. */
  aiOpen(url: string, path: string, body: string): string;
  /** Stop a streamed turn; its events end and no end is sent. */
  aiCancel(id: string): void;

  // The person's paired computer runs commands on this phone (docs/phone-control.md). The page
  // decides whether it may; the output and the end arrive as "control" events.
  /** Run a shell command as the session's user; `stdin` is base64, at most 512 KB decoded. */
  controlRun(id: string, command: string, stdin: string, timeoutMs: number): void;
  /** Stop one command and everything it started; "" stops every one. */
  controlStop(id: string): void;
  /** Keep the phone from suspending for this many milliseconds, an hour at most; 0 lets it go. */
  controlHold(ms: number): void;
  /** Replace the learned internet endpoints (http or https origins) the relay may reach. */
  aiEndpoints(urls: string[]): void;
  // WebMCP: the tools the apps' and sites' controlled frames register with their pages, gathered
  // by the backend over Chromium's DevTools Protocol (docs/webmcp.md).
  /** The tools the apps' and sites' frames registered with WebMCP, as they stand now. */
  webmcpTools(): WebMcpTool[];
  /** Run one of them; answers when it responds, fails or times out (then cancels it). */
  webmcpCall(frame: string, name: string, input: string, timeoutMs: number): WebMcpResult;
  /** Read the shell's marker on that frame's document now, and answer it (null when absent or invalid). */
  webmcpTag(frame: string): string | null;
  /** Print the controlled frame whose document carries `tag` to a PDF in Documents; answers its path. */
  printPage(tag: string, title: string): string;
  // Security: the data partition's encryption, changed through the root runner (nixos/data.nix);
  // a change answers "working" at once, and security() follows it.
  security(): SecurityState;
  /** A PIN to type at boot, 4 to 32 digits, or "" for the TPM alone; `current` is the PIN in use. */
  setPin(pin: string, current: string): SecurityState;
  createRecoveryKey(current: string): SecurityState;
  /** The recovery key just made, once; "" when there is none. */
  takeRecoveryKey(): string;
  /** Erase the data partition and restart. */
  powerwash(): boolean;
}

export interface DisplayMode {
  width: number;
  height: number;
  /** Hz, e.g. 60. */
  refresh: number;
}

export interface Output {
  name: string;
  /** Make and model as the output reports them, e.g. "Red Hat, Inc. QEMU Monitor". */
  description: string;
  current: DisplayMode;
  modes: DisplayMode[];
  scale: number;
}

export interface Display {
  outputs: Output[];
}

export interface ScreenSettings {
  /** Seconds untouched before the screen turns off by itself; 0 is never. */
  screenOffSeconds: number;
  /** Seconds every screen stays off before the device sleeps; 0 is never. */
  sleepAfterSeconds: number;
  /** Why this device cannot sleep, "" when it can or has not said yet. */
  sleepBlocked: string;
  /** Whether `screenOffSeconds` is the machine's own: a phone's minute, a desktop's by power source. */
  screenOffAuto: boolean;
  /** "screen-off" locks whenever the screen goes off; "power-key" only with the power key. */
  lockOn: "screen-off" | "power-key";
  /** What the interface is for: the device's own form ("auto"), a phone or a desktop. */
  mode: "auto" | "phone" | "desktop";
}

export interface Updates {
  /** The running version (IMAGE_VERSION in /etc/os-release, else a packaged carlOS's VERSION_ID). */
  current: string;
  /** A newer version the server offers, "" when none is known. */
  available: string;
  /** "idle" | "checking" | "installing" | "installed" (restart to use it) | "error" */
  state: "idle" | "checking" | "installing" | "installed" | "error";
  /** What went wrong, for "error"; otherwise "". */
  message: string;
  /** When the last check finished, ms since the epoch; 0 when never. */
  checked: number;
  /** The update server's address, from the image. */
  server: string;
  /** Which channel carlOS's repository line names. */
  channel: "stable" | "testing";
  /** What an install would change, the root helper's list. */
  changes: { name: string; from: string; to: string }[];
  /** The carlos version a rollback would put back, "" when there is none. */
  previous: string;
}

export interface About {
  name: string;
  version: string;
  /** The system is read-only and its store verified as it loads (dm-verity). */
  sealed: boolean;
  hostname: string;
  kernel: string;
  uptime: number;
  memory: { total: number; available: number };
  storage: Storage;
}

/**
 * Paths between the page and the backend are relative to the user's home, "/"-separated, with
 * no leading "/", no "." or ".." segment and no NUL. The backend refuses anything else, and any
 * path whose real location (symlinks resolved) is outside the home, with an error the page shows.
 */
export interface Place {
  id: "home" | "downloads" | "documents" | "music" | "pictures" | "videos";
  /** What the page shows: "Home", "Downloads", ... */
  name: string;
  /** Relative to the home: "" for the home, "Downloads", ... */
  path: string;
}

export interface Entry {
  name: string;
  kind: "folder" | "file";
  /** Bytes; 0 for a folder. */
  size: number;
  /** Last modification, milliseconds since the epoch. */
  modified: number;
  /** What the file is, from its extension: "Folder", "PNG image", "PDF document", "File", ... */
  type: string;
}

export interface Listing {
  /** The folder listed, relative to the home. */
  path: string;
  /** Folders first, then files, each by name (case-insensitive). Hidden entries (".name") left out. */
  entries: Entry[];
}

/** A file's contents: its UTF-8 text, or its bytes as base64. */
export interface FileRead {
  text?: string;
  data?: string;
  /** For a ranged read of bytes: the whole file's size, so the reader knows how many ranges remain. */
  size?: number;
}

/** What is at a path: a file or a folder, its size (0 for a folder) and when it changed. */
export interface FileStat {
  kind: "file" | "folder";
  size: number;
  mtime: number;
}

/** One SMS as carlOS keeps it (its own copy; the modem's copy is never deleted). */
export interface Message {
  /** Stable key: the ModemManager SMS path and the message's time. */
  id: string;
  number: string;
  text: string;
  /** Milliseconds since the epoch. */
  at: number;
  /** Sent by this device rather than received. */
  mine: boolean;
  /** "received", "sent", "sending", "failed", ... as ModemManager says. */
  state: string;
  read: boolean;
  /** Which provider the message came through ("sms", an app's id). */
  provider?: string;
}

/** A conversation's summary for the list. */
export interface Conversation {
  number: string;
  /** The last message's first line. */
  last: string;
  at: number;
  unread: number;
  /** Which provider the conversation belongs to. */
  provider?: string;
  /** The other side in the system's handle grammar. */
  handle?: string;
  /** The person People links the handle to. */
  person?: string;
  /** What the person typed and did not send yet. */
  draft?: string;
}

/** What sending an SMS answered: whether it went, and why not when it did not. */
export interface SendResult {
  ok: boolean;
  error: string;
}

export interface ContactNumber {
  number: string;
  /** "mobile", "home", "work" or "other". */
  kind: string;
}

export interface Contact {
  id: string;
  name: string;
  numbers: ContactNumber[];
  favorite: boolean;
}

export interface CallInfo {
  /** ModemManager's call object path. */
  id: string;
  /** The provider that holds the call: "modem" first. */
  provider: string;
  /** The person People matched, or "" when unknown. */
  person: string;
  number: string;
  /** From the contacts, or "" when unknown. */
  name: string;
  direction: "in" | "out";
  state: "ringing" | "dialing" | "active" | "held" | "ended";
  /** Milliseconds since the epoch. */
  startedAt: number;
  /** Milliseconds since the epoch; 0 until answered. */
  answeredAt: number;
}

export interface CallLogEntry {
  id: string;
  /** The provider that made the call; old rows without it read as "modem". */
  provider: string;
  /** The handle: `tel:+…`, `sip:…` or an app's. */
  handle: string;
  /** The person People matched, or "" when unknown. */
  person: string;
  number: string;
  name: string;
  direction: "in" | "out";
  missed: boolean;
  at: number;
  seconds: number;
}

export interface CallAudio {
  available: boolean;
  speaker: boolean;
  muted: boolean;
}

export interface CallsState {
  current: CallInfo | null;
  log: CallLogEntry[];
  audio: CallAudio;
}

/** Anything the person is working on: a project groups tasks and gives them a colour. */
export interface Project {
  id: string;
  /** At most 60 characters. */
  name: string;
  /** "#rrggbb", from the fixed eight-colour palette unless one was given. */
  color: string;
  /** What the lock screen may show of it: task titles, counts, or nothing. */
  lock: "titles" | "counts" | "hidden";
  /** Milliseconds since the epoch. */
  created: number;
}

export interface Task {
  id: string;
  /** At most 200 characters. */
  title: string;
  /** The project's id, or null for the inbox. */
  project: string | null;
  /** Local date, "YYYY-MM-DD", or null. */
  due: string | null;
  /** Local time, "HH:MM", or null. */
  time: string | null;
  /** Planned for today even without a due date. */
  today: boolean;
  done: boolean;
  /** Milliseconds since the epoch, or null while open. */
  doneAt: number | null;
  /** Milliseconds since the epoch. */
  created: number;
}

/** Something that comes back daily or on some weekdays. */
export interface Duty {
  id: string;
  /** At most 200 characters. */
  title: string;
  /** Weekdays it is due: 0 is Sunday, 6 Saturday; all seven is every day. */
  days: number[];
  /** Local time, "HH:MM", or null. */
  time: string | null;
  /** The local date it was last done, "YYYY-MM-DD", or null. */
  doneOn: string | null;
  /** Consecutive due days done; a missed due day resets it to 0. */
  streak: number;
  /** Milliseconds since the epoch. */
  created: number;
}

/** One row of Today: a duty due today, or a task due today or overdue. */
export interface TodayItem {
  kind: "task" | "duty";
  id: string;
  title: string;
  /** "HH:MM" or null. */
  time: string | null;
  done: boolean;
  /** A task's project id, or null. */
  project: string | null;
}

/** The whole Tasks store and Today, as the page draws it. */
export interface TasksState {
  projects: Project[];
  tasks: Task[];
  duties: Duty[];
  /** Untimed items in creation order, then timed ones by time; `done`/`total` count these. */
  today: TodayItem[];
  done: number;
  total: number;
}

/** A task to add; the page leaves any field out it does not know. */
export interface TaskInput {
  title: string;
  project?: string | null;
  due?: string | null;
  time?: string | null;
  today?: boolean;
}

export interface TaskPatch {
  title?: string;
  project?: string | null;
  due?: string | null;
  time?: string | null;
  today?: boolean;
}

export interface ProjectInput {
  name: string;
  color?: string;
  lock?: "titles" | "counts" | "hidden";
}

export interface ProjectPatch {
  name?: string;
  color?: string;
  lock?: "titles" | "counts" | "hidden";
}

export interface DutyInput {
  title: string;
  /** Defaults to all seven days. */
  days?: number[];
  time?: string | null;
}

export interface DutyPatch {
  title?: string;
  days?: number[];
  time?: string | null;
}

/** A duty or task whose time has come; the page shows it as a banner. */
export interface ReminderEvent {
  kind: "task" | "duty";
  id: string;
  title: string;
  /** "HH:MM" the item is due. */
  time: string;
}

/** What a game's preview plays: replays in its bundle, each a relative path inside it. */
export interface GamePreview {
  replays: string[];
}

/** A game's own block in its record: who plays, with what, without the network, and its replays. */
export interface Game {
  players: "1" | "2" | "2-4" | "online" | "daily";
  controls: ("touch" | "keyboard" | "controller")[];
  offline: boolean;
  fair?: "winnable" | "no-guess";
  preview?: GamePreview;
}

/** One action an app's page registers as a WebMCP tool, declared in its record. */
export interface AppAction {
  /** 1 to 128 characters of A-Z a-z 0-9 _ - . */
  name: string;
  /** One line; at most 200 characters. */
  description: string;
}

/** A Light app's companion page: a site kept in a hidden frame for it, with a script of its bundle; absent for none. */
export interface AppPage {
  /** An https URL, at most 300 characters. */
  entry: string;
  /** A path inside the bundle, e.g. "page.js"; relative, no "..", no leading "/", no backslash, ending in ".js", at most 200 characters. */
  script: string;
  /** 1 to 20 lowercase host names the page may reach, each "example.com" or "*.example.com"; the entry's host must match one. */
  hosts: string[];
  /** A path in the app with `{tag}` in it, e.g. "/chat/{tag}", at most 200 characters; absent for none. */
  opens?: string;
}

/** Every app carlOS knows, whatever its kind: the shell's own, a site, a PWA, a Light app. */
export interface App {
  /** [a-z0-9-]{1,40} */
  id: string;
  kind: "shell" | "site" | "pwa" | "light" | "lockscreen" | "home" | "keyboard";
  /** 1 to 60 characters. */
  name: string;
  /** One line; at most 300 characters. */
  description: string;
  icon: AppIcon;
  /** "#rrggbb" or "": the tile's colour, and the bars'. */
  color: string;
  categories: string[];
  /** A game's block, when its record names one; absent for everything else. */
  game?: Game;
  /** The actions its page registers as WebMCP tools, when its record declares them; absent otherwise. */
  actions?: AppAction[];
  /** A Light app's companion page: a site kept in a hidden frame for it, with a script of its bundle; absent for none. */
  page?: AppPage;
  /** The screens it suits. */
  layouts: ("phone" | "desktop")[];
  /** site, pwa: its https URL. light: its bundle's index, an https URL or a path relative to the catalogue's base. shell: "". */
  entry: string;
  /** A desktop's window for it, or null for the default. */
  window: AppWindow | null;
  /** A site's phone layout, injected into its frame; null when it needs none. */
  adapter: AppAdapter | null;
  /** What it asks carlOS for: "notifications", "location", "files:pictures", "contacts:read", ... */
  uses: string[];
  /** Hardware without which it is not offered: "camera", "modem", "touch", "keyboard"; absent for none. */
  needs?: ("camera" | "modem" | "touch" | "keyboard")[];
  /** Its version, "" when it has none (a site). */
  version: string;
  /** The lowest app API level it needs, for a `light`, `lockscreen`, `home` or `keyboard` bundle; absent means 1. Sites, PWAs and shell apps have none. */
  api?: number;
  /** carlOS's own, from the signed catalogue or the shell's system packages; a developer's, made or site record is forced false. Only a system app may use a privileged capability. */
  system?: boolean;
  /** The folder the homes gather it in (`studio`), named by the shell's table of folders; absent for none. */
  folder?: string;
  /** A catalogue bundle's files.json, as SHA-256 hex; absent or "" for anything else. */
  filesHash?: string;
  /** A lock screen's look; null for every other kind. */
  lock: LockLook | null;
  /** A home's look; null for every other kind. */
  home: HomeLook | null;
  /** A keyboard's: the version of the keyboard's contract it speaks and its preview; absent or null for every other kind. */
  keyboard?: KeyboardLook | null;
  source: "shell" | "catalogue" | "site" | "made" | "developer";
  /** Where it was last checked to work, newest first. */
  tested: AppTest[];
}

/** A lock screen's look: the system theme it suggests ("" for none; it draws in whichever is chosen) and two files in its bundle: its mark (drawn by the shell over the PIN keypad) and a preview picture for Settings. */
export interface LockLook {
  theme: string;
  mark: string;
  preview: string;
}

/** A home's look: the system theme it suggests ("" for none; it draws in whichever is chosen), the choices it offers in Settings › Look (its layout, how it marks an app, ...), and a preview picture in its bundle for Settings. */
/** A keyboard package's record (ARCHITECTURE.md, "The keyboard"): how it is drawn, the version of the keyboard's contract it speaks, and Settings' picture of it. */
export interface KeyboardLook {
  /** The contract's version, 1 and up; carlOS refuses a keyboard that needs one it does not serve. */
  api: number;
  /** "layout": its layout, a file in its bundle, drawn by carlOS's keyboard in the shell's page; "frame": its own page in the keyboard component's frame. */
  mode: "layout" | "frame";
  /** A layout keyboard's file in its bundle ("layout.json"); "" for a frame keyboard. */
  layout: string;
  preview: string;
}

/** A layout keyboard's file and the word lists it names, as the backend read them from its bundle. */
export interface KeyboardLayoutFile {
  /** The layout as written (the page checks it: lib/keyboard-layout.js). */
  layout: unknown;
  /** The texts of its word lists, one word a line, most frequent first. */
  words: string[];
}

export interface HomeLook {
  theme: string;
  options: HomeOption[];
  preview: string;
}

/** One of a home's own settings: an id, its name in Settings, its choices and the one it starts with. */
export interface HomeOption {
  /** [a-z0-9-]{1,40} */
  id: string;
  /** 1 to 40 characters. */
  name: string;
  /** 2 to 8 choices. */
  choices: HomeChoice[];
  default: string;
}

export interface HomeChoice {
  /** [a-z0-9-]{1,40} */
  id: string;
  /** 1 to 40 characters. */
  name: string;
}

export interface AppIcon {
  /** An icon of the shell's own set, e.g. "music"; "" when none. */
  name: string;
  /** An https URL; "" when none. */
  url: string;
  /** A file beside the app's record (relative, e.g. "icon.png"); "" when none. */
  file: string;
  /** A letter or two drawn on the colour when there is no picture; "" when none. */
  text: string;
  /** Draw the letter dark (the colour is light). */
  ink: boolean;
}

export interface AppWindow {
  width: number;
  height: number;
  bare: boolean;
  /** The smallest width it may resize to; the shell's minimum when absent. */
  minWidth?: number;
  /** The smallest height it may resize to; the shell's minimum when absent. */
  minHeight?: number;
  /** Whether it resizes; true when absent. */
  resizable?: boolean;
}

export interface AppAdapter {
  /** Paths relative to the app's folder in the catalogue; "" when none. */
  css: string;
  js: string;
  runAt: "document-idle" | "document-start";
}

export interface AppTest {
  date: string;
  device: string;
  os: string;
}

/**
 * What the person chose at install: what they allowed and refused of `uses`, a tile on Start, and
 * notifications. `refused` left out keeps the app's list on an update and starts empty on an
 * install. The `notifications` switch is the truth for that permission: `granted` holds
 * "notifications" exactly when it is on (and the app's `uses` lists it).
 */
export interface InstallChoice {
  /** The permissions of `uses` the person allowed. */
  granted: string[];
  /** The permissions of `uses` the person refused; left out keeps the existing list on an update. */
  refused?: string[];
  /** The library hashes the person shared with the app; left out keeps the existing list on an update. */
  media?: string[];
  start: boolean;
  notifications: boolean;
}

/**
 * An installed app and what it may do. `granted` holds the permissions of its record's `uses` the
 * person allowed (at install or with *Allow* at a prompt); `refused` holds the ones they refused at
 * a prompt or in Settings. A permission in neither is asked the first time the app needs it; the
 * two lists never share an id and never hold one outside `uses`. `granted` holds "notifications"
 * exactly when `notifications` is true (and the app's `uses` lists it).
 */
export interface Installed extends App {
  granted: string[];
  refused: string[];
  /** The library hashes the person shared with the app, oldest first, at most 2,000. */
  media?: string[];
  start: boolean;
  notifications: boolean;
  /** Milliseconds since the epoch. */
  addedAt: number;
  updatedAt: number;
}

/** An installed app's phone layout as the page injects it: the code itself, not paths. */
export interface AdapterCode {
  css: string;
  js: string;
  runAt: "document-idle" | "document-start";
}

/** One main-world page script (a filtered scriptlet) that runs on `domains` (or all pages when "*"). */
export interface PageScript {
  domains: string[];
  code: string;
}

/** One main-world layer the page gives the backend's frames, in delivery order. */
export interface FrameLayer {
  name: string;
  code: string;
}

/** A user agent and its client hints, without the ControlledFrame brand. */
export interface FrameIdentity {
  userAgent: string;
  metadata: Record<string, unknown>;
}

/** The identities a controlled frame can present; `default` is the machine's own form. */
export interface FrameIdentities {
  default: "mobile" | "desktop";
  desktop: FrameIdentity;
  mobile: FrameIdentity;
}

export interface Catalogue {
  /** The address relative paths in the records (icon.file, adapter, a light app's entry) are resolved against: "<base><id>/<path>". */
  base: string;
  apps: App[];
  /** carlOS's own apps, as their newest published versions: updates for the ones that ship with the system, never apps to install. */
  system: App[];
  /** The apps a fresh machine starts with, in the order to install them. */
  defaults: CatalogueDefault[];
  fetchedAt: number;
  offline: boolean;
}

/** One of the apps a fresh machine starts with, and whether it gets a tile on Start. */
export interface CatalogueDefault {
  /** An app's id in the catalogue. */
  id: string;
  /** Put a tile on Start; false keeps it in All apps only. */
  start: boolean;
}

/** One network in reach. Its name is the person's private data: show it, never log it. */
export interface WifiNetwork {
  ssid: string;
  /** Percent, 0 to 100. */
  signal: number;
  /** The network asks for a password. */
  secure: boolean;
  /** This device is connected to it. */
  active: boolean;
  /** The system already has a saved connection for it. */
  known: boolean;
}

export interface WifiNetworks {
  /** nmcli and a Wi-Fi device are present. */
  present: boolean;
  /** The Wi-Fi radio is on. */
  on: boolean;
  /** The connected network first, then the strongest; hidden networks are left out. */
  networks: WifiNetwork[];
}

/** A join's answer: whether it went, and a plain reason when it did not. */
export interface WifiJoin {
  ok: boolean;
  error: string;
}

/** An access point the provider database lists. Its username and password are the carrier's published ones. */
export interface MobileApnEntry {
  /** The provider's name as the database has it (several may share one MCC+MNC). */
  provider: string;
  apn: string;
  username: string;
  password: string;
}

export interface MobileApns {
  carrier: MobileCarrier;
  entries: MobileApnEntry[];
}

/** A login carlOS keeps for a site, without its password. `created` and `used` are epoch milliseconds; `used` is 0 until first filled. */
export interface SavedLogin {
  id: string;
  origin: string;
  username: string;
  created: number;
  used: number;
}

/**
 * What to ask about a login a site's form sent: "none" when it is already saved with this password,
 * when its origin is in neverSaveLogins, or when a login saved with an empty username has this same
 * password (the store then gives that login this username itself, which is how a generated password
 * saved before the person typed their name gets it); "save" for a new one; "update" when this
 * username is saved for the origin with another password (`id` is that login).
 */
export type LoginOffer = { ask: "none" } | { ask: "save" } | { ask: "update"; id: string };

export interface Storage {
  /** Bytes. */
  total: number;
  free: number;
}

/** A game's save or progress as the backend read it: its value and whether its signature matched. */
export interface GameRead {
  /** The JSON value the game wrote; a hand-written file's value when its shape is not carlOS's. */
  data: unknown;
  /** False when the MAC does not match, the file is not carlOS's shape, or it was written before signing. */
  intact: boolean;
}

/** The screen tools installed on this machine. */
export interface CaptureAvailable {
  screenshot: boolean;
  recording: boolean;
}

/** What a screenshot may name: its file under the home. */
export interface CaptureFileInput {
  output?: string;
}

/** What a recording may name: the sound it takes and its file under the home. */
export interface CaptureStartInput extends CaptureFileInput {
  audio?: "none" | "mic" | "system";
}

/** The file a screenshot wrote, relative to the home. */
export interface CaptureResult {
  path: string;
}

/** A stopped recording: its file and how long it ran. */
export interface CaptureStopResult {
  path: string;
  seconds: number;
}

/** A screen recording as the system knows it, or its end. */
export interface CaptureState {
  id: string;
  /** Relative to the home. */
  path: string;
  audio: "none" | "mic" | "system";
  /** Milliseconds since the epoch. */
  startedAt: number;
  seconds: number;
  state: "recording" | "stopped" | "failed";
  /** Why it failed, when it did. */
  reason?: string;
}

/** Where the native player is: opening, playing, paused, buffering, ended, failed or closed. */
export type NativePlayerStatus = "opening" | "playing" | "paused" | "buffering" | "ended" | "error" | "closed";

/** The native player's state, as the page receives it in `nativePlayer` events. */
export interface NativePlayerState {
  state: NativePlayerStatus;
  /** Milliseconds into the media. */
  position: number;
  /** The media's length in milliseconds; 0 until known. */
  duration: number;
  /** The file name the page opened it with. */
  title: string;
  /** Why it failed, or "" otherwise. */
  message: string;
}

/** The phone's cameras, by libcamera's id for each, and the one in use (empty: none). */
export interface Cameras {
  current: string;
  cameras: { id: string; label: string }[];
}

/** The file an audio transcode wrote, relative to the home. */
export interface TranscodeResult {
  path: string;
}

/** An audio transcode as it runs: the files, how much is encoded, and how it ended. */
export interface TranscodeProgress {
  /** The input file, relative to the home. */
  input: string;
  /** The output file, relative to the home. */
  output: string;
  /** How much of the sound has been encoded, 0 to 100. */
  pct: number;
  state: "running" | "done" | "failed";
  /** Why it failed, in plain words, when it did. */
  reason?: string;
}

/** A frame a scan reads: its place in the viewfinder's run and its JPEG, base64. */
export interface ScanFrame {
  seq: number;
  jpeg: string;
}

/** A photo the camera took. */
export interface Photo {
  /** Relative to the home: `Pictures/IMG_YYYYMMDD_HHMMSS.jpg`. */
  path: string;
  /** The viewfinder's last frame, a JPEG data URL; empty when there was none. */
  preview: string;
}

export interface PhotoEntry {
  /** The file's name in Pictures (no folders). */
  name: string;
  /** When it was taken, ms since 1970: from an IMG_YYYYMMDD_HHMMSS name, else the file's mtime. */
  takenAt: number;
  width: number;
  height: number;
  /** The camera that took it ("Ultrawide · 8 MP"), or "" when unknown. */
  camera: string;
  bytes: number;
}

export interface PhotoThumb {
  name: string;
  data: string;
}

/** One track in the Music app: an opaque id, its tags, and its length. */
export interface MusicTrack {
  /** Opaque to the page: never a file path. */
  id: string;
  title: string;
  artist: string;
  /** Its number on the album, 0 when the tags do not say. */
  track: number;
  /** Seconds. */
  duration: number;
}

/** An album made from the tracks' tags. */
export interface MusicAlbum {
  id: string;
  name: string;
  artist: string;
  /** 0 when the tags do not say. */
  year: number;
  /** In track order: the track number, then the title. */
  tracks: MusicTrack[];
}

/** An album's cover, small enough for the page. */
export interface MusicTrackData {
  /** Its media type, e.g. "audio/ogg". */
  type: string;
  /** The file, base64. */
  data: string;
}

export interface MusicCover {
  albumId: string;
  /** A JPEG data URL, at most about 512 px on its long side. */
  data: string;
}

/** A music scan's progress: how many items are done out of the total; done === total when it finished. */
export interface MusicReading {
  done: number;
  total: number;
}

/** What a library asset is. */
export type LibraryKind = "image" | "video" | "audio";

/** One image, video or sound the person keeps, identified by its content. */
export interface LibraryItem {
  /** SHA-256 hex cut to 24 characters, the name the old library uses. */
  hash: string;
  kind: LibraryKind;
  mime: string;
  size: number;
  /** The first existing absolute path, or "" when the file is gone. */
  path: string;
  /** The file's name. */
  name: string;
  /** The sidecar's title, else the name without its extension. */
  title: string;
  tags: string[];
  width?: number;
  height?: number;
  /** Milliseconds, when a probe knew it. */
  duration?: number;
  /** When the library first saw it, ms since 1970. */
  added: number;
  hasTranscript: boolean;
}

/** One item with every place it lives and its notes. */
export interface LibraryItemDetail extends LibraryItem {
  /** Every path, relative to the home. */
  paths: string[];
  notes: string;
  /** Whether every known path is gone (kept in the index for 30 days). */
  missing: boolean;
}

/** How a list of the library is filtered, sorted and paged. */
export interface LibraryListOptions {
  kind?: LibraryKind;
  /** Words matched the way `librarySearch` matches them. */
  query?: string;
  tag?: string;
  sort?: "recent" | "name";
  offset?: number;
  /** At most 200. */
  limit?: number;
}

export interface LibraryList {
  items: LibraryItem[];
  /** How many items the filters matched, before the page. */
  total: number;
}

/** A sidecar's editable fields. */
export interface LibraryUpdate {
  title?: string;
  tags?: string[];
  notes?: string;
}

/** The transcript sidecar's shape: what a transcriber wrote. */
export type LibraryTranscript = Record<string, unknown>;

/** One queued or running transcription job. */
export interface TranscribeJob {
  id: string;
  /** The library item's 24-character hash. */
  hash: string;
  state: "queued" | "running" | "done" | "failed";
  /** How much of the sound has been transcribed, 0 to 100. */
  pct: number;
  /** Why it failed, in plain words. */
  reason?: string;
}

/** The transcription queue: whether an engine is there and what each job is doing. */
export interface TranscribeState {
  available: boolean;
  /** What is missing when no engine is available. */
  reason?: string;
  /** `parakeet` or `whisper`, when one is. */
  engine?: string;
  /** The model file's name, when one is. */
  model?: string;
  jobs: TranscribeJob[];
}

/** The two speech engines carlOS can run: Parakeet through `parakeet-cli`, or Whisper through `whisper-cli`. */
export type SpeechModelKind = "parakeet" | "whisper";

/** A speech model file on disk: whether it is there, how much of it is, and how big it is. */
export interface SpeechModelFileState {
  present: boolean;
  bytes: number;
  size: number;
}

/** The speech model and the engine that reads it. */
export interface SpeechModelState {
  /** The engine described here, or null when neither CLI is installed. */
  engine: SpeechModelKind | null;
  /** Whether that engine's CLI is on this machine. */
  binary: boolean;
  model: SpeechModelFileState;
  /** The download running now, or null. */
  downloading: { pct: number } | null;
  /** What is missing, in plain words; "" when the engine can run. */
  reason: string;
}

/** A speech model download's progress, or how it ended. */
export interface SpeechModelProgress {
  pct: number;
  bytes: number;
  size: number;
  state: "downloading" | "done" | "cancelled" | "failed" | "removed";
  /** Why it failed, when it did. */
  error?: string;
}

/** What a scan added, dropped or changed. */
export interface LibraryChange {
  added: number;
  removed: number;
  changed: number;
}

/** The lock's answer to a PIN: whether it was right, and how long every try is refused for. */
export interface Unlock {
  ok: boolean;
  /** Seconds left of the 30 s wait after five wrong tries; 0 when there is none. */
  wait: number;
}

/** The account's PIN (the lock's password): the last change's state, and no digits. */
export interface PinState {
  state: "idle" | "working" | "done" | "error";
  message: string;
  /** Milliseconds since the epoch when the helper answered; 0 when it has not. */
  at: number;
}

/** Where the device's position comes from: the modem's GPS or a fixed place the person set. */
export type LocationSource = "gps" | "place";

/** A fixed place the person picked: its name and coordinates. */
export interface LocationPlace {
  name: string;
  latitude: number;
  longitude: number;
}

/** The source mode and the place it uses when it is "place". */
export interface LocationSourceChoice {
  source: LocationSource;
  place: LocationPlace | null;
}

/** The system's Location switch, its source mode, its GPS source and whether the GPS is powered now. */
export interface LocationStatus {
  enabled: boolean;
  /** Whether this machine has a GPS source (the modem is listed by mmcli). */
  source: boolean;
  /** Whether the GPS is powered now. */
  on: boolean;
  /** Where position comes from: "gps" or "place". */
  mode: LocationSource;
}

export interface SystemInfo {
  hostname: string;
  uptime: number;
  kernel: string;
}

/** The crash-loop guard's answer: safe mode after three starts within two minutes. */
export interface SafeMode {
  on: boolean;
  /** Lines in the session's crash record (at most fifty). */
  crashes: number;
}

/** Who is using the machine: their full name and their picture as a data URL, or null. */
export interface Me {
  name: string;
  picture: string | null;
}

/** What the setup asks the backend to remember about the person. */
export interface MeInput {
  name: string;
  /** A data URL, or null for no picture. */
  picture: string | null;
}

export interface GpuInfo {
  renderer: string;
  vendor: string;
  /** Whether compositing runs on the GPU rather than a software fallback. */
  hardware: boolean;
  /** Chromium's feature status map, e.g. `{ "gpu_compositing": "enabled" }`. */
  features: Record<string, string>;
}

export interface DownloadEvent {
  id: string;
  url: string;
  file: string;
  state: "started" | "progress" | "done" | "failed";
  received: number;
  total: number;
}

/** Whether a development environment is reachable for the Terminal, and how. */
/** The data partition's encryption, as its LUKS header says. */
export interface SecurityState {
  encrypted: boolean;
  /** What opens it at boot: this machine's TPM, the TPM and a PIN, or nothing known. */
  unlock: "tpm" | "tpm+pin" | "none";
  recoveryKey: boolean;
  /** How the last change went: the runner is "working" until it reports. */
  state: "idle" | "working" | "error";
  message: string;
}

export interface TerminalStatus {
  available: boolean;
  /** "vm": cloud-hypervisor's vsock; "direct": the agent's own socket (a container); "none". */
  mode: "vm" | "direct" | "none";
}

/** Whether Carlos's voice can speak now, and why not when it cannot. */
export interface VoiceStatus {
  ready: boolean;
  /** Plain words when not ready ("no helper", "no voice file", "the helper failed"); "" when ready. */
  reason: string;
}

/** What the AI relay answered to a plain request: its status and text. */
export interface AiAnswer {
  status: number;
  body: string;
}

/** Whom a WebMCP tool belongs to: a Light app at `<id>.apps.localhost`, or a site at its origin. */
export interface WebMcpOwner {
  kind: "app" | "site";
  id: string;
  origin: string;
}

/** A tool a controlled frame's page registered with WebMCP. */
export interface WebMcpTool {
  /** Opaque: which frame registered it (the backend's own reference, e.g. session and frame id). */
  frame: string;
  /** The shell's marker on the frame's document, when it has one and it is valid; null otherwise. */
  tag: string | null;
  owner: WebMcpOwner;
  name: string;
  title: string;
  description: string;
  inputSchema: unknown;
  /** null when none. */
  outputSchema: unknown;
  annotations: { readOnly: boolean; consequential: boolean; untrustedContent: boolean };
}

/** What a tool call answered; `gone` means the frame or tool no longer exists. */
export interface WebMcpResult {
  status: "completed" | "error" | "timeout" | "gone";
  /** The tool's output as a JSON string when completed. */
  output: string;
  /** Plain words when not completed. */
  error: string;
}

/** The machine's memory and the kernel's pressure on it, as the page sees them. */
export interface MemoryEvent {
  /** "ok", "low" when memory is short, or "critical" when the kernel's killer is near. */
  level: "ok" | "low" | "critical";
  /** MiB the kernel says are available. */
  availableMiB: number;
  /** MiB the machine has. */
  totalMiB: number;
  /** /proc/pressure/memory's some avg10, percent; 0 without the file. */
  some10: number;
  /** /proc/pressure/memory's full avg10, percent; 0 without the file. */
  full10: number;
}

/** One site's Chromium processes, and what they hold. */
export interface AppMemory {
  /** The site's origin, e.g. "http://notes.apps.localhost:8471". */
  site: string;
  /** The processes that serve the site. */
  pids: number[];
  /** Their proportional set size, in bytes. */
  pss: number;
}

/** How much memory open apps hold now: each app's site, the shell's own page, and everything else. */
export interface ProcessMemoryReading {
  /** Milliseconds since the epoch. */
  at: number;
  /** Each app site with processes, summed by site. */
  apps: AppMemory[];
  /** The shell's own page (the isolated web app's origin), in bytes. */
  shell: number;
  /** The Browser's tabs and anything else, in bytes. */
  other: number;
}

/** A terminal session's output, or its end, pushed to the page. */
export interface TerminalEvent {
  id: string;
  kind: "data" | "exit";
  /** Output for "data"; "" for "exit". */
  data: string;
  /** The shell's exit status for "exit" (-1 when the connection ended without one); 0 for "data". */
  status: number;
}

/** What a command run for the paired computer wrote, or its end. */
export interface ControlEvent {
  id: string;
  kind: "out" | "err" | "exit";
  /** The bytes written, base64; "" for "exit". */
  data: string;
  /** The exit code for "exit" (-1 when it was stopped or never started); 0 otherwise. */
  code: number;
  /** Why it was ended for it, or "" when it ended by itself. */
  reason: "" | "timeout" | "stopped" | "too-much" | "failed";
}

/** One line of an AI relay's streamed turn, or its end. */
export interface AiEvent {
  id: string;
  /** One complete line of the answer (NDJSON), for a line event. */
  line?: string;
  /** The stream is over; `status` is the host's HTTP status and `error` is why it failed, if it did. */
  end?: boolean;
  status?: number;
  error?: string;
}

/** What the backend pushes to the page. */
/** One notification a pinned site's page asked to show, caught in its own frame. */
export interface SiteNotificationEvent {
  /** The frame's own origin, taken from its URL; e.g. "https://web.whatsapp.com". */
  origin: string;
  /** The sender, at most 120 characters. */
  title: string;
  /** The message, at most 300 characters. */
  body: string;
  /** The notification's tag, at most 100 characters. */
  tag: string;
  /** Milliseconds since the epoch. */
  at: number;
  /** The app whose companion page the frame is, or empty for a site's own frame. */
  app: string;
}

/** A workout's kind. */
export type WorkoutKind = "run" | "walk" | "ride" | "strength" | "other";

/** One figure the app computes for the lock and the home: a label and its value. */
export interface WorkoutFigure {
  label: string;
  value: string;
}

/** One position a workout's route kept, with the heart rate when a reading was waiting. */
export interface WorkoutSample {
  at: number;
  lat: number;
  lon: number;
  alt: number;
  accuracy: number;
  speed: number;
  heading: number;
  bpm?: number;
}

/** The current workout as the system shows it. */
export interface WorkoutState {
  id: string;
  app: string;
  kind: WorkoutKind;
  state: "recording" | "paused";
  startedAt: number;
  title: string;
  figures: WorkoutFigure[];
  gps: { on: boolean; fix: boolean; accuracy: number };
}

/** What the person did to a workout on the lock or the home, for the app to hear. */
export interface WorkoutControlEvent {
  id: string;
  action: "pause" | "resume" | "lap" | "end";
  from: "app" | "lock" | "home";
}

/** A line a workout asks the lock to show for a moment. */
export interface WorkoutAnnounceEvent {
  id: string;
  text: string;
}

/** Today's steps as the step counter saw them. */
export interface ActivityToday {
  available: boolean;
  steps: number;
  activeMinutes: number;
  byHour: number[];
}

/** One day's steps, active minutes and hourly counts. */
export interface ActivityDay {
  date: string;
  steps: number;
  activeMinutes: number;
  byHour: number[];
}

/** A Heart Rate sensor a scan found: its address, name, signal, battery and pairing. */
export interface HeartDevice {
  id: string;
  name: string;
  rssi: number;
  /** -1 when BlueZ does not know it. */
  battery: number;
  paired: boolean;
}

/** A sensor an app owns, and whether it is connected now. */
export interface HeartOwnedDevice extends HeartDevice {
  connected: boolean;
}

/** Whether connecting a sensor worked, and plain words for why not. */
export interface HeartResult {
  ok: boolean;
  reason: string;
}

/** One heart-rate notification, as the sensor sent it. */
export interface HeartRateEvent {
  device: string;
  app: string;
  at: number;
  bpm: number;
  /** RR intervals in seconds. */
  rr: number[];
  /** true or false when the sensor supports it, null when it does not. */
  contact: boolean | null;
}

/** A device an app may use through the Bluetooth core. */
export interface BluetoothAppDevice {
  /** The address, as BlueZ keys it. */
  id: string;
  name: string;
  connected: boolean;
  /** The services the app may use on it, full lower-case UUIDs; connect lists only these. */
  services: string[];
}

/** One GATT characteristic an app may reach, with BlueZ's flags lowercased. */
export interface BluetoothAppCharacteristic {
  /** Full 128-bit lower-case UUID. */
  uuid: string;
  properties: string[];
}

/** One GATT service an app may reach. */
export interface BluetoothAppService {
  /** Full 128-bit lower-case UUID. */
  uuid: string;
  characteristics: BluetoothAppCharacteristic[];
}

/** Whether an app's Bluetooth call worked, and plain words for why not. */
export interface BluetoothAppResult {
  ok: boolean;
  reason: string;
}

/** The services a connect answered; blocklisted services are left out. */
export interface BluetoothAppConnectResult extends BluetoothAppResult {
  services: BluetoothAppService[];
}

/** A characteristic read's value, base64. */
export interface BluetoothAppReadResult extends BluetoothAppResult {
  value: string;
}

/** A low-energy device an app's picker scan found. */
export interface BluetoothAppFound {
  /** The address, as BlueZ keys it. */
  id: string;
  /** Alias, else Name, else "" when the device gives none. */
  name: string;
  rssi: number;
  /** The service UUIDs it advertises or BlueZ resolved, full and lower-case. */
  uuids: string[];
  paired: boolean;
}

/** One notification's value, for the app that subscribed to it and no other. */
export interface BluetoothAppValueEvent {
  app: string;
  device: string;
  service: string;
  characteristic: string;
  /** The bytes, base64. */
  value: string;
}

/** A granted device that dropped by itself, for each app using it. */
export interface BluetoothAppDisconnectedEvent {
  app: string;
  device: string;
}

/** The system's Bluetooth as the shell page sees it (docs/bluetooth.md, "The model"). */
export interface BluetoothState {
  /** A controller exists and BlueZ answers. */
  available: boolean;
  /** Whether this machine has Bluetooth at all (an rfkill entry, hci devices or BlueZ installed). */
  present: boolean;
  powered: boolean;
  /** What other devices see ("carlOS", the hostname by default). */
  name: string;
  /** Only while Add a device is open. */
  scanning: boolean;
  devices: BluetoothDevice[];
  /** Why Bluetooth is not available, in plain words; empty while it is. */
  reason: string;
}

/** One device BlueZ knows. */
export interface BluetoothDevice {
  /** The address, as BlueZ keys it. */
  id: string;
  /** Alias, else Name, else the address. */
  name: string;
  kind: "headset" | "speaker" | "keyboard" | "mouse" | "watch" | "heart" | "phone" | "computer" | "other";
  paired: boolean;
  connected: boolean;
  /** -1 when BlueZ does not know it. */
  battery: number;
  /** Only while scanning. */
  rssi: number | null;
}

/** A pairing question for the page (docs/bluetooth.md, "Pairing needs an agent"). */
export interface BluetoothAsk {
  askId: string;
  /** The device's address. */
  device: string;
  /** Its name when the prompt names it, "" otherwise. */
  name: string;
  kind: "confirm" | "pin" | "passkey";
  /** The digits to compare, for kind "confirm". */
  passkey?: number;
}

/**
 * Whether a Bluetooth action worked, and plain words for why not.
 */
export interface BluetoothResult {
  ok: boolean;
  reason: string;
}

/** A change to the system's Bluetooth and the page's new state; ok is false with plain words when it failed. */
export interface BluetoothStateResult extends BluetoothResult {
  state: BluetoothState;
}

export interface Events {
  /** The backend sends none: the tests send one to check that events reach the page. */
  tick: number;
  open: string;
  download: DownloadEvent;
  siteNotification: SiteNotificationEvent;
  /** A controlled frame's WebMCP tools changed: the frame, its tag, its owner and its tool count now (0 when cleared). */
  webmcp: { frame: string; tag: string | null; owner: WebMcpOwner; count: number };
  /** The screen went off (false) or on (true): the power key or idle. */
  screen: boolean;
  /** Automatic sleep was turned off because the last sleep did not wake the device. */
  sleepNotice: string;
  /** The power key was held: the session's power-key script sends it. */
  powerHold: boolean;
  /** A volume key changed the volume: the session's volume-key script asks for it, the page shows the level. */
  volumeKey: Volume;
  /** Volume down and the power key took a screenshot: its file, in Pictures. */
  screenshot: string;
  /** A screenshot is about to be taken: the page takes its passing banner and level off the screen. */
  screenshotPrepare: boolean;
  /** A screen recording started, its elapsed seconds each second, stopped, or failed with a reason. */
  capture: CaptureState;
  /** The native player opened, changed state, ended, failed or closed. */
  nativePlayer: NativePlayerState;
  /** A desktop shortcut sway caught before any app (platforms/phone/session.sh, src/keys.ts): its name, as `switch-next`. */
  shortcut: string;
  /** The power key is turning the screen off in a moment: the page fades it to black first. */
  screenFading: boolean;
  /** A video's audio being re-encoded to AAC, and how it ended. */
  transcode: TranscodeProgress;
  terminal: TerminalEvent;
  /** A line of an AI relay's streamed turn, or its end. */
  ai: AiEvent;
  /** A command run for the paired computer: its output and its end. */
  control: ControlEvent;
  /** The machine's memory, sent when its level changes and once at start. */
  memory: MemoryEvent;
  /** The installed apps after an install, an update or an uninstall. */
  installed: Installed[];
  /** A message from an app's companion page script, only from the app's frame on its entry's origin. */
  appPage: { app: string; text: string };
  /** A duty or timed task whose time has come, once a day or again after a snooze. */
  reminder: ReminderEvent;
  /** The current call whenever it changes, null when there is none. */
  call: CallInfo | null;
  /** One route sample as it is recorded, with the heart rate when one was waiting. */
  workoutSample: WorkoutSample;
  /** A pause, resume, lap or end the person did on the lock or the home. */
  workoutControl: WorkoutControlEvent;
  /** The workout's state after a start, an update, a pause, a resume, a lap or an end (null). */
  workout: WorkoutState | null;
  /** A line the workout asks the lock to show for a moment. */
  workoutAnnounce: WorkoutAnnounceEvent;
  /** Today's steps changed. */
  activity: ActivityToday;
  /** A scan changed the library: how many items it added, dropped or changed. */
  libraryChanged: LibraryChange;
  /** A music scan's progress: how many items are done out of the total; done === total when it finished. */
  musicReading: MusicReading;
  /** A transcription job's progress: queued, running, done or failed. */
  transcribe: TranscribeJob;
  /** A speech model download's progress, or its end. */
  speechModel: SpeechModelProgress;
  /** The Heart Rate sensors a scan has seen so far, and its final list. */
  heartDevices: HeartDevice[];
  /** One heart-rate notification from a sensor an app connected. */
  heartRate: HeartRateEvent;
  /** One notification value from a device an app subscribed to. */
  bluetoothAppValue: BluetoothAppValueEvent;
  /** A device an app was using dropped by itself. */
  bluetoothAppDisconnected: BluetoothAppDisconnectedEvent;
  /** The devices an app's picker scan has found so far. */
  bluetoothAppFound: BluetoothAppFound[];
  /** The system's Bluetooth whenever BlueZ changes it. */
  bluetoothState: BluetoothState;
  /** A pairing question the agent asks, for the page's sheet. */
  bluetoothAsk: BluetoothAsk;
  /** A message that arrived or was sent, kept by the messages broker. */
  message: Message;
  /** A conversation whose last message, names or unread count changed. */
  conversation: Conversation;
  /** The call log after an entry is added, newest first. */
  callLog: CallLogEntry[];
  /** The page relays a call request from the broker to the app whose provider it is. */
  callProvider: { app: string; action: "dial" | "answer" | "hangup" | "hold" | "dtmf"; id: string; handle?: string; digits?: string };
  /** The page relays a send from the broker to the app whose provider it is. */
  messageProvider: { app: string; action: "send"; id: string; handle: string; text: string };
  /**
   * The home's topics, for Metro's Start: an offer an app makes (null for none), the week's
   * running, whether there is a Workshop. Only the demo sends them today; a tile without one is a
   * door to its app.
   */
  suggested: HomeSuggestion | null;
  runs: HomeRuns | null;
  workshop: boolean;
}

/** An offer an app makes on the home: what, from which app, and why now. */
export interface HomeSuggestion {
  offer: string;
  from?: string;
  why?: string;
}

/** The week's running, as the home shows it. */
export interface HomeRuns {
  distance: number;
  unit?: string;
  period?: string;
}

/** What the page sends to the backend. */
export interface PageEvents {
  shown: string;
}

/** The system's time zone as carlOS knows it (docs/translation.md, "Region and time zone"). */
export interface TimeZoneState {
  /** The zone the system runs in now (/etc/localtime's name, e.g. "America/Sao_Paulo"); "" when unknown. */
  zone: string;
  /** The mobile network's country, ISO 3166 alpha-2 from its MCC (e.g. "BR"); "" without a network. */
  networkCountry: string;
  /** The network's UTC offset in minutes now, when the network gives it; null otherwise. */
  networkOffset: number | null;
  /** The zones of networkCountry, as zone1970.tab lists them. */
  countryZones: string[];
  /** carlos-root's answer to the last setTimeZone. */
  state: "idle" | "setting" | "error";
  message: string;
}

/** One zone of the system's database and the countries it covers. */
export interface TimeZoneEntry {
  zone: string;
  /** ISO 3166 alpha-2 codes. */
  countries: string[];
}

// The media importers (system/backend/src/importers.ts): a stock search and what an import wrote.
/** The kind of file an item is, as the library and the picker see it. */
export type ImportKind = "image" | "video" | "audio" | "gif";

/** The providers. Pexels's photos and videos share a key but search different endpoints. */
export type ImportProvider =
  | "pexels-photos"
  | "pexels-videos"
  | "giphy"
  | "tenor"
  | "jamendo"
  | "freesound"
  | "youtube"
  | "url";

/** One result of a stock search, with the file's URL and the page it came from. */
export interface ImportSearchItem {
  /** The provider's own item id, prefixed by the provider, so importItem can find it again. */
  id: string;
  provider: ImportProvider;
  kind: ImportKind;
  title: string;
  author: string;
  licence: string;
  /** The file itself. For YouTube this is the watch page; yt-dlp fetches the file. */
  url: string;
  /** A thumbnail or a still. */
  preview: string;
  /** The page a person would credit. */
  page: string;
  width?: number;
  height?: number;
  /** Milliseconds, as the library keeps it. */
  duration?: number;
}

export interface ImportSearchResult {
  items: ImportSearchItem[];
  /** The next page number, when the provider says there is one. */
  next?: number;
}

/** A provider that cannot answer: no key, no network, or no yt-dlp. */
export interface ImportUnavailable {
  unavailable: string;
}

export type ImportSearchAnswer = ImportSearchResult | ImportUnavailable;

/** The facts kept beside an imported file, for the library's lineage. */
export interface ImportFacts {
  title: string;
  provider: ImportProvider;
  source: string;
  author: string;
  licence: string;
  page: string;
}

export interface ImportResult {
  /** The file's path relative to the home, with forward slashes. */
  path: string;
  mime: string;
  kind: ImportKind;
  size: number;
  provider: ImportProvider;
  facts: ImportFacts;
}
