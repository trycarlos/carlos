The image rows below are of the NixOS track, dropped on 2026-12-02.

| date | commit | image | closure | paths | disk | note |
|---|---|---|---|---|---|---|
| 2026-11-19 | first | vm-webkit | 2756 MiB | 750 | 3554 MiB | baseline: WebKitGTK kiosk under cage, sandboxed, boots to the page |
| 2026-11-19 | ca4a367+ | vm-webkit | 1963 MiB | 743 | 2761 MiB | no GPU drivers: pixman, cairo, WebKit in shared memory |
| 2026-11-19 | 975e6dc+ | vm-webkit | 1930 MiB | 702 | 838 MiB | repart disk booting a UKI: no bootloader installer |
| 2026-11-19 | 699a49f+ | vm-webkit | 1623 MiB | 703 | 653 MiB | VM kernel: tinyconfig + kernel/vm.config, all built in; nftables; ESP never mounted |
| 2026-11-19 | 07789db+ | vm-webkit | 1611 MiB | 691 | 647 MiB | perlless: /etc read-only image, static users, no switch |
| 2026-11-19 | 07789db+ | vm-webkit | 1611 MiB | 692 | 647 MiB | perlless: /etc read-only image, static users, no switch |
| 2026-11-19 | c714480+ | vm-chromium | 2112 MiB | 728 | 818 MiB | Chromium 157 under cage, through chromium-launch |
| 2026-11-19 | c714480+ | vm-chromium | 1591 MiB | 555 | 611 MiB | Chromium without nixpkgs wrapper: no GTK, PipeWire, Perl |
| 2026-11-20 | dffff00+ | vm-chromium | 1594 MiB | 556 | 612 MiB | the shell backend (scriptc, 3 MiB static) drives Chromium over the DevTools pipe, in an app window |
| 2026-11-20 | 2eb8327+ | vm-chromium | 1507 MiB | 528 | 583 MiB | sway (no XWayland) in place of cage: -87 MiB |
| 2026-11-20 | a701c23+ | vm-chromium | 1507 MiB | 528 | 583 MiB | the shell as an Isolated Web App; tabs as controlled frames |
| 2026-11-20 | d1f66f3+ | vm-chromium | 1507 MiB | 528 | 583 MiB | a real site at startup in development images |
| 2026-11-20 | 9d0639e+ | vm-chromium | 1621 MiB | 530 | 659 MiB | Noto fonts (all scripts, CJK, emoji) in place of DejaVu: +114 MiB |
| 2026-11-20 | 1aa294c+ | vm-chromium | 1518 MiB | 529 | 594 MiB | base fonts: Noto LGC and emoji; other scripts on demand |
| 2026-11-20 | 63ed537+ | vm-chromium | 1518 MiB | 529 | 594 MiB | phase 4: client hints from the shell page, pop-ups attached, permissions denied |
| 2026-11-20 | e21573b+ | vm-sealed | 1521 MiB | 534 | 604 MiB | sealed: EROFS store (4 KiB blocks) under dm-verity, tmpfs root, /var on a data partition, the browser profile under it |
| 2026-11-20 | e21573b+ | vm-chromium | 1518 MiB | 529 | 594 MiB | the browser profile under /var/lib/carlos, so logins survive reboots |
| 2026-11-20 | 7c1bf65+ | vm-sealed | 1521 MiB | 542 | 604 MiB | sealed: A/B updates; the shell on a fixed port, so a reboot finds its installed app |
| 2026-11-21 | 0d0b1b2+ | vm-sealed-gpu | 2315 MiB | 550 | 836 MiB | USB keyboards and mice in the kernel (UTM attaches input over USB) |
| 2026-11-21 | 2477bc2+ | vm-release | 1519 MiB | 541 | 604 MiB | release: no root login, no emergency shell, no development tools |
| 2026-11-21 | 2477bc2+ | vm-sealed-gpu | 2315 MiB | 550 | 836 MiB | shortcuts, closable tabs, downloads into /var/lib/carlos/downloads |
| 2026-11-21 | e5d3545+ | vm-sealed-gpu | 2317 MiB | 551 | 836 MiB | ads and trackers blocked by host (StevenBlack hosts, the one file of its package: +2 MiB) |
| 2026-11-21 | 66c249b+ | vm-sealed-gpu | 2082 MiB | 550 | 777 MiB | Mesa with virgl and softpipe only (LLVM still in, kept by rusticl) |
| 2026-11-21 | 45cad96+ | vm-sealed-gpu | 1549 MiB | 549 | 612 MiB | Mesa without rusticl, LLVM or the CLC compilers: LLVM (532 MiB) leaves the image; boots, virgl and softpipe only |
| 2026-11-21 | b16a452+ | vm-sealed-gpu | 1549 MiB | 549 | 612 MiB | the Flat shell: taskbar, start menu, windows; Files over the home; Settings About |
| 2026-11-21 | 0ebcc53+ | vm-sealed-gpu | 1549 MiB | 549 | 612 MiB | CARLOS_OPEN takes several addresses (for the comparison with Ubuntu) |
| 2026-11-21 | 2acdb92+ | vm-sealed-gpu | 1549 MiB | 549 | 612 MiB | no component extensions; the wallpaper an image, not a canvas; an opened address fills the blank tab |
| 2026-11-22 | 17e249f+ | vm-release | 1296 MiB | 514 | 502 MiB | no Python, gnupg, nano, file, ssh client, swaybg, gdk-pixbuf or librsvg (1377 MiB with the Python tools and gnupg out, before these); boots to its tab |
| 2026-11-22 | 17e249f+ | vm-sealed-gpu | 1549 MiB | 542 | 581 MiB | the same, with the debug tools (strace, mesa-demos, vulkan-tools: 1770 MiB with Python, 1623 without) |
| 2026-11-22 | 810de39+ | vm-sealed-gpu | 1414 MiB | 546 | 554 MiB | Chromium without 218 interface languages and the Vulkan debug layers (−143 MiB), with the Alpine development container (+4 MiB: minirootfs 3.24.4, the agent); the container idles at boot, 487 MiB used of 2 GiB |
| 2026-11-22 | e2708ee+ | vm-sealed-gpu | 1421 MiB | 553 | 559 MiB | the data partition encrypted (LUKS2, TPM, PIN), the Terminal and the Security page; tpm2-tools in the development image. Boot with the TPM 12.9 s (first) and 11.9 s (with the PIN typed at once); the initrd 3.4 s |
| 2026-11-23 | 827286f+ | vm-sealed-gpu | 1421 MiB | 556 | 559 MiB | verified boot (Secure Boot on our keys, the data key on signed PCR 11), the PIN on the screen, efivarfs and /dev/fb0 in the kernel. Boot 12.1 s (18.2 s the first, with the keys' enrollment and its restart); the initrd 3.4 s, 4.4 s with the PIN |
| 2026-11-22 | 13cf613 | vm-sealed | 1385 MiB | 540 | 546 MiB | phone work: the Compact shell, the keyboard, the lock and its PIN, the IWA reuse; the desktop must still boot |
| 2026-12-01 | baf6911+ | vm-sealed-gpu | 1437 MiB | 556 | 571 MiB | the page is the light app (system/shell built), the cut-over; the page is 15 MB against the old 14 MB, the rest of the 12 MiB since 2026-11-23 is other work with no row between |
| 2026-12-01 | 0c62a7d+ | vm-sealed-gpu | 1437 MiB | 556 | 571 MiB | the page is the light app, with its journal lines and automation hooks (shown, tab loaded and web identity in the journal; example.com opened by screenshots.py) |

## carlOS against Ubuntu 26.04 with Google Chrome (2026-11-21)

`scripts/compare/compare.py`, the same VM for both (4 cores, 4 GiB, virtio-gpu without 3D at
1920×1200, virtio-rng, HVF on the M2 Pro), the same session (boot; the browser on example.com; a
minute; then the browser restarted with six sites and 90 seconds), measured inside each guest as
root by `scripts/compare/measure.sh` (PSS, each browser process by its --type). Raw results:
`measurements/compare-*.json`.

| | carlOS, first run | carlOS, now | Ubuntu 26.04 + Chrome 158 |
|---|---|---|---|
| Kernel to desktop (systemd) | 11.4 s | 7.0 s | 7.6 s |
| of which the initrd | 7.9 s | 3.5 s | 2.1 s |
| Memory used, one tab | 549 MiB | 511 MiB | 1931 MiB |
| Memory used, six sites | 942 MiB | 892 MiB | 2301 MiB |
| The browser, one tab | 503 MiB | 466 MiB | 442 MiB |
| The browser, six sites | 882 MiB | 846 MiB | 761 MiB |
| Everything else | 194 MiB | 194 MiB | 1534 MiB |
| Processes, six sites | 44 | 43 | 133 |
| Disk used | 1697 MiB | 1698 MiB | 7897 MiB |
| CPU busy at rest | 0.1 to 0.4% | 0.1 to 0.4% | 0.4 to 1.7% |

The six sites, by process role (MiB): carlOS renderers 9 × 502, browser 203, network 40, GPU 35, audio
25, zygotes 23; Chrome renderers 10 × 406, browser 177, GPU 67, network 38, audio 28, zygotes 22.

What changed between the two carlOS runs: the test VM got a random-number device (the initrd waited
~4 s for the kernel's random pool before dm-verity; UTM and real hardware have one); Chromium's
component extensions with background workers are off (two processes, 36 MiB); the shell's
wallpaper is an image instead of a canvas drawn at start; an opened address fills the blank start
tab. What is left: the shell page's renderer (~50 MiB more than a plain tab) and our pages are
larger per site, partly because a controlled frame's page is a top-level page of the app.
Times measured from the host's side are not comparable (carlOS over its serial console, Ubuntu over
ssh) and are only in the JSON.


### After the shell's diet (later on 2026-11-21)

The same session again (`measurements/compare-*-20261121c.json`); Ubuntu measured again the same day.

| | carlOS, first run | carlOS, now | Ubuntu 26.04 + Chrome 158 |
|---|---|---|---|
| Memory used, one tab | 549 MiB | 491 MiB | 2003 MiB |
| Memory used, six sites | 942 MiB | 869 MiB | 2330 MiB |
| The browser, one tab | 503 MiB | 448 MiB | 437 MiB |
| The browser, six sites | 882 MiB | 812 MiB | 756 MiB |
| Renderers, one tab (MiB each) | | 78, 41, 17 | 47, 42, 17 |
| Renderers, six sites (MiB each) | | 184, 72, 67, 44, 42, 21, 18, 16, 10 | 102, 72, 65, 48, 31, 21, 20, 15, 14, 10 |

Since the first run: Chromium's component extensions are off (36 MiB), the wallpaper is an image
and leaves the layout under a maximised window with the desktop icons, a maximised window has no
resize handles, an opened address fills the blank start tab. The shell page's renderer (78 MiB with
one tab, against ~47 for a plain page) is what is left; with six sites the largest renderer (184
against Chrome's 102) is one heavy site, which ones is not yet mapped.


## The shell rewritten on light (2026-12-01)

The old page (`system/backend/web` as the web demo) against the new one (`system/shell`'s build, the demo
backend), both served statically and measured on the laptop by light's `@lightstart/perf`: headless
Chromium at a phone's size (360×780 at 2×, touch), three runs each, the median. The steps are in
`measurements/shell-light-steps.js` (both pages set up and past their first-use steps), the runs in
`measurements/shell-light-{before,after}-20261201.json`.

| | Old page | On light |
|---|---|---|
| DOMContentLoaded | 611 ms | 87 ms |
| First contentful paint | 380 ms | 368 ms |
| Main-thread work while loading | 515 ms | 245 ms |
| Script while loading | 109 ms | 51 ms |
| JS heap after loading | 2.7 MB | 5.0 MB |
| DOM nodes after loading (live and not yet collected) | 1354 | 2791 |
| Opening Messages, main-thread work | 38 ms | 49 ms |
| Back to Start, main-thread work | 52 ms | 32 ms |
| The switcher, main-thread work | 66 ms | 43 ms |
| Frames over 16.7 ms in any step | 0 | 0 |

Loading does half the work: one hashed bundle instead of a module graph fetched file by file. The
heap is larger by the framework, its components and the templates. Of the 2791 nodes only 375 are
live elements; the rest are the icons, each a small SVG document behind lc-icon's CSS mask (51
documents against 6), and template nodes not yet collected. Opening an app costs a little more
(its views are built from templates on first open); going home and the switcher cost less. No step
drops a frame on the laptop; the phone's numbers come after the cut-over.

