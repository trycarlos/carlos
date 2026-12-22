# Identity interface

*For app developers who need owner confirmation and system developers who manage the lock or check access to a service.*

[Identity](../README.md) · [Architecture](architecture.md) · [Operations](operations.md)

The shell displays confirmation requests from apps and root programs.
Only the registered backend can submit the owner's answer or change the lock state or secret.
Native services ask Identity about the sender of each request.

```text
App ── owner.confirm ──► Shell
                         │ auth methods
                         ▼
                         backend ── registered connection ──► Identity
                             ▲                                   ▲
                             └── identity-notices ◄── notices ───┤
Native service ── session query, state query or separate watch ──┤
Root program asking for approval ── request ─────────────────────┘
```

| Consumer | Entry point | Purpose |
|---|---|---|
| Installed app | [`owner.confirm`](#installed-apps) | Ask for confirmation before one action on an unlocked device. |
| Shell | [Backend methods](#shell-and-backend) | Manage the lock and secret, request confirmation and submit the owner's answer. |
| Native service | [C client](#what-a-native-reader-does) | Check a sender, read session state or cancel work when the session changes. |
| Root program | [`identity_request`](#ask-the-owner-to-approve) | Wait for the owner to approve a command. |
| Backend | [Gateway connection](#the-gateway) | Send requests on the descriptor supplied by [the launcher](#the-launcher). |
| Local program | [Socket protocol](#requests-and-replies) | Read the session's state, whether a secret is set, its kind or the rules for a new one, or follow approval notices. |

## Installed apps

Use [`owner.confirm`](../../../../docs/api/reference.md#owner) to ask the owner to confirm one action.
The system shows the installed app's name and the action. The app never receives the PIN or password.

Set `"api": 9` in `app.json`. No `uses` entry is required. The app must be in front on an unlocked
device with a PIN or password.

1. Get the [`@carlos/host`](../../../../packages/carlos-host/README.md) client with `await whenCarlos()`. Stop if the result is `null`.
2. Call `await carlos.request("owner.confirm", [action], { timeoutMs: 70_000 })`.
3. Proceed only if `confirmed` is `true`. See the [complete example](../../../../docs/apps/making.md#asking-the-owner-to-confirm).

| Input or result | What the app does |
|---|---|
| `action` | Describe one action on one line. Use 1 to 160 UTF-8 bytes. See the [text rules](#request). |
| `timeoutMs` | Set a timeout above 60,000 ms. Identity gives the owner 60 seconds to answer. |
| `{ confirmed: true }` | Perform the action once. Ask again before repeating it. |
| `{ confirmed: false }` | Stop. The owner declined, the request expired or the device locked. |
| Rejected promise | Stop and handle the error. For example, `busy` means another app or root request is pending. |

Closing the window or navigating the frame cancels the request. Confirmation grants no access to files or other services.
Test with an installed app. The development host approves by default without a prompt.

## Shell and backend

The shell uses nine [backend methods](../../../backend/contract.ts) through `backend().call`.
The table shows the result of each completed call.
The [auth service](../../../backend/src/auth.ts) sends each call to Identity.
While locked, the backend accepts only `unlock` from this table.

| Method | Result | Effect |
|---|---|---|
| `secretKind()` | `SecretKind` | Asks Identity for the kind of secret in force and the lengths it accepts. |
| `secretRules()` | `SecretRules` | Asks Identity for the lengths a new PIN and a new password must have. |
| `unlock(pin)` | `Unlock` | Asks Identity to check the secret and unlock the session. |
| `lock()` | `void` | Asks Identity to lock the session. The native client draws the lock screen. |
| `changeSecret(kind, current, next)` | `Change` | Asks Identity to check `current`, then set, change or remove the secret. |
| `pending()` | `Approval` | Asks Identity for the operation waiting for the owner's approval. |
| `request(operation)` | `Approval` | Starts an app request. Returns the pending operation before the owner answers. |
| `approve(number, secret)` | `Unlock` | Asks Identity to check the secret and approve the pending operation with that number. |
| `deny(number)` | `void` | Asks Identity to refuse the pending operation with that number. |

The backend keeps no copy of the kind or the rules. Each call asks Identity.
A call that gets no valid reply follows the [request failure rules](operations.md#when-a-request-fails).

| `SecretKind` field | Type | Meaning |
|---|---|---|
| `kind` | `string` | `none`, `pin` or `password` |
| `min`, `max` | `number` | Least and greatest length in bytes of the rule the secret was set under. Both are zero for `none`. |

| `SecretRules` field | Type | Meaning |
|---|---|---|
| `pin` | `[number, number]` | Least and greatest length of a new PIN |
| `password` | `[number, number]` | Least and greatest length in bytes of a new password |

### Lock and unlock

The native lock client sends the PIN or password to the backend. The `pin` argument accepts either as a string.
On a device without a secret, the page can call `unlock("")`. Identity must still accept the request.

| `Unlock` field | Type | Meaning |
|---|---|---|
| `ok` | `boolean` | Only `true` permits the page to open. |
| `wait` | `number` | Whole seconds before another attempt. Zero means no delay. |

For example, `{ ok: false, wait: 30 }` means the unlock failed and the caller must wait 30 seconds.
Check `ok` even when `wait` is zero. After success, [the shell](../../../shell/src/controllers/lock.js)
waits for `device.readings.session` to report `locked: false`. A missing reading or an error keeps the page locked.
See [backend failure handling](operations.md#when-a-request-fails).

On devices with the native lock, the host refuses the [lock-screen package methods](../../../../docs/api/reference.md#lock)
`lock.unlock`, `lock.opened` and `lock.shown`.

### Change the secret

`kind` is `none`, `pin` or `password`. The arguments `current` and `next` are strings.
Use an empty `current` when no secret is set. Kind `none` with an empty `next` removes the secret.
Read the lengths a new secret must have from `secretRules()`. The [`rules` request](#rules) lists them.

The call returns Identity's answer. There is no report to poll.

| `Change` field | Type | Meaning |
|---|---|---|
| `result` | `string` | `changed`, `wrong`, `wait`, `unfit`, `failed` or `unconfirmed` |
| `wait` | `number` | Whole seconds before another attempt, after `wrong` or `wait`. Zero means no delay. |

| `result` | Meaning |
|---|---|
| `changed` | The new secret is in force and survives a power loss. |
| `wrong` | `current` was wrong. The attempt counts toward the [retry delay](#wrong-attempts-and-waits). |
| `wait` | A retry delay is in effect. Nothing was checked. |
| `unfit` | `next` does not fit the rules for its kind. Nothing was checked or counted. |
| `failed` | Nothing changed. The old secret stands. |
| `unconfirmed` | The new secret is in force but may not survive a power loss. Change it again. |

Identity's `refused` reply reaches the shell as `{ result: "failed", wait: 0 }`.
Identity refuses when the session is not unlocked or it cannot read its record. Nothing was checked or changed.

### Approve an operation

`pending()` returns the current operation, or `null` if none is pending.
Each line from [`identity-notices`](#identity-notices) tells the backend to call `pending()`.
The backend sends the result to the shell in the `approval` event.

| `Approval` field | Type | Meaning |
|---|---|---|
| `number` | `number` | Identifies this approval. Pass it to `approve` or `deny`. |
| `requester` | `string` | `root` for a program running as root, `app` for a request from the registered gateway |
| `operation` | `string` | The text the requester sent, exactly as Identity holds it |

The shell calls `request(operation)` for an app and displays the action under the installed app's name.
Identity registers the request and replies immediately. A pending request does not authorize the action.

| Result of `request(operation)` | Meaning |
|---|---|
| `Approval` with `requester` set to `app` | Bind the number to the calling session and action. |
| `busy` error | Another app or root request is pending. |
| `locked` error | The session is locked. |
| `refused` error | No secret is set or the action violates the [text rules](#request). |
| `null` | The backend could not obtain a valid reply. See [request failures](operations.md#when-a-request-fails). |

`approve(number, secret)` returns an `Unlock`, as `unlock` does. A wrong secret counts toward the
[retry delay](#wrong-attempts-and-waits) and leaves the operation pending.
If `number` is no longer pending, the result is `{ ok: false, wait: 0 }` and nothing is checked.
`deny(number)` refuses the operation. If `number` is no longer pending, nothing happens.
Return `{ confirmed: true }` only to the original caller after `approve` returns `{ ok: true }` for that number.
If an `approval` event arrives during `approve`, wait for the reply. The event does not give the owner's answer.

### Paired computer notices

While locked, the shell refuses `computer.*` calls and withholds `computer.sessions` events.
This includes reads from the local cache. An app can request a new snapshot after unlock.

The shell can still check for notices if an installed app holds `computer:sessions`.
The [AI relay](../../../backend/src/ai-relay.ts) exposes one method for this check.
`aiSessionNotices(body)` takes a sealed request on an existing session. The backend supplies
the address and path. The [paired host](../../../ai/host/README.md#session-notices)
checks the operation.

| Paired host | While locked | On unlock |
|---|---|---|
| Advertised `notices: true` in the last snapshot | Check every 120 seconds on the same session. | Refresh the full snapshot. |
| Did not advertise support, or the session ended | Wait. | Refresh the full snapshot. |

A failed check does not open a session or retry through the general relay.
The [Identity protocol](#requests-and-replies) has no Lightcode commands.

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
The DNS filter's gateway also checks access before it sends a reply or notification.

| Result | Meaning |
|---|---|
| `IDENTITY_UNLOCKED` | The sender is the registered gateway and the session is unlocked. |
| `IDENTITY_LOCKED` | The sender is the gateway and the session is locked. |
| `IDENTITY_NONE` | No gateway is registered or the PID belongs to another process. |
| `IDENTITY_UNAVAILABLE` | The query failed or the reply was invalid. This is the zero value. |

### Read the session's state

`identity_state()` asks whether the session is unlocked. It says nothing about who sends a request.
To check a sender, use `identity_ask`.

Each call opens a connection, sends [`state`](#state), reads one reply and closes the connection.
The answer is the session's state at the moment of asking, not the last state a watch reported.

| Result | Meaning |
|---|---|
| `IDENTITY_UNLOCKED` | A gateway is registered and the session is unlocked. |
| `IDENTITY_LOCKED` | A gateway is registered and the session is locked. |
| `IDENTITY_NONE` | No gateway is registered. |
| `IDENTITY_UNAVAILABLE` | The connection or the exchange failed, or the reply was invalid. |

### Ask the owner to approve

`identity_request(operation, &said)` requests approval for a command and waits for the owner's answer.
The calling program must run as root. Identity refuses a request from any other account.
Only `IDENTITY_APPROVED` means the owner's secret was checked for this operation.
Every other outcome is `IDENTITY_NOT_APPROVED`, the zero value.

```c
#include <stdio.h>

#include "client.h"

static int approved(void)
{
	const char *said;
	if (identity_request("apk add nano", &said) == IDENTITY_APPROVED)
		return 1;
	fprintf(stderr, "not approved (%s)\n", said);
	return 0;
}
```

`operation` is 1 to 160 bytes of printable ASCII (`IDENTITY_OPERATION_MAX`). The owner sees it exactly as sent,
as a command run as root.
The call sends [`request`](#request) on a new connection, waits up to 61 seconds (`IDENTITY_APPROVAL_S` + 1)
for one reply and closes the connection. Connecting and sending keep the one-second timeout.

`said` is set on every return and points to a static string. Do not free it.

| `said` | Meaning |
|---|---|
| `approved` | The owner entered the secret for this operation. The result is `IDENTITY_APPROVED`. |
| `busy` | Another approval is pending. |
| `locked` | No session is unlocked, or the session locked or its gateway ended before the owner answered. |
| `refused` | Identity refused the request: no secret is set, the program does not run as root, or the text breaks the rule. |
| `denied` | The owner refused. |
| `expired` | Nobody answered within 60 seconds. |
| `unavailable` | No reply arrived, the reply was not one of these words, or the request was too long to send. |

### C client

| Function | Success | Failure |
|---|---|---|
| `int identity_connect(void)` | Opens a socket with send and receive timeouts. | `-1` |
| `enum identity_session identity_ask(int *connection, pid_t sender)` | Opens a connection if needed and returns the session result. | `IDENTITY_UNAVAILABLE` |
| `enum identity_session identity_state(void)` | Opens a connection, sends `state`, reads one `state` message and closes the connection. | `IDENTITY_UNAVAILABLE` |
| `int identity_watch(void)` | Opens a separate connection and sends `watch`. | `-1` |
| `enum identity_session identity_watched(int connection)` | Reads one `state` message. | `IDENTITY_UNAVAILABLE` |
| `enum identity_approval identity_request(const char *operation, const char **said)` | Sends `request` on a new connection, reads one reply and closes it. Returns `IDENTITY_APPROVED`. | `IDENTITY_NOT_APPROVED`, with the reason in `*said` |
| `int identity_notices(void)` | Opens a separate connection and sends `notices`. | `-1` |
| `int identity_noticed(int connection)` | Reads one `notice` message and returns `1`. | `0` |

The client sets a one-second timeout for each blocking socket operation.
`identity_request` waits up to 61 seconds for its reply instead.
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

### Follow approval notices

A notice says only that a pending approval was made or ended. Ask [`pending`](#pending) for the approval itself.

1. Open a separate connection with `identity_notices()`. Identity sends one notice at once.
2. Wait for `poll(2)` to report a readable descriptor before calling `identity_noticed`.
3. `identity_noticed` returns `1` for a notice. It returns `0` at end of file, on an error or for any other reply.
4. Close the descriptor after `0`, or when the program no longer needs notices.

Calling `identity_noticed` on an idle socket returns `0` after the receive timeout.

### identity-notices

`/usr/libexec/carlos/identity-notices` prints the line `notice` on standard output for each notice
and flushes it. It takes no arguments and holds no secret and no state.
The [backend](#approve-an-operation) runs it as a child and reads its output.

| End | Exit status |
|---|---|
| Identity cannot be reached | `1`, after `identity-notices: cannot connect to identity` on standard error |
| Identity closes the connection or sends a reply other than `notice` | `0` |
| The reader of its standard output closes it | `0`, or the process ends by `SIGPIPE` if it was writing at that moment |
| `poll(2)` fails | `1`, after an `identity-notices: poll` error on standard error |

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
[`change`](#change) and [`approve`](#approve) also carry secrets, each on a line of its own.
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
| [`state`](#state) | Any local program | `state unlocked`, `state locked` or `state none` |
| [`secret`](#secret) | Any local program | `secret set`, `secret none` or `refused` |
| [`kind`](#kind) | Any local program | `kind none`, `kind pin <min> <max>`, `kind password <min> <max>` or `refused` |
| [`rules`](#rules) | Any local program | `rules pin <min> <max> password <min> <max>` |
| [`unlock <secret>`](#unlock) | Gateway | `unlocked`, `wrong <wait>`, `wait <seconds>` or `refused` |
| [`check <secret>`](#check) | Gateway | `right`, `wrong <wait>`, `wait <seconds>` or `refused` |
| [`lock`](#lock) | Gateway | `locked` |
| [`change <kind>` and two secrets](#change) | Gateway, session unlocked | `changed`, `wrong <wait>`, `wait <seconds>`, `unfit`, `failed`, `unconfirmed` or `refused` |
| [`request <operation>`](#request) | A program running as root | At once `busy`, `locked` or `refused`. Later, once, `approved`, `denied`, `expired` or `locked` |
| [`request <operation>`](#request) | Gateway | At once `pending <number> app <operation>`, `busy`, `locked` or `refused` |
| [`notices`](#notices) | Any local program | `notice` at once, then one each time a pending approval is made or ends |
| [`pending`](#pending) | Gateway | `pending none` or `pending <number> <requester> <operation>` |
| [`approve <number>` and a secret](#approve) | Gateway | `approved`, `wrong <wait>`, `wait <seconds>` or `gone` |
| [`deny <number>`](#deny) | Gateway | `denied` or `gone` |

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

### state

Identity replies at once with the session's state at the moment of asking, in the words a watch receives.
`state none` means no gateway is registered.

```text
→ state
← state locked
```

### secret

Identity answers from its [secret record](architecture.md#facts-and-their-owner).
A record of kind `none` returns `secret none`. A PIN or a password returns `secret set`.
If the record is missing or unparseable, Identity returns `refused`, never `secret none`.

```text
→ secret
← secret set
```

### kind

Identity returns the secret kind and the length limits in effect when the owner set it.
A PIN [adopted](operations.md#the-upgrade-step) from the account keeps its original range of 4 to 12 digits
(`IDENTITY_ADOPTED_PIN_MIN`, `IDENTITY_PIN_MAX`). These limits can differ from [`rules`](#rules).
If the record is missing or unparseable, Identity returns `refused`.

```text
→ kind
← kind pin 4 12
```

### rules

Identity replies with the lengths a new secret must have.
A PIN has 6 to 12 digits (`IDENTITY_PIN_MIN`, `IDENTITY_PIN_MAX`).
A password has 8 to 128 bytes (`IDENTITY_PASSWORD_MIN`, `IDENTITY_SECRET_MAX`).

```text
→ rules
← rules pin 6 12 password 8 128
```

### unlock

The protocol calls the owner's PIN or password a secret.
The examples use placeholders for PIN values.
For an empty secret, keep the space after `unlock` or `check`.

| Condition | Reply and effect |
|---|---|
| Correct secret | `unlocked`. Identity unlocks the session. |
| Wrong secret | `wrong <wait>`. Identity saves the attempt before replying. |
| Retry delay in effect | `wait <seconds>`. Identity skips the comparison and leaves the count unchanged. |
| Empty secret when a secret is set | `refused`. Identity does not count the attempt. |
| No secret set | An empty secret unlocks the session. Any other value returns `refused`. No delay applies. |
| Record or comparison fails | `refused` if the record is missing or unparseable, or `crypt` returns a null pointer. |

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

### change

Send one packet: `change <kind>`, a line feed, the current secret, a line feed, the new secret and a line feed.
The kind is `none`, `pin` or `password`. Identity accepts `change` only from the gateway while the session is unlocked.

An empty current secret is right only when no secret is set. Kind `none` with an empty new secret removes the secret.
A new PIN has only digits. A new password has no byte below 0x20 and no 0x7F byte.
The lengths are the ones [`rules`](#rules) returns.

| Condition | Reply and effect |
|---|---|
| New secret does not fit its kind | `unfit`. Identity checks and counts nothing. |
| Retry delay in effect | `wait <seconds>`, as for `unlock`. |
| Wrong current secret | `wrong <wait>`. The attempt counts on the same count as `unlock`. |
| Record replaced and made durable | `changed`. The new secret survives a power loss. |
| Record not replaced | `failed`. The old secret stands. |
| Record replaced, its folder not made durable | `unconfirmed`. The new secret is in force but may not survive a power loss. |
| Session not unlocked or record unreadable | `refused` |

In this example, `⏎` marks a line feed inside the packet.

```text
→ change pin⏎<current PIN>⏎<new PIN>⏎
← changed
```

### request

Send `request <operation>`. Identity identifies the requester from the connection.

| Sender | Requester | Text | Answer |
|---|---|---|---|
| A program running as root (uid 0) | `root` | 1 to 160 bytes of printable ASCII, 0x20 to 0x7E | Held until the approval ends, then one reply |
| The registered gateway | `app` | 1 to 160 bytes under the app's text rule below | At once, the `pending` line for the new approval |
| Any other sender, the session's own account included | None | Not read | `refused`, at once |

App actions must use well-formed UTF-8 (RFC 3629). Identity rejects overlong encodings, surrogates
and values above U+10FFFF. It also rejects the following characters and spacing.

- Control characters (U+0000 to U+001F and U+007F to U+009F)
- Format characters (Unicode category Cf), including bidirectional overrides, the byte-order mark and soft hyphens
- Line and paragraph separators (U+2028 and U+2029)
- Spaces other than U+0020
- Leading, trailing or consecutive spaces

The shell displays the operation text as sent. Identity holds at most one pending approval for the whole device.
`approved` always means the owner's secret was checked.

| Condition | Reply |
|---|---|
| Another approval is pending, from either requester | `busy`, at once |
| No session is unlocked | `locked`, at once |
| No secret is set, or the text breaks its requester's rule | `refused`, at once |
| Identity accepts an app request | `pending <number> app <operation>`, at once |
| The owner approves with the right secret | `approved`, to a root requester |
| The owner denies | `denied`, to a root requester |
| 60 seconds pass without an answer (`IDENTITY_APPROVAL_S`) | `expired`, to a root requester |
| The session locks or the gateway ends | `locked`, to a root requester |

The approval also ends when a root requester disconnects. The next request needs a new approval.
For an app, the gateway gets the result from [`approve`](#approve) or [`deny`](#deny).
After a [notice](#notices), it checks [`pending`](#pending) to see if the request is still active.

```text
→ request apk add nano
← approved
```

```text
→ request Delete the note "Trip"
← pending 8 app Delete the note "Trip"
```

### notices

Identity replies `notice` at once and again each time a pending approval is made or ends.
The connection accepts no other request. It closes when Identity ends.
A notice carries nothing. Ask [`pending`](#pending) for the approval itself.

```text
→ notices
← notice
← notice
```

### pending

Only the gateway can ask. Any other connection receives `refused`.
Identity returns the number, requester (`root` or `app`) and operation text.
If no operation is pending, Identity replies `pending none`.

```text
→ pending
← pending 7 root apk add nano
```

### approve

Send one packet: `approve <number>`, a line feed, the secret and a line feed.
The number must be the one the owner was shown, so a secret entered for one operation cannot approve another.

| Condition | Reply and effect |
|---|---|
| Right secret, number pending | `approved`. A root requester also receives `approved`. The approval ends. |
| Wrong secret | `wrong <wait>`. Identity increments the same counter as `unlock`. The request stays pending. |
| Retry delay in effect | `wait <seconds>`, as for `unlock` |
| Number not pending | `gone`. Identity checks nothing. |

```text
→ approve 7⏎<PIN>⏎
← approved
```

### deny

`deny <number>` refuses the pending approval with that number. A root requester receives `denied`.
A number that is not pending receives `gone`.

```text
→ deny 7
← denied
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
| Request | 274 bytes | `IDENTITY_REQUEST_MAX` | Fits `change password` with two 128-byte secrets and three line feeds. Identity refuses larger packets. |
| Secret | 128 bytes | `IDENTITY_SECRET_MAX` | Identity refuses longer values. |
| New PIN | 6 to 12 digits | `IDENTITY_PIN_MIN`, `IDENTITY_PIN_MAX` | `change` replies `unfit` outside this range. |
| New password | 8 to 128 bytes | `IDENTITY_PASSWORD_MIN`, `IDENTITY_SECRET_MAX` | `change` replies `unfit` to a shorter password. |
| Reply | 32 bytes | `IDENTITY_REPLY_MAX` | Includes the final line feed. A `pending` reply with an operation can be longer. |
| Operation text | 1 to 160 bytes | `IDENTITY_OPERATION_MAX` | `root`: printable ASCII, 0x20 to 0x7E. `app`: UTF-8 under the [app's text rule](#request). |
| Pending approval | 60 s | `IDENTITY_APPROVAL_S` | Unanswered, it ends with `expired`. At most one is pending. |
| Ordinary connections per account | 8 | `IDENTITY_PEERS_PER_UID` | At capacity, a new connection displaces the account's oldest connection. |
| Ordinary connections in total | 32 | `IDENTITY_PEERS_MAX` | At capacity, Identity closes the oldest connection to make room. |
| Socket timeout | 1,000 ms | `IDENTITY_BOUND_MS` | Applies separately to sends and receives. |
| Event processing | 2 s | `IDENTITY_EVENT_LIMIT_S` | The process exits if an event exceeds the limit. |

The connection limits exclude the registered gateway. If a limit closes a reader's
connection, its next query fails. A subsequent query opens a new connection.

## The launcher

The installed carlOS compositor starts `gateway-launch` with a private control socket
at descriptor 5. The launcher checks the arguments and forks. The parent drops
`carlos-gateway` and supervises the lock client. The child connects to Identity
with that effective group, keeps the connection at descriptor 3, drops the group,
sets `PATH` and executes the installed backend.

The backend receives a fresh lock socket through descriptor 4. Standard input
carries wakeups only. These descriptors are private to the [session](architecture.md#process-lifetime).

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
