# People, calls and messages

**Status: decided, being built (2026-12-11).** What carlOS's Phone, People and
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

## The design in detail

### The data (backend models, `packages/carlos-models`)

- **`person`**: `{ id, name, sortName, picture, favorite, birthday, notes, me, createdAt, updatedAt }`;
  `me` marks the owner's card. The person is what the apps show; its handles and records hang off it.
- **`record`**: one source's card as it came: `{ id, source, sourceId, person, name, handles: [{ kind,
  value, label }], emails, picture, birthday, notes, etag, updatedAt }`. `source` is `phone` (made here),
  `vcf`, `carddav:<account>` or `app:<id>`. The phone's own source is written by People; the
  others only by their sync. A record never loses data to a link.
- **`link`**: which records make a person, by a shared handle (the same `tel:` in E.164) or by hand;
  an unlink is a row too (`kind: "apart"`), so the next sync does not join them again.
- **Handles**: `tel:+<E.164>`, `mailto:`, `sip:`, `matrix:`, `app:<id>:<value>`. Numbers are kept as
  written and as E.164, normalised with the person's region (Settings › Region) by a small table of
  country codes and trunk prefixes in `packages/carlos-models` (no library); a number that cannot be
  normalised keeps its digits, and matching falls back to the last eight.
- **`call`** (the log): `{ id, provider, handle, person, direction, missed, at, seconds }`.
- **`conversation`**: `{ id, provider, handle, person, last, at, unread, draft }`; **`message`**:
  `{ id, conversation, provider, mine, text, at, state: sending|sent|delivered|failed|received, read,
  parts }`.
- **The old rows** (`contact`, the log, SMS conversations by number) migrate once at start into the
  new models, the old files kept as `.bak`, as the contacts' first migration did.

### The services (`shell/src`)

- **`people.ts`**: the records, links and persons; sources as modules with `pull()` (and `push()` for
  two-way): `phone`, `vcf` (import and export, vCard 3.0/4.0 with emails, photos, birthdays, notes),
  `carddav`
  (PROPFIND/REPORT sync of address books, its password in carlOS's password store). Lookup by handle
  for every other service (who is calling, who wrote).
- **`calls.ts`**, the broker: providers implement `{ id, dial(handle), answer(id), hangup(id),
  hold(id), dtmf(id, digits), onState(fn) }`; the modem is the first. The broker owns the one call
  (then waiting and hold), the ringtone and vibration, the **audio route** (earpiece, speaker, headset
  and Bluetooth through WirePlumber's profiles, the q6voice path on the Xiaomi), proximity, the log,
  and the events (`call`, `callLog`, declared).
- **`messages.ts`**: providers implement `{ id, send(handle, text, parts), onMessage(fn),
  onState(fn) }`; SMS is the first, **pushed** from ModemManager's signals (as calls are), the 30 s
  poll kept only as a safety net. Conversations per provider; events `message`, `conversation`.
- **App providers** (WhatsApp first): an app with `calls:provide` or `messages:provide` reports
  through the carlOS API, and the broker treats it as one more provider.

### The system's surfaces (the shell)

- **The call screen**, as today, for every provider, with the route (earpiece, speaker, headset),
  hold, and a second call's waiting.
- **The picker** (`people.pick`): a sheet over the asking app, search and the list, the fields asked
  for named ("Notes wants a phone number").
- **The composer** (`messages.compose`, `sms:` links): a sheet with the recipient, the provider when
  there is a choice, the text, Send.
- **The dialer confirm** (`calls.dial`, `tel:` links): the number and the person, Call.
- **Notices and the lock**: a message notice names the person; missed calls on the lock; search finds
  people.

### The three apps (`apps/people`, `apps/phone`, `apps/messages`)

System apps like Files and Music, on the carlOS API's new level, reading the person's data as live
rows with their system grants (`people:all`, `calls:all`, `messages:all`, privileged, for system apps
only, as `files:all` is).

- **People**: pivots all, favourites, recent (phone) or a nav pane (desktop); the jump list; a
  person's page: picture and name, every handle with its action (call by the modem or a provider, text,
  mail), the history (calls and messages across providers), link and unlink, edit, share as vCard,
  favourite; the Me card; accounts (CardDAV, the SIM, imports) in its settings.
- **Phone**: favourites, recents (every provider, grouped by person), the keypad with matches, a
  call's details.
- **Messages**: conversations (every provider, marked), a conversation with its bubbles, states and
  a draft kept, the composer with the picker, new message.

Designed first, as boards beside the existing mobile ones (`design/mobile`), phone and desktop, in
carlOS's Metro: People's hub, a person, edit, Phone's recents and keypad, a conversation, the
picker and the composer sheets, the call screen's route and waiting.

### The carlOS API's level 4

The table above, with: `people.pick`, `calls.dial`, `messages.compose` (no permission, the person
acts); `people` rows (`people:read`), `people.save` (`people:write`, the app's own source);
`calls.report`, `calls.on` (`calls:provide`); `messages.deliver`, `messages.onSend` (`messages:provide`);
`people:all`, `calls:all`, `messages:all` for system apps. `tel:`, `sms:`, `mailto:` from the Browser
and from apps open the dialer confirm, the composer, or the mail app.

## The plan

Each phase ends tested, committed and tried in the browser's demo; the phone where only the phone
can tell.

1. **People's model and services**: the new models, E.164, the migration, sources (phone, vCard 3/4
   in and out, CardDAV), lookup by handle; the demo backend's people. *Verified*: unit tests on the
   normaliser, the migration from today's rows, vCard round trips, a CardDAV sync against a local test
   server.
2. **Calls and messages as brokers**: providers' interfaces, the modem as the first of each, SMS
   pushed, the call log event, the audio route, names in notices, missed calls on the lock, people in
   search. *Verified*: unit tests with fakes; SMS and a call on the phone.
3. **The design boards** for the three apps and the system's sheets.
4. **The carlOS API's level 4** and the system's sheets (picker, composer, dialer confirm), `tel:`,
   `sms:` and `mailto:` links. *Verified*: browser tests per method, the reference regenerated.
5. **People, Phone and Messages as apps** on level 4, the shell's views of them gone, the call screen
   kept. *Verified*: each app's tests, `apps/check --sizes --sleep`, the demo, the phone.
6. **WhatsApp as a messages provider** through its adapter: reading chats and messages, sending after
   the person confirms, the checks that say when it no longer understands the page. *Verified*: tests
   on saved pages of WhatsApp Web; live with the person's own account.
7. **Calls with sound** on the Xiaomi (the spike: a call placed and taken, the q6voice route, the
   earpiece and the speaker), with the person and a second phone.

Calls between carlOS phones stay designed for, not built.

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
4. **Sources**: this phone, `.vcf` import and **CardDAV** (Nextcloud, Fastmail, iCloud). The **SIM**'s
   contacts were wanted but are out of reach: ModemManager has no phonebook, and `qmicli`'s
   phonebook commands give only its capabilities and the emergency numbers (checked on the Xiaomi,
   ModemManager 1.25.95); only raw AT commands with ModemManager in debug mode would read them. An old
   phone's contacts come in as a vCard.

## Still open

- **Default apps**: whether a third-party app may replace Phone or Messages (Android's roles).