## No login screen: Phrog, Phosh and GNOME's pieces out (2026-12-02)

carlOS's autologin ran greetd with Phrog, postmarketOS's login screen, behind it, and Phrog brought
Phosh, phoc, GNOME's settings daemon, gnome-session, UPower, the GNOME keyring and their schemas,
none of which carlOS shows. Now greetd logs the user straight into carlOS at boot and whenever the
session ends, and carlOS's lock screen keeps the device (d748395, b451e5e). Measured on the Redmi
Note 9 Pro Max from a fresh image each time (carlOS 0.1.6 at its first-use screen; memory 45 minutes
after a boot before, 10 minutes after), and on Alpine 3.24 with OpenRC in a VM on the Mac (a fresh
cloud image, then `apk add carlos carlos-autologin`).

| | Phone before | Phone after | Alpine before | Alpine after |
|---|---|---|---|---|
| Packages | 839 | 608 | 747 | 537 |
| Root filesystem used | 2006 MiB | 1652 MiB | 1759 MiB | 1467 MiB |
| `/usr` | 1937 MiB | 1585 MiB | 1259 MiB | 968 MiB |
| Memory used at rest | 529 MiB | 532 MiB | | |
| Processes | 268 | 269 | | |
| Page shown after boot | 32 s | 31 s | | |

Disk is what changes: 231 packages and about 350 MiB on the phone, 210 and about 290 MiB on Alpine.
Phrog never ran beside carlOS, so the session's memory stays the same; of its pieces only the GNOME
keyring daemon and upowerd ran, and both are gone. Alpine gains polkit (4 packages), which Phosh
brought before and elogind needs to grant the session the power key. A logout or a crash brings
carlOS back in about 15 s on both, through one restart of greetd.

## OpenRC in place of systemd (2026-12-02)

carlOS on postmarketOS's OpenRC edition, as on Alpine, with no systemd path left (6654fa7): elogind
for the seat, polkit and ModemManager started by D-Bus on demand, the phone's services enabled by
`postmarketos-ui-carlos` (`enable-services`), logs in logbookd (`sudo logread`). Measured on the Redmi
Note 9 Pro Max from a fresh image each time, at its first-use screen, 10 minutes after a boot (both
without Phrog: the systemd column is the "after" of the section above).

| | systemd (carlOS 0.1.6) | OpenRC (carlOS 0.1.7) |
|---|---|---|
| Packages | 608 | 602 |
| Root filesystem used | 1652 MiB | 1557 MiB |
| `/usr` | 1585 MiB | 1534 MiB |
| Memory used at rest | 532 MiB | 486 MiB |
| Processes | 269 | 269 |
| Page shown after boot | 31 s | 25 s |

About 95 MiB of disk, 46 MiB of memory and 6 s of boot less. The modem registers (LTE), the network,
sound and the USB-C tree work as before, and a logout brings carlOS back. A fresh image's first boot
is slower on both (45 s on systemd, up to 1 min 42 s here when the first install's window never
loads and Chromium is started again): that is the shell's install race, not the init system.

## The image with carlOS's page installed in Chromium (2026-12-02)

A phone's first boot installed carlOS's page into a new Chromium profile, the step that raced
Chromium's install and sometimes waited out the backend's 60 s limit. The image is now built with
that profile ready (`distribution/scripts/prepare-profile`, `carlos-shell --prepare` run in the image as its
user), so a first boot opens the page as any later boot does; updates still come with the
`carlos` package, as the installed app is only the window over the page the backend serves.
Measured on the Redmi Note 9 Pro Max, OpenRC, from a fresh flash: the page shown after the first
boot.

| | Installed at first boot (0.1.7) | Installed in the image (0.1.8) |
|---|---|---|
| Page shown after the first boot | 1 min 42 s | 19 s |

## The lock screen and the home as packages, then themes (2026-12-03)

