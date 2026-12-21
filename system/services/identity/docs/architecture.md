# Identity architecture

*For maintainers who need to trace a lock decision, change the gateway or integrate another native service.*

[Identity](../README.md) · [Interface](interface.md) · [Operations](operations.md)

Identity owns the graphical session's lock state. The registered backend requests changes.
Each native service decides whether to accept a management request.

```text
Shell ── lock ───────────┐
                         ▼
carlos-lock ───────► registered backend ─── descriptor 3 ───► Identity
    submission           │                                      ▲
                         └──► native service ── session <pid> ──┘
```

The [interface](interface.md) defines the calls. [Operations](operations.md) covers startup and recovery.
[`wire.h`](../wire.h) defines the shared protocol constants.

## Facts and their owner

| Fact | Representation | Owner |
|---|---|---|
| Gateway and lock state | Process ID, account UID, process descriptor, connection and one `unlocked` flag | Identity keeps one record in memory ([session.c](../daemon/session.c)). |
| Consecutive wrong attempts | One unsigned integer in `/var/lib/carlos-identity/attempts` | Identity saves the count ([secret.c](../daemon/secret.c)). |
| Owner's secret | Four lines in `/var/lib/carlos-identity/secret`: the format and its version, the kind (`none`, `pin` or `password`), the least and greatest length in bytes, and a `crypt` verifier | Identity reads the record once at startup and is its only writer. |
| Pending approval | A number, the requester (`root` or `app`), the operation's text, a root requester's connection and the start time on the boot clock | Identity keeps at most one in memory. |

The lock state belongs to the gateway record. A new gateway starts locked.
Without a record, Identity returns `none` to session queries. Native services refuse access.

