#!/bin/sh
# The shell's session on the phone, run as the phone's user: sway (as the VM's, scaled for the
# phone) running the backend with the phone's paths.
#
#   session.sh [--nested] [PREFIX]
#
# PREFIX holds bin/carlos-shell, bin/chromium-launch and share/carlos-shell (default
# /tmp/carlos-user). --nested runs sway as a window inside the running Phosh, for development;
# without it sway takes the seat (from greetd, later). State goes under ~/.local/share/carlos,
# except in a /tmp PREFIX, where it stays in PREFIX.
# Environment: CARLOS_OPEN and CARLOS_CHROMIUM_FLAGS pass through to the backend.
set -eu

# The crash guard: each start's time, and the backend's unclean exits, under XDG_STATE_HOME (the
# journal's folder). Three starts within two minutes is a crash loop, and this session sets
# CARLOS_SAFE=1 for the backend, whose page then uses carlOS's own lock, home and keyboard and says
# why. These functions are also sourced alone by test/session-guard.test.ts (CARLOS_GUARD_ONLY=1,
# CARLOS_STATE_DIR naming a temporary folder).
guard_dir() {
  printf '%s\n' "${CARLOS_STATE_DIR:-${XDG_STATE_HOME:-$HOME/.local/state}/carlos}"
}

# A start is this kernel boot's id and the seconds since it booted, not the wall clock: a phone with
# no working hardware clock starts each boot at the same time (its image's), and wall-clock starts
# from earlier boots then looked recent or in the future and brought safe mode on after a plain
# reboot (a Galaxy S21's mainline port). Only this boot's starts within two minutes count.
guard_boot_id() {
  printf '%s\n' "${CARLOS_BOOT_ID:-$(cat /proc/sys/kernel/random/boot_id 2>/dev/null || echo unknown)}"
}

guard_uptime() {
  printf '%s\n' "${CARLOS_UPTIME:-$(cut -d. -f1 /proc/uptime 2>/dev/null || echo 0)}"
}

guard_record_start() {
  dir=$(guard_dir)
  mkdir -p "$dir" 2>/dev/null || true
  printf '%s %s\n' "$(guard_boot_id)" "$(guard_uptime)" >> "$dir/starts" 2>/dev/null || true
  [ "$(wc -l < "$dir/starts" 2>/dev/null || echo 0)" -gt 10 ] || return 0
  tail -n 10 "$dir/starts" > "$dir/starts.new" 2>/dev/null && mv "$dir/starts.new" "$dir/starts" 2>/dev/null || true
}

guard_recent_starts() {
  file=${1:-$(guard_dir)/starts}
  count=0
  boot=$(guard_boot_id)
  now=$(guard_uptime)
  if [ -f "$file" ]; then
    # A line from before 2026-12-15 is a bare wall-clock time: no boot id, so it never counts.
    while read -r id at; do
      [ "$id" = "$boot" ] || continue
      case "$at" in ''|*[!0-9]*) continue ;; esac
      [ "$at" -le "$now" ] && [ $((now - at)) -le 120 ] && count=$((count + 1))
    done < "$file"
  fi
  printf '%s\n' "$count"
}

guard_safe() {
  [ "$(guard_recent_starts "${1:-$(guard_dir)/starts}")" -ge 3 ]
}

guard_record_crash() {
  dir=$(guard_dir)
  mkdir -p "$dir" 2>/dev/null || true
  printf '%s %s\n' "$(date '+%Y-%m-%dT%H:%M:%S%z')" "${1:-0}" >> "$dir/crashes.log" 2>/dev/null || true
  [ "$(wc -l < "$dir/crashes.log" 2>/dev/null || echo 0)" -gt 50 ] || return 0
  tail -n 50 "$dir/crashes.log" > "$dir/crashes.log.new" 2>/dev/null && mv "$dir/crashes.log.new" "$dir/crashes.log" 2>/dev/null || true
}

# Reset: Settings › Reset writes ~/.local/state/carlos/erase, one part a line (`state`, and
# `files` when the home's Pictures, Music, Downloads and Documents go too), then ends the session.
# At the next start, before anything opens them, the parts are removed: carlOS's folders (the
# browser profile is inside ~/.local/share/carlos), and the state folder but its crash record. A
# path is built from $HOME only, and an empty or "/" HOME refuses. Sourced alone with the guard
# functions (CARLOS_GUARD_ONLY=1, CARLOS_STATE_DIR naming a temporary folder).
erase_dir() {
  printf '%s\n' "${CARLOS_STATE_DIR:-${XDG_STATE_HOME:-$HOME/.local/state}/carlos}"
}

erase_path() {
  case "${HOME:-}" in ''|/) return 1 ;; esac
  case "$1" in "$HOME"/*) ;; *) return 1 ;; esac
  rm -rf -- "$1"
}

erase_now() {
  marker=$(erase_dir)/erase
  [ -f "$marker" ] || return 0
  case "${HOME:-}" in ''|/) return 1 ;; esac
  state=0
  files=0
  while IFS= read -r part; do
    case "$part" in
      state) state=1 ;;
      files) files=1 ;;
    esac
  done < "$marker"
  if [ "$state" -eq 1 ]; then
    erase_path "$HOME/.local/share/carlos"
    state_home=$HOME/.local/state/carlos
    if [ -d "$state_home" ]; then
      for entry in "$state_home"/* "$state_home"/.[!.]* "$state_home"/..?*; do
        [ -e "$entry" ] || [ -L "$entry" ] || continue
        case "${entry##*/}" in erase|crashes.log) continue ;; esac
        rm -rf -- "$entry"
      done
    fi
  fi
  if [ "$files" -eq 1 ]; then
    for path in "$HOME/Pictures" "$HOME/Music" "$HOME/Downloads" "$HOME/Documents"; do
      erase_path "$path"
    done
  fi
  rm -f -- "$marker"
  return 0
}

# A sleep that never ended: the auto-suspend loop writes sleep-pending (its time and the kernel's
# suspend count) before it suspends, and removes it when the device comes back. If the session
# starts with it still there, the last sleep never woke: guard_sleep_failed leaves a flag in the
# runtime folder for the backend, which turns automatic sleep off and tells the person, and removes
# the marker. Only a start within half an hour of that sleep counts: a device that froze is forced
# to restart within minutes, while a battery that ran flat asleep (a phone left overnight) leaves the
# marker for hours, and its sleep was fine. Sourced alone with the guard functions.
guard_sleep_pending() {
  printf '%s\n' "$(guard_dir)/sleep-pending"
}

