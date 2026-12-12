# Porting carlOS to a device

**Status: draft, for review (2026-12-12).**

## Why

carlOS is the same shell and backend on a phone, a laptop or a PC, but everything around it — the kernel, the device tree, the panel, the modem, the codecs — is the machine's own, and the parts that make a phone a phone (a call waking it, sound reaching the earpiece, a text arriving over a sleeping modem) are each a small pile of hardware and kernel work that no build system guesses for you. This document is the checklist of what a device must provide, written so a person can hand it to their own agent and walk through it one item at a time, proving each on the device before moving on.

## How to use it

Everything here lives next to the device's own folder under [`phones/`](../phones/README.md), named `<vendor>-<codename>` ([`phones/README.md`](../phones/README.md)). That folder holds:

- `phone.json` — vendor, model, codename, family and chip, and for each Linux system tried its version, status, date checked and a `hardware` object keyed by the area ids in [`phones/catalogue.py`](../phones/catalogue.py) ([`phones/README.md`](../phones/README.md)).
- `README.md` — the facts, how to install, the generated hardware table, the fixes, the ways back, the dates.
- `devicetree/` — the phone's own device tree, when it needs one.
- `<area>/` — a fix for one area (`camera/`, `charging/`, …): patches, drivers, config, scripts.

The device package under [`packaging/apk/`](../packaging/apk/) turns the folder into something the phone installs: `carlos-<vendor>-<codename>` names the boot entry, ships the udev and WirePlumber rules, the services and the themes, and depends on the kernel and the base the phone needs (see the excalibur package, [`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD)). The one phone that works end to end is the Redmi Note 9 Pro Max (`excalibur`), and its folder is the example to copy: [`phones/xiaomi-excalibur/README.md`](../phones/xiaomi-excalibur/README.md) and [`phones/xiaomi-excalibur/phone.json`](../phones/xiaomi-excalibur/phone.json).

Work one area at a time. For each item below, read what carlOS needs, put it where the item says, then run the verification on the device and do not move on until it does what "works" describes. Record the result in `phone.json`'s `hardware` object and the README's table, and regenerate the catalogue with `python3 phones/catalogue.py`. A finding that holds for any phone goes in a [guide](../skills/carlos/references/guides/); what is specific to this phone stays in its folder ([`phones/README.md`](../phones/README.md), [`skills/carlos/references/gotchas.md`](../skills/carlos/references/gotchas.md)). Commands run on the device as root unless a step says otherwise; a phone is reached over SSH as in [`phone/PLAN.md`](../phone/PLAN.md).

## Boot and the kernel

**What carlOS needs** · a postmarketOS port for the phone (a `device-<vendor>-<codename>` package, firmware, a working bootloader chain), and a kernel built with carlOS's patches: the q6voice series for call audio, `qrtr-wake` so a call or a text wakes a sleeping phone, and whichever device patches the hardware needs (cameras, and any of the fixes below). The kernel package is [`packaging/apk/linux-postmarketos-qcom-sm7125/APKBUILD`](../packaging/apk/linux-postmarketos-qcom-sm7125/APKBUILD); its higher `pkgrel` replaces postmarketOS's own and follows it when postmarketOS moves.

**Where it goes** · the port's packages in the device package's `depends`; the patched kernel as its own `linux-*` APKBUILD in [`packaging/apk/`](../packaging/apk/), with `source=` naming the patches, the DTS and any out-of-tree drivers; the phone's own DTS under `devicetree/` and built into the kernel (the sm7125 package copies it into `arch/arm64/boot/dts/qcom/` and adds it to the Makefile, see its `prepare()`).

**How to verify** · `uname -r` and `/boot/config` match the package; `dmesg | grep -iE 'q6voice|qrtr|remoteproc|crash|fatal'` is clean; `cat /proc/device-tree/model` names this phone, not a sibling; the phone boots from the intended entry (`cat /boot/loader/entries/*.conf`, or the U-Boot menu). Works: the phone boots this kernel and this tree, repeatedly, and `ls /lib/modules/$(uname -r)/updates/` holds any module the port adds.

**Known pitfalls** · an unsupported variant of a supported family needs its bootloader to pick the right tree; excalibur's U-Boot matches `androidboot.hwname` and had to be patched (`hwname=joyeuse` → `hwname=excalib`) ([`phones/xiaomi-excalibur/README.md`](../phones/xiaomi-excalibur/README.md), [`gotchas.md`](../skills/carlos/references/gotchas.md)). Plymouth can hang a family's display: `plymouth.enable=0` ([`gotchas.md`](../skills/carlos/references/gotchas.md)). The kernel's own tree may describe a sibling's hardware; check `/proc/device-tree/model` before trusting a sensor or a connector. Build modules on the phone against the package's exact source and config and put them in `updates/` ([`gotchas.md`](../skills/carlos/references/gotchas.md)).

## Display and touch

**What carlOS needs** · a panel the kernel drives (DSI, or `simpledrm` exposing `Unknown-1`) with a mode in `/sys/class/drm`, and a touchscreen on `/dev/input`. The session finds the connected panel itself and maps touch to it ([`phone/session.sh`](../phone/session.sh)).

**Where it goes** · the panel and touch nodes in the device tree; no carlOS file for the common case. The session scans `/sys/class/drm/card*-DSI-*/status` for the first connected DSI connector and its first mode, and falls back to the single connected connector when the panel is not a DSI one, so a non-DSI panel is still mapped ([`phone/session.sh`](../phone/session.sh)).

**How to verify** · `swaymsg -t get_outputs` (inside the session) lists the panel, connected and active, at the right mode; `cat /proc/bus/input/devices` shows a touchscreen (a name with "touchscreen", `INPUT_PROP_DIRECT`, or multitouch without a mouse handler, as [`shell/host/form.ts`](../shell/host/form.ts) reads it); a tap opens Start. Works: the screen shows the shell upright and a tap lands where the finger touched.

**Known pitfalls** · the connector is not always `DSI-1`, and a `simpledrm` panel appears as `Unknown-1` ([`phone/session.sh`](../phone/session.sh)); the session tolerates both. `Atomic commit failed: Resource busy` at start is page-flip contention, not a failure ([`gotchas.md`](../skills/carlos/references/gotchas.md)).

## Keys and buttons

**What carlOS needs** · a power key the compositor can bind, and volume up/down reaching XKB as `XF86AudioRaiseVolume` / `XF86AudioLowerVolume`. The physical power key may come as `KEY_POWER` (`XF86PowerOff`) or as `KEY_WAKEUP` (`XF86WakeUp`); the session binds both to the same short-press/hold handler ([`phone/session.sh`](../phone/session.sh)).

**Where it goes** · key codes in the device tree or the kernel's gpio-keys; the bindings are already in the session's generated sway config, so a device needs nothing unless its keys arrive under other names (to confirm per device). Volume down plus power takes a screenshot, and holding power opens the power sheet ([`phone/session.sh`](../phone/session.sh)).

**How to verify** · `cat /proc/bus/input/devices` and `evtest` (or `libinput debug-events`) show the key codes; in the session, a short power press turns the screen off and on, a hold opens the power sheet, the volume keys step the sink, and power plus volume down writes a screenshot to `~/Pictures`. Works: all four behave as on the excalibur.

**Known pitfalls** · `KEY_WAKEUP` instead of `KEY_POWER` (the S21 is one: `XF86WakeUp`) — the session binds both ([`phone/session.sh`](../phone/session.sh)). Without the session's `elogind-inhibit --what=handle-power-key`, logind powers the phone off on a short press ([`phone/session.sh`](../phone/session.sh)). Holding power long still powers off in hardware (the PMIC's reset), by design.

## The session's scale

**What carlOS needs** · a panel whose first mode is at least 540 pixels wide, so the session can show a 540-logical-pixel screen and the shell zoom its page back to the phone's 360. Chromium will not make an installed app's window narrower than 500 CSS px ([`phone/session.sh`](../phone/session.sh), [`gotchas.md`](../skills/carlos/references/gotchas.md)).

**Where it goes** · nothing per device: the session computes `scale = width / 540` from the panel's mode and sets `output <panel> scale <scale>` ([`phone/session.sh`](../phone/session.sh)). A 1080-wide panel gives scale 2; a 720-wide one, 1.333. Any other screen (a PC, a VM) keeps its own size.

**How to verify** · `swaymsg -t get_outputs` shows the scale; in a tab, `window.innerWidth` and `devicePixelRatio` show the shell's 360 logical pixels. Works: the shell fills the panel, no horizontal scroll, and a page sees 360 CSS px wide (the excalibur's `360x753`, ratio 2, as in [`phone/PLAN.md`](../phone/PLAN.md)).

**Known pitfalls** · a panel narrower than 540 makes this impossible; `--force-device-scale-factor` renders wrong on Wayland, so scale in the compositor ([`gotchas.md`](../skills/carlos/references/gotchas.md)). Chromium's own minimum is the reason for the 540/360 split, not a design choice.

## Modem data

**What carlOS needs** · a Qualcomm modem brought up by `remoteproc`, with `rmtfs` (EFS) and an upstream `tqftpserv` ≥ 1.3 (the packaged 1.1.1 keeps the modem offline), ModemManager with the phone's quick suspend/resume, and the IPA kept out of runtime suspend where it hangs mobile data ([`phones/xiaomi-excalibur/README.md`](../phones/xiaomi-excalibur/README.md), [`skills/carlos/references/guides/qualcomm-modem-debugging.md`](../skills/carlos/references/guides/qualcomm-modem-debugging.md)).

**Where it goes** · the modem and its firmware in the device package's `depends`; upstream `tqftpserv` as a build or a service override ([`skills/carlos/references/guides/qualcomm-modem-debugging.md`](../skills/carlos/references/guides/qualcomm-modem-debugging.md)); the IPA rule as a udev drop-in in the device package (excalibur's `92-carlos-xiaomi-excalibur-ipa.rules`, [`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD)); mobile data in [`packaging/apk/carlos-phone/APKBUILD`](../packaging/apk/carlos-phone/APKBUILD) (`mobile-data.nmconnection`).

