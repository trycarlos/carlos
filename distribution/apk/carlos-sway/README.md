# carlOS Sway

*For maintainers who build or update the compositor for the installed session.*

The package installs `/usr/libexec/carlos/sway`. Alpine supplies the regular
`sway` executable and `swaymsg`. Other desktops keep their own session policy.

## How the lock works

[Sway starts the launcher](session.c) once per session. The launcher gives
each lock client a private Wayland connection. Only that connection can use
the session lock interface. The [patch](session.patch) keeps the output covers
in place when a client exits while locked and its replacement connects.
It also keeps a click on the lock surface from moving keyboard focus to the workspace.

[Identity](../../../system/services/identity/docs/architecture.md#lock-replacement)
decides when the session can unlock. The compositor never reads a PIN or password.

## When you update Sway

1. Match the Sway source and wlroots version to the target Alpine release.
2. Update [the package recipe](APKBUILD) and the archive name, source tag and SHA-512
   digest in [build-packages](../../scripts/build-packages). The patch uses line
   numbers from that exact archive. Regenerate it against the new source.
3. Check the global filter, compositor startup and abandoned lock handling in
   the patched source. Build both architectures.
4. Install the compositor, launcher, lock client and backend together. Reload
   the Sway configuration and confirm that only one launcher runs.
5. Stop the lock client while locked. Verify screen cover and input isolation
   through replacement, including a newly attached display. Verify that an
   ordinary Wayland client cannot use the lock interface. Unlock and confirm
   the original window receives input again.