guard_sleep_flag() {
  printf '%s\n' "${CARLOS_RUNTIME_DIR:-${XDG_RUNTIME_DIR:-/tmp}/carlos}/sleep-did-not-wake"
}

guard_sleep_failed() {
  marker=$(guard_sleep_pending)
  [ -f "$marker" ] || return 1
  read -r slept _ battery boot < "$marker" 2>/dev/null || slept=""
  case "$slept" in ''|*[!0-9]*) slept=0 ;; esac
  elapsed=$(( $(date +%s) - slept ))
  # Not a sleep that froze: one from this same boot (the session restarted, the device did not), a
  # battery nearly flat when it slept (it ran out asleep), or one hours ago by a clock that can be
  # trusted to have moved forward. A clock that went backwards (no hardware clock) tells nothing.
  case "$battery" in ''|*[!0-9]*) battery=100 ;; esac
  if [ "$boot" = "$(guard_boot_id)" ] || [ "$battery" -lt 15 ] || [ "$elapsed" -gt "${CARLOS_SLEEP_FAIL_WINDOW:-1800}" ]; then
    rm -f "$marker" 2>/dev/null || true
    return 1
  fi
  flag=$(guard_sleep_flag)
  mkdir -p "${flag%/*}" 2>/dev/null || true
  printf '1\n' > "$flag" 2>/dev/null || true
  rm -f "$marker" 2>/dev/null || true
  return 0
}

# The auto-suspend loop sway starts on a machine with a battery. It is written to its own file so
# tests can sh -n it and source its pure parts (CARLOS_AUTOSUSPEND_ONLY=1).
autosuspend_script() {
  cat <<'SLEEP'
#!/bin/sh
# Automatic sleep: once every screen has been off for the chosen time (sleep-after in the runtime
# folder, 30 s when missing; 0 never) and nothing holds the device awake, suspend. Before trying,
# ask elogind and the kernel whether this device can sleep; a device that cannot gets the reason in
# sleep-blocked, never a suspend attempt. A marker under the state folder stays across a suspend
# until the device comes back; if the session starts with it, the last sleep never woke.

# The seconds the screen stays off before sleeping: the runtime file's number, else 30.
sleep_after_seconds() {
  value=$(cat "$1" 2>/dev/null || true)
  case "$value" in
    ''|*[!0-9]*) printf '30\n' ;;
    *) printf '%s\n' "$value" ;;
  esac
}

# Whether someone logged in over ssh is running something: each sshd session process (`user@`)
# holds the device awake only while it has a child process (a shell or a command). An idle
# shared connection (ControlMaster) has no child and lets the device sleep.
ssh_session_running() {
  for pid in $(pgrep -f 'sshd[^ :]*: [^ ]+@' 2>/dev/null); do
    pgrep -P "$pid" >/dev/null 2>&1 && return 0
  done
  return 1
}

# Why suspend is not possible from elogind's CanSuspend answer and /sys/power/state: "" when it can.
sleep_blocked_reason() {
  answer=$1
  states=$2
  case "$states" in
    *mem*|*freeze*) ;;
    *) printf '%s\n' 'the kernel offers no sleep state'; return 0 ;;
  esac
  case "$answer" in
    *'"yes"'*|*'"challenge"'*) ;;
    *'"no"'*|*'"na"'*) printf '%s\n' 'elogind does not allow suspend (AllowSuspend=no)'; return 0 ;;
    *) printf '%s\n' 'elogind did not answer whether it can suspend'; return 0 ;;
  esac
  printf '\n'
}

# Whether a pending sleep marker stays or goes: "success" when the kernel's suspend count grew,
# "timeout" after a minute with no sleep (an inhibitor refused), else "".
sleep_pending_state() {
  started=$1
  now=$2
  before=$3
  after=$4
  case "$started" in ''|*[!0-9]*) return 0 ;; esac
  case "$before$after" in
    *[!0-9]*) ;;
    *)
      if [ -n "$before" ] && [ -n "$after" ] && [ "$after" -gt "$before" ]; then printf 'success\n'; return 0; fi
      ;;
  esac
  if [ $((now - started)) -ge 60 ]; then printf 'timeout\n'; return 0; fi
  printf '\n'
}

if [ "${CARLOS_AUTOSUSPEND_ONLY:-}" = 1 ]; then
  return 0 2>/dev/null || exit 0
fi

