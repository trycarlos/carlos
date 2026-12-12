#!/bin/sh
# The phone's boot-check: deploys a build to the phone's /tmp, runs the session nested in Phosh,
# and checks it the way a user and a website would. Run from the laptop.
#
#   phone/smoke.sh [SSH-HOST] [TARBALL]      (defaults: phone, phone/dist/carlos-phone.tgz)
# `phone` is an ssh host alias for the device.
#
# Checks: the page is ready (the shell installed as an IWA), a tab loads (controlled frames), the
# GPU is hardware, and what a site sees (identity-echo.py): navigator.webdriver false, no
# ControlledFrame brand in the page or in any request, the phone's pixel ratio. Leaves the session
# running for a look; stop it with: ssh HOST systemctl --user stop carlos-phone identity-echo
# Writes only under /tmp on the phone; needs no root.
# CARLOS_WEB=DIR lays a page build from the laptop over the build's (DIR is a shell/app build,
# shell/app/build.sh /tmp/page): a change to the page needs no new backend (phone/LAYOUT.md).
set -u
host=${1:-phone}
here=$(cd "$(dirname "$0")" && pwd)
tarball=${2:-$here/dist/carlos-phone.tgz}
[ -f "$tarball" ] || { echo "no build at $tarball: run phone/build.sh" >&2; exit 2; }

scp -q "$tarball" "$host:/tmp/carlos-phone.tgz"
scp -q "$here/session.sh" "$here/identity-echo.py" "$host:/tmp/"
web_overlay=0
if [ -n "${CARLOS_WEB:-}" ]; then
  tar czf /tmp/carlos-web.tgz -C "$CARLOS_WEB" . && scp -q /tmp/carlos-web.tgz "$host:/tmp/" && rm /tmp/carlos-web.tgz
  web_overlay=1
fi
ssh "$host" "web_overlay=$web_overlay sh -s" <<'REMOTE'
set -u
# Nested needs Phosh. Run from the carlOS session itself, session.sh would stop that session's target
# and overwrite its sway config, and the backend's port is the session's.
if ! pgrep phosh >/dev/null && pgrep -f '^[^ ]*/carlos-shell( |$)' >/dev/null; then
  echo "the phone is in the carlOS session, not Phosh: log into Phosh for the smoke test" >&2
  exit 1
fi
# sway moves what it starts out of the unit, so the backend's lines are read by time, not by unit.
since=$(date '+%Y-%m-%d %H:%M:%S')
systemctl --user stop carlos-phone identity-echo 2>/dev/null
# The old backend holds the port until it has gone.
for i in $(seq 1 20); do netstat -ltn 2>/dev/null | grep -q ':8471 ' || break; sleep 1; done
rm -rf /tmp/carlos-user && mkdir -p /tmp/carlos-user
tar xzf /tmp/carlos-phone.tgz -C /tmp/carlos-user --strip-components=1 && rm /tmp/carlos-phone.tgz
mv /tmp/session.sh /tmp/identity-echo.py /tmp/carlos-user/
if [ "$web_overlay" = 1 ]; then
  tar xzf /tmp/carlos-web.tgz -C /tmp/carlos-user/share/carlos-shell/web && rm /tmp/carlos-web.tgz
  echo "page files from the laptop"
fi
systemd-run --user --unit=identity-echo --collect python3 /tmp/carlos-user/identity-echo.py >/dev/null
systemd-run --user --unit=carlos-phone --collect --setenv=CARLOS_OPEN=http://127.0.0.1:9999/ \
  sh /tmp/carlos-user/session.sh --nested /tmp/carlos-user >/dev/null
for i in $(seq 1 60); do
  journalctl --user -u identity-echo --since "$since" -o cat | grep -q '^PAGE ' && break
  sleep 2
done
sleep 2
log=$(journalctl --user --since "$since" -o cat)
echo=$(journalctl --user -u identity-echo --since "$since" -o cat)
pass=0; fail=0
check() { if [ "$2" -eq 0 ]; then echo "ok   $1"; pass=$((pass+1)); else echo "FAIL $1"; fail=$((fail+1)); fi; }
echo "build: $(cat /tmp/carlos-user/commit)"
printf '%s\n' "$log" | grep -q 'carlos-shell: page ready'; check "page ready (the shell is installed as an IWA)" $?
printf '%s\n' "$log" | grep -q 'tab loaded http://127.0.0.1:9999/'; check "a tab loads (controlled frames)" $?
printf '%s\n' "$log" | grep 'carlos-shell: gpu' | grep -q '(hardware)'; check "hardware GPU: $(printf '%s\n' "$log" | grep 'carlos-shell: gpu' | head -1 | cut -c20-90)" $?
printf '%s\n' "$echo" | grep '^PAGE ' | grep -q '"webdriver":false'; check "navigator.webdriver is false" $?
printf '%s\n' "$echo" | grep '^PAGE ' | grep -qv 'ControlledFrame'; check "the page's brands have no ControlledFrame" $?
printf '%s\n' "$echo" | grep '^HEADERS ' | grep -q 'ControlledFrame'; [ $? -ne 0 ]; check "no request carries the ControlledFrame brand" $?
printf '%s\n' "$echo" | grep '^PAGE ' | grep -q '"width":360,'; check "a site lays out at the phone's 360 px ($(printf '%s\n' "$echo" | grep '^PAGE ' | grep -o '"screen":"[^"]*","width":[0-9]*,"dpr":[0-9.]*'))" $?
[ -S "${XDG_RUNTIME_DIR:-/run/user/$(id -u)}/carlos/terminal.sock" ]; check "the terminal agent's socket is up (Terminal opens the phone's shell)" $?
echo "$pass passed, $fail failed"
REMOTE