The home became a package of its own (`home-mustache`, 0.1.9-r6) in a controlled frame beside the
lock screen's, which means one more Chromium renderer kept alive the whole time; r7 added the system
theme and layouts. Measured on the Redmi Note 9 Pro Max, OpenRC, on its lock screen (the home is
loaded behind it), as the summed PSS of every Chromium process of the person's session, with
`MemAvailable` beside it. r5 and r6 three minutes after a reboot, r7 eight; sleep held off with an
elogind inhibitor while measuring.

| | r5: tiles home in the page | r6: Mustache home package | r7: themes and layouts |
|---|---|---|---|
| Chromium processes | 10 | 11 | 12 |
| Chromium PSS | 512 MiB | 494 MiB | 501 MiB |
| `MemAvailable` | 4378 MiB | 4555 MiB | 4531 MiB |

The home's renderer costs no memory overall: the page no longer draws the tiles' live views, which
pays for the frame. On r7 the twelve are two browser processes, three zygotes, the GPU process, the
network and storage services, two other helpers and three renderers: the shell's page, the lock's
frame and the home's.

## Translations, haveged and sway's wallpapers out (2026-12-04)

A review of the phone's 627 packages by what each one alone brings in (`/lib/apk/db/installed`,
removing a package with everything only it pulls): Chromium and its dependencies 574 MiB, the
firmware 307 MiB (all of Qualcomm's, for a handful of files), Mesa 209 MiB (168 of it LLVM),
translations 137 MiB, the kernel 74 MiB, Python 62 MiB, carlOS 30 MiB, the sample music 27 MiB.
The first cuts: `lang`, which postmarketos-base-ui recommends and brought every program's
translations (the images now name their recommended packages themselves and keep only
chromium-lang, where Chromium's English strings are); sway's wallpapers, which carlOS never shows;
and haveged, an entropy daemon kernels since 5.6 do not need. Measured on the Redmi Note 9 Pro Max
with the changes applied by hand to the running system (carlOS 0.1.9-r10), then rebooted.

| | Before | After |
|---|---|---|
| Packages | 627 | 596 |
| Installed (apk) | 1580 MiB | 1488 MiB |
| Root filesystem used | 2016 MiB | 1912 MiB |
| Services running | haveged among them | one fewer |

About 100 MiB less on disk and in every image. carlOS starts and draws as before (Chromium finds
its English strings in chromium-lang), and `entropy_avail` reads 256 without haveged.

### Python and the package cache out (2026-12-05)

Python came with two postmarketOS dependencies: sleep-inhibitor, a daemon holding sleep while apk
runs or someone is logged in over ssh, which carlOS's auto-suspend now checks itself; and
xfsprogs-extra, which the initramfs needs for xfs_growfs alone and which needs Python for two
scripts nothing runs. Two carlOS packages stand in for them (carlos-sleep-inhibitor, empty, and
carlos-xfs-growfs, the one program). postmarketos-base-ui-elogind left with sleep-inhibitor, and the
power key setting it carried is carlOS's own now (carlos's logind drop-in). And apk keeps every
package it downloads in /var/cache/apk, where upgrades had left 505 MB (fourteen carlos builds,
Chromium's 150 MB): carlos's commit hook removes them after each install or upgrade.

| | Before | After |
|---|---|---|
| Packages | 596 | 582 |
| Installed (apk) | 1488 MiB | 1447 MiB |
| `/var/cache/apk` | 505 MB | 7 MB (the indexes) |

From the review's start, 627 packages and 1580 MiB: 45 packages and 133 MiB less in every image,
and the cache no longer grows with each upgrade. The initramfs still carries xfs_growfs, the phone
suspends and wakes, the power key turns the screen off and on without elogind shutting it down, and
an ssh login holds sleep as sleep-inhibitor did (for a command as well as a terminal now).

## Round two on the phone: the data in the backend, one rpc channel, @carlos/ui (2026-12-05)

carlos 0.2.0-r0 (commit 9761923, Light eb26189) against 0.1.9-r14, on the Redmi Note 9 Pro Max,
OpenRC, each measured five minutes after a reboot on the Mustache home with an ssh session holding
sleep off: the summed PSS of every Chromium process of the person's session, the backend's
(`carlos-shell`) PSS, and `MemAvailable`. One run each.

| | 0.1.9-r14 | 0.2.0-r0 |
|---|---|---|
| Chromium processes | 13 | 13 |
| Chromium PSS | 496 MiB | 514 MiB |
| Backend PSS | 17 MiB | 29 MiB |
| `MemAvailable` | 4540 MiB | 4535 MiB |

The backend grows by 12 MiB: it now holds every collection's store (JSON Lines, read at start) and
serves the models, the device's readings and the host API on one rpc channel, where the page
used to keep the rows itself. Chromium grows by 18 MiB, within one run's noise of the earlier
rounds (494 to 512 MiB on 2026-12-03); what the phone has left (`MemAvailable`) is the same. Once
after boot a Chromium process was stopped by its sandbox (seccomp, syscall 0x11f, pwritev2 on
arm64) and replaced; it did not happen again, and whether 0.1.9 did the same was not checked.

## The modem's data path kept awake (2026-12-05)

carlos-xiaomi-excalibur r3 keeps the IPA (the modem's data path) from its runtime suspend, which
hung on 6.14.7 and took mobile data and every network change with it. What that costs, measured on
the Redmi Note 9 Pro Max on battery (carlOS 0.2.0, full charge, USB pulled, the screen off, awake
with sleep held, Wi-Fi and mobile data both up): the battery's current every 5 s, with the IPA
allowed to runtime-suspend (`auto`) and kept awake (`on`) in turn, two minutes each after 20 s to
settle, four rounds.

| | IPA allowed to suspend | IPA kept awake |
|---|---|---|
| Mean current | 33.3 mA | 30.2 mA |
| Median | 22.3 mA | 21.4 mA |
| Samples | 96 (suspended in 94) | 96 (active in all) |

Kept awake minus allowed to suspend, round by round: +0.1, +1.9, −10.3 and −4.3 mA. The
differences go both ways and stay well inside the spread between samples (a standard deviation of
about 18 mA), so the cost is below what this measures, a few mA at most against the phone's 30 mA
awake at rest. Asleep (s2idle) the question does not arise: the phone suspends and wakes with the
rule in place.

## A keyboard in a frame of its own, against the page's (2026-12-06)

The decision ARCHITECTURE.md's keyboard records: what a keyboard package in the keyboard
component's frame costs a key, against carlOS's own keyboard in the shell's page. Measured end to
end in Chromium on the laptop (Intel i7-1165G7, headless, carlOS's page installed as its isolated
web app, the phone's width emulated): touches go in over CDP as a finger's, and the time runs from
the touch's end leaving the test to the search field's input event, stamped in the page. The
package is the probe fixture (`system/backend/test/fixtures/keyboard-probe`: one key, typed when the finger
lifts, through `keyboard.type` over the host API, the shell typing it into the field); 40 keys each
(`system/backend/test/keyboard-package.e2e.test.ts`).

| | Median | p90 | Max |
|---|---|---|---|
| carlOS's keyboard, in the page | 2 ms | 3 ms | 4 ms |
| A keyboard package, in its frame | 3 ms | 4 ms | 4 ms |

The frame's hop (the key's request through the frame's console line, the shell's answer by
`executeScript`) costs about a millisecond on the laptop; every key reached the field, and the
package's first frame came 406 ms after it was chosen. The phone is several times slower: the same
measurement on the Redmi Note 9 Pro Max decides the design (a budget of 50 ms from the touch to the
text), with the memory of the keyboard's own renderer beside it.

### On the phone (later on 2026-12-06)

The same measurement on the Redmi Note 9 Pro Max (carlOS 0.2.0-r9, `platforms/phone/bench/keyboard.mjs`:
the probe installed among the system's packages for one session, touches over Chromium's
debugging port through ssh, 40 keys each way). Timed from each lift's own event time to the
field's input event, both on the phone's clock, so the way the touches were sent in counts for
nothing:

| | Median | p90 |
|---|---|---|
| carlOS's keyboard, in the page: the lift to the text | 24 ms | 32 ms |
| A keyboard package, in its frame: the lift to the text | 60 ms | 69 ms |
| of which the lift to the frame's own handler | 46 ms | |
| and the frame's key to the field (the host API's hop) | 14 ms | 21 ms |

A frame costs a key about 36 ms more on the phone, the median over the 50 ms the design gave it
(ARCHITECTURE.md, "The keyboard"). Nearly all of it is the touch reaching the frame's own
renderer, which on this phone handles it 46 ms after the lift where the page's whole way, the
text in the field included, takes 24; the host API's hop back is 14 ms. Chromium's memory did not
move with the frame (678 MiB with the page's keyboard, 665 MiB with the probe's, within a run's
spread), and every one of the 80 keys arrived.

## An app in the page against a frame of its own (2026-12-08)

For `ARCHITECTURE.md`'s apps. On the Redmi Note 9 Pro Max (5.6 GB, 8 GB zram; carlOS 3561625 as a
development build), over Chromium's debugging port through ssh: `platforms/phone/bench/apps-split.mjs`, the
run in `platforms/phone/bench/results/20261208-apps-split.json`. The PSS of each Chromium process read from
`/proc/<pid>/smaps_rollup`. A framed app is stood in for by the Mustache home's bundle (Light inside,
184 KB), loaded into a controlled frame with an in-memory partition of its own, five of them in
turn; carlOS's apps were opened by the automation hook (`__shell.open`), timed to two animation
frames after the app's view had a size.