off_since=""
last=$(date +%s)
fails=0
checked_at=0
runtime=${CARLOS_RUNTIME_DIR:-${XDG_RUNTIME_DIR:-/tmp}/carlos}
after_file=$runtime/sleep-after
blocked_file=$runtime/sleep-blocked
state=${CARLOS_STATE_DIR:-${CARLOS_GUARD_STATE:-${XDG_STATE_HOME:-$HOME/.local/state}/carlos}}
pending=$state/sleep-pending
sleep_success() { cat /sys/power/suspend_stats/success 2>/dev/null || true; }
# The battery's charge in percent, and this boot's id: the next start tells a flat battery and a
# session restart from a sleep that froze.
sleep_battery() {
  for supply in /sys/class/power_supply/*; do
    [ "$(cat "$supply/type" 2>/dev/null)" = Battery ] || continue
    cat "$supply/capacity" 2>/dev/null && return 0
  done
  printf '100\n'
}
sleep_boot() { cat /proc/sys/kernel/random/boot_id 2>/dev/null || echo unknown; }

while sleep 5; do
  now=$(date +%s)
  if [ $((now - last)) -gt 20 ]; then
    off_since=""
    rm -f "$pending" 2>/dev/null || true
  fi
  if [ -f "$pending" ]; then
    read -r started before _ < "$pending" 2>/dev/null || true
    mark_state=$(sleep_pending_state "$started" "$now" "$before" "$(sleep_success)")
    case "$mark_state" in
      success) rm -f "$pending" 2>/dev/null || true; off_since="" ;;
      timeout) rm -f "$pending" 2>/dev/null || true ;;
    esac
  fi
  last=$now
  if output=$(swaymsg -r -t get_outputs 2>/dev/null); then
    fails=0
    if printf '%s\n' "$output" | grep -q '"power": true'; then
      off_since=""
      continue
    fi
  else
    # sway is gone (a session that ended or was restarted): this loop is an orphan, so leave.
    fails=$((fails + 1))
    [ "$fails" -ge 3 ] && exit 0
    continue
  fi
  sleep_after=$(sleep_after_seconds "$after_file")
  [ "$sleep_after" -gt 0 ] || { off_since=""; continue; }
  [ -n "$off_since" ] || off_since=$now
  [ $((now - off_since)) -ge "$sleep_after" ] || continue
  if [ -f "$blocked_file" ] && [ $((now - checked_at)) -lt 180 ]; then
    continue
  fi
  pactl list sink-inputs 2>/dev/null | grep -q "Corked: no" && continue
  pactl list source-outputs 2>/dev/null | grep -q "Corked: no" && continue
  mmcli -m any --voice-list-calls 2>/dev/null | grep -q /Call/ && continue
  # An upgrade under way, or someone logged in over ssh running a command (a terminal or a
  # command); an idle shared connection holds nothing.
  pgrep -x apk >/dev/null && continue
  ssh_session_running && continue
  if [ $((now - checked_at)) -ge 180 ]; then
    answer=$(SYSTEMD_LOG_TARGET=console busctl call org.freedesktop.login1 /org/freedesktop/login1 org.freedesktop.login1.Manager CanSuspend 2>/dev/null || true)
    states=$(cat /sys/power/state 2>/dev/null || true)
    reason=$(sleep_blocked_reason "$answer" "$states")
    checked_at=$now
    mkdir -p "$runtime" 2>/dev/null || true
    if [ -n "$reason" ]; then
      printf '%s\n' "$reason" > "$blocked_file" 2>/dev/null || true
      continue
    fi
    rm -f "$blocked_file" 2>/dev/null || true
  fi
  mkdir -p "$state" 2>/dev/null || true
  printf '%s %s %s %s\n' "$now" "$(sleep_success)" "$(sleep_battery)" "$(sleep_boot)" > "$pending" 2>/dev/null || true
  sync
  loginctl suspend >/dev/null 2>&1
  # An attempt an inhibitor refused waits again.
  off_since=$now
done
SLEEP
}

if [ "${CARLOS_GUARD_ONLY:-}" = 1 ]; then
  return 0 2>/dev/null || exit 0
fi

# A reset asked for in the last session happens before this one opens anything.
erase_now

nested=0
[ "${1:-}" = --nested ] && { nested=1; shift; }
prefix=${1:-/tmp/carlos-user}
compositor=sway
[ "$prefix" = /usr/lib/carlos ] && compositor=/usr/libexec/carlos/sway
export XDG_RUNTIME_DIR=${XDG_RUNTIME_DIR:-/run/user/$(id -u)}

# The pointer: the carlos package brings Alpine's capitaine-cursors (the session's sway config names
# it too), and Chromium and everything sway starts inherit the theme and its size.
export XCURSOR_THEME=capitaine-cursors XCURSOR_SIZE=24

# A virtual machine's display (virtio-gpu, QXL, VMware) often draws the hardware cursor badly or
# not at all, so sway draws it in software there. The machine names itself in the DMI files; some
# firmwares leave them empty and only cpuinfo's hypervisor flag says so. A machine with no GPU at
# all already draws its pointer in software (llvmpipe), so this changes nothing for it.
vm=0
for id in /sys/class/dmi/id/sys_vendor /sys/class/dmi/id/product_name; do
  [ -f "$id" ] && grep -qiE 'QEMU|KVM|VirtualBox|VMware|innotek|Bochs|Parallels' "$id" && vm=1
done
if [ "$vm" -eq 0 ] && grep -qs hypervisor /proc/cpuinfo; then vm=1; fi
[ "$vm" -eq 1 ] && export WLR_NO_HARDWARE_CURSORS=1

# The backend and the auto-suspend loop are started by sway's exec lines, so they outlive sway: a
# restarted session would leave the last one's behind, still polling the device, and an orphaned
# loop takes a missing sway for a dark screen and suspends every 30 s. Stop what an earlier session
# of this user left, before this one starts. The backend closes Chromium cleanly on SIGTERM, so
# give it a few seconds before SIGKILL. BusyBox's pkill -x compares the whole command path, so
# match the backend's own command line, which starts with its path, and the loop's script path.
stop_old_session() {
  pkill -TERM -u "$(id -u)" -f '^[^ ]*/carlos-shell( |$)' || true
  pkill -TERM -u "$(id -u)" -f '/carlos-autosuspend$' || true
  pkill -TERM -u "$(id -u)" -f '^[^ ]*/carlos-devvm-agent( |$)' || true
  i=0
  while pgrep -u "$(id -u)" -f '^[^ ]*/carlos-shell( |$)' >/dev/null && [ "$i" -lt 12 ]; do
    sleep 0.5
    i=$((i + 1))
  done
  pkill -KILL -u "$(id -u)" -f '^[^ ]*/carlos-shell( |$)' || true
  pkill -KILL -u "$(id -u)" -f '/carlos-autosuspend$' || true
  pkill -KILL -u "$(id -u)" -f '^[^ ]*/carlos-devvm-agent( |$)' || true
}
trap 'stop_old_session; exit 0' TERM HUP
stop_old_session

# The Terminal app's shell: carlos-devvm-agent gives this session's user a login shell on a pty
# over a socket under their own runtime directory. The backend is pointed at it (--terminal-socket
# in the sway config below), so Terminal opens the phone's own shell as the person, not a VM's. A
# dev build brings its own bin/carlos-devvm-agent; the package's is beside carlos-shell.
terminal_socket=$XDG_RUNTIME_DIR/carlos/terminal.sock
mkdir -p "$XDG_RUNTIME_DIR/carlos"
if [ -x "$prefix/bin/carlos-devvm-agent" ]; then
  "$prefix/bin/carlos-devvm-agent" --unix "$terminal_socket" --shell "${SHELL:-/bin/sh}" >/dev/null 2>&1 &
fi

# Count this start; the third within two minutes makes it a safe one, and the backend is told.
guard_record_start
safe=0
guard_safe && safe=1
CARLOS_GUARD_STATE=$(guard_dir)
export CARLOS_GUARD_STATE

# A pending sleep marker from the last session: that sleep never woke the device. The backend
# turns automatic sleep off and tells the person, and the marker is gone.
guard_sleep_failed || true

