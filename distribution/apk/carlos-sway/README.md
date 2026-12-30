# Sway for the carlOS session

For maintainers who build the compositor or update its graphics libraries.

The [installed session](../../../platforms/phone/session.sh) runs
`/usr/libexec/carlos/sway` on phones and desktops. Development sessions
use the system copy of Sway. Alpine still supplies `swaymsg` and the
regular `sway` executable.

## Why carlOS builds Sway

On a virtual display, part of the previous frame can stay visible until the
next screen update. This occurs with llvmpipe when the display reads a buffer
before the software renderer finishes drawing it.

The [wlroots patch](llvmpipe.patch) calls `glFinish()` for llvmpipe when
a GLES render pass has no signal timeline. The wait applies to every such
pass and can add latency. The rendering threads still work in parallel.
Other renderers and passes with a signal timeline keep their usual behavior.

## Check the display

Use a disposable VM with virtio-gpu. Confirm that Sway logs llvmpipe and
that its worker threads are active. Run these checks with Alpine's Sway
and again with the carlOS executable.

1. Start `swaylock -c 008040`. Check that the whole display turns green.
2. Stop that lock client with SIGKILL. Check that the red cover fills the screen.
3. Start `swaylock -c 2040d0`. Check that blue replaces every red pixel.

Capture each frame from the VM console before any input or guest screenshot.
A guest screenshot can show a complete frame while the console still shows
old pixels.

## Update the package

The [recipe](APKBUILD) links wlroots into Sway. Alpine updates to the shared
library do not update this copy. Track security fixes for both projects.

1. Check whether upstream has fixed the problem. Repeat the display check
   without the patch before you remove it.
2. Update the source versions in the recipe and the archive names, URLs and
   SHA-512 digests in [build-packages](../../scripts/build-packages).
   Check each patch against the new sources.
3. Increase the package revision if the Sway version stays the same. Build
   for aarch64 and x86_64. Verify that the executable has no dependency on
   a shared wlroots library. Repeat the display check.
