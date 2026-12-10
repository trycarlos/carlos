# carlOS on a desktop: the mode, the input, the windows

**Status: built, not yet tried on a machine (2026-12-09).** carlOS on a laptop, a desktop and a
virtual machine: what was found before the work, and what was built. The five steps under
[The work](#the-work) are in the code and its tests; none has run on a PC or in a VM yet. `design/GUIDELINES.md` (Size classes, the concepts at each
size) and `design/desktop/` (the boards of Nov 21) say what the desktop looks like; this file says
how the system decides it is on one, and what it takes to make it work there.

## Contents

- [What was found](#what-was-found)
- [Three things, not one](#three-things-not-one)
- [The work](#the-work)
- [Apps on a desktop](#apps-on-a-desktop)
- [Trying it](#trying-it)
- [Later](#later)

## What was found

On 2026-12-09, before this work:

- **Desktop meant wide.** `lib/size.js` chose compact under 600 px, medium to 1199, expanded
  from 1200, from the window's width alone; no flag, setting or device type. Medium and expanded
  were the same in code, so a tablet got the desktop. The phone is a phone because its session
  gives the page 540 px; the website's Phone/Desktop switch only resizes its frame (1440 × 900).
- **The desktop never locked.** `lockAtStart` and the idle and screen-off locks ran only on
  compact: a laptop with a PIN started unlocked and stayed so.
- **Half the system was phone-only.** Quick settings, notification banners and the on-screen
  keyboard refused anything but compact, and the tray held only the clock and the blocked count:
  no Wi-Fi, volume, brightness or notifications on a desktop.
- **The cursor** was sway's built-in fallback: no cursor theme was installed. In a VM the hardware
  cursor plane draws badly too, and `WLR_NO_HARDWARE_CURSORS` was not set.
- **Windows** moved, maximised, minimised and came forward on a click, and resized from the
  right and bottom edges only. No Alt-Tab (the switcher refused non-compact), no snapping, no
  shortcuts. Keys typed into an app's frame never reach the shell's page.
- **Input**: no keyboard layout, no touchpad settings; `carlos-fit` fitted the shell to the first
  monitor.
- **Apps**: `app.json`'s `layouts` (phone, desktop) was read but enforced nowhere; apps were not
  told their size class or input. Files adapts, Terminal is fluid; Notes, Photos and Camera are
  phone-shaped.

## Three things, not one

Width decided three things at once. They are now apart:

| | Decides | Comes from |
|---|---|---|
| **Mode**: phone or desktop | How the system behaves: one app at a time, the navigation bar and the pulls; or windows, the taskbar, the tray | The device (below), pinned by Settings › Display › Mode (Automatic, Phone, Desktop); `?mode=` for the website and tests |
| **Input**: touch, keyboard, pointer | Targets, hover, whether the on-screen keyboard shows | The input devices plugged in, read again every 30 s |
| **Size class**: compact, medium, expanded | How a surface lays itself out | Its own width; compact always in phone mode, never in desktop mode |

The device's mode comes from postmarketOS's `deviceinfo_chassis` (handset, tablet, laptop,
convertible), else the firmware's chassis type (`/sys/class/dmi/id/chassis_type`), else the input:
a touchscreen and no keyboard is a phone. A tablet is a phone for now, laid out larger; tablet as
a mode of its own (two apps side by side, the switcher) comes later. With no backend (the website,
a browser tab) the width decides, as before.

The on-screen keyboard shows in phone mode, and in desktop mode when there is touch and no
keyboard (a convertible folded back). The lock and the idle lock work in both modes.

## The work

1. **The floor**: the mode and its setting; the lock on a desktop; a cursor theme
   (`capitaine-cursors`, 1.8 MiB) and the VM's software cursor; touchpad tap and the keyboard
   layout; the shell fitted to the focused monitor.
2. **The tray**: quick settings and notifications as one flyout from the tray, the network,
   volume and battery in it; notifications as toasts above the tray.
3. **Windows**: resize from every edge; snapping to halves and the top; Alt-Tab; the shortcuts
   below; the taskbar's running indicators and its right-click menu.
4. **The carlOS API, level 3**: apps told their mode, size class and input; a window title; the
   window's minimum size and whether it resizes in `app.json`; the hardware an app needs.
5. **Apps**: Notes, Photos and Music laid out for a window; a phone-only app in a phone-shaped
   window; `apps/check --sizes`.

### Shortcuts

Keys typed into an app go to its frame, so the system's shortcuts are sway's: it consumes them and
tells the backend (`carlos-shortcut` appends `shortcut NAME` to `carlos-key`), which tells the page.

| Keys | Does |
|---|---|
| Super | Start |
| Alt+Tab, Alt+Shift+Tab | The switcher, forward and back; releasing Alt opens the one chosen |
| Super+Left, Super+Right | Snap to a half |
| Super+Up, Super+Down | Maximise; restore, then minimise |
| Super+D | Show the desktop |
| Alt+F4 | Close the window |
| Super+1 to 4 | Workspaces 1 to 4 |
| Super+Shift+1 to 4 | Move the window in front to that workspace, without following it |
| Ctrl+Super+Left, Ctrl+Super+Right | The previous, the next workspace |
| Super+t | Keep the workspace tiled: off, then on with the last layout |
| Super+g | Arrange the workspace as a grid |
| Super+E | Files |
| Super+A, Super+N | Quick settings; notifications |
| Super+L | Lock |

## Workspaces and tiling

The desk has four workspaces, the numbers 1 to 4 at the taskbar's left; Hyprland's, for a person
who knows them. A window opens on the workspace in front and stays there. Clicking a number, its
wheel or the keys above switches, and a switch slides the new workspace's windows in and hides the
rest (`display: none` on the frame, so an app keeps its state); a window on another workspace is
hidden for `app.paused` and for the order sleep puts apps to rest. Opening an app whose window is
on another workspace switches to it.

The taskbar's arrange button opens a flyout with four arrangements — grid, columns, main and
stack, cascade —, Maximize all, Minimize all and Restore all, and per workspace a keep-tiling
choice (off, grid, main and stack, columns) and the gap (none, small, large). Keep tiling re-applies
the layout when a window opens, closes, minimises, restores or moves, and when the area resizes;
dragging a tiled window's title bar swaps it with the window it is dropped over. Snapping and
maximising still win until the next re-tile. The gap is a desktop preference, kept on the device.

The taskbar's app buttons show the current workspace's running windows; the pinned shell apps stay
where they are, without a running mark while their window is elsewhere. A right-click on an app's
button moves its window to another workspace.


## Apps on a desktop

`app.json`'s `layouts` says which modes an app is made for. An app made only for the phone opens on
a desktop in a phone-shaped window that does not resize, as Android and ChromeOS open theirs; the
Store says so on its page. `window` gains `minWidth`, `minHeight` and `resizable`; `needs` names
the hardware without which an app is hidden (`camera`, `modem`, `touch`). API level 3 adds
`system.window`, a mirror of the window's mode, size class, size and input, and `window.setTitle`.
`apps/check --sizes` opens an app at 360, 800 and 1280 px and fails on content wider than the
window.

## Trying it

The laptop runs the x86_64 image in QEMU with KVM: `scripts/vm-image amd64` (needs sudo, so run
by a person) makes `images/carlos-VERSION-x86_64.qcow2`; a dev build goes on it as on the phone.
The website's Device switch shows the desktop at 1440 × 900.

## Later

- Try it in the VM and on a laptop: the cursor theme's name in Alpine's package, Super alone as a
  release binding, whether keys and clicks inside an app's frame keep the idle timer from running
  (the page never sees them), and the on-screen keyboard's look on a wide screen.
- Tablet as a mode: two apps side by side, the switcher, the taskbar in landscape.
- A desktop lock screen and setup designed for a wide screen.
- Several monitors, each with its own windows.
- The Settings pages for the keyboard layout and the touchpad.