# Files shows the person's home and downloads land in ~/Downloads; a /tmp test install keeps its
# own throwaway home instead.
case "$prefix" in
  /tmp/*) state=$prefix; home=$prefix/home ;;
  *) state=$HOME/.local/share/carlos; home=$HOME ;;
esac
mkdir -p "$home/Downloads" "$state/data/applications" "$state/data/icons/hicolor"
# Chromium writes a launcher entry (.desktop and icon) for the IWA it installs: keep it in the
# session's state, not in the phone's app grid.
export XDG_DATA_HOME=$state/data

# Extra Chromium flags for one boot (platforms/phone/bench: --remote-debugging-port on the loopback), from a
# file the benchmark writes and removes; none normally.
extra=$(cat "$state/chromium-flags" 2>/dev/null || true)

# OpenRC with elogind: D-Bus activation starts the desktop portal (the camera, file choosers,
# screen sharing) on demand once sway's environment is in it, and PipeWire starts with the session.
session_start="dbus-update-activation-environment WAYLAND_DISPLAY SWAYSOCK XDG_CURRENT_DESKTOP XDG_SESSION_TYPE"
[ -x /usr/libexec/pipewire-launcher ] && session_start="$session_start; /usr/libexec/pipewire-launcher"

# The Redmi Note 9 Pro's speaker amplifier starts at 16 of its 28 gain steps (16.5 dB), quiet even at
# full volume; 22 (19.5 dB) sounds right. Raised, never lowered, and only on this phone's card.
if grep -qs "Xiaomi-miatoll" /proc/asound/cards; then
  gain=$(amixer -c 0 sget "Amp Gain" 2>/dev/null | sed -n 's/.*Mono: \([0-9]*\) .*/\1/p')
  [ -n "$gain" ] && [ "$gain" -lt 22 ] && amixer -c 0 -q sset "Amp Gain" 22
fi

