# Identity operations

*For administrators and platform engineers who need to check Identity, diagnose a locked session or test an installed build.*

[Identity](../README.md) · [Architecture](architecture.md) · [Interface](interface.md)

**[Restarting Identity](#when-identity-restarts) clears the gateway registration.** The backend cannot reconnect on its own.
Its next failed request can end the graphical session and close open applications.
In a safe start, the backend stays up.

[Check the service](#check-the-service) · [Diagnose a failure](#diagnose-a-failure) · [Read the attempt count](#read-the-attempt-count) · [The secret record](#the-secret-record) · [Development builds](#development-builds)

## Check the service

Run these checks as root on the device. They do not restart the service.

Check the OpenRC service status.

```sh
rc-service carlos-identity status
```

Expect `status: started`. If the service is down, check the system log for `carlos-identity`.

Compare the process credentials with the service account.

```sh
grep -E '^(Uid|Groups):' /proc/$(pidof identity)/status
id carlos-identity
```

The process UID must match the nonzero UID of `carlos-identity`.
Identity needs no supplementary group, and the package puts `carlos-identity` in none.
A running service alone does not confirm that a backend registered.

## Diagnose a failure

| Observation | Check next |
|---|---|
| Every unlock attempt restarts the session | [Check the service](#check-the-service). Confirm that the session started the installed backend through `gateway-launch`. |
| The lock says “The device cannot be unlocked right now.” | Check for a [safe start](#when-a-request-fails) and a missing or failed Identity connection. |
| No secret unlocks the device | [Check the secret record](#check-the-secret-record). If it is missing or unparseable, Identity cannot check any secret. |
| The system log shows `identity-adopt:` lines | Read [the upgrade step](#the-upgrade-step). It logs each change it makes and each step it cannot finish. |
| A native service refuses one request and accepts the next | Check [connection limits](interface.md#limits) and timeouts. The next request can open a new connection. |
| Identity reports a delay before checking the PIN | [Read the attempt count](#read-the-attempt-count). A restart can start the full delay again. |
| Identity exits after a wrong attempt | Check the system log, free space and write access to the [state directory](#installed-files). |
| The lock returns while you use the shell | Check the backend log for `Chromium closed`. An [unexpected browser exit](#when-chromium-closes) ends the session. |
| A window needs a click before it accepts typing after unlock | Check that the session uses [carlOS Sway](../../../../distribution/apk/carlos-sway/). Focus a text field, lock the session, click the lock surface and unlock. The next character must reach the field without another click. |
| A development session cannot unlock | Check the [build path](#development-builds). A backend in the home directory cannot register. |

## When a request fails

The backend treats a missing descriptor, a socket error, a timeout or an invalid reply as a failed exchange.
A valid [`refused` reply](interface.md#requests-and-replies) means Identity answered the request.

| Backend state | Result of a failed exchange |
|---|---|
| Safe start (`CARLOS_SAFE=1`) | The backend stays up. An unlock or a change of the secret reports “The device cannot be unlocked right now.” |
| Normal start, no valid reply yet | The lock displays the PIN pad. The page stays locked. An unlock or a change of the secret exits with status 75. |
| Normal start, at least one valid reply | The backend exits with status 75 on the next failed Identity exchange. |

The [session script](../../../../platforms/phone/session.sh) ends a normal graphical session when the backend exits.
The next session starts locked. The third start within two minutes selects a safe start
to stop a restart loop.

### When Chromium closes

If Chromium exits unexpectedly or the shell cannot start after its retries,
the [backend](../../../backend/backend.ts) exits with status 75. This closes
open applications. The next graphical session starts locked.

Check the log for `startup attempt` before `Chromium closed`. Those entries
identify the failed starts. A planned shutdown keeps its original exit status.
Image preparation uses a separate timeout.

### When Identity restarts

Identity keeps its gateway record in memory. A crash, an upgrade that restarts Identity,
an [event timeout](#when-identity-stops-answering) or a [failed attempt write](#read-the-attempt-count)
clears that record.

| Event | What to expect |
|---|---|
| Identity starts again | No gateway exists until a launcher registers one. The saved attempt count still applies. |
| A native service uses an old connection | The query fails. The next query opens a connection and checks the current gateway. |
| The backend uses its old descriptor | The exchange fails. The [backend state](#when-a-request-fails) determines whether it exits. |
| A new graphical session starts | The launcher registers a locked gateway. The owner must unlock again. |

### When Identity is unreachable at session start

The launcher starts the backend without `--identity-fd`. The lock shows the PIN pad.
Native services refuse management requests.

Starting Identity later cannot repair the missing connection.
A new session must run the installed launcher while Identity is available.

### When Identity stops answering

The native client sets a one-second timeout on each socket operation.
If a query fails, the caller refuses that request. See [C client behavior](interface.md#c-client).

The backend can retry a read after a signal interrupts it.
It checks a one-second deadline before retrying. A read already in progress can wait another second.
The read phase can therefore take about two seconds.

Identity also sets a separate two-second alarm for each event.
If an event exceeds this limit, the process exits. OpenRC [starts it again](#start-order).

## Read the attempt count

Run this command as root.

```sh
cat /var/lib/carlos-identity/attempts
```

The file contains one decimal count followed by a line feed. It records consecutive wrong attempts.
A count of `5` starts a 30-second delay. The file does not record the time remaining.

Identity calculates the [retry delay](interface.md#wrong-attempts-and-waits) from the count and the boot clock.
If the saved count requires a delay, the full delay starts again when Identity starts.

| Condition | Identity behavior |
|---|---|
| File absent | Starts at zero. This is normal on a new installation. |
| File unreadable or invalid | Logs the error at startup and starts at zero. |
| Cannot save a wrong attempt | Exits without replying. The supervisor restarts Identity. Check storage before another attempt. |
| Cannot save a reset after a correct PIN | Logs the error and accepts the PIN. The previous count can apply again after a restart. |

## The secret record

The account `carlos-identity` owns `/var/lib/carlos-identity/secret`. The file mode is `0600`.
The record stores a verifier for the owner's PIN or password.

| Line | Contents |
|---|---|
| 1 | Record format and version, `carlos-identity-secret 1` |
| 2 | Secret kind, `none`, `pin` or `password` |
| 3 | Minimum and maximum length in bytes |
| 4 | `crypt` verifier, empty for `none` |

Identity reads the record once at startup. A change through Identity replaces the whole file.

If the record is missing or unparseable, Identity cannot check a secret.
`secret`, `kind`, `unlock`, `check` and `change` reply `refused`, and nothing unlocks.
Identity never reads a missing record as a device without a secret.

### Check the secret record

Run these commands as root. They print the first three lines only, never the verifier.

```sh
stat -c '%U:%G:%a' /var/lib/carlos-identity/secret
head -n 3 /var/lib/carlos-identity/secret
```

For a PIN adopted from the account's password, expect this output:

```text
carlos-identity:carlos-identity:600
carlos-identity-secret 1
pin
4 12
```

If `stat` reports that the file does not exist, check for the marker with `ls /etc/carlos/identity-adopted`.
With the marker present, the record is lost. The upgrade step does not adopt the account's password again.

### The upgrade step

Restart the device after an upgrade. Before each start of Identity, OpenRC runs
[`identity-adopt`](../../../../distribution/apk/carlos-identity/identity-adopt) as root.

If both the record and the marker are absent, the script checks the installed
`carlos` package. It reads the account's password field only if that package
requires `carlos-identity`. During installation, the old package can still be
active. At the next boot, the script checks the installed package again.

The script selects UID 10000, or the first account with a UID from 1000 to 59999
if UID 10000 is absent. The marker `/etc/carlos/identity-adopted` distinguishes
a lost record from a first installation. A device without a PIN has a `none` record.

If the package query fails, the script leaves the account unchanged. Identity
still starts. It cannot unlock the session without a record. Check the
`carlos-identity` log for lines that start with `identity-adopt:`.

| Marker | Record | Account's field in `/etc/shadow` | Action |
|---|---|---|---|
| Absent | Absent | A `$6$` hash with a plain salt | Writes a `pin` record with lengths `4 12` and the hash as its verifier, reads it back, then writes the marker |
| Absent | Absent | Empty | Writes a `none` record, reads it back, then writes the marker |
| Absent | Absent | Any other form | Nothing. It logs one line, and Identity cannot check. |
| Absent | Present | Any | Writes the marker |
| Present | Absent | Not read | Nothing. The record is lost and Identity cannot check. |
| Present | Present | Not `*` | Sets the field to `*` if `carlos-autologin` is installed and `greetd` is stopped. Otherwise nothing. |
| Present | Present | `*` | Nothing |

A run that writes the record or the marker goes on to the field rule in the same run.
If the account's field cannot be read, or the record cannot be written and read back, the step adopts nothing.
It tries again at the next start.

The script leaves the field intact while `greetd` runs. At boot, Identity starts
before `greetd`. The script sets the field to `*` only on devices with `carlos-autologin`.

Check the field without printing it. Replace `10000` if the device's account has another UID.

```sh
user=$(getent passwd 10000 | cut -d: -f1)
awk -F: -v user="$user" '$1 == user { print ($2 == "*" ? "locked" : "not locked") }' /etc/shadow
```

### Supported paths

A clean installation, an upgrade from the latest upstream release and “Go back” to that release are supported.
The upstream release stores a keypad PIN as a `$6$` hash with a plain salt.
The upgrade step adopts that hash as the verifier for a PIN of 4 to 12 digits.
An empty field means no secret.

Any other form of the account's password is unsupported: another hash method, a `rounds=` salt,
or `*` or `!`. The step writes nothing, leaves the account's password as it is and logs one line.
Identity cannot check, so the lock cannot open. To recover, open a root shell over SSH and do one of these:

- Remove the account's password, then restart the device. The step adopts the empty field as no secret,
  and the owner sets a new PIN in Settings.

  ```sh
  passwd -d "$(getent passwd 10000 | cut -d: -f1)"
  ```

  Replace `10000` as above if the device's account has another UID.

- Reinstall the packages the root helper kept from the previous release, then restart the device.

  ```sh
  apk add /var/lib/carlos-root/previous/*.apk
  ```

Between installing the update and restarting the device, the older Settings that is still running
cannot change the PIN. The root helper drops its request, the sheet stops waiting after 30 seconds
with its own message, and nothing changes. After the restart, Settings changes the PIN through Identity.

### Going back

“Go back” asks the [root helper](../../../../distribution/apk/carlos/carlos-root) to
reinstall the previous release. The helper checks the saved `carlos` package first.

- If the package requires Identity, the secret stays in the Identity record.
- If the package uses the old lock, the helper runs `identity-adopt release`
  to restore the account's password field. If this step fails, the helper
  stops before installation and reports the reason.

The old lock keeps the PIN even if another package, such as `carlos-identity-root`,
keeps Identity installed. At boot, the [upgrade step](#the-upgrade-step) checks
which lock the installed `carlos` package uses.

| Before going back | `identity-adopt release` does |
|---|---|
| A `pin` record | Writes the verifier as the account's field, then removes the marker and the record |
| A `none` record | Empties the account's field, then removes the marker and the record |
| A `password` record | Stops. Change the password to a PIN in Settings before you return to the old lock. |
| A damaged record | Nothing. Going back is refused. |
| A marker and no record | Nothing. Going back is refused. |
| Neither | Nothing. The secret was already handed back. |

If the field cannot be written, or the marker or the record cannot be removed afterward, going back stops and says so.

## Installed files

The [`carlos-identity` package](../../../../distribution/apk/carlos-identity/) provides the service, the launcher, the upgrade step and `identity-notices`.
Its subpackage `carlos-identity-root` provides `as-root`.
The [`carlos` package](../../../../distribution/apk/carlos/APKBUILD) supplies the backend.

| Path | Purpose and access |
|---|---|
| `/usr/libexec/carlos/identity` | Root-owned service binary, mode `0755`. Runs as `carlos-identity`. |
| `/usr/libexec/carlos/gateway-launch` | Launcher, `root:carlos-gateway`, mode `2755` (set-group-ID). |
| `/usr/libexec/carlos/identity-adopt` | The [upgrade step](#the-upgrade-step), root-owned, mode `0755`. Run as root by the init script and by “Go back”. |
| `/usr/libexec/carlos/identity-notices` | Prints [one line for each approval notice](interface.md#identity-notices), mode `0755`. The backend runs it under the session account. |
| `/usr/bin/as-root` | Runs one command as root once the owner approves it, mode `0755`, from `carlos-identity-root` ([Root with approval](../../../../docs/updates.md#root-with-approval)). Not set-user-ID: it runs as root only through doas or sudo. |
| `/usr/lib/carlos/bin/carlos-shell` | Root-owned backend, mode `0711`. The session account can execute the binary but cannot read it. |
| `/etc/init.d/carlos-identity` | OpenRC service script |
| `/var/lib/carlos-identity/` | State directory, `carlos-identity:carlos-identity`, mode `0700` |
| `/var/lib/carlos-identity/attempts` | Attempt count. Only Identity and root can write it. |
| `/var/lib/carlos-identity/secret` | The [secret record](#the-secret-record), owner `carlos-identity`, mode `0600` |
| `/etc/carlos/identity-adopted` | Adoption marker, an empty root-owned file. Its presence means the secret was adopted once. |
| `/run/carlos-identity/` | Runtime directory, owner `carlos-identity`, mode `0755`. The init script creates it at each start. |
| `/run/carlos-identity/identity.sock` | [Unix socket](interface.md#the-socket), mode `0666` |

Native services compile the [C client](interface.md#what-a-native-reader-does) from source.
The package omits `client.c` and `client.h`.

## Accounts

The [pre-install script](../../../../distribution/apk/carlos-identity/carlos-identity.pre-install) creates missing service accounts and groups.
It checks existing entries before installation. Error messages start with `carlos-identity:`.

| Account or group | Required properties |
|---|---|
| User `carlos-identity` | Unique nonzero UID, primary group `carlos-identity`, home `/dev/null` and shell `/sbin/nologin` |
| Group `carlos-identity` | Unique group ID. No other members or accounts with this primary group. |
| Group `carlos-gateway` | Unique nonzero group ID. No members or accounts with this primary group. |

The package puts `carlos-identity` in no supplementary group.

The post-install script checks the state directory's type, owner, group and mode.
A symlink or incorrect permissions stop installation.

Identity does not read `/etc/shadow`. The [upgrade step](#the-upgrade-step) reads and writes the account's password field as root.

## Start order

The [post-install script](../../../../distribution/apk/carlos-identity/carlos-identity.post-install) adds Identity to the default OpenRC runlevel.
On a running device, it also starts the service. In an image build, the service starts at first boot.

1. OpenRC starts `carlos-identity` before `greetd`.
2. The init script runs the [upgrade step](#the-upgrade-step) as root. If the step cannot finish, it logs why and the start goes on.
3. The init script creates the runtime directory.
4. `supervise-daemon` runs Identity as `carlos-identity`.
5. Identity reads the attempt count and the [secret record](#the-secret-record) and opens the socket.
6. The session script starts `/usr/libexec/carlos/sway` from `carlos-sway`.
7. Sway starts `gateway-launch`. Its child registers with Identity and runs the backend.
8. The launcher starts `carlos-lock`. The backend waits for the lock acknowledgement before it starts the page.

If the lock client stops, the launcher replaces it. Three exits in less than
60 seconds end a normal session with status 75. In safe mode, the launcher
waits one second between attempts. The screen stays covered during replacement
if the session was locked.

Install the matching launcher, backend, lock client and compositor together.
The stock `sway` executable does not provide the private connection.

The [init script](../../../../distribution/apk/carlos-identity/carlos-identity.initd) sends standard error to the system log with the tag `carlos-identity`.
The supervisor waits two seconds after an exit before restarting Identity. There is no restart limit.

On removal, the [package script](../../../../distribution/apk/carlos-identity/carlos-identity.pre-deinstall) asks OpenRC to stop Identity,
runs `identity-adopt release` to [hand the secret back](#going-back) and removes the default runlevel entry.
Package removal continues even if any of these steps fails. A refused hand-back is logged and changes nothing.
The accounts, groups and state directory remain on the device.

## Development builds

The session uses the launcher only for the installed backend under `/usr/lib/carlos`.
A home-directory build starts directly. It can display the lock but cannot unlock.
An unlock attempt follows the [request failure rules](#when-a-request-fails).

| Task | Tool and expected behavior |
|---|---|
| Run a home-directory build | [`platforms/phone/dev`](../../../../platforms/phone/dev) warns when the launcher is installed and continues the build. |
| Test a change that requires unlocking | [`platforms/phone/try-packages`](../../../../platforms/phone/try-packages) installs the root-owned backend at the packaged path with mode `0711`. |
| Return to the installed build | `platforms/phone/dev --off` selects the installed build. |

If no development build exists, `dev --page` tries to copy the installed backend.
Mode `0711` prevents the session account from reading that binary.
The tool stops before building and leaves the phone unchanged.
Use a full development build for page work or `try-packages` for an unlock test.

### What the launcher refuses

[`gateway-launch`](../gateway/launch.c) checks its [argument table](interface.md#the-launcher) before connecting.
An unsupported argument, missing path or relative path stops the launcher.

Run this argument check on a test system.

```sh
/usr/libexec/carlos/gateway-launch --web /tmp/page; echo "exit $?"
```

Expect one line on standard error followed by `exit 64`.
The launcher supplies the installed backend path and replaces `PATH`.
Other environment variables pass through.

An unreachable Identity service does not cause an argument error.
If a second compositor starts a launcher while a gateway is registered,
Identity treats that connection as ordinary and refuses its gateway requests.
