# People, calls and messages

**Status: decided, not built (2026-12-11).** Nothing here is built. What carlOS's Phone, People and
Messages should be, as one system that the three apps, other apps, the network and Carlos all use.

## What exists

- **The backend owns the data**, as JSON Lines models: contacts (`{ name, numbers: [{ number, kind }],
  favorite }`, no photo, email or notes), the call log (500 rows), SMS conversations and messages
  (threads by number). Calls go through ModemManager (`mmcli`), SMS are polled every 30 s, a `.vcf`
  imports (merged by name only). Numbers match by their last eight digits, not E.164.
- **Phone** (`kind: "shell"`) has Recents, People and Keypad; **People** is only its pivot. A
  person's page, add/edit/delete and import exist. The **call screen** is the shell's: full screen
  over apps and the lock, answer, decline, mute, DTMF.
- **Messages** (`kind: "shell"`): SMS conversations, a composer, a new-message sheet. No MMS, no
  push, no drafts that survive.
- **Nothing for other apps**: the carlOS API has no contacts, calls or messages; `tel:`, `sms:` and
  `mailto:` links go nowhere; WhatsApp, Telegram and Element are sites with notifications only.
- **Known holes**: no call has been placed with sound on the Xiaomi yet (the q6voice route is
  unproven, ROADMAP's spike); the speaker switch is ignored; the `callLog` event is dropped (not
  declared); an SMS notice names the number, not the person; no missed-call line on the lock; no
  people in search.

## What others learned

Every platform that lasted converged on the same shape (Android's Telecom and Contacts Provider,
iOS's CallKit and Contacts, GNOME Calls and Folks, Sailfish's People):

- **The system owns the store**; sources keep their own records, and a **link** layer makes the
  person out of them, linkable and unlinkable by hand, never destroying a source's record.
- **Providers plug in behind a broker**; the system draws the call screen and owns the audio, the
  provider owns the signalling and the media (CallKit's `CXProvider`, Android's `ConnectionService`).
- **Pickers need no permission**: picking a contact shares that one (iOS's contact picker, the
  web's Contact Picker API, Android 17's).
