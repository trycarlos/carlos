# Identity service

*For app developers, service maintainers and operators who need to understand the device lock and owner confirmation.*

## Purpose and capabilities

Identity tracks the lock state of the graphical session. It registers one backend process
as the gateway. Only that process can ask Identity to lock or unlock the session or change the secret.

A native service can ask whether a request came from the registered gateway while the session was unlocked.
For example, a DNS filter can check changes to its rules while it continues to answer lookups.
Any local program can also read the session state without identifying a sender.

Identity checks the owner's PIN or password against a stored [verifier](docs/operations.md#the-secret-record).
It counts consecutive wrong attempts and sets a [retry delay](docs/interface.md#wrong-attempts-and-waits) after every fifth failure.

An app can ask the owner to [confirm one action](../../../docs/apps/making.md#asking-the-owner-to-confirm).
A program running as root can ask for [approval of a command](docs/interface.md#request).
The shell shows the request. Identity checks the owner's answer. Only one request can wait at a time.

## Scope and limitations

- Identity keeps the gateway, the lock state and the pending approval in memory. The attempt count and the secret record persist on disk.
- If Identity restarts, the backend loses its connection. The [next failed request](docs/operations.md#when-a-request-fails)
  can restart the graphical session and close open applications.
- Identity reads its secret record once at startup and is the record's only writer. If the record is missing
  or unparseable, Identity cannot check a secret and nothing unlocks.
- The gateway changes the secret through Identity. A wrong current secret counts toward the retry delay.
- On a device without a secret, the gateway can unlock with an empty value.
  Automatic unlock, automation and first-use setup still require Identity to accept the request.
- A [development build](docs/operations.md#development-builds) outside the launcher cannot unlock the device or manage native services.
- The gateway runs under the session account. Identity cannot verify what appears on screen
  or distinguish user input from input sent through the compositor.
- Identity requires `pidfd_open`, available since Linux 5.3. See the [tested limits](docs/architecture.md#known-limits).

## Architecture diagram

```text
session script ──► carlOS Sway ──► gateway-launch
                         │                │
                         │                ├── starts ───► backend ── fd 3 ──► Identity
                         │                │                 ▲                    ▲
                         │                └── supervises ─► carlos-lock          │
                         └────── private Wayland stream ─────┘      └── state ───┘
native services ──────────────── session <pid> · watch · state ──────────────────┘
```

## Service ownership and dependencies

| Component | Responsibility |
|---|---|
| `identity` | Runs as `carlos-identity`. Registers the gateway, checks the owner's secret and records wrong attempts. |
| [carlOS Sway](../../../distribution/apk/carlos-sway/) | Grants the lock interface to the private Wayland connection. Keeps each output covered if the client exits while locked. |
| `gateway-launch` | Starts the gateway and supervises the native lock client. Only the gateway child registers with Identity. |
| [`carlos-lock`](../../native/carlos-lock/) | Draws the lock, sends submissions to the backend and checks Identity before release. |
| Backend (`carlos-shell`) | Sends lock and credential requests, app actions and the owner's answers to Identity on descriptor 3. |
| `identity-notices` | Prints one line for each approval notice. The backend runs it as a child. |
| Native services | Ask Identity about the sender of each management request. Each service decides whether to grant access. |
| OpenRC | Starts Identity before `greetd` and supervises it independently of the graphical session. |
| [`carlos-identity` package](../../../distribution/apk/carlos-identity/) | Installs the daemon, launcher, accounts, init script and state directory. |

OpenRC starts Identity at [boot](docs/operations.md#start-order). On a running device,
the package also starts the service during installation. After an upgrade, restart
the device to [transfer the PIN](docs/operations.md#the-upgrade-step) and start the native lock.

## How to interact with it

| Reader | Entry point |
|---|---|
| Shell developer | Use the [nine backend methods](docs/interface.md#shell-and-backend) to manage the lock, the secret and approvals. |
| App developer | Use [`owner.confirm`](docs/interface.md#installed-apps) for one action. See the [app example](../../../docs/apps/making.md#asking-the-owner-to-confirm). |
| Native service developer | Use the [C client](docs/interface.md#what-a-native-reader-does) to check a request, read the session's state or cancel pending work. A program running as root can also ask the owner to approve an operation. |
| Backend engineer | Send [gateway requests](docs/interface.md#requests-and-replies) through the descriptor that `--identity-fd` identifies. |
| Local program | Use [`session`, `watch`, `state`, `secret`, `kind` or `rules`](docs/interface.md#requests-and-replies) to read state, or [`notices`](docs/interface.md#notices) to follow approvals. |
| Operator | [Check the service](docs/operations.md#check-the-service), [read the attempt count](docs/operations.md#read-the-attempt-count) or [diagnose a restart](docs/operations.md#when-identity-restarts). |

## Source file responsibilities

| Source | Responsibility |
|---|---|
| [wire.h](wire.h) | Define shared protocol names, paths and limits. |
| [daemon/identity.c](daemon/identity.c) | Check each message's sender, dispatch requests and enforce connection and event limits. |
| [daemon/session.c](daemon/session.c) · [daemon/session.h](daemon/session.h) | Track the gateway process, its connection and its lock state. |
| [daemon/secret.c](daemon/secret.c) · [daemon/secret.h](daemon/secret.h) | Check a secret with `crypt`, save the attempt count and calculate retry delays. |
| [gateway/launch.c](gateway/launch.c) | Check arguments, drop the gateway group in both processes and pass the registered connection to the backend. |
| [gateway/runner.c](gateway/runner.c) · [gateway/runner.h](gateway/runner.h) | Supervise the lock client and report the session exit status to Sway. |
| [gateway/channel.h](gateway/channel.h) | Transfer the two private sockets for each lock client. |
| [client/client.c](client/client.c) · [client/client.h](client/client.h) | Open connections, query the session, receive state changes, request approvals and receive notices. |
| [notices/notices.c](notices/notices.c) | Print one line for each notice until Identity's connection or standard output closes. |
| [root/as-root.c](root/as-root.c) | Request approval for a command and run it as root only if the owner approves. |

## Detailed documentation

- [Architecture](docs/architecture.md) explains registration, authorization and failure handling.
- [Interface](docs/interface.md) describes the backend methods, C client and socket protocol.
- [Operations](docs/operations.md) covers installation, service checks and recovery.
