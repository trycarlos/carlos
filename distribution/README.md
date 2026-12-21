# Packaging

carlOS ships to Alpine Linux and to postmarketOS (phones, Alpine with phone support) as apk
packages from its own signed repository, by Alpine release (`alpine/v3.24/carlos`; postmarketOS v26.06 is
Alpine 3.24, and `v26.06/carlos` holds the same files for phones set up before),
[packages.trycarlos.dev](https://packages.trycarlos.dev) (the GitHub Pages repository
`trycarlos/packages`).

| Package | What it installs |
|---|---|
| `carlos` | For aarch64 (phones, Apple Silicon) and x86_64 (PCs and their virtual machines), on OpenRC (carlOS has no systemd path): the build under `/usr/lib/carlos` (the backend, `chromium-launch`, the page and Light's client), `/usr/bin/carlos-session` and the login screen's entry `/usr/share/wayland-sessions/carlos.desktop`. It brings elogind and polkit (the session's seat and power key, and NetworkManager's and logind's settings, go through them) and enables D-Bus, elogind and greetd, and makes udev the device manager in place of Alpine's mdev (as `setup-devd udev` does; elogind needs udev's seat tags), from the next boot. Its sound is PipeWire with WirePlumber, and alsa-utils' udev rule, which plays each sound card's UCM boot sequence as the card appears (a phone's amplifier starts muted without it); calls ring and vibrate through feedbackd with the freedesktop sound theme, and the user joins feedbackd's group, which owns the vibration motor (`80-carlos-feedbackd.rules`). State stays in each user's `~/.local/share/carlos`. |
| `carlos-identity` | The [identity service](../system/services/identity/), which `carlos` depends on: `/usr/libexec/carlos/identity`, run as `carlos-identity` by its OpenRC service before greetd, holds the owner's secret in `/var/lib/carlos-identity` and the session's lock state; `gateway-launch`, set-group-ID `carlos-gateway`, which Sway starts once and which supervises the lock client and starts the backend; `identity-adopt`, which the service runs before every start to take the secret over from the account's password, and which hands it back before Go back installs a carlos without identity; and `identity-notices`, which the backend runs to hear of approvals. Its subpackage `carlos-identity-root` installs `/usr/bin/as-root`, which runs one command as root once the owner approves it on the screen; desktop images and development phone images install it. |
| `carlos-autologin` | Starts the device in carlOS, with no login screen: greetd logs the user in at boot, and carlOS's lock screen keeps the device. When the session ends, carlOS's greeter (`/usr/lib/carlos/greeter`) clears greetd's record of that boot's login and exits, and greetd, under `supervise-daemon`, starts again and logs the user back in. Its OpenRC service runs `/usr/lib/carlos/autologin` before greetd, which writes `/etc/greetd/carlos.toml`, greetd's `cfgfile`. |
| `carlos-phone-screen` | A phone's screen in a virtual machine: QEMU's display at 540x1200, so carlOS shows its phone layout (`distribution/scripts/phone-vm-image ARCH --phone` builds a VM with it). |
| `carlos-sample-music` | Music to try carlOS's Music on a fresh phone: three albums, eight tracks as Opus (about 28 MB) in `/usr/share/carlos/music`, which Music reads beside `~/Music`: Ketsa's Jazz Hop (CC BY 4.0), Juanitos' Exotica (CC BY 2.0 France) and the Eroica's Scherzo and Finale by the Musopen Symphony (public domain), with their covers and `CREDITS`. Downloaded from their archives and encoded at build time. Phone images bring it (`carlos-phone` recommends it); `apk del carlos-sample-music` removes it. |
| `carlos-bootsplash` | The boot splash: a Plymouth theme with the mustache, cream on cobalt. Installing it sets it as Plymouth's theme and makes the initramfs again; removing it goes back to postmarketOS's. |
| `carlos-desktop` | What a carlOS desktop on Alpine installs: carlOS with autologin, the NetworkManager daemon (with Wi-Fi and wpa_supplicant), Bluetooth and UPower, the package key and repository line, and a setup that moves Alpine's runlevels onto NetworkManager. No postmarketOS base, and none of the phone's modem, mobile-data, GNSS, sensor or sleep services. |
| `carlos-phone` | What a carlOS phone's image is built from, on postmarketOS's OpenRC edition, and what an existing postmarketOS installs to become carlOS. It is carlOS's own base in place of postmarketOS's `postmarketos-base-openrc`, `postmarketos-base-ui` and `postmarketos-base-ui-networkmanager` (only the OpenRC services and files a phone uses, BusyBox syslogd's rotated log instead of logbookd, carlOS's firewall, key-only SSH for images built with `--ssh`, NetworkManager and wpa_supplicant), plus the phone's services: autologin, the modem's helpers, mobile data, Bluetooth, sensors, UPower, the clock and the sleep hook. It trusts carlOS's repository so `apk upgrade` keeps it current. Its files copied from postmarketOS stay GPL-3.0-or-later; the package is AGPL-3.0-or-later. |
| `postmarketos-ui-carlos` | The name pmbootstrap takes an image's interface from (`postmarketos-ui-NAME`), and every carlOS phone has it in its world: kept as a door that only depends on `carlos-phone`. |
| `carlos-sleep-inhibitor` | An empty package in place of postmarketOS's `sleep-inhibitor`, a Python daemon that postmarketos-base-ui depends on: carlOS's auto-suspend (its session) holds sleep during an upgrade and an ssh login itself. With `carlos-xfs-growfs`, it keeps Python off a carlOS phone. |
| `carlos-xfs-growfs` | `xfs_growfs` alone (aarch64 and x86_64, taken from Alpine's `xfsprogs-extra` at build time), in place of `xfsprogs-extra`, which postmarketOS's initramfs depends on for that one program and which brings Python for two scripts nothing runs. |
`carlos` repacks what `distribution/build.sh` builds (all static). A package whose APKBUILD has a
`build()` step builds in the builder VM from the sources `distribution/scripts/build-packages`
copies beside it, as `carlos-identity` compiles from `system/services/identity`.
Device packages (the SM7125 kernel, `carlos-xiaomi-excalibur` and `tqftpserv`) are built and
published by [trycarlos/devices](https://github.com/trycarlos/devices) at
packages.trycarlos.dev/alpine/v3.24/devices, with the same signing key; carlOS's build does not
include them or read that repository's checkout.

## Installing carlOS on an existing postmarketOS

A phone already running postmarketOS v26.06 (Alpine 3.24) becomes carlOS by trusting carlOS's
repository and installing what its images install:

```sh
sudo wget -O /etc/apk/keys/carlos-packages.rsa.pub https://packages.trycarlos.dev/carlos-packages.rsa.pub
echo "https://packages.trycarlos.dev/alpine/v3.24/carlos" | sudo tee -a /etc/apk/repositories
sudo apk add carlos-phone
```

`apk upgrade` then keeps it current. The `postmarketos-ui-carlos` shim is what pmbootstrap names
an image's interface after; installing it does the same. On an existing Alpine Linux 3.24 desktop,
`sudo apk add carlos-desktop` instead.

## carlos-phone: carlOS's own base and a phone's services

`carlos-phone` replaces postmarketOS's base layers on a carlOS phone: `postmarketos-base-openrc`
(which provides the `postmarketos-base-init` virtual, at a higher provider priority),
`postmarketos-base-ui` and `postmarketos-base-ui-networkmanager`, taken from pmaports branch
v26.06. It keeps what carlOS uses and leaves out what it does not: avahi, haveged, xdg-utils, the
artwork icons, pipewire-webrtc, pipewire-tools, networkmanager-tui, gojq, busctl and USB tethering.
`dnsmasq` is back for the Wi-Fi hotspot: NetworkManager runs its own instance for DHCP and DNS in
shared mode (`ipv4.method shared`), only while the hotspot is on; its `dns=dnsmasq` plugin stays
off, and Alpine's `dnsmasq` package installs its OpenRC service without enabling it. `iw` is in the
dependencies for the backend's reading of joined clients (`iw dev wlan0 station dump`), and none of
the other dependencies brings it. Its dependencies name only real carlOS needs; linux-pam is there
for greetd's logins and sessions, not ssh's PAM, and `postmarketos-bootsplash` brings
`kill-plymouth`, without which OpenRC and Plymouth are known to hang.

It carries the files of those layers carlOS relies on: the `tmpfs` and `deferred-initcalls` init
scripts (not `swapfile`: zram is the swap), NetworkManager's `50-connectivity.conf` and
`50-hostname-mode.conf`, and wpa_supplicant's `conf.d`. Wi-Fi's random MAC address, a privacy
feature, is carlOS's own on every device: `carlos` ships `50-carlos-random-mac.conf`.

**Logs are a file.** carlOS uses BusyBox syslogd, not postmarketOS's logbookd (an SQLite database
whose `logread` shows 100 lines by default). `/etc/conf.d/syslog` writes `/var/log/messages` with
rotation (`-s 1024 -b 4`, about 5 MB), and `klogd` feeds the kernel's messages to it, so a night's
lines survive a crash or a dead battery.

**SSH is key only, for a developer.** On carlOS the identity service holds the owner's secret, often
a short PIN, and once it has taken the secret over the account's own password field is locked
(`*`) where `carlos-autologin` is installed. Password login over SSH must never be possible on any
carlOS, a phone or a PC, whatever the account's field holds: the `carlos` package's
`60-carlos-ssh.conf` sets
`PasswordAuthentication no`, `KbdInteractiveAuthentication no`, `PermitEmptyPasswords no` and
`PermitRootLogin no` (Alpine's `sshd_config` includes `sshd_config.d` first, and the `60` sorts after
postmarketOS's `50-postmarketos-ui-policy.conf`, which only sets `UsePAM`). On install and upgrade
the runlevels are put right (syslog, klogd, tmpfs, deferred-initcalls, dbus, chronyd, nftables,
networkmanager, wpa_supplicant and postmarketos-zram-swap enabled; logbookd and swapfile removed).
`sshd` is removed from every runlevel only when `openssh-server` is not in `/etc/apk/world`: an
image built with `--ssh` put it there (`distribution/scripts/phone-image --ssh`), and a developer must not lose the way
in to a phone they reach over ssh.

**The firewall is carlOS's.** Alpine's base policy stays (input drop, forward drop, established
connections, ICMP, IPv6 SLAAC, DHCPv6 replies), with carlOS's own `/etc/nftables.d/` drop-ins: the
modem is closed (`01_wwan.nft`: `wwan*`, `qmapmux*` and `rmnet*`), and `51_carlos_hotspot.nft` opens
the Wi-Fi hotspot: DHCP (udp 67) and DNS (udp and tcp 53) arriving on `wlan*`, and forwarding from
`wlan*` out to the modem's data interface (`qmapmux*`, ModemManager's link on the phone, and `rmnet*`
and `wwan*`) with the established/related replies back; Alpine's forward policy drops, so that
accept is needed, and NetworkManager's shared mode adds its own masquerade table. SSH (tcp 22, on
Wi-Fi and USB only) and USB networking (`usb*`, input) are opened only when the same
`openssh-server` rule marks an image built with `--ssh`, written and removed by the setup script.
`carlos-phone` replaces `postmarketos-config-nftables` and conflicts with it and its rule
subpackages, so an upgrade cannot bring back its SSH-anywhere, AusweisApp2, mDNS or USB internet
rules (carlOS ships its own hotspot rule in place of postmarketOS's); it also ships the
NetworkManager `firewall-backend=nftables` setting.

**Watch for postmarketOS drift.** The copy does not move by itself. `distribution/scripts/pmos-drift` fetches
the current base packages (including `postmarketos-config-nftables`) from pmaports, compares the
snapshot in `distribution/apk/carlos-phone/upstream.txt`, and prints dependencies, files and enabled
services that were added or removed, exiting non-zero if anything changed. Run it before every
release and after every postmarketOS release, and update this package for what it reports.

## carlos-desktop: carlOS on Alpine

`carlos-desktop` is what an Alpine desktop installs: `carlos` with its autologin, the NetworkManager
daemon (with wpa_supplicant and Wi-Fi), Bluetooth, UPower, the repository key and line, and a setup
that moves Alpine's runlevels from `networking`/dhcpcd onto NetworkManager (carlOS's network
service is nmcli) and enables loopback. It carries no postmarketOS base and none of the phone's
modem, mobile-data, GNSS, sensor or sleep services. `platforms/desktop/desktop-image` builds a VM image from
it.

## A release

1. Set the version in `apk/*/APKBUILD` (`pkgver`, and `pkgrel=0`; a packaging-only change raises `pkgrel`).
2. `CARLOS_MAC=user@host distribution/build.sh`, then `distribution/build.sh x86_64`: the builds for both architectures, on the Mac, as `/tmp/phone-exp.tgz` and `/tmp/phone-exp-x86_64.tgz` there. Their files belong to root.
3. On the Mac: `distribution/scripts/build-packages ~/carlos-packages/alpine/v3.24` (after `distribution/build.sh` and `distribution/build.sh x86_64`). It builds the packages in the builder VM, in a rootless Alpine 3.24 userland (`abuild-in-alpine.sh`, bubblewrap), and signs them and the index with the package key from `~/.carlos-keys/apk`, which goes into the builder for the run and leaves with it.
4. From the laptop: `CARLOS_MAC=user@host distribution/scripts/publish-packages`: the repository goes to `trycarlos/packages` as one commit.
5. Attach the tarball to a GitHub Release `vVERSION` on trycarlos/carlos: the `carlos` APKBUILD's source names it there.

The package key is made once by `distribution/scripts/make-package-key` on the Mac; its public half is `distribution/keys/carlos-packages.rsa.pub`, which a phone puts in `/etc/apk/keys`.