- **Sending is prepared, then confirmed by the person** (iOS's message composer, Android's
  `ACTION_SENDTO`); writing the SMS store and reading the call log are for the default app only
  (Android's 2019 restriction, which cut such access by 98%).
- **A unified inbox is a view over providers, not a bet on partners**: Windows Phone merged Facebook
  chat into Messaging and took it out again in 8.1 when the partners' APIs moved; Telepathy's
  universal protocol layer faded under its own weight.

## The model

Three system services in the backend, the only things that touch the modem, the stores and the
audio. The apps are views over them.

### People

- **Records** from **sources**: this phone (the person's own), a `.vcf` import, later a CardDAV
  account, and apps that provide contacts. A source's records are kept as they came.
- **A person** links records (by a shared handle, or by hand), with a **Me** card for the owner.
- **Handles**, one grammar for every way to reach someone: `tel:+5511…` (E.164, the region from
  Settings), `mailto:`, `sip:`, `matrix:`, and an app's own (`app:whatsapp:+5511…`).
- **What a person is**: name, picture, handles, favourite, birthday, notes, and the history across
  everything (calls, messages, from every provider).

### Calls

- **A broker** in the backend: one call at a time first (then waiting and hold), the ringtone, the
  vibration, the audio route (earpiece, speaker, headset, Bluetooth), proximity, the log.
- **Providers**: the modem (cellular) first; SIP; an app (a web app that does its own WebRTC and
  reports its calls to the system, CallKit's way) later.
- **The call screen is the system's**, whoever provides the call: over the lock and every app, the
  same for a cellular call and an app's.

### Conversations

- **A conversation belongs to one provider** (SMS with Ana, Ana on an app), so nothing breaks when a
  provider changes; the **person's page shows them all**, and Messages lists the providers that
  join it, each marked.
- **Providers**: SMS first, MMS next (mmsd-tng), then WhatsApp through its adapter.
- **Pushed, not polled**: a new message is an event the backend sends.

### Later: calls between carlOS phones

Designed for, not built yet. A provider like the modem, named `carlos`, so the broker, the call
screen, the audio and the log are the same; a person's page offers calling by phone or by carlOS.

- **Identity**: two people pair their phones once (a QR code, or a contact card that carries it), and
  each keeps the other's public key, a `carlos:` handle beside `tel:`. The handshake is the Noise one
  `@carlos/pair` already does for pairing the phone with the AI host.
- **The doorbell**: a phone asleep in a pocket is not on the network, but its modem hears SMS. The
  caller sends a short invitation by SMS, signed with its key and carrying what the connection needs;
  the other phone wakes, checks the key, and rings. No carlOS server.
- **The media**: WebRTC between the two, encrypted end to end (DTLS-SRTP), each side checking the
  other's key from the pairing. On the same Wi-Fi it goes direct; behind a mobile carrier's NAT it
  often needs a relay (TURN).
- **Still open**: the doorbell (SMS, a text per call on some plans, or a push service, which needs a
  server) and the relay (the person's own computer, the one that hosts Carlos; one carlOS runs; or
  direct only). Video and messages over the same pairing can come after.

## The carlOS API (a new level)

What an app may do, from least to most trusted:

| What | How | Permission |
|---|---|---|
| Pick contacts | `people.pick({ fields, multiple })`: the system's picker; only what the person picks comes back | none |
| Start a call | `calls.dial(handle)`: Phone with the number filled; the person presses call | none |
| Write a message | `messages.compose({ to, text })`: the composer filled; the person sends | none |
| Read contacts | `people` as live rows, only the fields asked for | `people:read`, asked |
| Add or change contacts | `people.save(record)`, into the app's own source | `people:write`, asked |
| Provide calls | `calls.report(...)` (incoming, active, ended); the system draws the screen | `calls:provide`, install, reviewed in the Store |
| Provide messages | `messages.deliver(...)`, `messages.onSend(...)` | `messages:provide`, install, reviewed |
| Provide contacts | records into a source of its own, linked by the system | `people:provide`, install |

Never to an ordinary app: the call log, the SMS store, sending without the person.

**Links**: `tel:`, `sms:` and `mailto:` anywhere (the Browser, an app, a QR code) open the system's
dialer, composer or the mail app chosen; a site may register itself for them, as the web allows.

**Carlos** uses the same doors: he prepares, the person confirms (as he does today for a message).

## The three apps

- **People** (Windows Phone's hub): all, favourites, recent; a person's page with every way to reach
  them (choosing the provider when there is more than one), their history across calls and messages,
  link and unlink, edit, share as a vCard; the Me card. Search finds people.
- **Phone**: the keypad, recents from every provider, favourites on top; the call screen stays the
  system's.
- **Messages**: conversations from SMS and the providers that join, the composer with the contact
  picker, attachments when MMS comes, drafts kept.

**Where they live**: the stores, the call screen, the composer sheet and the picker are the
system's
(the shell). The three apps move out of the shell's page as apps of their own on this API (as
Files and Music did), so another app can stand in for one, as on Android.

## The order of the work

1. **The call with sound** on the Xiaomi (ROADMAP's spike), and the earpiece/speaker route; without
   it Phone is a log.
2. **The model**: people with handles in E.164, records and links, the Me card; messages pushed; the
   holes above fixed (the log event, names in notices, the lock's missed calls, people in search).
3. **People as an app**, with its design; Phone and Messages redrawn on the model.
4. **The API**: pickers, dial, compose, links; then contacts read and write.
5. **Providers**: WhatsApp through its adapter as the first beyond the modem; then SIP or Matrix.

## Decided

1. **A conversation belongs to one provider**, each marked; a person's page joins them.
2. **The first provider beyond the modem is WhatsApp**, through WhatsApp Web: the installed site in
   its frame, driven by carlOS's adapter (the content script the Store already injects into it,
   `apps/whatsapp/extension/`). The adapter reads its chats and messages and hands them to the
   messages service as a provider, and sends by filling WhatsApp Web's own composer and pressing
   send after the person confirms; later its calls report to the call broker. The provider API is
   built for it, so SIP or Matrix fit the same doors afterwards. What it costs:
   - it breaks when WhatsApp Web changes its page, so the adapter carries checks that say plainly
     when it no longer understands the page, rather than guessing;
   - it needs the site kept awake to hear new messages (a sleep exemption, with its memory said in
     the task manager);
   - WhatsApp's terms forbid automated and unofficial access, and accounts that send in bulk are
     banned: the adapter acts only as the person does, one message at a time, never in bulk;
   - its messages stay WhatsApp's end to end: the keys stay in WhatsApp Web's own storage in its
     frame, and carlOS keeps only what the person's phone shows.
3. **Phone, People and Messages become apps of their own** on the new API level; the stores, the
   call screen, the composer sheet and the picker stay the system's.
4. **Sources**: this phone, `.vcf` import, **CardDAV** (Nextcloud, Fastmail, iCloud) and the **SIM**'s
   contacts (through ModemManager).

## Still open

- **Default apps**: whether a third-party app may replace Phone or Messages (Android's roles).