**How to verify** · `qmicli -d qrtr://0 -p --uim-get-card-status` shows the card ready; `qmicli -d qrtr://0 -p --dms-get-operating-mode` reaches `online`; `mmcli -m <n>` reports a registered operator and LTE; `ping -c3 1.1.1.1` and a name resolve. Works: LTE with IPv4 and IPv6 that reconnects after a reboot (the excalibur's ~28 Mbit/s down).

**Known pitfalls** · `online` refused with `DeviceNotReady` usually means `tqftpserv`'s `/readwrite` files stay 0 bytes; reset from `offline` and wait ~25 s, and compare with an OS where it works ([`skills/carlos/references/guides/qualcomm-modem-debugging.md`](../skills/carlos/references/guides/qualcomm-modem-debugging.md), [`gotchas.md`](../skills/carlos/references/gotchas.md)). The IPA's runtime suspend can hang data and every network change; keep it from suspending. The `qrtr0` MTU warning and `50-dns-filter.sh` failure are harmless.

## SMS

**What carlOS needs** · the modem's messaging service over ModemManager, read and sent through `mmcli`, and no other daemon taking the messages first. The backend's SMS provider reads the modem's rows and sends one; it never deletes what the modem holds ([`shell/src/providers/sms.ts`](../shell/src/providers/sms.ts)).

**Where it goes** · nothing per device beyond the modem working (above); the provider is in the backend. Chatty, wherever its daemon runs, must not move messages off the modem ([`skills/carlos/references/guides/qualcomm-modem-debugging.md`](../skills/carlos/references/guides/qualcomm-modem-debugging.md)).

**How to verify** · `mmcli -m <n> --messaging-list-sms` lists messages; send one with `mmcli -m <n> --messaging-create-sms text='…'` and see it arrive on another phone; receive one and see it in Messages. Works: SMS both ways, pushed rather than found by polling ([`docs/people-calls-messages.md`](people-calls-messages.md)).

**Known pitfalls** · `mmcli -J` prints flat keys (`"modem.messaging.sms"`), and timestamps can end in `-03`, which `Date.parse` rejects ([`gotchas.md`](../skills/carlos/references/gotchas.md), [`skills/carlos/references/guides/qualcomm-modem-debugging.md`](../skills/carlos/references/guides/qualcomm-modem-debugging.md)). A message in state `receiving` is a multipart one still arriving. Chatty deletes what it takes ([`gotchas.md`](../skills/carlos/references/gotchas.md)).

## Calls

Call audio is the longest chain and the one that fails silently. Go in this order.

**What carlOS needs** · in order:

1. **The q6voice kernel drivers.** A patch series (generic for Qualcomm's q6 DSP phones, from the msm8916-, msm8953- and sdm670-mainline series) that adds the DSP's voice services and its codec-DMA ports. postmarketOS's kernels do not carry it; carlOS's `q6voice.patch` does ([`packaging/apk/linux-postmarketos-qcom-sm7125/APKBUILD`](../packaging/apk/linux-postmarketos-qcom-sm7125/APKBUILD)).
2. **The device tree's voice services and link.** The MVM, CVS and CVP services, and a `VoiceMMode1` dai-link, so the card gains the voice PCM ([`packaging/apk/linux-postmarketos-qcom-sm7125/APKBUILD`](../packaging/apk/linux-postmarketos-qcom-sm7125/APKBUILD)).
3. **`q6voiced` opening the card's `VoiceMMode1` PCM.** Its number differs per card; find it by name in `/proc/asound/pcm`, not by number. On the excalibur it is PCM 6 (`hw:0,6`), set in the device package's `/etc/conf.d/q6voiced` (`q6voice_card=0`, `q6voice_device=6`) ([`packaging/apk/carlos-xiaomi-excalibur/q6voiced.conf`](../packaging/apk/carlos-xiaomi-excalibur/q6voiced.conf), [`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD)).
4. **The uplink's DSP chain set to the plain one.** `VoiceMMode1 TX Topology` `0x10F70` (69488); the default single-mic echo canceller (`0x10F71`) sends silence without the phone's calibration, and the chain is read when the voice session starts, so set it with the routes ([`shell/src/calls.ts`](../shell/src/calls.ts)).
5. **The routes switched on before the call is active.** The voice stream refuses to open while no route reaches it, so the mixer's routes go on as soon as there is a call, before it is answered ([`shell/src/calls.ts`](../shell/src/calls.ts)).
6. **The device's own mixer sequences.** The earpiece, the loudspeaker and the microphone are routed by control sequences taken from Android's `mixer_paths*.xml` for the phone (the `handset`, `speaker` and `voice-handset` paths) and translated to mainline control names ([`shell/src/calls.ts`](../shell/src/calls.ts); to confirm the per-device XML path for a new phone).

**Where it goes** · items 1–2 in the kernel package; item 3 in the device package (the `q6voiced` config and `depends="… q6voiced q6voiced-openrc …"`); items 4–6 today in the backend, in [`shell/src/calls.ts`](../shell/src/calls.ts) (`AUDIO_ON`, `EARPIECE_ON`, `SPEAKER_ON`, `MUTE_CONTROL`), which is what the proposal at the end moves to a per-device file. The device package also enables `q6voiced` at boot (its post-install runs `rc-update add q6voiced default`, [`packaging/apk/carlos-xiaomi-excalibur/carlos-xiaomi-excalibur.post-install`](../packaging/apk/carlos-xiaomi-excalibur/carlos-xiaomi-excalibur.post-install)).

**How to verify** · `/proc/asound/card0/pcm6p/info` names `VoiceMMode1` (or whatever PCM your `q6voiced.conf` points at); `rc-service q6voiced status` is started; `amixer -c 0 sget "VoiceMMode1 TX Topology"` reads `69488`; place a call with `mmcli -m any --voice-create-call --number=…` and answer it. Works: sound both ways on the loudspeaker, and switching to the earpiece routes it there (the excalibur's call audio works on the loudspeaker, 2026-12-11; the earpiece is not routed yet, [`phones/xiaomi-excalibur/phone.json`](../phones/xiaomi-excalibur/phone.json)).

**Known pitfalls** · the PCM number differs per card — look it up by name. The default echo canceller is silent without calibration. With no route, the voice stream will not open at all. On a WCD937x codec the left SoundWire port's `HPHL Switch` must be set **last**, or the earpiece stays silent, and `EAR_PA Volume` counts down (0 loudest, 4 unity) ([`shell/src/calls.ts`](../shell/src/calls.ts)). q6voice is not in postmarketOS's kernels ([`gotchas.md`](../skills/carlos/references/gotchas.md)). Which of the mixer controls a given codec exposes must be read from that phone's Android `mixer_paths*.xml` (to confirm per phone).

## Audio

**What carlOS needs** · a working ALSA UCM sequence for the card (or the amplifier stays muted), the card opened in the sample width the kernel's ADSP path can actually move, the microphones' SoundWire ports switched on, and any phone-specific gain set. Bluetooth audio comes through PipeWire's BlueZ SPA.

**Where it goes** · the UCM sequence is alsa-utils' own udev rule (a dependency, not carlOS's file); the sample width is a WirePlumber rule in the device package (`50-carlos-xiaomi-excalibur.conf`, [`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD)); the bottom microphone's port is a udev rule (`91-carlos-xiaomi-excalibur-mic.rules`); the speaker gain is raised, never lowered, in the session on that card only ([`phone/session.sh`](../phone/session.sh)). PipeWire, WirePlumber, `pipewire-spa-bluez`, `pipewire-alsa` and `pipewire-pulse` come from [`packaging/apk/carlos-base/APKBUILD`](../packaging/apk/carlos-base/APKBUILD).

**How to verify** · `aplay` a 16-bit file and hear it; `arecord` and see a non-zero waveform; `wpctl status` lists the devices and a default sink; raise and lower the volume; plug headphones and hear the sink switch; pair a Bluetooth headset and hear it. Works (on the excalibur): speaker (TAS2562) and bottom microphone in 16-bit; in 24-bit this kernel's ADSP plays and records silence, so carlOS opens the card in 16-bit; the bottom microphone records zeros until its SoundWire port (`ADC1 Switch`) is on ([`phones/xiaomi-excalibur/README.md`](../phones/xiaomi-excalibur/README.md)).

**Known pitfalls** · 24-bit is PipeWire's default and plays silence on this ADSP path — a WirePlumber rule forces 16-bit. Without the UCM boot sequence the amplifier stays at −110 dB ([`phones/xiaomi-excalibur/README.md`](../phones/xiaomi-excalibur/README.md)). PipeWire never switches the microphone's SoundWire port, so a udev rule does. The speaker is quiet at its default gain; Linux has no speaker protection, so do not raise it past what sounds right (excalibur: 22 of 28 steps, [`phone/session.sh`](../phone/session.sh), [`gotchas.md`](../skills/carlos/references/gotchas.md)). Earpiece, headphones and the top microphone were untested on the excalibur.

## The SIM's contacts

**What carlOS needs** · ModemManager has no phonebook, so the SIM's contacts are read directly over QMI: `qmicli --uim-read-record` reads `EF_ADN` and the USIM phonebook, as root. The backend's phonebook reader sits beside its SIM code (to confirm: [`shell/src/sim-phonebook.ts`](../shell/src/sim-phonebook.ts)).

**Where it goes** · the backend; the device needs only a working UIM (the card seen by `qmicli`) and root, which the phone has.

**How to verify** · `qmicli -d qrtr://0 -p --uim-get-card-status` shows the card ready; `qmicli -d qrtr://0 -p --uim-read-record` (with the record/session arguments the version needs; to confirm the exact invocation) lists the SIM's names and numbers; the People app shows them. Works: the contacts stored on the SIM appear, read-only.

**Known pitfalls** · ModemManager will not list them; reading needs root. `qmicli --uim-read-record` across USIM records is verbose — check the adapter/application ids the card reports first (to confirm).

## Suspend and wake

**What carlOS needs** · `s2idle` that survives four things, each fixed in carlOS: the ADSP's FastRPC daemons (`hexagonrpcd`) stopped before the suspend or the ADSP crashes and takes the sound card; a Qualcomm Bluetooth controller's driver detached when its firmware has crashed, or its suspend step fails every suspend; ModemManager started with `--test-quick-suspend-resume` so it keeps the modem registered over sleep; and the `qrtr-wake` kernel patch, because the modem's link interrupt is never a wake source (`IRQF_NO_SUSPEND`) and is not routed through the PDC, so messages from the voice and SMS services are what wake the system ([`phones/xiaomi-excalibur/phone.json`](../phones/xiaomi-excalibur/phone.json), [`phone/session.sh`](../phone/session.sh)).

**Where it goes** · `qrtr-wake.patch` in the kernel package; the FastRPC stop and the Bluetooth detach in the sleep hook `carlos-sleep` from [`packaging/apk/carlos-phone/APKBUILD`](../packaging/apk/carlos-phone/APKBUILD); the ModemManager D-Bus activation file `org.freedesktop.ModemManager1.service` in the same package; the 30 s auto-suspend loop in the session ([`phone/session.sh`](../phone/session.sh)).

**How to verify** · `cat /sys/power/mem_sleep` includes `s2idle`; `loginctl suspend` and wake with the power key; `dmesg` after resume is clean; with the modem up, call the phone or send it a text while it sleeps and see it ring or wake. Works (excalibur): a call wakes the phone and rings; the auto-suspend waits 30 s of screen-off and yields to sound, a call, an upgrade and an ssh login ([`phone/session.sh`](../phone/session.sh), [`phones/xiaomi-excalibur/phone.json`](../phones/xiaomi-excalibur/phone.json)).

**Known pitfalls** · a crash of the ADSP at resume takes the sound card until a reboot; a crashed Bluetooth controller fails every suspend; a bare (D-Bus activated) ModemManager turns the modem off before each suspend. Without `qrtr-wake`, nothing wakes the phone for a call or a text.

## Charging and battery

**What carlOS needs** · a USB-C port that can sink, so a USB-C charger turns on (many family trees make it `source`-only), and a battery the kernel reports. There may be no mainline charger driver; the phone then charges at the chip's defaults, without fast charging and without a status ([`skills/carlos/references/guides/charging-without-a-driver.md`](../skills/carlos/references/guides/charging-without-a-driver.md), [`phones/xiaomi-excalibur/charging/README.md`](../phones/xiaomi-excalibur/charging/README.md)).

**Where it goes** · the connector block in the device tree (`&pm6150_typec`, dual-role, preferring sink; excalibur overlays it at first boot from `usb-c.dtso` and names it in the boot entry, [`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD)); UPower's `CriticalPowerAction=Suspend` with `AllowRiskyCriticalPowerAction=true` in the main `/etc/UPower/UPower.conf` so a flat phone on its charger does not boot-loop ([`phones/xiaomi-excalibur/charging/README.md`](../phones/xiaomi-excalibur/charging/README.md)); the power-saver profile through tuned-ppd.

**How to verify** · `/sys/class/typec/port0/power_role` reads `[sink]` (or the connector's `port_type` reads `dual`); `upower -d` shows a battery with capacity and voltage; charging a while shows the percentage rise. Works (excalibur): charges from a USB-C charger at about 0.75 A with the screen on; capacity and voltage read, status "Unknown".

**Known pitfalls** · a source-only port makes a USB-C charger do nothing; a PC port is near break-even. There is no fast charging and no charging status without a driver. `current_now` is unreliable; trust capacity and voltage over time and use `current_now` only for its sign ([`gotchas.md`](../skills/carlos/references/gotchas.md)). A flat battery can boot-loop UPower's power-off with the charger's power-on ([`gotchas.md`](../skills/carlos/references/gotchas.md)).

## Camera

**What carlOS needs** · every sensor node the device tree lists must bind, because `qcom-camss` registers `/dev/media0` only when all of them do; a sensor with no driver must be disabled, with its CAMSS endpoint. The kernel may need sensor drivers, a CSIPHY fix and probe retries; a script may need to rebind the sensors after a missed first read ([`phones/xiaomi-excalibur/README.md`](../phones/xiaomi-excalibur/README.md), [`skills/carlos/references/guides/mainline-camera.md`](../skills/carlos/references/guides/mainline-camera.md)).

**Where it goes** · drivers and fixes in the kernel package (`gc8034.c`, `camss-csiphy-fix.patch`, `s5k5e9-probe-retry.patch`, [`packaging/apk/linux-postmarketos-qcom-sm7125/APKBUILD`](../packaging/apk/linux-postmarketos-qcom-sm7125/APKBUILD)); the phone's tree in `devicetree/`; the rebind script and service in the device package (`camera-reprobe`, `carlos-camera-reprobe`, [`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD)); `pipewire-spa-libcamera` from [`packaging/apk/carlos-base/APKBUILD`](../packaging/apk/carlos-base/APKBUILD).

**How to verify** · `dmesg` shows each sensor detected; `ls /dev/media0`; `cam -l` lists the cameras; `cam -c1 --capture=8 --stream role=still --file=frame#.ppm` writes frames; in a tab, `getUserMedia` gives video. Works (excalibur): the 8 MP ultrawide on GC8034 units and the 5 MP macro capture; main, depth and front do not.

**Known pitfalls** · one unbound sensor hides them all; a sibling's tree describes the sibling's cameras. Test a changed tree from a second boot entry before trusting it. Build modules on the phone against the package's source. The frame size, rotation (270) and file count have their own notes in the phone's README ([`phones/xiaomi-excalibur/README.md`](../phones/xiaomi-excalibur/README.md)).

## Sensors (proximity, light, rotation)

**What carlOS needs** · the accelerometer (rotation) and the proximity sensor (the screen during a call) exposed over IIO and read by `iio-sensor-proxy`; an ambient-light sensor if the panel uses it. [`packaging/apk/carlos-base/APKBUILD`](../packaging/apk/carlos-base/APKBUILD) ships a udev rule that enables the proximity sensor and depends on `iio-sensor-proxy`.

**Where it goes** · the sensors in the device tree and drivers; the udev rule `90-iio-sensor-proxy-proximity-sensor-enable.rules` in [`packaging/apk/carlos-base/APKBUILD`](../packaging/apk/carlos-base/APKBUILD); no per-device file for a standard IIO part.

**How to verify** · `ls /sys/bus/iio/devices/`; `monitor-sensor` reports orientation and, near a face, proximity; rotating the phone rotates the shell; a call turns the screen off at the ear. Works: rotation follows the device and proximity blanks the screen during a call.

**Known pitfalls** · on the excalibur the sensor service runs but rotation was untested, and proximity was only "detected" ([`phones/xiaomi-excalibur/phone.json`](../phones/xiaomi-excalibur/phone.json)) — verify rather than assume. A sensor with no mainline driver needs one before any of this (to confirm per phone).

## GNSS

**What carlOS needs** · the modem's GNSS engine unlocked and a fix obtained; carlOS does this in the `carlos-gnss` service ([`packaging/apk/carlos-phone/APKBUILD`](../packaging/apk/carlos-phone/APKBUILD), [`phones/xiaomi-excalibur/phone.json`](../phones/xiaomi-excalibur/phone.json)).

**Where it goes** · `carlos-gnss.initd` in [`packaging/apk/carlos-phone/APKBUILD`](../packaging/apk/carlos-phone/APKBUILD); the modem's GNSS support in firmware (the device package's `depends`).

**How to verify** · `mmcli -m <n> --location-status` shows capabilities enabled; `qmicli -d qrtr://0 -p --loc-get-nmea-types` (or the version's GNSS call; to confirm) starts a session; Locations shows a fix, indoors too on the excalibur. Works: a position in Locations.

**Known pitfalls** · the engine is locked until `carlos-gnss` unlocks it; the exact `qmicli` invocation differs by version (to confirm). Fingerprint is not part of this and cannot work where TrustZone reads the sensor ([`phones/xiaomi-excalibur/phone.json`](../phones/xiaomi-excalibur/phone.json)).

## Haptics

**What carlOS needs** · a vibration motor driven by the kernel (on the excalibur a DRV2624) and a feedbackd theme whose events move it; the default theme's 7 ms pulse is too faint for some motors, so the device package ships a stronger theme ([`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD), [`packaging/apk/carlos-xiaomi-excalibur/xiaomi,excalibur.json`](../packaging/apk/carlos-xiaomi-excalibur/xiaomi,excalibur.json)).

**Where it goes** · the driver in the device tree/kernel; the theme at `/usr/share/feedbackd/themes/<vendor>,<codename>.json` in the device package; `feedbackd` in the base and the package's `_pmb_groups="feedbackd"` ([`packaging/apk/carlos-phone/APKBUILD`](../packaging/apk/carlos-phone/APKBUILD)).

**How to verify** · `fbcli -E phone-incoming-call` (and the device's other events) moves the motor; a ring or a tap vibrates. Works: the motor moves for the shell's and feedbackd's events, and silent mode keeps it still.

**Known pitfalls** · a faint default theme is the common case; the theme must name the phone's events for the motor to move ([`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD)).

## Bluetooth and Wi-Fi

**What carlOS needs** · Wi-Fi up first; on a combo chip (the WCN399x) Bluetooth's firmware shares the chip and must be set up after Wi-Fi's, once `wlan0` exists, or its first command times out and its firmware crashes. `bluez` and `pipewire-spa-bluez` drive it ([`phones/xiaomi-excalibur/README.md`](../phones/xiaomi-excalibur/README.md), [`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD)).

**Where it goes** · firmware and drivers in the device package's `depends`; the after-Wi-Fi setup in `carlos-bluetooth` and the `carlos-hci-uart.conf` modprobe drop-in ([`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD)); `bluez`, `bluez-openrc`, Wi-Fi backends and `pipewire-spa-bluez` from [`packaging/apk/carlos-phone/APKBUILD`](../packaging/apk/carlos-phone/APKBUILD) and [`packaging/apk/carlos-base/APKBUILD`](../packaging/apk/carlos-base/APKBUILD).

**How to verify** · `nmcli device status` shows `wlan0` connected; `bluetoothctl show` reports the controller powered and discoverable, and a scan finds devices; a Bluetooth headset pairs and plays through PipeWire. Works (excalibur): Wi-Fi works; Bluetooth works once set up after Wi-Fi (8 boots of 8 with the after-Wi-Fi service).

**Known pitfalls** · set up at its first chance, Bluetooth timed out on about one boot in three and its firmware crashed a minute later, failing every suspend until a reboot; the after-Wi-Fi setup avoids this, and `carlos-sleep` detaches a crashed controller so suspend still works ([`phones/xiaomi-excalibur/README.md`](../phones/xiaomi-excalibur/README.md), [`phone/session.sh`](../phone/session.sh)). With no Bluetooth stack driving it, it also crashes a minute after setup.

## Storage

**What carlOS needs** · a `userdata` partition the image can grow into, a system partition that fits the build, and enough space for the browser profile and the person's files; on an A-only phone there is one system slot, so Linux replaces Android ([`phones/xiaomi-excalibur/README.md`](../phones/xiaomi-excalibur/README.md)).

**Where it goes** · the partition layout from the port's `deviceinfo`; the growth step `carlos-xfs-growfs` (a stand-in for postmarketOS's, in [`packaging/apk/carlos-phone/APKBUILD`](../packaging/apk/carlos-phone/APKBUILD)); a tmpfs of the right size in [`packaging/apk/carlos-base/APKBUILD`](../packaging/apk/carlos-base/APKBUILD).

**How to verify** · `df -h /` and `df -h /home` show the expected sizes after first boot; `mount` shows the root and data as intended; the shell runs and writes its profile. Works: the root grows to fill the partition on first boot and survives a reboot.

**Known pitfalls** · A-only phones cannot dual boot; a dynamic-partition layout needs `super`; never swap `boot` and `cache` on these Xiaomi phones ([`gotchas.md`](../skills/carlos/references/gotchas.md)).

## The device package itself

**What carlOS needs** · a package named `carlos-<vendor>-<codename>` that contains everything the phone must have beyond the common base: the boot entry and the phone's device tree, the udev rules, the WirePlumber rule(s), the modprobe drop-ins, the services and their `/etc/init.d` scripts, the feedbackd theme, and the `q6voiced` config; it depends on the kernel, the base and the portable pieces. The excalibur's is the model: [`packaging/apk/carlos-xiaomi-excalibur/APKBUILD`](../packaging/apk/carlos-xiaomi-excalibur/APKBUILD).

**Where it goes** · `packaging/apk/carlos-<vendor>-<codename>/`: `APKBUILD`, the files it installs (`source=`), the install scripts (`.post-install`, `.post-upgrade`, `.post-deinstall`) and any file trigger (excalibur re-applies its tree when `/boot/dtbs/qcom` changes). What every phone gets is in [`packaging/apk/carlos-phone/APKBUILD`](../packaging/apk/carlos-phone/APKBUILD) and [`packaging/apk/carlos-base/APKBUILD`](../packaging/apk/carlos-base/APKBUILD): the session, the services, mobile data, the sleep hook, the firewall, the audio stack. Do not repeat those per device.

**How to verify** · `apk info -L carlos-<vendor>-<codename>` lists the expected files; `rc-service <each service> status` is started; `apk audit` is clean; a fresh image boots into carlOS with the phone's fixes already in place. Works: install the package on a fresh port and every item above passes without hand edits.

**Known pitfalls** · a postmarketOS package update can overwrite a local fix; keep the device package's `pkgrel` above the official one and check the boot entry after updates ([`gotchas.md`](../skills/carlos/references/gotchas.md)). Name the package for the codename, not the marketing name ([`phones/README.md`](../phones/README.md)).

## The catalogue entry

**What carlOS needs** · a `phones/<vendor>-<codename>/` folder with `phone.json` (vendor, model, codename, family, chip; each system's version, status, date and `hardware` by area) and a `README.md` whose hardware table sits between `<!-- HARDWARE:START/END -->`, plus any `devicetree/` and `<area>/` folders ([`phones/README.md`](../phones/README.md), [`phones/xiaomi-excalibur/phone.json`](../phones/xiaomi-excalibur/phone.json)).

**Where it goes** · the folder; the area ids and statuses come from [`phones/catalogue.py`](../phones/catalogue.py), the single source of truth (display, touch, gpu, wifi, bluetooth, modem, audio, charging, battery, suspend, usb, cameras, sensors, gps, buttons; works, partial, broken, reported, untested). Name the phone by codename; leave out serial numbers, IMEIs and phone numbers ([`phones/README.md`](../phones/README.md)).

**How to verify** · `python3 phones/catalogue.py` regenerates the tables with the phone in them and no diff elsewhere; the README's hardware block matches `phone.json`. Works: the catalogue shows the phone and its statuses, and every area has a status, not a blank.

**Known pitfalls** · marketing names collide; check the codename with `fastboot getvar product` ([`gotchas.md`](../skills/carlos/references/gotchas.md)). Put a finding for any phone in a guide, and only the phone-specific part in the folder.

## A laptop or PC, where it differs

**What carlOS needs** · no modem, no calls, no SMS, no SIM contacts, and none of the phone-only services should be required; the chassis, touch, keyboard and pointer decide the mode, and a machine that is not a phone runs the desktop mode. The form is read from `/etc/deviceinfo` or the firmware's SMBIOS chassis type, and the input devices from `/proc/bus/input/devices` ([`shell/host/form.ts`](../shell/host/form.ts)); what services exist is detected at run time (init, logind, network, audio, modem), not assumed ([`shell/host/platform.ts`](../shell/host/platform.ts)).

**Where it goes** · no device package for a laptop or PC in the phone sense; the firmware's SMBIOS or a `deviceinfo_chassis` names a laptop, desktop or convertible. The session finds no DSI panel and leaves the screen at its own size ([`phone/session.sh`](../phone/session.sh)); the auto-suspend loop runs on anything with a battery, so a laptop sleeps the same way ([`phone/session.sh`](../phone/session.sh)).

**How to verify** · `readForm`/`formMode` (through the backend's logs or `describe()`) reports `desktop`; `readPlatform` reports `modem no` when `mmcli` is absent; the shell draws the desktop layout; on a laptop with a battery, the screen-off timer suspends. Works: the same shell and backend, the desktop layout, no modem-dependent error.

**Known pitfalls** · here (to confirm): the cataloguing and the phone-only dependencies are not exercised on a laptop in this repository yet; treat the desktop-mode path as verified only by the code in [`shell/host/form.ts`](../shell/host/form.ts) and [`shell/host/platform.ts`](../shell/host/platform.ts) until a laptop runs it.

## Proposal: move the call mixer sequences into the device package

Today the earpiece, loudspeaker and microphone mixer sequences for a call live in the backend, in [`shell/src/calls.ts`](../shell/src/calls.ts), as `AUDIO_ON`, `EARPIECE_ON`, `SPEAKER_ON`, `MUTE_CONTROL` and the off lists, written for the excalibur's WCD937x codec. Every new phone would otherwise edit the backend, and a backend written once would carry every phone's controls. Instead, let the device package ship a small per-device file and let the backend read it:

`/usr/share/carlos/device/calls.json`:

```json
{
  "voicePcm": "VoiceMMode1",
  "uplink": {
    "topology": ["VoiceMMode1 TX Topology", "69488"]
  },
  "earpiece": {
    "on": [["RX_CODEC_DMA_RX_0 Voice Mixer VoiceMMode1", "1"], ["…", "…"]],
    "off": [["HPHL Switch", "0"], ["…", "…"]]
  },
  "speaker": {
    "on": [["TERT_MI2S_RX Voice Mixer VoiceMMode1", "1"]],
    "off": [["TERT_MI2S_RX Voice Mixer VoiceMMode1", "0"]]
  },
  "microphone": {
    "on": [["ADC1 Switch", "1"], ["…", "…"]],
    "off": [["ADC1 Switch", "0"], ["…", "…"]]
  },
  "mute": [["VoiceMMode1 Capture Mixer TX_CODEC_DMA_TX_3", "0"]]
}
```

The file carries `earpiece`, `speaker`, `microphone` and `mute` as ordered control lists (order matters: the WCD937x's `HPHL Switch` must be last), the uplink's DSP topology, and the voice PCM's name so `hasVoicePcm` and `q6voiced`'s config agree. Porting a phone's calls becomes writing this file from that phone's Android `mixer_paths*.xml`, with no backend change.

Without the file the backend would apply no device route: it would open the voice stream but set none of the codec's switches, so a call would connect with no earpiece, speaker or microphone — the honest failure, better than applying another phone's WCD937x controls to a codec that does not have them. A device that wants the current behaviour keeps the excalibur's sequences by shipping its `calls.json` verbatim. How the backend should treat a missing file (no route, or a guarded built-in fallback only on the known phone) is a decision to make when this is built (to confirm).
