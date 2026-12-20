# Identity interface

*For shell, backend and native service developers who need to manage the lock or check access to a service.*

[Identity](../README.md) · [Architecture](architecture.md) · [Operations](operations.md)

The shell calls the backend. Native services ask Identity about the sender of each request.
Only the registered backend can change the lock state.

```text
Shell ── auth methods ──► backend ── registered connection ──► Identity
                             │                                   ▲
                             └── PIN change ──► root helper      │
                                                                 │
Native service ── session query or separate watch ────────────────┘
```

| Consumer | Entry point | Purpose |
|---|---|---|
| Shell | [Backend methods](#shell-and-backend) | Show the lock, request an unlock or change the PIN. |
| Native service | [C client](#what-a-native-reader-does) | Check a sender and cancel work when the session changes. |
| Backend | [Gateway connection](#the-gateway) | Send requests on the descriptor supplied by [the launcher](#the-launcher). |
| Local program | [Socket protocol](#requests-and-replies) | Read session state or ask whether the account has a password. |

## Shell and backend

The shell uses five [backend methods](../../../backend/contract.ts) through `backend().call`.
The table shows the result of each completed call.
The [auth service](../../../backend/src/auth.ts) sends lock and PIN checks to Identity.
The root helper changes the account password.

| Method | Result | Effect |
|---|---|---|
| `pinRequired()` | `boolean` | Returns `false` only when Identity confirms that the account has no PIN. |
| `unlock(pin)` | `Unlock` | Asks Identity to check the PIN and unlock the session. |
| `lock()` | `void` | Asks Identity to lock the session. The page shows the lock immediately. |
| `pinState()` | `PinState` | Reads the last PIN change report from the root helper. |
| `setAccountPin(current, next)` | `PinState` | Checks the current PIN and submits the change to the root helper. |

### Lock and unlock

The [lock controller](../../../shell/src/controllers/lock.js) displays the PIN pad when `pinRequired()` returns `true`.
When it returns `false`, the page still needs a successful `unlock("")` reply.
The `pin` argument is a string.

| `Unlock` field | Type | Meaning |
|---|---|---|
| `ok` | `boolean` | Only `true` permits the page to open. |
| `wait` | `number` | Whole seconds before another attempt. Zero means no delay. |

For example, `{ ok: false, wait: 30 }` means the unlock failed and the caller must wait 30 seconds.
Check `ok` even when `wait` is zero. If the call fails, keep the page locked.
See [backend failure handling](operations.md#when-a-request-fails).

### Change a PIN

The arguments `current` and `next` are strings. A PIN contains 4 to 12 digits.
Use an empty `current` when the account has no PIN. An empty `next` removes the PIN.

| `PinState` field | Type | Meaning |
|---|---|---|
| `state` | `string` | `idle`, `working`, `done` or `error` |
| `message` | `string` | Message from the helper, or an empty string |
| `at` | `number` | Timestamp in milliseconds since the Unix epoch. Zero means no report yet. |

The [PIN controller](../../../shell/src/controllers/pin.js) compares timestamps because `pinState()` can still return the previous result.

1. Record `at` from `pinState()` before submitting the change.
2. Call `setAccountPin(current, next)`. A `working` reply means the backend submitted the request.
3. Poll `pinState()` for a `done` or `error` report with a different `at` value.
4. Report success only for a new `done` result.

The call can fail before submission if the PIN format or current PIN check fails.
If polling ends without a new report, the outcome is unknown.

## What a native reader does

A native service uses the sender's process ID (PID) to check access.
Compile [`client.c`](../client/client.c) into the service and include [`client.h`](../client/client.h).
Add the Identity directory and its `client/` directory to the compiler's include path.

### Check a request

1. Get the sender's PID from the kernel credentials on the request.
2. Call `identity_ask` before taking the service's write lock.
3. Allow the request only if the result is `IDENTITY_UNLOCKED`.

```c
#include "client.h"

static int identity = -1;

static int may_manage(pid_t sender)
{
	return identity_ask(&identity, sender) == IDENTITY_UNLOCKED;
}
```

Initialize the connection to `-1`. Reuse the connection, but check each request separately.
The [DNS gateway](../../network/dns-filter/gateway.c) also checks access before it sends a reply or notification.

| Result | Meaning |
|---|---|
| `IDENTITY_UNLOCKED` | The sender is the registered gateway and the session is unlocked. |
| `IDENTITY_LOCKED` | The sender is the gateway and the session is locked. |
| `IDENTITY_NONE` | No gateway is registered or the PID belongs to another process. |
| `IDENTITY_UNAVAILABLE` | The query failed or the reply was invalid. This is the zero value. |

### C client

| Function | Success | Failure |
|---|---|---|
| `int identity_connect(void)` | Opens a socket with send and receive timeouts. | `-1` |
| `enum identity_session identity_ask(int *connection, pid_t sender)` | Opens a connection if needed and returns the session result. | `IDENTITY_UNAVAILABLE` |
| `int identity_watch(void)` | Opens a separate connection and sends `watch`. | `-1` |
| `enum identity_session identity_watched(int connection)` | Reads one `state` message. | `IDENTITY_UNAVAILABLE` |

The client sets a one-second timeout for each blocking socket operation.
Connection setup, sending and receiving can each take time. They share no overall deadline.

After a failed exchange, `identity_ask` closes the socket and sets the descriptor to `-1`.
The next query opens a new connection. A late reply cannot answer a later query.
A valid `locked` or `none` reply leaves the connection open.

### Cancel pending work

Use a [watch](#watch) only to cancel work. A watch cannot authorize a request.

1. Open a separate connection with `identity_watch()`.
2. Wait for `poll(2)` to report a readable descriptor before calling `identity_watched`.
3. On `locked`, `none`, an error or end of file, cancel pending edits and stop notifications.
4. Close the watch descriptor when the service no longer needs it.

Calling `identity_watched` on an idle socket can return `IDENTITY_UNAVAILABLE` after the receive timeout.
A closed connection gives the same result. See [connection limits](#limits).

## The socket

[`wire.h`](../wire.h) defines the shared paths, request and reply words, and protocol limits.

| Field | Value |
|---|---|
| Path | `/run/carlos-identity/identity.sock` (`IDENTITY_SOCKET`) |
| Type | Unix domain, `SOCK_SEQPACKET` |
| Access | Mode `0666`. Any local program can connect. |
| Directory | `/run/carlos-identity`, owner `carlos-identity`, mode `0755`. The init script creates it at startup. |

### Messages

Send one request per packet. Separate the request word and its argument with one space.
A final line feed is optional. The [C client](#c-client) omits it.
Each reply occupies one packet and ends with a line feed.

Identity checks the sender's kernel credentials on each packet.
Identity replies `refused` to malformed or oversized requests it processes.
On the gateway connection, Identity discards messages from other processes without replying.

### The gateway

The first eligible connection registers a locked gateway.
[The launcher](#the-launcher) connects with effective group `carlos-gateway`. Identity records the connecting process and tracks its lifetime.

Registration has no separate reply. A second launcher connection remains an ordinary connection
while the first gateway is active. It cannot lock, unlock or check a PIN.

The record ends when the process exits or its connection closes, whichever happens first.
A restart clears the record. See [session recovery](operations.md#when-identity-restarts).

## Requests and replies

[`wire.h`](../wire.h) names requests `IDENTITY_ASK_*` and replies `IDENTITY_SAY_*`.
In the examples, `→` marks a request and `←` marks a reply.

| Request | Caller | Replies |
|---|---|---|
| [`session <pid>`](#session) | Any local program | `unlocked`, `locked` or `none` |
| [`watch`](#watch) | Ordinary connection | `state unlocked`, `state locked` or `state none` |
| [`secret`](#secret) | Any local program | `secret set`, `secret none` or `refused` |
| [`unlock <secret>`](#unlock) | Gateway | `unlocked`, `wrong <wait>`, `wait <seconds>` or `refused` |
| [`check <secret>`](#check) | Gateway | `right`, `wrong <wait>`, `wait <seconds>` or `refused` |
| [`lock`](#lock) | Gateway | `locked` |

An ordinary connection receives `refused` for a gateway-only request.
The gateway must use its registered connection for those requests.

### session

The argument is a decimal PID. In this example, PID 2210 is the unlocked gateway.
PID 2390 belongs to another process.

```text
→ session 2210
← unlocked
→ session 2390
← none
```

### watch

Identity sends the current state immediately and another packet on each change.
A watch accepts no further requests. The gateway's own connection refuses `watch`.
If Identity cannot deliver a change, it closes the watch.

```text
→ watch
← state locked
← state unlocked
← state locked
```

### secret

Identity reads the gateway account's password entry on each request.
An empty password field returns `secret none`. A nonempty field returns `secret set`.
If no gateway exists or Identity cannot read the entry, it returns `refused`.

```text
→ secret
← secret set
```

### unlock

The protocol calls the account password a secret. The shell supplies the PIN as this value.
The examples use placeholders for PIN values.
For an empty secret, keep the space after `unlock` or `check`.

| Condition | Reply and effect |
|---|---|
| Correct secret | `unlocked`. Identity unlocks the session. |
| Wrong secret | `wrong <wait>`. Identity saves the attempt before replying. |
| Retry delay in effect | `wait <seconds>`. Identity skips the comparison and leaves the count unchanged. |
| Empty secret when a password exists | `refused`. Identity does not count the attempt. |
| No password | An empty secret unlocks the session. Any other value returns `refused`. No delay applies. |
| Account lookup or comparison fails | `refused` if the entry is unavailable or `crypt` returns a null pointer. |

```text
→ unlock <PIN>
← unlocked
```

### check

`check` uses the same attempt count and delay as `unlock`. A successful check returns `right`
and leaves the lock state unchanged. All other replies follow the [unlock rules](#unlock).

```text
→ check <PIN>
← right
```

### lock

Identity locks the session. Watchers receive a notification if the state changes.

```text
→ lock
← locked
```

## Wrong attempts and waits

Identity starts a delay after every fifth consecutive wrong attempt.
The delay starts at 30 seconds and doubles up to ten times.
For a positive multiple of `IDENTITY_TRIES`, the count `n` gives this delay.

```text
IDENTITY_WAIT_S × 2^min(n / IDENTITY_TRIES − 1, IDENTITY_WAIT_DOUBLINGS) seconds
```

| Consecutive wrong attempts | Delay |
|---|---|
| Any count between multiples of five | None. The reply is `wrong 0`. |
| 5 | 30 s |
| 10 | 60 s |
| 15 | 120 s |
| 20 | 240 s |
| 25 | 480 s |
| 30 | 960 s |
| 35 | 1,920 s |
| 40 | 3,840 s |
| 45 | 7,680 s |
| 50 | 15,360 s |
| 55, and every fifth after it | 30,720 s (8 h 32 min) |

The fifth wrong attempt starts a 30-second delay. Eight seconds later, Identity reports 22 seconds remaining.

```text
→ unlock <incorrect PIN>
← wrong 30
→ unlock <PIN>
← wait 22
```

The boot clock includes time in suspend. If the saved count requires a delay,
Identity starts the full delay again at startup.

A successful check or unlock clears the count in memory. If the count was positive, Identity tries
to save zero before replying. If the reset fails, Identity logs the error and returns success.
A failed write after a wrong attempt ends Identity without a reply.

See [the attempt count](operations.md#read-the-attempt-count) for storage and recovery.

## Limits

| Limit | Value | Name in `wire.h` | Effect |
|---|---|---|---|
| Request | 136 bytes | `IDENTITY_REQUEST_MAX` | Includes the optional line feed. Identity refuses larger packets. |
| Secret | 128 bytes | `IDENTITY_SECRET_MAX` | Identity refuses longer values. |
| Reply | 32 bytes | `IDENTITY_REPLY_MAX` | Includes the final line feed. |
| Ordinary connections per account | 8 | `IDENTITY_PEERS_PER_UID` | At capacity, a new connection displaces the account's oldest connection. |
| Ordinary connections in total | 32 | `IDENTITY_PEERS_MAX` | At capacity, Identity closes the oldest connection to make room. |
| Socket timeout | 1,000 ms | `IDENTITY_BOUND_MS` | Applies separately to sends and receives. |
| Event processing | 2 s | `IDENTITY_EVENT_LIMIT_S` | The process exits if an event exceeds the limit. |

The connection limits exclude the registered gateway. If a limit closes a reader's
connection, its next query fails. A subsequent query opens a new connection.

## The launcher

`gateway-launch` runs with effective group `carlos-gateway`. It checks the arguments
before connecting and leaves the connection at descriptor 3 (`IDENTITY_GATEWAY_FD`).
It drops the group, sets `PATH` and executes the installed backend in the same process.

The launcher supplies fixed arguments first. If it established the connection,
it adds `--identity-fd 3` before the allowed caller arguments.

| Argument | Rule |
|---|---|
| `--user-data-dir <path>`, `--home <path>`, `--downloads <path>`, `--terminal-socket <path>` | Passed through when the path begins with `/` |
| `--windowed` | Passed through |
| `--launcher`, `--chromium`, `--web`, `--light`, `--blocklist`, `--filters` | Supplied by the launcher with installed paths. Refused when given |
| `--identity-fd` | Supplied by the launcher. Refused when given |
| `--` and everything after it | Refused |
| A path that does not begin with `/`, a missing path, anything else | Refused |

[`launch.c`](../gateway/launch.c) defines the installed paths. The session passes Chromium flags
through `CARLOS_CHROMIUM_FLAGS`. A refused argument produces one line on standard error and exit status 64.

Without a connection, the launcher starts the backend without `--identity-fd`.
The backend cannot reconnect on its own. See [request failures](operations.md#when-a-request-fails).