# The shell's window fitted to the screen, whatever its size (a phone's panel, a PC's window, a
# virtual machine's): floating, the screen's logical width, 28 px taller than it and 28 px above
# its top edge, the height of Chromium 158's own title bar on an app window, so the bar lies above
# the screen and the page fills it (a fullscreen window would show its "exit full screen" notice
# instead). Run by sway at start, it fits again whenever an output changes (a VM's window resized).
# It follows the output in use (the focused one), and falls back to the first active one when none
# is focused.
# It also keeps the shell on the machine's own panel. A phone's kernel can bring the panel up after
# the session looked for it (below), or leave its boot framebuffer up beside it as Unknown-1 (the
# Galaxy S21): sway then opens the shell, and maps touch, where nobody sees it. While a built-in
# panel is in use, an Unknown output beside it is turned off, which moves its windows over. A phone
# whose only output is Unknown-1 keeps it, and an external screen is left alone. The argument is
# the panel the session found, whose scale and touch are already in sway's config.
fit=$XDG_RUNTIME_DIR/carlos-fit
cat > "$fit" <<'FIT'
#!/bin/sh
known=${1:-}
# Each output in use, a line each: its name and its mode's width in pixels.
in_use() {
  printf '%s\n' "$1" | awk '
    {
      d = depth
      if (d == 2 && $0 ~ /"name": *"/) { v = $0; sub(/.*"name": *"/, "", v); sub(/".*/, "", v); name = v }
      else if (d == 2 && $0 ~ /"active": *true/) active = 1
      else if (d == 2 && $0 ~ /"current_mode": *\{/) inmode = 1
      else if (inmode && d == 3 && $0 ~ /"width":/) { v = $0; gsub(/[^0-9]/, "", v); w = v }
      for (i = 1; i <= length($0); i++) {
        ch = substr($0, i, 1)
        if (ch == "{" || ch == "[") depth++
        else if (ch == "}" || ch == "]") {
          depth--
          if (depth == 2) inmode = 0
          if (depth == 1) { if (active && name ~ /^[A-Za-z0-9-]+$/) print name, w + 0; name = ""; active = 0; w = 0 }
        }
      }
    }'
}
own_panel() {
  list=$(in_use "$1")
  own=$(printf '%s\n' "$list" | awk '$1 ~ /^(DSI|eDP|LVDS)-/ { print; exit }')
  [ -n "$own" ] || return 0
  name=${own% *}
  width=${own#* }
  case $name in
    DSI-*)
      if [ "$name" != "$known" ] && [ "$width" -gt 0 ]; then
        swaymsg "output $name scale $(awk -v w="$width" 'BEGIN { printf "%.3f", w / 540 }')" >/dev/null
        swaymsg "input type:touch map_to_output $name" >/dev/null
      fi
      ;;
  esac
  known=$name
  for other in $(printf '%s\n' "$list" | awk '$1 ~ /^Unknown-/ { print $1 }'); do
    swaymsg "output $other disable" >/dev/null
    swaymsg "focus output $name" >/dev/null
    swaymsg '[app_id="^chrome-"] focus' >/dev/null 2>&1
  done
}
fit() {
  outputs=$(swaymsg -r -t get_outputs 2>/dev/null)
  own_panel "$outputs"
  outputs=$(swaymsg -r -t get_outputs 2>/dev/null)
  # Each output's own keys sit one level inside the list (its rect before its name, so the reading
  # goes by depth, not by order): the focused output's rect, else the first active one's.
  size=$(printf '%s\n' "$outputs" | awk '
    function flush() {
      if (active && w > 0) { if (first == "") first = w " " h; if (focused) sel = w " " h }
      active = 0; focused = 0; w = 0; h = 0; inrect = 0
    }
    {
      d = depth
      if (d == 2 && $0 ~ /"rect": *\{/) inrect = 1
      else if (d == 2 && $0 ~ /"active": *true/) active = 1
      else if (d == 2 && $0 ~ /"focused": *true/) focused = 1
      else if (inrect && d == 3 && $0 ~ /"width":/) { v = $0; gsub(/[^0-9]/, "", v); w = v }
      else if (inrect && d == 3 && $0 ~ /"height":/) { v = $0; gsub(/[^0-9]/, "", v); h = v }
      for (i = 1; i <= length($0); i++) {
        ch = substr($0, i, 1)
        if (ch == "{" || ch == "[") depth++
        else if (ch == "}" || ch == "]") { depth--; if (depth == 2) inrect = 0; if (depth == 1) flush() }
      }
    }
    END { print (sel != "" ? sel : first) }')
  # Should that ever read nothing, the first rect in the list, as before several outputs were known.
  [ -n "$size" ] || size=$(printf '%s\n' "$outputs" | awk '/"rect": \{/ { r = 1 } r && /"width":/ { gsub(/[^0-9]/, "", $2); w = $2 } r && /"height":/ { gsub(/[^0-9]/, "", $2); print w, $2; exit }')
  set -- $size
  [ $# -eq 2 ] && [ "$1" -gt 0 ] || return 1
  rule="floating enable, border none, resize set $1 px $(($2 + 28)) px, move absolute position 0 -28"
  swaymsg "for_window [app_id=\"^chrome-\"] $rule" >/dev/null
  swaymsg "[app_id=\"^chrome-\"] $rule" >/dev/null 2>&1
}
# sway may not have its outputs yet when it runs this: try for half a minute.
for _ in $(seq 60); do fit && break; sleep 0.5; done
swaymsg -t subscribe -m '["output"]' 2>/dev/null | while read -r _; do fit; done
FIT
chmod +x "$fit"

# The backend runs through this small runner so an unclean exit (a crash, not a clean stop) leaves
# its code in crashes.log for the report; a clean stop writes nothing. safe_env passes the safe-mode
# flag only on a crash-loop start (after sway's exec, which hands the rest to sh -c). Both the runner and the backend inherit CARLOS_GUARD_STATE.
runner=$XDG_RUNTIME_DIR/carlos-backend
cat > "$runner" <<'BACKEND'
#!/bin/sh
# Watchers an earlier backend left behind: its D-Bus, udev and sway monitors outlive it (one
# notices its reader is gone only when it next writes, and the modem's may never write), so every
# restart of the session added two more. Those whose parent is gone (init) are stopped before the
# backend starts and after it ends.
orphans() {
  for pattern in "gdbus monitor --system" "udevadm monitor" "swaymsg -m -t subscribe"; do
    for pid in $(pgrep -u "$(id -u)" -f "$pattern"); do
      [ "$(awk '{ print $4 }' "/proc/$pid/stat" 2>/dev/null)" = 1 ] && kill "$pid" 2>/dev/null
    done
  done
}
orphans
"$@"
code=$?
orphans
# A stop asked for (SIGHUP, SIGINT, SIGTERM: a new session, a logout, a shutdown) is not a crash.
case $code in 0|129|130|143) exit "$code" ;; esac
if [ -n "${CARLOS_GUARD_STATE:-}" ]; then
  mkdir -p "$CARLOS_GUARD_STATE" 2>/dev/null || true
  printf '%s %s\n' "$(date '+%Y-%m-%dT%H:%M:%S%z')" "$code" >> "$CARLOS_GUARD_STATE/crashes.log" 2>/dev/null || true
  if [ "$(wc -l < "$CARLOS_GUARD_STATE/crashes.log" 2>/dev/null || echo 0)" -gt 50 ]; then
    tail -n 50 "$CARLOS_GUARD_STATE/crashes.log" > "$CARLOS_GUARD_STATE/crashes.log.new" 2>/dev/null && mv "$CARLOS_GUARD_STATE/crashes.log.new" "$CARLOS_GUARD_STATE/crashes.log" 2>/dev/null || true
  fi
fi
exit "$code"
BACKEND
chmod +x "$runner"
safe_env=""
[ "$safe" -eq 1 ] && safe_env="CARLOS_SAFE=1 "
# The hosts "Block ads and trackers" blocks: the carlos package's copy of StevenBlack's list (a /tmp
# install's own, when it has one). Without the file the backend blocks nothing and says so.
blocklist=""
for list in "$prefix/share/carlos/blocklist.hosts" /usr/share/carlos/blocklist.hosts; do
  if [ -f "$list" ]; then blocklist="--blocklist $list"; break; fi
done
filters=""
for list in "$prefix/share/carlos/filters.txt" /usr/share/carlos/filters.txt; do
  if [ -f "$list" ]; then filters="--filters $list"; break; fi
done
# Prefer the built-in panel's DSI connector: its name (not always DSI-1) and first mode come from
# /sys/class/drm. Scale it so the logical screen is 540 pixels wide: Chromium will not make an
# installed app's window narrower than 500, so the shell gets 540 and zooms its page back to the
# phone's 360 (system/shell/src/lib/size.js).
panel=""
scale=""
panel_conf=""
touch_conf=""
for status in /sys/class/drm/card*-DSI-*/status; do
  [ -f "$status" ] || continue
  [ "$(cat "$status")" = connected ] || continue
  connector=${status%/status}
  mode=$(sed -n '1p' "$connector/modes" 2>/dev/null)
  width=${mode%x*}
  case $width in ''|*[!0-9]*) continue ;; esac
  panel=$(printf '%s\n' "${connector##*/}" | sed 's/^card[0-9]*-//')
  scale=$(awk -v w="$width" 'BEGIN { printf "%.3f", w / 540 }')
  break
done
if [ -n "$panel" ]; then
  panel_conf="output $panel scale $scale"
  touch_conf="input type:touch map_to_output $panel"
else
  # Some phone kernels expose their built-in panel through simpledrm as Unknown-1, not DSI. If
  # exactly one DRM connector is connected, its output is unambiguous: map touch to it without
  # applying the phone-specific scale. Leave multi-output systems alone rather than guessing.
  only_panel=""
  connected=0
  for status in /sys/class/drm/card*-*/status; do
    [ -f "$status" ] || continue
    [ "$(cat "$status")" = connected ] || continue
    connector=${status%/status}
    only_panel=$(printf '%s\n' "${connector##*/}" | sed 's/^card[0-9]*-//')
    connected=$((connected + 1))
    [ "$connected" -le 1 ] || break
  done
  if [ "$connected" -eq 1 ]; then
    touch_conf="input type:touch map_to_output $only_panel"
  fi
fi

config=$XDG_RUNTIME_DIR/carlos-sway.conf
# A key the backend should know of: the script names it in carlos-key ("volume", or
# "screenshot-take" and an optional slurp region), then SIGUSR2 (system/backend/backend.ts). BusyBox's
# pkill -x compares the whole command path, so it matches the backend's own command line, which
# starts with its path.
# Volume down and the power key together take a screenshot, as on Android, whichever comes first:
# a screenshot of the screen as it shows, into Pictures/Screenshots (through the backend's capture
# service), only while the screen is on. On a keyboard Print takes the whole screen, and Shift+Print
# ("area") first lets the person drag the part to keep with slurp (Escape leaves without one).
shot=$XDG_RUNTIME_DIR/carlos-screenshot
cat > "$shot" <<'KEY'
#!/bin/sh
swaymsg -r -t get_outputs | grep -q '"power": true' || exit 0
line="screenshot-take"
if [ "${1:-}" = area ]; then
  area=$(slurp -b '#00000066' -c '#ffffffff' -w 2) || exit 0
  [ -n "$area" ] || exit 0
  line="screenshot-take $area"
fi
printf '%s\n' "$line" >> "$XDG_RUNTIME_DIR/carlos-key"
pkill -USR2 -f '^[^ ]*/carlos-shell( |$)'
KEY
chmod +x "$shot"
# The volume keys' script: step the sink and tell the backend, which has the shell show the level.
# Volume down waits a quarter of a second, or its release if sooner, as Android does: with the
# power key in that time it is a screenshot, and the volume is never touched. Pressed while the
# power key is already down (not yet held long enough for the power sheet), it is one at once.
# Its marker says what the press is and when its key last moved (uptime, hundredths of a second):
# sway runs a --release binding only when no other key came between, so after the pair the release
# never comes, and a marker not refreshed for 0.8 s (longer than the key's repeat delay) is a
# leftover, not a held key.
volume=$XDG_RUNTIME_DIR/carlos-volume-key
cat > "$volume" <<'KEY'
#!/bin/sh
power=$XDG_RUNTIME_DIR/carlos-power-down
held=$XDG_RUNTIME_DIR/carlos-volume-down
read -r up _ < /proc/uptime
now=${up%.*}${up#*.}
state=""
last=0
[ -f "$held" ] && read -r state last < "$held"
[ -n "$state" ] && [ $((now - ${last:-0})) -gt 80 ] && state=""
tell() {
  printf 'volume\n' >> "$XDG_RUNTIME_DIR/carlos-key"
  pkill -USR2 -f '^[^ ]*/carlos-shell( |$)'
}
step_down() {
  wpctl set-volume @DEFAULT_AUDIO_SINK@ 5%-
  tell
}
# The power key is down now (its marker fresh, under 3 s, and not held for the power sheet).
power_down() {
  [ -f "$power" ] || return 1
  [ $(($(date +%s) - $(stat -c %Y "$power"))) -le 3 ] || return 1
  [ "$(cat "$power" 2>/dev/null)" != held ]
}
case "${1:-}" in
  up)
    wpctl set-volume -l 1 @DEFAULT_AUDIO_SINK@ 5%+
    tell
    ;;
  down)
    case "$state" in
      combo) printf 'combo %s\n' "$now" > "$held"; exit 0 ;;
      stepping) printf 'stepping %s\n' "$now" > "$held"; step_down; exit 0 ;;
      p*) printf '%s %s\n' "$state" "$now" > "$held"; exit 0 ;;
    esac
    if power_down; then
      printf 'combo %s\n' "$now" > "$held"
      printf 'combo\n' > "$power"
      exec "$XDG_RUNTIME_DIR/carlos-screenshot"
    fi
    token="p$$"
    printf '%s %s\n' "$token" "$now" > "$held"
    (
      sleep 0.25
      read -r mine at < "$held" 2>/dev/null || exit 0
      [ "$mine" = "$token" ] || exit 0
      printf 'stepping %s\n' "$at" > "$held"
      step_down
    ) </dev/null >/dev/null 2>&1 &
    ;;
  released)
    rm -f "$held"
    # A tap shorter than the wait: its one step now.
    case "$state" in p*) step_down ;; esac
    ;;