| Opening | First time | Again |
|---|---|---|
| Music, in the page | 176 ms | 78 ms |
| Tasks | 137 ms | 104 ms |
| Files | 193 ms | 118 ms |
| Photos | 131 ms | 111 ms |
| Messages | 172 ms | 93 ms |
| Phone | 166 ms | 90 ms |
| Settings | 232 ms | 130 ms |
| A Light bundle in its frame, to its load's end | 421 to 497 ms | (a new frame each time) |

| Memory | Chromium, all processes (PSS) | MemAvailable |
|---|---|---|
| Unlocked, at home (the page 87 MiB, the home's frame 57, one more 19) | 562 MiB | 4402 MiB |
| After opening the seven apps in the page | 578 MiB (the page 96 MiB; its JS heap 10.2 to 11.4 MB, 3867 to 9002 nodes) | 4321 MiB |
| One framed bundle more | 596 MiB (+18) | 4233 MiB |
| Five framed bundles more | 707 MiB (+129: 26 MiB each) | 4051 MiB (−270: 54 MiB each) |
| Four of the five hidden (`display: none`) | 692 MiB (−15) | |
| All five removed, 1.5 s later | 583 MiB, their five renderers gone | 4318 MiB |

A framed app costs about 26 MiB of PSS (each renderer shows 34 to 47 MiB, sharing the rest with the
others) and takes about 54 MiB from the memory available; its start is 0.3 s slower than an app
opened in the page the first time. Hiding a frame gives back almost nothing; removing it gives all of
it back within a second and a half. The bundle is the lightest kind of app (a home with no pictures),
so a real app adds what its own screens hold. With 4.3 GB available, the phone holds some seventy
such apps before the memory runs short.

## Encryption (to measure on the phone)

Placeholder: with `distribution/scripts/phone-image excalibur --encrypt`, measure on the Redmi Note 9 Pro Max,
against an unencrypted image of the same carlOS version, and fill this in: boot time to unl0kr and
to the lock (fresh flash and after a reboot); unl0kr's on-screen keyboard on the FocalTech
touchscreen (a passphrase typed, a wrong one retried); suspend and resume, and a call waking the
phone, with the disk unlocked; and `cryptsetup benchmark` on the SM7125 (aes-xts encrypt and
decrypt, MiB/s), with `cryptsetup luksDump` for the cipher, key size and KDF iterations. See
`docs/encryption.md`.

## carlos-base in place of postmarketOS's base layers (2026-12-09)

On the Redmi Note 9 Pro Max, upgraded in place from carlOS 0.3.5 on postmarketOS's base to 0.4.0
with `carlos-base` 0.1.0-r1 (replacing `postmarketos-base-openrc`, `postmarketos-base-ui`,
`postmarketos-base-ui-networkmanager` and `postmarketos-config-nftables`), not from fresh images.
`apk info | wc -l` and the sum of `apk info -s` for packages and installed size (the after's size is
apk's own total), `rc-status -a` for the services started, `free -m`'s used.

| | postmarketOS's base (before) | carlos-base (after) |
|---|---|---|
| Installed packages | 582 | 549 |
| Installed size | 1648 MiB | 1466 MiB |
| Services started | 48 | 49 |
| Memory used | 681 MB, 36 h after a boot | 588 MB, 1 minute after a boot |

33 packages and 182 MiB fewer. The services are as many: logbookd, the swapfile service (a no-op on
this phone, which sets no swap size) and the hotspot's and mDNS's helpers went, BusyBox's syslogd and
klogd came, and the rest are the same. The two memory figures are not comparable (one after a day and
a half, one at boot); a like-for-like measure is still to take.

## Speech to text on the phone, for Carlos (2026-12-10)

whisper.cpp 1.9.3 (Alpine's package, unpacked unprivileged in the home; its `armv8.2_2` CPU
backend), `whisper-cli` run once per clip, so every time below includes loading the model, on the
Redmi Note 9 Pro Max with the shell running. 24 short commands, 12 in Brazilian Portuguese and 12 in
English (1.5 to 3 s each), spoken by Piper (`pt_BR-faber-medium`, `en_US-lessac-medium`), so the
accuracy is optimistic: a real voice in a street is harder. The language named (`-l pt`/`-l en`),
the contacts named in the prompt. Per model and setting a warm-up, then each clip once; the median
over the 24. Word error rate with number words read as digits; most of what it counts keeps the
meaning ("pra" heard as "para", "às" as "a"), the real misses being English words inside Portuguese
("liga o dark glass" as "Ligo That Place") and "Águas de Março". `platforms/phone/stt-bench/` reruns it; every
row is in `measurements/stt-phone-20261210.json`.

| Model | 8 threads | 4 threads | 2 threads on the A76 cores | Memory | WER pt | WER en | Names right |
|---|---|---|---|---|---|---|---|
| tiny | 1.5 s | 1.8 s | 1.8 s | 199 MB | 36% | 23% | 5 of 10 |
| base | 2.8 s | 3.6 s | 4.1 s | 307 MB | 25% | 15% | 8 of 10 |
| base, q5_1 | 3.9 s | 5.2 s | 6.0 s | 220 MB | 27% | 14% | 8 of 10 |
| small | 9.7 s | 11.6 s | 13.4 s | 775 MB | 29% | 10% | 9 of 10 |
| small, q5_1 | 13.9 s | 18.3 s | 21.3 s | 487 MB | 29% | 7% | 9 of 10 |

- base is the one to use: under 3 s from the end of speech to the text, in about 300 MB.
- The quantized models are slower here, not faster: on these cores the dequantizing costs more
  than the smaller weights save.
- Letting Whisper find the language (`-l auto`) took base from 4.1 to 7.1 s on the A76 cores:
  Carlos names it, from the shell's language.
- Still to measure: a resident `whisper-server` (Alpine packages it), which loads the model once,
  and Light's `@lightstart/stt` in the shell's Chromium.

### A resident server, and Parakeet (later on 2026-12-10)

The same phone, 12 of the clips (6 per language), each timed from the start to the text.
`whisper-server` with base kept loaded, posted to over its loopback (`platforms/phone/stt-bench/server.sh`):
3.0 to 3.9 s at 8 threads, 3.5 to 4.2 s at 4, in 270 MB: no faster than `whisper-cli`, which loads
base in about 0.6 s. Parakeet TDT 0.6B v3 through whisper.cpp 1.9's own `parakeet-cli`, ggml-org's
quantized files, the model loaded each time (`platforms/phone/stt-bench/parakeet.sh`, every line in
`measurements/stt-phone-parakeet-20261210.txt`):

| Model | 8 threads | 4 threads | Memory |
|---|---|---|---|
| Parakeet v3, q4_0 (356 MB) | 0.95 to 1.19 s | 1.09 to 1.43 s | 394 MB |
| Parakeet v3, q8_0 (669 MB) | 1.27 to 1.49 s | 1.44 to 1.78 s | 700 MB |
| Whisper base, for comparison | 2.8 s median | 3.6 s median | 307 MB |

- Parakeet q4_0 is the one to use: about a second, three times Whisper base's speed, and it finds
  the language itself, so the person may mix both.
- It hears the words as well as base or better ("Toca águas de março" whole, where base wrote
  "Tocágua de março"), but it takes no prompt, so names come out as they sound: "Ana" as "Anna" or
  "Donna", "pra Ana" as "pra na". The phone's contact lookup has to forgive a near spelling.
- Neither knows "dark glass" inside Portuguese.

## Carlos's task suite: which model operates the phone (2026-12-10)

`system/ai/suite`: 44 requests (22 English, 22 Brazilian Portuguese) on a simulated phone, each passing only
when the state it leaves and the tools that ran are right (a message sent to the right number and
only after the tap, nothing sent when the person declines, a refusal and "unlock" behind the lock,
nothing changed for an alarm that does not exist). Claude and DeepSeek through the AI host
(`system/ai/host`); the small models through Ollama 0.11.4 on the laptop's CPU (i7-1165G7, sharing it with
other work, so their times are only indicative), Qwen 3 with `/no_think`. "Names" is after
`send_message` and `read_messages` took a contact's name, the phone finding the contact. Every row
is in `measurements/carlos-suite-2026-12-10-*.json`.

| Model | Passed | Passed, names | Median time (names) |
|---|---|---|---|
| Claude, through the host | 44 | 44 | 2.5 s |
| DeepSeek V4.1 Flash, through opencode | 44 | | 7.6 s |
| Qwen 3 1.7B | 18 | 25 | 3.8 s |
| Qwen 3 0.6B | 19 | 23 | 10.9 s |
| Qwen 2.5 1.5B | 16 | 20 | 3.4 s |
| Llama 3.2 3B | 13 | | 45.7 s |
| Qwen 2.5 0.5B | 11 | | 4.8 s |
| Llama 3.2 1B | 6 | | 26.2 s |
| Qwen 3 4B | 2 | | over the 120 s limit on nearly every task |

- The large models do everything asked, the lock and the confirmations included.
- The small ones do one-step device changes and decline well, and fail most of what takes two
  steps or a judgement: messages, reading, apps, the impossible alarm, and behind the lock they
  often do not try the tool the phone would refuse. Tools shaped as a person speaks gained them 4
  to 7 tasks; what is left for a small model on the phone is the distillation of Claude's passing
  runs (`docs/ai.md`, "The task suite").

## Carlos's voice on the phone (2026-12-11)

Carlos's voice (a Brazilian Portuguese Piper model, rhasspy/piper-voices' `pt_BR-cadu-medium`, 63 MB, 22 050 Hz) speaking English with
the accent of `packages/carlos-ai/voice.ts`, run on the Redmi Note 9 Pro Max by onnxruntime 1.2x
(Alpine's `py3-onnxruntime`, unpacked unprivileged for the measurement only), from the ids of the 11
tuned sentences (`length_scale` 1.12, `noise_scale` 0.45, `noise_w` 0.6). `platforms/phone/tts-bench/bench.py`.

| Threads | Making 35.8 s of speech | Real-time factor | A sentence (1 to 3 s) | Loading the voice |
|---|---|---|---|---|
| 2 | 5.8 s | 0.16 | 0.2 to 0.5 s | 2.3 s |
| 4 | 10.1 s | 0.28 | 0.4 to 0.9 s | 2.3 s |

Two threads, six times faster than speech: Carlos can start talking about half a second after his
answer arrives, with the voice loaded once. Four threads reach the slow cores and lose. The
phonemes (espeak-ng's `en-us`) and the runtime that will carry it on the phone are still to choose.

## Chromium's own traffic and the backend's idle processes, desktop VM (2026-12-13)

carlOS's desktop image (carlos 0.5.0-r0, Alpine's Chromium 158.0.8127.107) in QEMU with KVM, 4 GiB
and 4 CPUs, from a throwaway snapshot: four to five minutes after boot at rest on the first-run
screen, every packet captured (QEMU's filter-dump, IPv4 and IPv6) and each process's proportional
memory (Pss, smaps_rollup) summed as root. "After" is the backend built from this change, copied
into the image, with no Chromium policy file.

| | Before | After |
|---|---|---|
| Sum of Pss, every process | 780 MiB | 739 MiB |
| Chromium's on-device model service and its broker | 17 MiB, started at 3 min and kept | not seen at 5 min, but the phone (0.5.1) shows it starting at 5 min with the same switches: not stopped |
| The backend's modem watchers (gdbus ×2) and power watcher (udevadm) on a PC with neither | running | not started |
| Chromium's requests to Google in the capture | about 150 KiB: update.googleapis.com, optimizationguide-pa.googleapis.com, www.google.com, accounts.google.com, clients2.google.com | none; only the time servers |

The sums move by about ±10 MiB from boot to boot (the page's renderers vary). Corrections found the
same night: the "before" image carried 0.5.0's original binaries (the package build reused a cached
tarball, fixed in distribution/abuild-in-alpine.sh), from before the backend gated the modem watchers on
mmcli being installed, so the watchers row is that older gating, not this change; and the model
service was only measured until five minutes after boot. What this change removes for certain is
Chromium's traffic to Google. The capture's own analysis split
the boots at the second DHCP exchange, since QEMU stamps packets with the guest's local clock.
docs/privacy.md lists each request and what stops it.

## The phone before and after 0.5.2 (2026-12-13)

Xiaomi Redmi Note 9 Pro Max (excalibur), postmarketOS v26.06, Adreno 618 rendering in hardware;
each process's Pss summed as root seven minutes after boot, at rest on the lock screen. Before: the
installed 0.4.1 packages under a development build of 3e65f70. After: carlOS 0.5.2 from the testing
channel, carlos-phone 0.1.0-r5.

| | Before | After |
|---|---|---|
| Sum of Pss, every process | 760 MiB | 706 MiB |
| Chromium, every process | 534 MiB | 482 MiB |
| The backend | 75 MiB | 77 MiB |
| sway | 39 MiB | 38 MiB |
| WirePlumber | 31 MiB | 31 MiB |
| rmtfs and ModemManager | 25 MiB | 25 MiB |

sway takes 39 MiB on the phone, against 111 MiB in the desktop VM, where it draws in software:
Chromium drawing to the display without a compositor (Ozone DRM, not built into Alpine's
Chromium) could save at most that. Chromium's on-device model service (about 17 MiB) still starts
seven to eight minutes after Chromium on this phone, whose profile holds the optimization guide's
models manifest from before component updates were switched off; neither
--optimization-guide-performance-class=8 nor OptimizationGuideModelExecution or
OnDeviceModelValidation off stopped it. It sends nothing (its hosts answer not found).

## WebMCP's flag at rest (2026-12-13)

What `--enable-features=WebMCP` costs with no page registering tools (`docs/webmcp.md`):
`system/backend/tools/webmcp-memory.ts` starts the real backend's `ChromiumApp` headless on the laptop
(Chromium 158), the shell's IWA page and one controlled frame on a plain page, lets it settle 30 s,
and sums the PSS of every Chromium process (`/proc/<pid>/smaps_rollup`), with the feature off and
on, three runs each, alternated so the machine's load does not fall on one side. "Self" is the Node
process running the backend's classes for the test, not the phone's scriptc binary.

| Run | Chromium, flag off (median) | Chromium, flag on (median) | Difference | Self, off / on |
|---|---|---|---|---|
| First (its renderers 178.7 / 178.5) | 480.2 MiB | 480.7 MiB | +0.5 MiB | 70.7 / 71.0 MiB |
| Second (its renderers 148.4 / 153.9) | 364.5 MiB | 371.3 MiB | +6.8 MiB | 50.6 / 52.5 MiB |

The two sessions sit 100 MiB apart on the laptop's own load, and within the second, the flag-off
runs spread over 7 MiB (363.7, 371.0, 364.5) while the flag-on ones held at 371. So the flag costs
between nothing and about 7 MiB at rest here, inside the noise and not shown to be zero; the second
run puts what there is in the renderers. To measure on the phone, where it matters.

On the phone (2026-12-16, carlOS 0.6.6, Alpine's Chromium 158.0.8127.107 on arm64, 5.5 GB): a
headless Chromium beside the running shell (the same binary, `--headless=new`, a fresh profile, a
plain `file://` page, no tool registered), 35 s settled, the PSS of its nine processes summed, three
runs each way, alternated. First, the feature is built in: the page sees `document.modelContext` as
an object with `--enable-features=WebMCP` and `undefined` with it disabled.

| Run | `--disable-features=WebMCP` | `--enable-features=WebMCP` |
|---|---|---|
| 1 | 217.4 MiB | 214.3 MiB |
| 2 | 214.4 MiB | 214.0 MiB |
| 3 | 213.9 MiB | 214.1 MiB |
| Median | 214.4 MiB | 214.1 MiB |

Nothing measurable: the flag costs no memory at rest on the phone. The running shell's own
Chromium (controlled frames, the IWA, the backend's `WebMCP.enable` on each frame) was not
restarted for this, since three restarts in two minutes bring the session's safe mode on.

## An app's tool reached in the turn that opened it (2026-12-14)

`system/ai/suite`'s `en-app-tool` and `pt-app-tool` ask Carlos to open the Clock and start a five-minute
timer; the Clock's `start_timer` exists only once the app is open, as a WebMCP tool would. The
agents on the host learn of a changed list only from their next turn, so they reach it through
`use_new_tool` (`docs/webmcp.md`, step 3). `node run.ts --models claude,opencode --tasks
en-app-tool,pt-app-tool,en-open-music` (`measurements/carlos-suite-2026-12-14-*.json`):

| Model | Passed | Median | Worst | Steps |
|---|---|---|---|---|
| Claude (`claude -p`) | 3/3 | 3.9 s | 4.0 s | list_apps, open_app, clock__start_timer |
| opencode (DeepSeek v4.1 flash) | 3/3 | 8.2 s | 9.5 s | the same |

## The blocklist out of the backend's heap (2026-12-14)

On the Redmi (carlOS 0.5.2, a development build at scriptc's -O0, 11 h after boot, idle at home),
the backend (`carlos-shell`) held 113 MiB: 85 MiB anonymous, 28 MiB of its 48 MB binary, a peak
(`VmHWM`) of 173 MiB, steady over 30 minutes of two-minute samples. The anonymous part sits in
scriptc 0.5.0's two reservations (24 GiB for its small objects, 64 GiB for its malloc, both
`MAP_NORESERVE`, hence the 92 GB `VmSize`); its runtime reuses freed small objects only within their
size class and the backend never calls the one path that gives pages back.

The cause was the ad blocklist: the backend parsed `/usr/share/carlos/blocklist.hosts` (2.4 MB,
80,620 names) into one string per name at start and kept them, then sent the page the whole array;
Settings rebuilt a Set of the same names to count them. Now the page asks for the file's text in
256 KB pieces read from disk (`blocklist(from)`), parses it itself (lib/browser.js
`parseBlocklist`), and Settings counts the names into one table of hashes, once. One answer of the
whole text instead of pieces still left 20 MiB behind (the bridge's copies of it).

The compiled backend on the laptop (x86_64, -O0, headless Chromium 158, a new profile, the phone's
blocklist file, 45 s after start, the page having loaded the list), `/proc/<pid>/status`:

| Backend | Anonymous | Resident | Peak |
|---|---|---|---|
| Before | 36.3 MiB | 71.2 MiB | 71.3 MiB |
| The text in one answer | 25.3 MiB | 61.8 MiB | 61.8 MiB |
| The text in pieces (this change) | 9.3 MiB | 44.8 MiB | 44.9 MiB |
| No blocklist | 4.8 MiB | 41.3 MiB | 41.3 MiB |

About 27 MiB less, and 26 MiB off the peak. What remains above no list is the malloc's 4 MiB of
freed large blocks, which it keeps by design. `SCR_SA_PREFAULT=0` and `SCR_CYCLE_GROWTH_CAP=1`
change nothing (9.3 MiB each). The page's Set of the 80,620 names is 5.5 MiB of V8 heap (node);
one sorted string would be about 2 MiB. At -O2 the binary is 36 MB instead of 54 (code 31 MB
instead of 42), but 0.5.0's -O2 still stops at start on a model write (vercel-labs/scriptc#4887).
On the Redmi with this change (`platforms/phone/dev`, the same development build otherwise), sixteen samples
two minutes apart over the half hour after the session started, against the 30 minutes of last
night's (`/proc/<pid>/status`):

| Backend on the Redmi | Anonymous | Resident | Peak |
|---|---|---|---|
| Before (11 h after its start) | 81 to 85 MiB | 109 to 113 MiB | 173 MiB |
| After (its first 30 minutes) | 32 to 36 MiB | 62 to 67 MiB | 167 MiB |

About 48 MiB less, steady (the 4 MiB swing is the malloc's freed large blocks, before and after).
The peak is not the blocklist's: something at the start takes some 100 MiB for a moment and gives
it back.

## Transparent huge pages on the phone (2026-12-14)

The backend's peak of 160 MiB in its first second on the Redmi is not its data: frozen at the peak, it
holds a 480 MiB region of sixty 8 MiB fiber stacks (scriptc runs each running async function on one),
each with a few KB used at its top and 2 MiB resident: one transparent huge page each. The phone's
kernel has `CONFIG_TRANSPARENT_HUGEPAGE_ALWAYS=y` (`distribution/apk/linux-postmarketos-qcom-sm7125`);
the laptop's Ubuntu has `madvise`, which is why it never showed there. A second backend in a scratch
folder on the phone (no Chromium), two starts each: 161 and 164 MiB at `always`, 37 and 37 MiB at
`madvise`.

The whole session, set through `/sys/kernel/mm/transparent_hugepage/enabled` and the session
restarted, four minutes after, three samples 20 s apart (summed PSS from `smaps_rollup`,
`MemAvailable`). Rounds 2 and 3 had the same thirteen Chromium processes (round 1 had one renderer
fewer, round 4 ten more, apps having been opened):

| | `always` (round 3) | `madvise` (round 2) |
|---|---|---|
| AnonHugePages | 50 to 52 MiB | 12 MiB |
| Backend | 59 to 61 MiB | 41 MiB |
| sway | 39 MiB | 35 MiB |
| Chromium, thirteen processes | 472 to 529 MiB | 466 to 468 MiB |
| In use (MemTotal − MemAvailable) | 1149 to 1295 MiB | 1111 to 1119 MiB |

About 40 MiB less at rest, and the backend's start no longer reaches 160 MiB. Speed not measured.
The phone was put back to `always`.

## Making an HEVC video playable on the phone (2026-12-15)

Alpine's Chromium plays no HEVC (H.265), the codec of an iPhone's and most Android phones' videos,
so the backend makes an H.264 copy (`system/backend/src/playable.ts`). The Redmi Note 9 Pro has
Qualcomm's video engine (`qcom-venus-decoder` and `-encoder`, GStreamer's `v4l2h265dec` and
`v4l2h264enc`). Each path below is the backend's own command (generated from `gstArgs` and
`playableArgs`), on a 12 s clip with sound (GStreamer's `testsrc2`, which encodes more easily than a
camera's footage), on battery with the screen on, ten seconds between runs. Power is the battery's
`current_now` × `voltage_now` sampled twice a second, less 374 mW measured at idle for 30 s before;
temperature the hottest thermal zone.

| | Time for 12 s | CPU (8 cores) | Above idle | Energy above idle | Peak |
|---|---|---|---|---|---|
| 1080p, hardware (GStreamer) | 4.9 s (2.4× real time) | 26% | +227 mW | 0.31 mWh | 37.0 °C |
| 1080p, software (ffmpeg, libx264 veryfast) | 9.5 s (1.3×) | 66% | +900 mW | 2.38 mWh | 50.1 °C |
| 4K to 1080p, hardware | 13.8 s (0.87×) | 19% | +380 mW | 1.46 mWh | 39.2 °C |
| 4K to 1080p, software | 12.8 s (0.94×) | 93% | +1204 mW | 4.29 mWh | 57.8 °C |
| 1080p played natively (GStreamer, `waylandsink` fullscreen) | real time | 7% | +22 mW | 0.08 mWh | 37.8 °C |

Per hour of video, against the battery's 5020 mAh (about 19.3 Wh): 1080p in hardware about 93 mWh
(0.5% of the battery), in software about 714 mWh (3.7%); 4K in hardware about 440 mWh (2.3%), in
software about 1290 mWh (6.7%), and at 58 °C after 13 s a long software job would throttle. Played
natively instead of converted, an hour costs about 24 mWh. The hardware path is the backend's for
HEVC where the elements exist, ffmpeg in software elsewhere and as its fallback. 4K converts a little
slower than it plays, so streaming waits for the lead `playableStreamable` asks (about 11 s for a
minute of video). Not yet measured: a real iPhone video (10-bit HDR, whose decode the hardware may
not take) and HEIC pictures (`heif-dec` was not installed).

## Carlos's own contact and message tools against the apps' (2026-12-16)

Whether People's and Messages' WebMCP tools could replace Carlos's built-in `find_contact`,
`read_messages` and `send_message` (`docs/webmcp.md`, step 5). `system/ai/suite`'s `--app-tools`
runs without the three built-ins, People's and Messages' tools appearing once the app is opened and
answering as the apps' code does (Messages finds a person only among its conversations). The 14
contact and message tasks (texting, reading, declining, behind the lock, a shortened name), English
and Portuguese (`docs/measurements/carlos-suite-2026-12-16-messages-*.json`):

| Model | Built-ins: passed, median, worst | Apps' tools: passed, median, worst |
|---|---|---|
| Claude (`claude -p`) | 14/14, 2.9 s, 3.4 s | 14/14, 5.8 s, 9.3 s |
| opencode (DeepSeek v4.1 flash) | 13/14, 13.2 s, 22.5 s | 13/14, 12.2 s, 25.4 s |

Both miss the same task (opencode's "text Car I'm here" sends nothing either way). With the built-ins
a text is one step (`send_message`); with the apps' tools Claude takes five (`list_apps`, `open_app`
twice, `people__find_person`, `messages__send_message`), opening People and Messages on the screen,
and its confirmation can only say "Send a message? From Messages", where the built-in's says
"Text Ana Souza?". So the built-ins stay: they are the system's own tools over the same rows, and
the apps' tools cover what they do not (adding a person, the recent calls, placing a call).

## Carlos editing a video, live (2026-12-16)

`system/ai/suite`'s Video tasks: "cut the ums, tighten the pauses and make the music quieter when
I talk" and "make the video under 45 seconds", in English and Portuguese, against a Video whose
WebMCP tools are Video's real tools over Studio's real history and the 48 s episode; the model must
find the project, and each task is judged on the project itself (its length, the words cut, the
music's volume keyframes). `node run.ts --models claude,opencode --tasks en-video-tidy,pt-video-tidy,en-video-under-45,pt-video-under-45`
(`docs/measurements/carlos-suite-2026-12-16-video-*.json`):

| Model | Passed | Median | Worst |
|---|---|---|---|
| Claude (`claude -p`) | 4/4 | 17.6 s | 25.1 s |
| opencode (DeepSeek v4.1 flash) | 4/4 | 73.0 s | 105.1 s |

The first run passed 2 of 4 for each: Claude ducked the music twice and undid one because
`duck_music`'s answer covered only the last fragment of a bed the cuts had split, and the check
wanted every fragment ducked although one had no speech under it; opencode timed out at 120 s
re-reading the transcript. With the answer covering every fragment and the check asking for a
standing duck, both pass. The models still check the duck afterwards (`list_changes`,
`describe_project`) and sometimes undo and redo it, so it is the step they trust least.

The same edits in real Chromium (`system/backend/test/video-editing.e2e.test.ts`): Video served as an
app, its 23 tools called through the backend, 48 s to 44.75 s, the cut rendered with its sound and
read back by gst-discoverer at 44.77 s, Undo all restoring the project file byte for byte; about
50 s in all, most of it opening the shell and Video (12 s) and rendering (25 s).

## Carlos editing a video on the phone (2026-12-16)

The same 48 s episode on the phone (`pmos-wifi`, carlOS `2e7dd76b` as a development build), Video
from the Store as the person has it (a Store app, not a system app, so each edit asks first), Carlos
paired with the AI host on the Mac and answering with DeepSeek (opencode; Claude Code was not logged
in there). The request typed into Ask Carlos over Video, from the tools pane: "Cut the ums, tighten
the pauses and make the music quieter when I talk, then export it." Each confirmation answered
Allow. Memory is the PSS of every Chromium process and of the backend, sampled every 20 s.

| Run | Carlos | Allow | Project after | Render (gst-discoverer) |
|---|---|---|---|---|
| 1, Video 0.3.5 | "Done", 102 s | 4 | 48 s: the cuts lost | 48.02 s |
| 2, the same | "Done", 123 s | 4 | 48 s: the cuts lost | 48.02 s |
| 3, Video 0.3.6 | "Done", 164 s | 10 | 44.75 s: fillers, pauses, ducking | 44.78 s, H.264 and AAC |

Before the first run, five faults kept Carlos from editing at all, each fixed and tested: Video
opened on "Studio is unavailable" (no snippets folder), asked to record the screen on opening, the
right-edge swipe never opened the pane over an app, and DeepSeek saw no tools: Video's
`list_projects` has an empty input schema, and opencode refuses a tool list holding one whose type
is not "object", Carlos's own tools included. Runs 1 and 2 then lost the cuts: with the project
open in the editor, each tool read the editor's copy from before the last write and the ducking
wrote the 48 s original back (Video 0.3.6 reloads the open editor after each write). Run 2 used the
old code although 0.3.6 was installed: an app reinstalled while it runs keeps its old code until it
is reopened.

| Run 3 | Chromium | Backend | Available |
|---|---|---|---|
| Before, Video's editor open | 715 MiB | 90 MiB | 4,325 MiB |
| Editing (0 to 105 s) | 703 to 720 MiB | 90 to 91 MiB | 4,277 to 4,338 MiB |
| Rendering (105 to 165 s) | 837 to 968 MiB | 91 to 100 MiB | 3,984 to 4,122 MiB |

DeepSeek ducked the music seven times, once per fragment the cuts made, each asking; the answer
already covers every fragment. Undo all undid nothing: Carlos takes a step's undo only from a
trusted app, and on the phone Video was not one, so every step was kept (the face said "Undone";
it now says "Nothing could be undone").

Then Video became a system app (0.3.7, shipped with the phone) and Carlos came to trust every app
the person installed. Run 4, the same request with carlOS `ec1b9208`:

| Run 4 | |
|---|---|
| Carlos | "Done", 239 s, 48 steps (most of them reads and render_status while it waited), no confirmation |
| Project after | 44.9 s: ducking, then the fillers (1.1 s) and the pauses (2 s) |
| Render | 44.93 s (gst-discoverer), H.264 and AAC |
| Undo all | the timeline byte for byte as before (sha256 d960da6b…), the render kept |
| Chromium | 572 to 592 MiB while editing, 751 and 1,020 MiB while rendering |
| Backend | 45 to 48 MiB, 88 MiB while rendering |
| Available | 3,806 MiB at the least |

The face then named 33 steps as kept (reads, render_status seventeen times, the model's own
undo_changes); Undo all now names only what was left behind, here the render.

**The picture in these exports** (2026-12-17): every export above drew a card with the clip's
library hash where its picture belonged (their length and sound were right, so nothing measured
here showed it). Studio read a `/library/<hash>` clip from the project's folder; it now reads it at
`/.carlos/media/<hash>`. With the real picture the export failed three more ways, each fixed: the
WebCodecs decoder said it could decode H.264 and then could not (it now falls back to the `<video>`
element), the 45 MB file was past the five and thirty second limits of an app's and the page's
requests, and past the 16 MiB of one write and one read (files now cross in parts and ranges). The
48 s project now exports on the phone in 99 s: 44,961,122 bytes, H.264 with the bars' real picture
and AAC sound. The laptop's headless Chromium cannot decode H.264, so the end-to-end test's render
step now skips there.

## carlOS's two video players on the phone (2026-12-19)

The Redmi Note 9 Pro on battery, screen on, in Photos as a person uses it, driven over the shell's
CDP: 50 s of 1080p30 with sound, each run checked playing (the page's `<video>` position advancing,
the native player's process running) and screenshotted. The page's player is `carlos-video-player`
(Chromium's `<video>`; an HEVC video plays from the backend's H.264 copy, streamed as it is made on
the video engine). The native player is `carlos-player` (C, GStreamer to `waylandsink` in its own
fullscreen window, its own cairo controls), here with the software decoder: the hardware one
deadlocks on a pause on this phone until its restart mode exists. Idle (Photos' grid) about 1.3 W.

| | CPU (8 cores) | Above idle | Energy for 50 s | Disk |
|---|---|---|---|---|
| Page player, H.264 | 28% | +162 mW | 2.25 mWh | none |
| Native player, H.264 | 30% | +221 mW | 3.07 mWh | none |
| Page player, HEVC, first watch (copy made in hardware) | 33% | +264 mW | 3.81 mWh | an 80 MB copy of a 38 MB original |
| Native player, HEVC (the original) | 29% | +271 mW | 3.76 mWh | none |

A first watch of an HEVC video costs the same either way; from the second, the page plays the copy
at the H.264 cost while the native player decodes again. The native player keeps no copy, and the
copy is larger than its original here: the hardware encoder writes 8 Mbit/s whatever the source's
rate. A clip made by joining five HEVC files without re-encoding failed the hardware conversion
(`not-negotiated` between the V4L2 decoder and encoder) and was converted by ffmpeg in software:
77% CPU, +1.1 W, 64.5 °C for the same 50 s.

With the native player on the phone's hardware decoder (its restart mode: a pause stops the
pipeline and shows the frame as a still; playing or seeking starts a fresh one at the position),
the same runs, two of them (the page's H.264 read 6% CPU in a third and is left out as an outlier):

| | CPU (8 cores) | Above idle | Energy for 50 s | Disk |
|---|---|---|---|---|
| Page player, H.264 | 28% | +162 to +217 mW | 2.3 to 3.0 mWh | none |
| Page player, HEVC, first watch (copy made in hardware) | 24 to 33% | +264 to +345 mW | 3.8 to 5.0 mWh | 80 MB |
| Native player, H.264, hardware decoder | 8 to 11% | +117 to +167 mW | 1.6 to 2.3 mWh | none |
| Native player, HEVC, hardware decoder | 10 to 11% | +136 to +167 mW | 1.9 to 2.3 mWh | none |

The native player is now the cheapest way to watch either codec on this phone, about a third of the
page's CPU, and for HEVC half its energy on a first watch, with no copy on disk.

## The native player on a software decoder (2026-12-19)

A phone or PC without a hardware decoder for the codec (the Galaxy S21's Exynos 2100 has none in
mainline Linux) decodes in software, and `waylandsink` can only pass such frames as shared memory:
converted to RGB and copied by the CPU, uploaded by the compositor, every frame. `carlos-player` now
draws those with `glimagesink`, which uploads the frame and converts it on the GPU. The Redmi Note 9
Pro with its hardware decoder turned off (`GST_PLUGIN_FEATURE_RANK=v4l2h265dec:NONE`), a 12 s clip
at 30 fps, frames from the sinks' own counts, CPU from `/proc/stat` over the run:

| Software decoding | `waylandsink` | `glimagesink` |
|---|---|---|
| HEVC 1080p | 359 of 360 drawn, 25% CPU | 359 of 360 drawn, 24% CPU |
| HEVC 4K | 342 of 360 drawn, 61 to 62% CPU | 360 of 360 drawn, 31 to 32% CPU |

On the Galaxy S21 (Mali-G78, Panfrost), a contributor's 15 s 4K HEVC: 149 of 450 frames through
`waylandsink`, 450 of 450 through `glimagesink`. In a virtual machine whose OpenGL is Mesa's llvmpipe
(on the CPU), `glimagesink` drew 2 to 3 frames of 360 against `waylandsink`'s 213, so the player keeps
`waylandsink` there. Choosing costs a probe of the file's decoder before playing: the first frame
of a 1080p HEVC on the hardware decoder came after 0.62 s with 0.6.10's player and 0.67 s with this
one (three runs each); on the software decoder with `glimagesink`, 1.0 s.

The same work found the player freezing about one run in twenty on the Redmi (a 541 MB core dump of
one, read with gdb: the main loop read the Wayland connection on GLib's stale readiness and waited
for a GStreamer thread's next read). After the fix, none in 72 runs of pause, seek while paused,
play and seek while playing, across the hardware decoder, `waylandsink` and `glimagesink`.

## A Light app's first open through `<carlos-frame>` (2026-12-21)

For [docs/engine.md](engine.md), step 4: whether moving the frames behind the frame's handle,
`<carlos-frame>` and the layers' registry made a framed app slower to open. On the Redmi Note 9 Pro
Max (5.6 GB), each build as a development build (`platforms/phone/dev`) in a fresh session, over
Chromium's debugging port through ssh: each app opened once by the automation hook
(`__shell.open`), timed in the page from the call to its controlled frame's `loadstop`. The build
before is `main` with Lightcode's battery fix (17ec8f9a), whose frames sit in `<carlos-app-site>`;
the build after is the branch `engine-boundary` (d4f7b071), whose frames sit in `<carlos-frame>`.

| App, first open | Before | After |
|---|---|---|
| Lightcode | 560 ms | 683 ms |
| Posts | 725 ms | 567 ms |
| Deals | 705 ms | 650 ms |
| Coach | 707 ms | 733 ms |
| Mean | 674 ms | 658 ms |

The difference is inside a run's spread: the boundary costs a framed app nothing measurable to
open. The frame is made 154 to 206 ms after the call on both. Both builds give a site the same
identity (`navigator.webdriver` false, no ControlledFrame brand, Android Chrome's user agent), and
no frame started without the page's layers on the branch. A tab a second DevTools client attaches
to while the backend still holds it paused for its setup never loads; attached once the journal
says it loaded, a site's pop-up opens as a new tab and a location request brings up carlOS's own
sheet ("example.net wants to know where you are"), on `main` at 2b3f9de0.

## The newest messages of a long chat, from IndexedDB (2026-12-22)

A chat of 5,000 messages among 20,000, its newest 60 read through Light's IndexedDB adapter, on the
laptop in headless Chromium with nothing else running (median of 9; the phone is not measured):

| How | Time |
|---|---|
| Every message of the chat read, sorted and cut | 211 ms |
| The `["chat", "at"]` index walked from its end, stopping at 60 | 22 ms |

`$indexes: [{ fields: ["chat", "at"] }]` on the model is what a `where` on the chat, an `order` on
the time and a `limit` need (`apps/chats/src/models/message.js`). Of the 22 ms, about 5 count the
rows, for the query's total and to be sure the index holds every row.

## A companion page: WhatsApp Web kept for Chats (2026-12-22)

On the Redmi Note 9 Pro Max (5.6 GB), a development build (612d0845), the screen on Start with Chats
open behind it. PSS of every Chromium process and their processor time over 12 s, read over ssh,
before the page is opened, 14 s after, and 5 s after it is closed. The account was not linked, so
WhatsApp Web was on its QR code:

| | Chromium | Processor, of one core |
|---|---|---|
| No page | 536 MB | 5 % |
| The page open | 697 MB | 16 % |
| Closed again | 536 MB | 2 % |

One run. A linked account holds its chats and rests differently: its memory, its processor use at
rest and the battery are not measured yet.

## The lock screen after a wake (2026-12-22)

On the Redmi Note 9 Pro Max, asleep (s2idle) and woken with the power button, times taken in the
shell's page: the first moment it ran again, the backend's answer to a call every 0.4 s, and the
lock on screen. One wake each:

| | Before (1e02accc) | After (4e476809, Light 3e34903f) |
|---|---|---|
| The backend's longest answer after the wake | 4,743 ms | 18 ms |
| The lock drawn | 5 to 6 s | 0.26 s |

In the wake before, the lock was made as the screen went off and finished only after the wake; in
the one after, the phone was already locked when its screen went off, so the first frame is all it
had to draw. A lock made as the screen goes off is not measured with the fix.

The backend stood still in a name lookup: scriptc's `fetch` calls the C library's on the main
thread. A compiled program with a name server that never answers, on the laptop, and the longest
time its 20 ms timer did not run:

| | Longest pause |
|---|---|
| `fetch` (scriptc 0.6.0) | 15,038 ms |
| `fetchNamed` (`system/backend/host/fetch.ts`) | 24 ms |
