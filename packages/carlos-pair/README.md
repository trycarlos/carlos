# @carlos/pair

Pairing and session transport between the carlOS phone and its AI host. It is the Noise Protocol
Framework, revision 34, for one suite, implemented with only the Web Crypto API, so the same code
runs in Chromium (the phone's page) and in Node (the host). There are no runtime dependencies.

## The two protocols

- **Pairing**, once: `Noise_XX_25519_AESGCM_SHA256` with the prologue `"carlOS pair 1"`. XX lets
  each side learn the other's static public key without either being known first. Both then show a
  six-digit code; the person compares them. A machine in the middle runs its own XX with each side,
  so the handshake hashes differ; the nonces below keep it from steering the two codes together.
- **Pairing by a QR code**, instead of the code compared by hand: `Noise_IK_25519_AESGCM_SHA256`
  with the prologue `"carlOS qr pair 1"`. The phone knows the host's static key from the link before
  it sends anything, and proves it saw the one-time secret in its first encrypted payload.
- **A conversation**, after pairing: `Noise_KK_25519_AESGCM_SHA256` with the prologue
  `"carlOS session 1"`. Both static keys are already known, so one round trip authenticates both
  sides, and the split keys encrypt the transport.

The suite is X25519, AES-GCM with 128-bit tags, and SHA-256, exactly as section 12 defines it. DH
goes through WebCrypto (`generateKey({name:"X25519"})`, `deriveBits`); the private key may be
non-extractable. HMAC and HKDF are the spec's constructions over WebCrypto's HMAC-SHA256, and the
AES-GCM nonce is four zero bytes followed by the 64-bit counter, big-endian.

## The code

A code taken from the handshake hash alone would not be enough: a machine in the middle finishes
its handshake with the phone first, then tries its own last XX message towards the host, a million
times if it must (seconds of work), until the host's code matches the phone's. So, after XX and
inside its split keys, the host commits to a nonce before it sees the phone's, as Bluetooth's
numeric comparison does:

1. host → phone: `SHA-256("carlOS pair commit" || host nonce)` (32 random bytes kept back);
2. phone → host: the phone's nonce (32 random bytes);
3. host → phone: the host nonce, which the phone checks against the commitment, ending the pairing
   if it does not hold.

Both sides then compute

```
uint32_be( SHA-256("carlOS pair code" || handshake hash || phone nonce || host nonce)[0..4] ) mod 1_000_000
```

formatted as six decimal digits with leading zeros. Neither nonce can be chosen after the other is
known, so a machine in the middle gets one chance in a million, not a million tries. `pairCode`
does this; the caller shows it and the person compares the two.

## The two roles

`pairInitiator`/`pairResponder` take a `MessageChannel` (`send(bytes)` and `receive()`); the bytes
are whatever the caller's transport carries, so nothing here knows about HTTP. They return the
other side's static public key and the code.

`sessionInitiator(staticKey, remoteStatic, channel, phoneId)` and
`sessionResponder(staticKey, knownStatics, channel)` run KK. The initiator puts the phone's id in
the first handshake message's payload. KK needs the initiator's static key before that payload can
be decrypted, so the responder tries each static it knows and requires the decrypted id to name that
same entry. An unknown key, or an id that does not match the key that authenticated, ends the
session with `unknown phone`.

`knownStatics` is a `Map` (or plain object) from phone id to the phone's raw 32-byte static public
key.

## Pairing by a QR code

The host shows a QR code and the phone reads it with its camera, so neither an address is typed nor
a code compared. The linked text is exactly:

```
carlos-pair:1?a=<address>&k=<host public key>&s=<secret>&n=<host name>
```

`address` is the host's `http://` URL, percent-encoded in the query. `k` is the host's raw 32-byte
static public key in base64url without padding. `s` is the one-time secret, 16 random bytes, also
base64url without padding; `newPairSecret()` makes one. `n` is the host's name, percent-encoded.
`pairLink` builds this text and `parsePairLink` reads it, answering null for anything else: another
scheme or version, a key that is not 32 bytes, a secret that is not 16 bytes, or an address that is
not `http://`.

The handshake is IK, section 7.5 of the spec, with the prologue `"carlOS qr pair 1"`:

```
<- s
...
-> e, es, s, ss
<- e, ee, se
```

The host's static key is the responder pre-message the phone already has from the link. The phone
sends its ephemeral key, mixes `es`, then encrypts its own static key and mixes `ss`; its payload is
the 16-byte secret followed by its name as UTF-8, at most 60 bytes. The host reads that, calls
`accept(secret, phoneName)` once, and only if the secret matches the one it showed does it reply.
Its reply carries UTF-8 JSON `{ "phone": <id the host gave>, "host": <host name>, "internet": <internet address or ""> }`. A null answer
throws before the host writes anything, so a phone with the wrong secret waits for a reply that
never comes. `qrPairInitiator` and `qrPairResponder` run the two roles over the usual
`MessageChannel`.

What this protects: the camera is the trusted channel, so the phone authenticates the host's real
key before sending, and a machine in the middle with a different key cannot read the first message
at all. The secret travels encrypted, never in clear, and proves the phone saw the code; the host
keeps it one-time and short-lived and enforces that by accepting it once, then forgetting it. What
it does not protect is the QR code itself being replaced before the phone scans it: that, like any
out-of-band channel, rests on the person showing and scanning the real screen.

## Transport framing

After `split`, a `Session` has two `Channel`s: this side's `send` and `receive`. Each is one
direction; the initiator's send is the responder's receive. Every message is:

```
8-byte big-endian counter || AES-GCM ciphertext and tag
```

The counter is used as the AES-GCM nonce, with no associated data. `seal` numbers messages from
zero; `open` refuses a counter already seen inside a 64-message sliding window behind the highest
seen, and refuses any message that fails authentication. A failed authentication does not mark the
counter, so a retransmission can still be opened. Out-of-order delivery within the window is
accepted.

`encodeBase64`/`decodeBase64` carry bytes in JSON or NDJSON. They accept standard and URL-safe
base64, with or without padding.

## What it protects, and what it does not

Protected: the requests, answers, tool calls and their results in a session; the agents on the
host, which no one without the phone's static key can drive; and the pairing exchange, whose code
defeats a machine in the middle when the person compares it. X25519 gives forward secrecy for the
transport keys.

Not protected: that the phone talks to the computer, and roughly how much and when. Pairing itself
authenticates keys only through the six-digit code the person compares; if the code is not compared,
a machine in the middle is not detected. The static keys identify the two devices, not the person,
so a stolen unlocked phone is the phone. There is no provisioning, rotation or revocation beyond
either side forgetting the other.

## Layout

- `noise.ts`: `CipherState`, `SymmetricState`, `HandshakeState`, XX, KK and IK, and the key helpers.
- `pair.ts`: pairing, the code, sessions, `Channel`, and the base64 helpers.
- `qr.ts`: the pairing link and the IK pairing by a QR code.
- `bytes.ts`: byte and base64 primitives.
- `index.ts`: the package's exports.
- `test/vectors.json`: the psk-free cacophony vectors for the three protocol names.
- `test/vectors.test.ts`: replays every handshake and transport message byte for byte.
- `test/pair.test.ts`: pairing, a machine in the middle, KK sessions, replay and tamper refusal,
  unknown phones, and the counter window.
- `test/qr.test.ts`: the link format and its refusals, a full IK pairing, a refused secret, a wrong
  host key, and the secret travelling encrypted.

## Running it

```
pnpm test
../../system/backend/node_modules/.bin/tsc --noEmit -p .
```

The vectors come from
<https://raw.githubusercontent.com/haskell-cryptography/cacophony/master/vectors/cacophony.txt>.
