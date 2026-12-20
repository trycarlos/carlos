# Identity service

*For developers and operators who need to understand the device lock and access checks for native services.*

## Purpose and capabilities

Identity tracks the lock state of the graphical session. It registers one backend process
as the gateway. Only that process can ask Identity to lock or unlock the session.

A native service can ask whether the sender of a request is the registered gateway
and whether the session is unlocked. The [DNS filter](../network/dns-filter/README.md)
uses this check for private management requests. DNS lookups run independently.

Identity checks the account password that the shell calls a PIN. It counts consecutive
wrong attempts and sets a [retry delay](docs/interface.md#wrong-attempts-and-waits) after every fifth failure.

## Scope and limitations

- Identity keeps the gateway and lock state in memory. The attempt count persists on disk.
- If Identity restarts, the backend loses its connection. The [next failed request](docs/operations.md#when-a-request-fails)
  can restart the graphical session and close open applications.
- Identity reads the account's password hash from `/etc/shadow`. The root helper changes the PIN.
  Identity's retry limit covers only checks that go through Identity.
- On a device without a PIN, the gateway can unlock with an empty value.
  Automatic unlock, automation and first-use setup still require Identity to accept the request.
- A [development build](docs/operations.md#development-builds) outside the launcher cannot unlock the device or manage native services.
- The gateway runs under the session account. Identity cannot verify what appears on screen
  or distinguish user input from input sent through the compositor.
- Identity requires `pidfd_open`, available since Linux 5.3. See the [tested limits](docs/architecture.md#known-limits).

## Architecture diagram

```text
session script
      │
      ▼
gateway-launch ── connects with group carlos-gateway ──────┐
      │ executes the backend in the same process,          │
      │ connection left at descriptor 3                    ▼
      ▼                                           ┌────────────────┐
backend ── unlock · check · lock · secret ───────►│    identity    │── reads ──► /etc/shadow
(the gateway)                                     │                │
                                                  │ gateway record │── writes ─► attempt count
native readers ── session <pid> · watch ─────────►│ (memory only)  │
(DNS first)                                       └────────────────┘
                                          /run/carlos-identity/identity.sock
```

## Service ownership and dependencies

| Component | Responsibility |
|---|---|
| `identity` | Runs as `carlos-identity`. Registers the gateway, checks the PIN and records wrong attempts. |
| `gateway-launch` | Opens the gateway connection, drops the gateway group and starts the installed backend in the same process. |
| Backend (`carlos-shell`) | Uses descriptor 3 to request lock changes and PIN checks on behalf of the shell. |
| Native services | Ask Identity about the sender of each management request. Each service decides whether to grant access. |
| Root helper | Changes the account password and reports the result to the backend. |
| OpenRC | Starts Identity before `greetd` and supervises it independently of the graphical session. |
| [`carlos-identity` package](../../../distribution/apk/carlos-identity/) | Installs the daemon, launcher, accounts, init script and state directory. |

On a running device, the package starts Identity during installation.
In a system image, OpenRC starts it at [first boot](docs/operations.md#start-order).

## How to interact with it

| Reader | Entry point |
|---|---|
| Shell developer | Use the [five backend methods](docs/interface.md#shell-and-backend) to manage the lock and PIN. |
| Native service developer | Use the [C client](docs/interface.md#what-a-native-reader-does) to check a request or cancel pending work. |
| Backend engineer | Send [gateway requests](docs/interface.md#requests-and-replies) through the descriptor that `--identity-fd` identifies. |
| Local program | Use [`session`, `watch` or `secret`](docs/interface.md#requests-and-replies) to read state. |
| Operator | [Check the service](docs/operations.md#check-the-service), [read the attempt count](docs/operations.md#read-the-attempt-count) or [diagnose a restart](docs/operations.md#when-identity-restarts). |

## Source file responsibilities

| Source | Responsibility |
|---|---|
| [wire.h](wire.h) | Define shared protocol names, paths and limits. |
| [daemon/identity.c](daemon/identity.c) | Check each message's sender, dispatch requests and enforce connection and event limits. |
| [daemon/session.c](daemon/session.c) · [daemon/session.h](daemon/session.h) | Track the gateway process, its connection and its lock state. |
| [daemon/secret.c](daemon/secret.c) · [daemon/secret.h](daemon/secret.h) | Check the account password with `crypt`, save the attempt count and calculate retry delays. |
| [gateway/launch.c](gateway/launch.c) | Check arguments and pass the registered connection to the installed backend. |
| [client/client.c](client/client.c) · [client/client.h](client/client.h) | Open connections, query the session and receive state changes. |

## Detailed documentation

- [Architecture](docs/architecture.md) explains registration, authorization and failure handling.
- [Interface](docs/interface.md) describes the backend methods, C client and socket protocol.
- [Operations](docs/operations.md) covers installation, service checks and recovery.