esac
KEY
chmod +x "$volume"
# The desktop keyboard shortcuts belong to the shell, not the focused app: sway consumes them (its
# bindings run before Chromium sees a key, and an app inside a controlled frame would otherwise get
# it) and this script appends the name to the key file, the backend reads every line and the shell
# page handles each. Appending rather than overwriting keeps a key pressed quickly after another.
shortcut=$XDG_RUNTIME_DIR/carlos-shortcut
cat > "$shortcut" <<'KEY'
#!/bin/sh
printf 'shortcut %s\n' "$1" >> "$XDG_RUNTIME_DIR/carlos-key"
pkill -USR2 -f '^[^ ]*/carlos-shell( |$)'
KEY
chmod +x "$shortcut"
# Settings › Keyboard writes the hardware keyboard's layout here (`layout=us`, and `variant=` when
# there is one); only its presence changes sway's default. The shell draws the on-screen keyboard.
keyboard_conf=""
if [ -f /etc/carlos/keyboard ]; then
  layout=""
  variant=""
  while IFS= read -r line; do
    case "$line" in
      layout=*) layout=${line#layout=} ;;
      variant=*) variant=${line#variant=} ;;
    esac
  done < /etc/carlos/keyboard
  if [ -n "$layout" ]; then
    keyboard_conf="input type:keyboard {
  xkb_layout $layout"
    [ -n "$variant" ] && keyboard_conf="$keyboard_conf
  xkb_variant $variant"
    keyboard_conf="$keyboard_conf
}"
  fi
