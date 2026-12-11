# Packaging

carlOS ships to Alpine Linux and to postmarketOS (phones, Alpine with phone support) as apk
packages from its own signed repository, by Alpine release (`alpine/v3.24/carlos`; postmarketOS v26.06 is
Alpine 3.24, and `v26.06/carlos` holds the same files for phones set up before),
[packages.trycarlos.dev](https://packages.trycarlos.dev) (the GitHub Pages repository
`trycarlos/packages`).

| Package | What it installs |
|---|---|
| `carlos` | For aarch64 (phones, Apple Silicon) and x86_64 (PCs and their virtual machines), on OpenRC (carlOS has no systemd path): the build under `/usr/lib/carlos` (the backend, `chromium-launch`, the page and Light's client), `/usr/bin/carlos-session` and the login screen's entry `/usr/share/wayland-sessions/carlos.desktop`. It brings elogind and polkit (the session's seat and power key, and NetworkManager's and logind's settings, go through them) and enables D-Bus, elogind and greetd, and makes udev the device manager in place of Alpine's mdev (as `setup-devd udev` does; elogind needs udev's seat tags), from the next boot. Its sound is PipeWire with WirePlumber, and alsa-utils' udev rule, which plays each sound card's UCM boot sequence as the card appears (a phone's amplifier starts muted without it); calls ring and vibrate through feedbackd with the freedesktop sound theme, and the user joins feedbackd's group, which owns the vibration motor (`80-carlos-feedbackd.rules`). State stays in each user's `~/.local/share/carlos`. |
| `carlos-autologin` | Starts the device in carlOS, with no login screen: greetd logs the user in at boot, and carlOS's lock screen keeps the device. When the session ends, carlOS's greeter (`/usr/lib/carlos/greeter`) clears greetd's record of that boot's login and exits, and greetd, under `supervise-daemon`, starts again and logs the user back in. Its OpenRC service runs `/usr/lib/carlos/autologin` before greetd, which writes `/etc/greetd/carlos.toml`, greetd's `cfgfile`. |
| `carlos-phone-screen` | A phone's screen in a virtual machine: QEMU's display at 540x1200, so carlOS shows its phone layout (`scripts/vm-image ARCH --phone` builds a VM with it). |
| `carlos-sample-music` | Music to try carlOS's Music on a fresh phone: three albums, eight tracks as Opus (about 28 MB) in `/usr/share/carlos/music`, which Music reads beside `~/Music`: Ketsa's Jazz Hop (CC BY 4.0), Juanitos' Exotica (CC BY 2.0 France) and the Eroica's Scherzo and Finale by the Musopen Symphony (public domain), with their covers and `CREDITS`. Downloaded from their archives and encoded at build time. Phone images bring it (`carlos-phone` recommends it); `apk del carlos-sample-music` removes it. |
| `carlos-bootsplash` | The boot splash: a Plymouth theme with the mustache, cream on cobalt. Installing it sets it as Plymouth's theme and makes the initramfs again; removing it goes back to postmarketOS's. |
| `carlos-base` | carlOS's own base, in place of postmarketOS's `postmarketos-base-openrc`, `postmarketos-base-ui` and `postmarketos-base-ui-networkmanager`: only the OpenRC services and files a phone uses, BusyBox syslogd's rotated `/var/log/messages` instead of logbookd, carlOS's own firewall (no SSH, AusweisApp2, mDNS, hotspot or USB internet except the developer's SSH and USB rules), and sshd (key only, the PIN is the account password) left in the runlevels only for a development image (see [carlos-base: carlOS's own base](#carlos-base-carlos-own-base)). |
| `carlos-phone` | What carlOS's images (phones and virtual machines) are built from, on postmarketOS's OpenRC edition, and what an existing postmarketOS installs to become carlOS. It brings carlOS with its autologin, enables the services a phone needs (`enable-services`: the modem's Qualcomm helpers, the sensors, Bluetooth and loopback, those the device has, which postmarketOS's OpenRC edition leaves to each interface; NetworkManager is carlos-base's), brings mobile data as a NetworkManager profile whose APN comes from the provider database, keeps the clock right from the first boot (`carlos-clock`, from the image's build time, and chrony asked again whenever a connection comes up), suspends at a critical battery through UPower, brings Bluetooth (bluez from boot: a phone's Bluetooth chip with no stack driving it crashes a minute after its setup, and on some boots it still does), lets the phone sleep (`carlos-sleep`, elogind's sleep hook: it stops the ADSP's FastRPC daemons, hexagonrpcd, which frozen with the rest made the ADSP crash at resume and take the sound card with it, and detaches a Qualcomm Bluetooth controller's driver, whose suspend step times out once the controller has crashed and failed every suspend; both come back after), keeps the modem registered while the phone sleeps (ModemManager started by D-Bus with `--test-quick-suspend-resume`, as postmarketOS's OpenRC service has it: without it ModemManager turned the modem off before each suspend and lost it at resume), and trusts carlOS's repository: its public key in `/etc/apk/keys` and its line in `/etc/apk/repositories`, so `apk upgrade` keeps carlOS current. It depends on `postmarketos-base-ui-wifi`, the virtual that postmarketOS's Wi-Fi backends `-wpa_supplicant` and `-iwd` provide: carlos-base conflicts with `postmarketos-base-ui`, and without it the backend's `/etc/conf.d/wpa_supplicant` (which starts wpa_supplicant the way NetworkManager needs) would be left an orphan. |
| `postmarketos-ui-carlos` | The name pmbootstrap takes an image's interface from (`postmarketos-ui-NAME`), and every carlOS phone has it in its world: kept as a door that only depends on `carlos-phone`. |
| `carlos-sleep-inhibitor` | An empty package in place of postmarketOS's `sleep-inhibitor`, a Python daemon that postmarketos-base-ui depends on: carlOS's auto-suspend (its session) holds sleep during an upgrade and an ssh login itself. With `carlos-xfs-growfs`, it keeps Python off a carlOS phone. |
| `carlos-xfs-growfs` | `xfs_growfs` alone (aarch64 and x86_64, taken from Alpine's `xfsprogs-extra` at build time), in place of `xfsprogs-extra`, which postmarketOS's initramfs depends on for that one program and which brings Python for two scripts nothing runs. |
| `carlos-xiaomi-excalibur` | carlOS on the Xiaomi Redmi Note 9 Pro Max, in its image. Its device tree, named in the boot entry through `/etc/deviceinfo`: on a Huaxing panel the one carlOS's kernel ships (the cameras, and the USB-C port dual-role so USB-C chargers charge it), on a Tianma panel the kernel's own tree for its panel with the USB-C change made on the phone (at install, at each boot and when the kernel's trees change); a new image restarts once into it at its first boot, before carlOS starts, as that boot runs on U-Boot's older tree. The cameras probed again when they miss their first try. Its sound: the ADSP's audio service loaded 2 s late, so it finds its clocks and the sound card comes up at every boot; the card opened in 16-bit samples (a WirePlumber rule), as the kernel carries 24-bit as silence (the machine driver fixes the I2S bit clock for 16-bit); and the bottom microphone switched on as the card appears (a udev rule), which PipeWire never does. Its Bluetooth set up once the Wi-Fi firmware is up (`carlos-bluetooth` loads `hci_uart` when `wlan0` appears, in the background): the two share the WCN399x chip, and set up at its first chance Bluetooth failed on about one boot in three, its firmware crashing a minute later. |
| `linux-postmarketos-qcom-sm7125` | postmarketOS's kernel for SM7125 phones, the same source and config, with the Redmi Note 9 Pro Max's camera support (`phones/xiaomi-excalibur/camera`: the CSIPHY fix, the s5k5e9 probe retry, the GC8034 driver) its device tree (the cameras and the USB-C port), and a call or a text waking the phone from suspend (`qrtr-wake.patch`: messages from the modem's voice and SMS services wake the system; the modem's link interrupt is never a wake source, and its data indications arrive every few seconds); release 11, so it replaces postmarketOS's r0. It takes an hour to build, so `scripts/build-packages` reuses the last build's while its version stands. |
| `tqftpserv` | tqftpserv 1.3 (aarch64), as Alpine edge packages it, in place of the 1.1.1 that Alpine 3.24 and postmarketOS v26.06 ship: with 1.1.1 a Qualcomm phone's modem never goes online. It is the one package here that compiles; drop it once Alpine's release has 1.3. |

The packages repack what `phone/build.sh` builds (all static): nothing is compiled by abuild.

## Installing carlOS on an existing postmarketOS

A phone already running postmarketOS v26.06 (Alpine 3.24) becomes carlOS by trusting carlOS's
repository and installing what its images install:

```sh
sudo wget -O /etc/apk/keys/carlos-packages.rsa.pub https://packages.trycarlos.dev/carlos-packages.rsa.pub
echo "https://packages.trycarlos.dev/alpine/v3.24/carlos" | sudo tee -a /etc/apk/repositories
sudo apk add carlos-phone
```

`apk upgrade` then keeps it current. The `postmarketos-ui-carlos` shim is what pmbootstrap names
an image's interface after; installing it does the same.

## carlos-base: carlOS's own base

`carlos-base` replaces postmarketOS's base layers on a carlOS phone: `postmarketos-base-openrc`
(which provides the `postmarketos-base-init` virtual, at a higher provider priority),
`postmarketos-base-ui` and `postmarketos-base-ui-networkmanager`, taken from pmaports branch
v26.06. It keeps what carlOS uses and leaves out what it does not: avahi, haveged, xdg-utils, the
artwork icons, pipewire-webrtc, pipewire-tools, networkmanager-tui, gojq, busctl, dnsmasq and USB
tethering. Its dependencies name only real carlOS needs; the lock's PIN goes through `unix_chkpwd`
(linux-pam), not ssh's PAM, and `postmarketos-bootsplash` brings `kill-plymouth`, without which
OpenRC and Plymouth are known to hang.

It carries the files of those layers carlOS relies on: the `tmpfs` and `deferred-initcalls` init
scripts (not `swapfile`: zram is the swap), NetworkManager's `50-connectivity.conf`,
`50-hostname-mode.conf` and `50-random-mac.conf` (its random MAC is a privacy feature), and
wpa_supplicant's `conf.d`.

**Logs are a file.** carlOS uses BusyBox syslogd, not postmarketOS's logbookd (an SQLite database
whose `logread` shows 100 lines by default). `/etc/conf.d/syslog` writes `/var/log/messages` with
rotation (`-s 1024 -b 4`, about 5 MB), and `klogd` feeds the kernel's messages to it, so a night's
lines survive a crash or a dead battery.

**SSH is key only, for a developer.** On carlOS the account's password is the person's PIN, four to
six digits, so password login over SSH must never be possible: `60-carlos.conf` sets
`PasswordAuthentication no`, `KbdInteractiveAuthentication no`, `PermitEmptyPasswords no` and
`PermitRootLogin no` (Alpine's `sshd_config` includes `sshd_config.d` first, and the `60` sorts after
postmarketOS's `50-postmarketos-ui-policy.conf`, which only sets `UsePAM`). On install and upgrade
the runlevels are put right (syslog, klogd, tmpfs, deferred-initcalls, dbus, chronyd, nftables,
networkmanager, wpa_supplicant and postmarketos-zram-swap enabled; logbookd and swapfile removed).
`sshd` is removed from every runlevel only when `openssh-server` is not in `/etc/apk/world`: a
development image put it there (`scripts/phone-image --ssh`), and a developer must not lose the way
in to a phone they reach over ssh.

**The firewall is carlOS's.** Alpine's base policy stays (input drop, established connections, ICMP,
IPv6 SLAAC, DHCPv6 replies), with carlOS's own `/etc/nftables.d/` drop-ins: the modem is closed, and
SSH (tcp 22, every interface but wwan) and USB networking (`usb*`, input) are opened only when the
same `openssh-server` rule marks a development image, written and removed by the setup script.
`carlos-base` replaces `postmarketos-config-nftables` and conflicts with it and its rule
subpackages, so an upgrade cannot bring back its SSH-anywhere, AusweisApp2, mDNS, hotspot or USB
internet rules; it also ships the NetworkManager `firewall-backend=nftables` setting.

**Watch for postmarketOS drift.** The copy does not move by itself. `scripts/pmos-drift` fetches
the current base packages (including `postmarketos-config-nftables`) from pmaports, compares the
snapshot in `packaging/apk/carlos-base/upstream.txt`, and prints dependencies, files and enabled
services that were added or removed, exiting non-zero if anything changed. Run it before every
release and after every postmarketOS release, and update this package for what it reports.

## A release

1. Set the version in `apk/*/APKBUILD` (`pkgver`, and `pkgrel=0`; a packaging-only change raises `pkgrel`).
2. `CARLOS_MAC=user@host phone/build.sh`, then `phone/build.sh x86_64`: the builds for both architectures, on the Mac, as `/tmp/phone-exp.tgz` and `/tmp/phone-exp-x86_64.tgz` there. Their files belong to root.
3. On the Mac: `scripts/build-packages ~/carlos-packages/alpine/v3.24` (after `phone/build.sh` and `phone/build.sh x86_64`). It builds the packages in the builder VM, in a rootless Alpine 3.24 userland (`abuild-in-alpine.sh`, bubblewrap), and signs them and the index with the package key from `~/.carlos-keys/apk`, which goes into the builder for the run and leaves with it.
4. From the laptop: `CARLOS_MAC=user@host scripts/publish-packages`: the repository goes to `trycarlos/packages` as one commit.
5. Attach the tarball to a GitHub Release `vVERSION` on trycarlos/carlos: the `carlos` APKBUILD's source names it there.

The package key is made once by `scripts/make-package-key` on the Mac; its public half is `keys/carlos-packages.rsa.pub`, which a phone puts in `/etc/apk/keys`.
