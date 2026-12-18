# Player

Use the matching shell and backend from this branch. The APK only installs the native helper.
Build it with Alpine abuild in distribution/apk/carlos-media. The helper runs as the session
user and requires a working Wayland session. No daemon, TCP port or root access is required.

Build the app with `sh apps/player/build.sh` from the repository root, with the pinned Light
workspace linked, esbuild 0.28.2 on PATH and Python 3. Run `python3 apps/check apps/player`.
The release build stages the included bundle as the system app `player`. Install
`carlos-media` separately to use native playback.

## Trial

1. Open Settings › Videos. Leave Native playback in Player off. Choose a browser-compatible
   file in Player and check HTML5 playback.
2. Enable the switch, reopen Player and select an indexed HEVC MP4. Expect a separate native
   window. Check Pause, Play, seeking, sound and Close. Verify the original file is unchanged.
3. Check a second selection while the window is open. Only one helper should run.
4. Disable native playback and verify that browser playback returns. Recheck after restart.

Player posts to its own granted media URL before any browser request for media bytes.
The server checks the app ID, installation, origin, header, grant and media kind. The enabled
path skips conversion even if the helper is missing. It reports launch, not playback success.
Background conversion and other apps remain independent. Turn off Convert while charging
separately if needed for CPU measurements.

The picker is limited to indexed files. Decoder support depends on GStreamer plugins.
The native window owns its playback controls. No inline Chromium codec, DRM, URL playback,
hardware decoding guarantee or lock screen integration is provided. Test compositor focus,
screen locking, app lifecycle and power use before distribution.
