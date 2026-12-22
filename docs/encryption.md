# Encryption

carlOS's phone images can be built with postmarketOS's full-disk encryption: the root filesystem
lives in a LUKS container, and the initramfs asks for a passphrase on an on-screen keyboard before
the system starts. This is the shortest path to "a lost phone's data is not readable off its
storage"; it is not a substitute for the lock's PIN.

## What it protects, and what it does not

It protects **data at rest**: someone who has the phone but not the passphrase, with the phone off
or the disk taken out of it, cannot read the filesystem. That includes the person's files, the
browser's profile and logins, and carlOS's own state.

It does **not** protect a running phone. Once the disk is unlocked, the system is as readable as any
running Linux: anything running as the user (a flaw in the backend, a future terminal) sees the
files, and the lock's PIN is what keeps a person out of the session. Encryption also does not hide
metadata such as the partition layout, and it does not stop someone from erasing the phone.

The boot passphrase and the lock's PIN are **two secrets for now**:

- at boot, unl0kr asks for the **disk passphrase**, which unlocks the LUKS container;
- after the system starts, carlOS's lock asks for the **PIN**, which the identity service checks
  against its own record (`/var/lib/carlos-identity/secret`, not the account's password), and
  which unlocks the session.

Making them one would mean the PIN is
the LUKS passphrase. A change of PIN would then also re-key the disk: `cryptsetup luksChangeKey`
(through a root helper, since it needs root and the old passphrase) replaces the slot, which takes
about as long as a format's key derivation and leaves the phone unable to boot if it is interrupted
or the new PIN is forgotten. It also puts the lock's short numeric PIN at the disk's unlock prompt,
where it is the only barrier to the data at rest; a 4-digit PIN is far weaker than a passphrase.
Any such change should keep a recovery path (a second key slot, or a printable recovery key) and
should be built and tested on a phone before shipping. This document does not implement it.

## Building an encrypted image

Everything else about the image is unchanged.

```sh
distribution/scripts/phone-image excalibur --encrypt
```

or, from the laptop, on the Mac's Alpine VM:

```sh
CARLOS_MAC=user@host distribution/scripts/phone-image-mac excalibur --encrypt
```

The build asks for the full-disk passphrase **once**, on the terminal. On the Mac, the laptop asks
for it and writes it down the ssh pipe to the build job; nothing is left in a file, an argument or
the log. A caller can also supply it on file descriptor 3, or on stdin when that is not a terminal:

```sh
some-program-that-prints-the-passphrase-once | distribution/scripts/phone-image excalibur --encrypt
```

This needs pmbootstrap 3.4 or newer (the Mac VM pins 3.12.1): before that, it had no
`PMB_FDE_PASSWORD`, and would ask for the passphrase a second time in the middle of the build.

What pmbootstrap runs, and why:

| Option | Why |
|---|---|
| `install --fde` | Makes the root partition a LUKS container and installs the initramfs unlocker. |
| `--cipher aes-xts-plain64` | pmbootstrap's default cipher, named explicitly. AES-XTS is what the hardware accelerates. |
| `--iter-time` | Left at pmbootstrap's default (200 ms). It is the key-derivation cost at boot; measure it before raising it. |
| `unl0kr` in the packages | It is the `postmarketos-fde-unlocker` provider in the v26.06 channel, so pmbootstrap picks it automatically; naming it keeps that true if provider priorities change. osk-sdl is the older unlocker and is not used. |

Without `--encrypt` nothing changes: the root image is an ordinary ext4 filesystem.

### The image after the build

`images/carlos-VERSION-excalibur/` holds the usual `boot.img`, `root.img`, `u-boot.img`,
`SHA256SUMS` and `flash.sh`. `root.img` is now a LUKS container; `boot.img` carries the kernel, the
initramfs with unl0kr, and the crypttab entry that names the mapping `root` (`/dev/mapper/root`).

The build's post-steps edit the root filesystem after pmbootstrap has made the image: empty the
user's password, lock root, remove the doas/sudo rules, write the build time, and install carlOS's
page into Chromium's profile (`docs/updates.md`). For an encrypted image they open the LUKS
container first with `cryptsetup luksOpen --key-file -`, using the passphrase read above through
stdin, mount the mapping, and `cryptsetup close` it after the `e2fsck`. This keeps pmbootstrap's own
install path untouched. The alternative, moving the edits into a patched pmbootstrap step before
encryption, would have to track upstream's install flow; a wrong edit there is harder to see and
harder to undo. The building host needs `cryptsetup`; on the Mac's Alpine VM `distribution/scripts/phone-image`
installs it with `apk` when it is missing.

## Flashing

The same as an unencrypted image, with the phone in fastboot mode:

```sh
sh images/carlos-VERSION-excalibur/flash.sh
```

`flash.sh` checks `SHA256SUMS`, writes `boot.img` to `cache`, `root.img` (the LUKS container) to
`userdata`, erases `dtbo`, writes U-Boot to `boot`, and reboots. Flashing erases everything already
on the phone, encrypted or not.

At the first boot, the initramfs asks for the passphrase on unl0kr, then unlocks the container,
grows the filesystem to the phone's `userdata` partition, and carlOS starts.

## What to measure on the phone

Write the numbers in `measurements.md` (there is a placeholder there). At least:

1. **Boot time to the lock screen** and to the page, from a fresh flash and after a reboot, against
   an unencrypted image of the same carlOS version. This is the cost the review asks about.
2. **unl0kr on the Redmi Note 9 Pro Max's touchscreen**: does the on-screen keyboard respond to the
   FocalTech panel, are keys reachable at 1080 × 2400, can the passphrase be typed and corrected,
   and does the screen show before the kernel has finished bringing up the panel? Try a wrong
   passphrase and a reboot.
3. **Suspend and resume** with the disk unlocked: the phone's `s2idle`, a call waking it, and the
   sound and modem state after resume (the Redmi's known suspend caveats are in
   `devices/xiaomi-excalibur/README.md`). Encryption should not change them; confirm it does not.
4. **The cost of AES on the SM7125**, in the running system:

   ```sh
   cryptsetup benchmark
   ```

   Record `aes-xts` encryption and decryption in MiB/s (the CPU's AES instructions, not a generic
   table implementation), and, before choosing a longer `--iter-time`, time the boot's
   key derivation. Also note `cryptsetup luksDump /dev/disk/by-partlabel/userdata` (or the phone's
   root partition) to record the cipher, key size and KDF iterations the image ended up with.

## Recovery

**Forgetting the passphrase means the data is gone.** There is no recovery key and no second slot
on these images. The phone can be flashed again and set up from scratch; the old files are
unreadable. Write the passphrase down and keep it away from the phone. A future change could add a
recovery slot or a recovery key, but it must not weaken the at-rest protection; until then, treat
the passphrase as the only way back into the data.

A wrong passphrase at boot can simply be retried; unl0kr allows another attempt. If the boot fails
after unlocking (a bad kernel or initramfs), the phone is in the same position as an unencrypted
one: reflash the image, and the data is lost unless it was exported first.