fi
cat > "$config" <<CONF
default_border none
default_floating_border none
# The shell is the screen: its window floats, fitted by carlos-fit (above).
floating_maximum_size -1 x -1
exec $fit $panel
focus_follows_mouse no
# A pointer's theme comes from the carlos package (capitaine-cursors); without one sway draws its
# own fallback, which looks wrong. On a phone, with no pointer, it is never seen.
seat * xcursor_theme capitaine-cursors 24
# A touchpad taps and drags by tap, does not scroll with a finger's direction, ignores the pointer
# while typing and lets both buttons be pressed by tapping them.
input type:touchpad {
  tap enabled
  natural_scroll disabled
  dwt enabled
  middle_emulation enabled
}
$keyboard_conf
# The phone's panel, found above, as a 540-pixel-wide logical screen: its 1080-wide mode gives 2,
# a 720-wide one 1.333. Any other screen (a PC, a virtual machine) stays at its own size.
$panel_conf
# Behind the shell's window, and before it opens, the boot splash's cobalt: from Plymouth to the
# lock screen the screen never turns another colour.
output * bg #2457c5 solid_color
# The volume keys step the output (PipeWire's default sink, which Settings' slider sets too) by 5%,
# up to 100%, on the lock screen as well; the backend is told, so the shell shows the level.
bindsym --locked XF86AudioRaiseVolume exec $volume up
bindsym --locked XF86AudioLowerVolume exec $volume down
bindsym --locked --release XF86AudioLowerVolume exec $volume released
# A keyboard's Print key: the whole screen, and with Shift a part of it the person drags.
bindsym --no-repeat Print exec $shot
bindsym --no-repeat Shift+Print exec $shot area
# The shell's desktop shortcuts. They are sway's, which runs them before the focused app (an app
# in a controlled frame would get the key, not the shell page), and each names itself to the
# backend through carlos-shortcut, which the shell handles. Mod4 is Super, Mod1 is Alt. A release
# binding fires only when no other key came between, which is exactly "Super alone" for Start.
bindsym Mod1+Tab exec $shortcut switch-next
bindsym Mod1+Shift+Tab exec $shortcut switch-prev
bindsym --release Super_L exec $shortcut start
bindsym --no-repeat Mod4+d exec $shortcut show-desktop
bindsym --no-repeat Mod4+Left exec $shortcut snap-left
bindsym --no-repeat Mod4+Right exec $shortcut snap-right
bindsym --no-repeat Mod4+Up exec $shortcut maximize
bindsym --no-repeat Mod4+Down exec $shortcut restore
bindsym --no-repeat Mod1+F4 exec $shortcut close-window
bindsym --no-repeat Mod4+l exec $shortcut lock
bindsym --no-repeat Mod4+a exec $shortcut quick
bindsym --no-repeat Mod4+n exec $shortcut notifications
bindsym --no-repeat Mod4+e exec $shortcut files
# The number row is Hyprland's: Super+1..4 switch workspace, Super+Shift+1..4 move the window in
# front there without following it, and Ctrl+Super+Left/Right cycle. Super+t keeps the current
# workspace tiled (off, on with the last layout) and Super+g gives it a grid.
bindsym --no-repeat Mod4+1 exec $shortcut workspace-1
bindsym --no-repeat Mod4+2 exec $shortcut workspace-2
bindsym --no-repeat Mod4+3 exec $shortcut workspace-3
bindsym --no-repeat Mod4+4 exec $shortcut workspace-4
bindsym --no-repeat Mod4+Shift+1 exec $shortcut move-to-1
bindsym --no-repeat Mod4+Shift+2 exec $shortcut move-to-2
bindsym --no-repeat Mod4+Shift+3 exec $shortcut move-to-3
bindsym --no-repeat Mod4+Shift+4 exec $shortcut move-to-4
bindsym --no-repeat Ctrl+Mod4+Left exec $shortcut workspace-prev
bindsym --no-repeat Ctrl+Mod4+Right exec $shortcut workspace-next
bindsym --no-repeat Mod4+t exec $shortcut toggle-tiling
bindsym --no-repeat Mod4+g exec $shortcut arrange-grid
exec "$session_start"
# Chromium keeps its own password store (basic): with the graphical session up it could reach GNOME's
# keyring, which asks to be unlocked, and cookies saved under the basic store would no longer read.
# Sites' scrollbars are overlay marks that show only while a page moves (design/GUIDELINES.md,
# Scrolling): a phone draws no scrollbar. Cameras come through PipeWire and the portal (libcamera),
# not the raw V4L2 nodes, which on Qualcomm phones are the camera block's internal pieces.
# One feature per flag: a comma ends a command in sway's config (the backend merges the flags).
# --disable-pinch: a two-finger pinch must not rescale the shell or the frames inside it. The
# viewport meta cannot do it (desktop Chromium ignores it; checked on the phone), and the shell
# sets its own scale (size.js; the Browser's own zoom controls).
exec ${safe_env}$runner $prefix/bin/carlos-shell --launcher $prefix/bin/chromium-launch --chromium /usr/lib/chromium/chromium --user-data-dir $state/profile --home $home --downloads $home/Downloads --web $prefix/share/carlos-shell/web --light $prefix/share/carlos-shell/light $blocklist $filters --terminal-socket $terminal_socket --windowed -- --ozone-platform=wayland --no-startup-window --disable-pinch --password-store=basic --enable-features=OverlayScrollbar --enable-features=WebRtcPipeWireCamera $extra
CONF
# Settings of the system's own for sway, from packages (carlos-phone-screen: a phone's screen in a
# virtual machine); only the files that exist, so sway never reports a missing one.
for extra_conf in /etc/carlos/sway.d/*.conf; do
  [ -f "$extra_conf" ] && echo "include $extra_conf" >> "$config"
done

if [ "$nested" -eq 0 ]; then
  # On the phone's own seat (from the login screen): touch on the panel; the power key turns the
  # screen off and on (below), and the lock screen has the way out of the session. Without Phosh, logind would power the phone off on a short press: the
  # session holds that back (elogind-inhibit below). The shell draws its own keyboard.
  # The power key is sway's: a short press turns the screen off if it shows, and a press turns it on
  # at once when it is off (on the press, not the release: off, a press can mean nothing else), and
  # holding it opens the power sheet
  # through the backend. It works whatever the shell's page is doing; the backend follows the
  # screen and the shell locks when it goes dark. Holding it for many seconds still powers the
  # phone off in hardware (the PMIC's own reset), which stays as the way out of a frozen screen.
  power=$XDG_RUNTIME_DIR/carlos-power-key
  cat > "$power" <<'KEY'
#!/bin/sh
down=$XDG_RUNTIME_DIR/carlos-power-down
decided=$XDG_RUNTIME_DIR/carlos-power-decided

# The panel's first commit after it was off fails (sway: "Backend commit failed") and changes
# nothing; asked again at once, it takes, the screen on in about 0.2 s (where waiting 0.4 s to find
# the first one had failed made it a second).
screen_on() {
  for i in 1 2 3 4 5 6; do
    swaymsg output '*' power on >/dev/null
    swaymsg output '*' power on >/dev/null
    swaymsg -r -t get_outputs | grep -q '"power": true' && break
    sleep 0.2
  done
}

case "${1:-}" in
  press)
    # sway's --no-repeat keeps a held key from pressing again; a marker already here means a press
    # is being timed, so a stray repeat must not restart it (it would turn the release into a
    # short press and the screen off under the power card).
    # A marker over 3 s old is a press whose release sway never delivered (it runs a --release
    # binding only when no other key came between, as after volume down and power together).
    # The key has no repeat, so a press comes only after a release: a pair's or a hold's marker
    # still here is that leftover; a press being timed only, if under 3 s old, a stray repeat.
    if [ -f "$down" ]; then
      case "$(cat "$down" 2>/dev/null)" in
        combo|held) ;;
        *) [ $(($(date +%s) - $(stat -c %Y "$down"))) -le 3 ] && exit 0 ;;
      esac
      rm -f "$down"
    fi
    # Volume down already down (its marker moved within 0.8 s): a screenshot. Within its wait the
    # volume was never touched; held longer, its steps stand.
    held=$XDG_RUNTIME_DIR/carlos-volume-down
    if [ -f "$held" ]; then
      read -r state last < "$held"
      read -r up _ < /proc/uptime
      now=${up%.*}${up#*.}
      if [ "$state" != combo ] && [ $((now - ${last:-0})) -le 80 ]; then
        printf 'combo %s\n' "$now" > "$held"
        printf 'combo\n' > "$down"
        exec "$XDG_RUNTIME_DIR/carlos-screenshot"
      fi
    fi
    rm -f "$decided"
    token="$$ $(date +%s)"
    printf '%s\n' "$token" > "$down"
    # Detached from sway's exec so the key press returns at once; if the marker still holds this
    # press's token after half a second, it is a hold: wake the screen and tell the shell.
    (
      sleep 0.5
      [ "$(cat "$down" 2>/dev/null)" = "$token" ] || exit 0
      printf 'held\n' > "$down"
      swaymsg -r -t get_outputs | grep -q '"power": true' || screen_on
      # BusyBox's pkill -x compares the whole command path, not the name: match the backend's
      # own command line, which starts with its path (this script's doesn't).
      pkill -USR1 -f '^[^ ]*/carlos-shell( |$)'
    ) </dev/null >/dev/null 2>&1 &
    # Off, the press itself turns the screen on, and its release does nothing more; on, the release
    # decides (a short press turns it off). The release waits for this decision.
    if swaymsg -r -t get_outputs | grep -q '"power": true'; then
      printf 'on\n' > "$decided"
    else
      printf 'woke\n' > "$decided"
      screen_on
    fi
    ;;
  release)
    # Woken from sleep, sway runs the press and the release together and the release can start
    # first: it waits for its press, or that press would be timed into a hold (the power sheet).
    i=0
    while [ ! -f "$down" ] && [ "$i" -lt 15 ]; do
      sleep 0.02
      i=$((i + 1))
    done
    [ -f "$down" ] || exit 0
    state=$(cat "$down" 2>/dev/null)
    if [ "$state" != "held" ] && [ "$state" != "combo" ]; then
      i=0
      while [ ! -f "$decided" ] && [ "$i" -lt 50 ]; do
        sleep 0.02
        i=$((i + 1))
      done
      [ "$(cat "$decided" 2>/dev/null)" = woke ] && state=woke
    fi
    if [ "$state" = "held" ] || [ "$state" = "combo" ] || [ "$state" = "woke" ]; then
      rm -f "$down" "$decided"
    else
      rm -f "$decided"
      # A short press: the hold did not happen, so do today's toggle. Off, the shell first fades the
      # screen to black (a quarter of a second); the panel goes off after it whatever the page does.
      rm -f "$down"
      if swaymsg -r -t get_outputs | grep -q '"power": true'; then
        printf 'screen-off\n' >> "$XDG_RUNTIME_DIR/carlos-key"
        pkill -USR2 -f '^[^ ]*/carlos-shell( |$)'
        sleep 0.26
        swaymsg output '*' power off >/dev/null
      else
        screen_on
      fi
    fi
    ;;