Identity never restores a session from disk. A restart discards the registration,
so the backend needs a new session to register again. See [known limits](#known-limits).

The protocol calls the owner's PIN or password a secret.
Identity checks each secret against the record it holds and calculates retry delays from
the saved count and the boot clock. A missing or unparseable record means Identity cannot check,
never that no secret is set.

## How one process becomes the gateway

```text
carlOS Sway ──► gateway-launch (set-group-ID carlos-gateway)
                      │ check arguments and fork
                      ├── parent drops group and supervises carlos-lock
                      └── child connects to Identity
                             │ keep the connection at descriptor 3
                             │ drop group and replace PATH
                             ▼
                          carlos-shell (same process ID as the child)
```

### Registration

The kernel records connection credentials at `connect(2)`.
Identity reads them through `SO_PEERCRED`, as described in [unix(7)](https://man7.org/linux/man-pages/man7/unix.7.html).

When no gateway exists, Identity checks the connecting process's effective group.
If the group is `carlos-gateway`, Identity opens a process descriptor with `pidfd_open`.
Only a successful registration creates a locked gateway record.

A second connection remains an ordinary connection while the gateway is active.
The service sends no registration reply. It refuses gateway requests on ordinary connections.

### Process lifetime

The carlOS build of Sway starts the installed launcher once per session.
A configuration reload leaves the launcher running. The launcher runs with
group `carlos-gateway` through its set-group-ID mode, `2755`. The group has no members.

The launcher forks. The parent drops the group before starting the lock client.
The child connects to Identity before it drops the group. Both set their real,
effective and saved group IDs to the original real group and stop if they can
regain the gateway group. The child executes the installed backend.
Its process ID and descriptor 3 survive the change of program.
The backend creates files and starts children under its ordinary groups.

The installed backend belongs to root and has mode `0711`.
The session account can execute the binary but cannot read it.
On both lab kernels, Linux marked the process as non-dumpable.

The lab checks found that another process under the session account could take control
of the readable build. With mode `0711`, the kernel rejected tracing, memory reads
and descriptor copies. These observations apply to the two tested VM configurations.

### Lock replacement

The runner gives each instance of `carlos-lock` two new connections.

| Connection | Use |
|---|---|
| Private Wayland stream to Sway | Only this client can bind the session lock interface. |
| Sequenced packets to the backend | Each packet holds one message. The backend discards pending input when the peer disconnects. |

If the client exits while locked, Sway keeps the output covers and input restrictions.
The runner can replace the client while the backend is paused. The replacement
gets its own connections. The backend sends the display settings again when
the client reports that it holds the lock.

While locked, Sway sends pointer input to the lock surface and preserves the
window that had keyboard focus. If that window is still open, it receives
keyboard input again after unlock without a click.

The client asks Identity for the current state before it releases the lock.
A missing answer keeps the session locked. The compositor does not receive
the secret or query Identity. This rule controls the lock interface only.
Screen capture and other compositor interfaces have separate permissions.

### The launcher fixes what runs

[`launch.c`](../gateway/launch.c) fixes the backend executable and the paths that select code and data.
Its [argument table](interface.md#the-launcher) accepts four path options and `--windowed`.
Each path must begin with `/`. Any other option, including `--`, stops the launcher
with exit status 64 before it connects.

The [backend](../../../backend/backend.ts) searches for options even in value positions and after `--`.
An absolute path cannot double as an option name.
A new backend option therefore needs an explicit entry in the launcher.

The launcher replaces `PATH`. Other environment variables pass through.
The installed backend is a static binary. The session supplies Chromium flags through
`CARLOS_CHROMIUM_FLAGS`. Chromium runs as a separate child and has no gateway registration.

## One request, one sender

Identity uses a Unix `SOCK_SEQPACKET` socket. Each request occupies one packet.
A stream socket combined or split requests in a two-writer VM test.
The sequenced-packet socket delivered all 40,000 requests separately with the correct sender.

[`identity.c`](../daemon/identity.c) enables `SO_PASSCRED`.
The kernel supplies the sender's PID with each packet through `SCM_CREDENTIALS`.
Identity checks both the registered connection and the sender for `unlock`, `check`, `lock` and `change`.
It checks the process descriptor before using the gateway record.
The record expires when the gateway exits, even if another process later receives its PID.

A child can inherit descriptor 3. Identity discards a child's message on the gateway connection
without a reply. Otherwise the backend could read that reply as the answer to its own request.

An inherited descriptor can still let a child consume a reply intended for the backend.
Replies contain no PIN. If the backend misses its reply, it follows the
[request failure rules](operations.md#when-a-request-fails).

## Why readers ask

A native service takes the sender's PID from each management request and calls
[`identity_ask`](../client/client.c). Only `IDENTITY_UNLOCKED` permits access.
The service asks before taking its write lock so another writer need not wait for Identity.

A valid `locked` or `none` reply denies access and leaves the connection open.
If the exchange fails, the client closes the connection. This prevents a late reply
from answering the next query. The [socket timeouts](interface.md#limits) apply separately to each operation.

### Query and watch measurements

Test programs compared a fresh query with a decision based on the last watch notification.
The tests ran for 2,000 rounds or three seconds per case on two x86_64 VMs.
Where a cell gives two results, the desktop profile comes first.

| Requests allowed after each event | Fresh query | Last watch notification |
|---|---|---|
| Lock acknowledged | 0 | 0 when the reader checked Identity first. Otherwise 620 and 48. |
| Lock sent, reply pending | 0 | Up to 2 |
| Identity exited | 0 | Up to 3 |
| Identity stopped responding for 3 seconds | 0. Each query timed out after 1 second in this test. | 51,880 and 47,097 |

A watch alone cannot tell a reader that Identity has stopped responding.
A fresh query costs one exchange per check and requires no cached lock state.

Services use a separate watch to cancel work. On `state locked`, `state none` or a failed watch,
the service cancels pending edits and stops notifications.
Identity closes a watch if it cannot deliver a change. It refuses `watch` on the gateway connection.

## Paired computers while locked

Identity owns the lock state. The [backend](../../../backend/src/lock-gate.ts) checks access
when a call arrives and again before it sends the reply. The shell also checks the lock before
it serves cached data to an app or sends a change event.

The general AI relay carries both reads and commands. Only the paired computer can read the
sealed operation. A locked device therefore uses a [separate request](interface.md#paired-computer-notices).
The backend selects a computer from a session used while unlocked. The computer accepts one
operation and returns only the fields needed to detect a change.

Work already running on the computer continues. Locking the device does not stop a job.

## Approvals

Identity accepts [`request`](interface.md#request) from the registered gateway and programs running as root.
It identifies the requester from the connection. The operation text cannot select the requester's role.
Only one approval can be pending on the device. A second request receives `busy`.

| Requester | What Identity does | What the shell shows |
|---|---|---|
| `root` | Holds the connection until it can return one result. | A request to run the command as administrator. |
| `app` | Returns the pending operation and its number to the gateway immediately. | The installed app's name and the action it requested. |

The gateway has one second to receive a reply. The shell waits for the owner separately.
It binds the request number and action to the calling app's session.
Closing the window or navigating the frame cancels the request.

The gateway sends the number with the owner's answer. If that number is no longer pending,
Identity replies `gone` without checking the secret. Each new operation requires a fresh check.

`as-root` separates arguments with one space and accepts only printable ASCII.
Apps can use UTF-8. Identity enforces the [text rules](interface.md#request) for each requester.
Letters from different scripts can still look alike.

Identity sends a notice when a reader subscribes and when a request starts or ends.
The notice contains no operation or result. The backend asks [`pending`](interface.md#pending)
for the current operation after each notice.

| Event | The pending approval |
|---|---|
| The owner approves or denies | Identity replies to the gateway. A root requester also receives `approved` or `denied`. |
| 60 seconds pass | Ends. A root requester receives `expired`. |
| The session locks or the gateway ends | Ends. A root requester receives `locked`. |
| A root requester disconnects | Ends without a reply. |
| Identity restarts | Ends. A root requester's connection closes. |

Only a successful `approve` reply for the bound number confirms an app action.
If a notice arrives during that call, the shell waits for the reply before returning the result.

## The retry limit

Identity counts consecutive wrong attempts across `unlock`, `check` and `change`.
Every fifth wrong attempt starts a delay. The first delay lasts 30 seconds.
It doubles every fifth attempt up to 30,720 seconds (8 hours 32 minutes) at attempt 55.
At the cap, this allows about 14 attempts per day. See the [delay table](interface.md#wrong-attempts-and-waits).

Identity uses `CLOCK_BOOTTIME` because it includes suspend time and needs no hardware clock.
Some supported phones lack a working hardware clock.
If the saved count requires a delay, Identity starts the full delay again at startup.
A restart can therefore extend a delay.

### Save a wrong attempt

Identity writes the count to a temporary file and syncs it.
It renames the file and syncs the directory before returning `wrong`.
While a delay applies, Identity returns `wait` without another comparison or increment.

A power loss between comparison and publication can lose an attempt.
In the VM tests, a durable write took about 30 ms.
Recording an attempt before every comparison would require two writes for each successful unlock.
The measured write times imply about 55 ms of extra work per unlock.

### Reset the count

A correct answer with a zero count requires no write.
After a wrong attempt, a correct answer clears the count in memory.
Identity tries to save zero before replying.

| Failure | Result |
|---|---|
| Cannot save a wrong attempt | Identity exits without replying. The supervisor starts a new process. |
| Cannot save a reset | Identity logs the error and accepts the correct PIN. The previous count can return on restart. |
| Missing count file | Identity starts at zero. |
| Invalid or unreadable count file | Identity logs the error and starts at zero. A damaged file cannot impose the maximum delay. |

Only Identity and root can write the state directory.
A missing reply after a failed write can still reveal a wrong attempt.
Repeated storage failures can interrupt graphical sessions. The [crash guard](operations.md#when-a-request-fails)
limits automatic session restarts. A safe start stops using the failed connection.

### Devices without a secret

A record of kind `none` permits only an empty secret. No retry delay applies.
If a secret is set, Identity refuses an empty secret without counting an attempt.
This rule also applies to automatic unlock and first-use setup.

Identity compares a supplied secret with the record's verifier through the C library's `crypt`.
It needs no separate hash parser or PAM dependency. The [passwords controller](../../../shell/src/controllers/passwords.js)
also uses `unlock` before showing a saved password.

## Lifecycle and recovery

| Event | Result |
|---|---|
| Boot | OpenRC starts Identity before `greetd`. Identity reads the attempt count and the secret record. No gateway exists yet. |
| Session start | The launcher registers the installed backend. Its session starts locked. |
| Chromium exits unexpectedly or the shell exhausts its startup attempts | The [backend ends the session](operations.md#when-chromium-closes). The next gateway starts locked. |
| Gateway process exits | The process descriptor becomes readable. Identity clears the record and sends `state none` to watchers. |
| Gateway connection closes | Identity clears the record even if the gateway process is still running. A new launcher can register. |
| Identity restarts | Registration ends immediately. The backend detects the lost connection on its next exchange. |
| Identity stops responding | A failed exchange denies access. A two-second alarm ends the process if an event overruns. |
| Identity unavailable at session start | The launcher starts the backend without `--identity-fd`. The backend cannot unlock the session. |

The [init script](../../../../distribution/apk/carlos-identity/carlos-identity.initd) sets `respawn_delay=2` and `respawn_max=0`.
The supervisor starts Identity again after two seconds with no retry limit.
A persistent fault can cause a restart loop. The service reads the attempt count on each start.

A normal backend can exit with status 75 after a failed request.
The third session start within two minutes selects a safe start.
In that mode the backend stays up and reports an unlock failure.
See [session recovery](operations.md#when-identity-restarts).

## Cost and size

| Resource | Expected use | Limit or cost |
|---|---|---|
| Gateways | One per graphical session | One registered gateway |
| Connections | One gateway connection, two for DNS management and a few for other services | Eight ordinary connections per account and 32 total, excluding the gateway |
| Request and reply | One packet each | 274 request bytes and 32 reply bytes |
| Unlocks | Estimated 100 per day | One `crypt` call for a nonempty password check outside a delay. A clean unlock needs no write. |

One thread polls the listening socket, the gateway process descriptor and the open connections.
It handles one event at a time. At capacity, a new connection displaces the oldest
connection for that account or the oldest ordinary connection overall.
These limits bound open connections. They do not limit the request rate on an existing connection.

### Measurements

Both test systems were x86_64 VMs. The desktop profile ran Linux 6.18.60.
The phone profile ran Linux 7.0.12. Paired values list the desktop profile first.

| Operation in a test program | Measurement |
|---|---|
| `crypt` comparison, 30 runs with a synthetic password hash | 9.3 ms median |
| Durable file replacement, 200 runs on ext4 | 27.1 and 28.3 ms median, 65.7 ms worst |
| Session query | 65 to 69 µs median, 105 and 106 µs at the 99th percentile |
| Gateway exit detection | 0.27 and 0.28 ms |
| Query behind a 75 ms event | Reply after 75.5 ms |

| Operation with the Identity service | Measurement on the same VMs |
|---|---|
| Session query | 71 and 79 µs median over 200 queries, 146 and 150 µs at the 99th percentile |
| Unlock through the backend auth module | 9 to 10 ms |

## Known limits

- **Session continuity.** The backend cannot register again on its own after Identity restarts.
  A session restart closes open applications. Revisit reconnection if upgrades routinely restart
  Identity or a device sees more than about one restart per year.
- **Kernel support.** Identity requires `pidfd_open`, available since Linux 5.3.
  The oldest tested kernel was 6.18. No aarch64 device kernel was tested.
- **Development builds.** A backend in the home directory cannot register or unlock.
  See [development builds](operations.md#development-builds).
- **Retry scope.** The account's password in `/etc/shadow` is separate from Identity's secret.
  After an upgrade, that field can still contain the adopted PIN's hash.
  With `carlos-autologin` installed, [the upgrade step](operations.md#the-upgrade-step)
  replaces the hash with `*` at a later start of Identity.
  While the hash remains, `unix_chkpwd` can test it outside Identity's attempt count.
- **Screen and input.** A program under the session account can still send input through the compositor,
  draw a false lock screen or signal the backend. Gateway registration alone cannot establish who supplied the input.
