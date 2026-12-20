# Identity operations

*For administrators and platform engineers who need to check Identity, diagnose a locked session or test an installed build.*

[Identity](../README.md) · [Architecture](architecture.md) · [Interface](interface.md)

**[Restarting Identity](#when-identity-restarts) clears the gateway registration.** The backend cannot reconnect on its own.
Its next failed request can end the graphical session and close open applications.
In a safe start, the backend stays up.

[Check the service](#check-the-service) · [Diagnose a failure](#diagnose-a-failure) · [Read the attempt count](#read-the-attempt-count) · [Development builds](#development-builds)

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
The process groups must include the group ID of `shadow`.
A running service alone does not confirm that a backend registered.

## Diagnose a failure

| Observation | Check next |
|---|---|
| Every unlock attempt restarts the session | [Check the service](#check-the-service). Confirm that the session started the installed backend through `gateway-launch`. |
| The lock says “The device cannot be unlocked right now.” | Check for a [safe start](#when-a-request-fails) and a missing or failed Identity connection. |
| A device with no PIN shows the PIN pad | Check the `shadow` group and [account file permissions](#accounts). The backend requires a PIN if it cannot confirm an empty password. |
| A native service refuses one request and accepts the next | Check [connection limits](interface.md#limits) and timeouts. The next request can open a new connection. |
| Identity reports a delay before checking the PIN | [Read the attempt count](#read-the-attempt-count). A restart can start the full delay again. |
| Identity exits after a wrong attempt | Check the system log, free space and write access to the [state directory](#installed-files). |
| A development session cannot unlock | Check the [build path](#development-builds). A backend in the home directory cannot register. |

## When a request fails

The backend treats a missing descriptor, a socket error, a timeout or an invalid reply as a failed exchange.
A valid [`refused` reply](interface.md#requests-and-replies) means Identity answered the request.

| Backend state | Result of a failed exchange |
|---|---|
| Safe start (`CARLOS_SAFE=1`) | The backend stays up. An unlock or PIN change reports “The device cannot be unlocked right now.” |
| Normal start, no valid reply yet | The lock displays the PIN pad. The page stays locked. An unlock or PIN change exits with status 75. |
| Normal start, at least one valid reply | The backend exits with status 75 on the next failed Identity exchange. |

The [session script](../../../../platforms/phone/session.sh) ends a normal graphical session when the backend exits.
The next session starts locked. The third start within two minutes selects a safe start
to stop a restart loop.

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

## Installed files

The [`carlos-identity` package](../../../../distribution/apk/carlos-identity/) provides the service and launcher.
The [`carlos` package](../../../../distribution/apk/carlos/APKBUILD) supplies the backend.

| Path | Purpose and access |
|---|---|
| `/usr/libexec/carlos/identity` | Root-owned service binary, mode `0755`. Runs as `carlos-identity`. |
| `/usr/libexec/carlos/gateway-launch` | Launcher, `root:carlos-gateway`, mode `2755` (set-group-ID). |
| `/usr/lib/carlos/bin/carlos-shell` | Root-owned backend, mode `0711`. The session account can execute the binary but cannot read it. |
| `/etc/init.d/carlos-identity` | OpenRC service script |
| `/var/lib/carlos-identity/` | State directory, `carlos-identity:carlos-identity`, mode `0700` |
| `/var/lib/carlos-identity/attempts` | Attempt count. Only Identity and root can write it. |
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
| Group `shadow` | Must already exist. The installer adds `carlos-identity` if needed. |

The post-install script checks the state directory's type, owner, group and mode.
A symlink or incorrect permissions stop installation.

The [root helper's service](../../../../distribution/apk/carlos/carlos-root.initd) sets `/etc/shadow` to `root:shadow` with mode `0640` at startup.
If Identity cannot read the gateway account's entry, `secret` returns `refused`.

## Start order

The [post-install script](../../../../distribution/apk/carlos-identity/carlos-identity.post-install) adds Identity to the default OpenRC runlevel.
On a running device, it also starts the service. In an image build, the service starts at first boot.

1. OpenRC starts `carlos-identity` before `greetd`.
2. The init script creates the runtime directory.
3. `supervise-daemon` runs Identity as `carlos-identity` with its supplementary groups, including `shadow`.
4. Identity reads the attempt count and opens the socket.
5. The session launcher connects to register the gateway.

The [init script](../../../../distribution/apk/carlos-identity/carlos-identity.initd) sends standard error to the system log with the tag `carlos-identity`.
The supervisor waits two seconds after an exit before restarting Identity. There is no restart limit.

On removal, the [package script](../../../../distribution/apk/carlos-identity/carlos-identity.pre-deinstall) asks OpenRC to stop Identity and remove its default runlevel entry.
Package removal continues even if either request fails.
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
A second launcher can also start a backend while a gateway is registered.
Identity treats that connection as ordinary and refuses its gateway requests.