esac
KEY
  chmod +x "$power"
  cat >> "$config" <<CONF
$touch_conf
bindsym --locked --no-repeat XF86PowerOff exec $power press
bindsym --locked --release XF86PowerOff exec $power release
# Some phone kernels expose the physical power key as KEY_WAKEUP instead of KEY_POWER.
# XKB names that key XF86WakeUp; send it through the same short-press/hold handling.
bindsym --locked --no-repeat XF86WakeUp exec $power press
bindsym --locked --release XF86WakeUp exec $power release
CONF
  # Sleep: on a device with a battery (a phone, a laptop), once every screen has been off for the
  # chosen time (Settings › Display, 30 s by default, never at 0) and nothing holds it awake, it
  # suspends; a call, a text or the power key wakes it. What holds it: sound playing or recording (a
  # PipeWire stream not corked, Bluetooth's too), a call on the modem (one ringing turns the screen
  # on; one whose screen the power key turned off still holds), an upgrade (apk), an ssh login (in
  # place of postmarketOS's sleep-inhibitor, a Python daemon), and elogind's sleep inhibitors, which
  # loginctl itself honours. Before trying, it asks elogind and the kernel whether this device can
  # sleep, and leaves the reason in the runtime folder when it cannot. A long gap between two looks
  # is a sleep that just ended: the wait starts again, so what woke it (a call ringing) has time to
  # turn the screen on.
  if grep -qs Battery /sys/class/power_supply/*/type; then
    autosuspend=$XDG_RUNTIME_DIR/carlos-autosuspend
    autosuspend_script > "$autosuspend"
    chmod +x "$autosuspend"
    echo "exec $autosuspend" >> "$config"
  fi
  # The session's D-Bus, one of its own unless one is already there.
  bus=""
  if [ -z "${DBUS_SESSION_BUS_ADDRESS:-}" ]; then
    if [ -S "$XDG_RUNTIME_DIR/bus" ]; then export DBUS_SESSION_BUS_ADDRESS=unix:path=$XDG_RUNTIME_DIR/bus; else bus=dbus-run-session; fi
  fi
  export XDG_CURRENT_DESKTOP=carlOS XDG_SESSION_TYPE=wayland
  # The power key held back from elogind, and the session's output, which the login screen gives
  # the console, sent to syslog (logread on postmarketOS, /var/log/messages on Alpine).
  set -- elogind-inhibit --what=handle-power-key --who=carlos --why="the shell handles the power key" "$compositor" --config "$config"
  [ -n "$bus" ] && set -- "$bus" -- "$@"
  # Not a pipe into logger: what sway starts (the backend) inherits the output and outlives sway, so
  # a pipe's logger never saw its end, the script never went on, and greetd never saw the session
  # end (a crashed sway left the phone black). A fifo carries the output instead, and the script goes
  # on as soon as sway is gone: it stops what sway left, and greetd logs the user straight back in.
  log=$XDG_RUNTIME_DIR/carlos-session.log
  rm -f "$log"
  mkfifo "$log"
  logger -t carlos-session < "$log" &
  logger_pid=$!
  "$@" > "$log" 2>&1 || true
  stop_old_session
  kill "$logger_pid" 2>/dev/null || true
  rm -f "$log"
  exit 0
fi

if [ "$nested" -eq 1 ]; then
  # Inside Phosh: sway is a Wayland client of phoc, in a window of Phosh's size.
  export WAYLAND_DISPLAY=${WAYLAND_DISPLAY:-wayland-0}
  export WLR_BACKENDS=wayland
  # phoc gives sway a window 720 pixels wide (Phosh's 360 at the 2x buffer phoc asks of a
  # nested client): 4/3 makes it 540 logical pixels, as on the phone's own screen.
  echo 'output * scale 1.333333' >> "$config"
fi
# Not exec: when sway ends (a crash, Restart now, the phone check), this script stops what sway's
# exec lines started (the backend, the auto-suspend loop), which would outlive it and keep the
# session from ending; greetd then sees the session end and logs the user straight back in.
"$compositor" --config "$config" || true
stop_old_session
exit 0
