# Chats

A simple WhatsApp app for carlOS: the chats, a conversation, text, photos and voice
messages. WhatsApp Web runs out
of sight and does the signing in, the encryption and the network; [wa-js](https://github.com/wppconnect-team/wa-js)
reads it from inside its page; this app draws from a store of its own.

**Early.** It reaches a real account: linking by the QR code, the list (all, people or groups, from
what the app holds: no call to WhatsApp), a conversation, photos
(small, and whole with a tap), chats' pictures, playing voice messages and audio, sending, read marks,
starting a chat with someone from the address book, and a notification that opens its chat. Not there yet: sending a
photo, recording a voice message, reacting, the pictures of people inside a group, searching in
messages, writing to a number nobody saved, and unlinking from inside the app (use the phone's Linked
devices).

`pnpm dev` runs it on invented people (`src/lib/demo-engine.js`, joined by the dev-only
`src/extensions/demo.dev.js`, so a build carries neither). `pnpm build` writes `public/page.js`
(wa-js and the engine, checked against wa-js's own checksum) and then the bundle.

## How it reaches WhatsApp

carlOS keeps WhatsApp Web in a hidden page for the app (`page` in `app.json`,
[ARCHITECTURE](../../docs/ARCHITECTURE.md), "Apps"), which may only reach WhatsApp's hosts. `page.js`
runs in it; the app and it exchange JSON through `page.send` and `page.message`. The page stays while
the app is closed, so WhatsApp's own notifications come through as the app's. carlOS in a browser tab
cannot run such a page and answers `page.open` with `false`; the app then says it needs a carlOS device.

## The pieces

The app has four domains: chats, messages, people and media. Each has its model, its controller and
its calls to WhatsApp, and a feature goes into the domain it is about.

| Domain | Model | Controller | Calls |
|---|---|---|---|
| Chats: the list, the open one, starting one, read marks | `chat` | `controllers/chats.js` | `engine/calls/chats.js` |
| Messages: reading, sending, edits, reactions | `message` | `controllers/messages.js` | `engine/calls/messages.js` |
| People: names, the address book | `contact` | `controllers/people.js` | `engine/calls/people.js` |
| Media: small copies, pictures, whole files | `file` | `controllers/media.js` | `engine/calls/media.js` |

| Around them | What it does |
|---|---|
| `src/controllers/whatsapp.js` | The connection: the engine, how far the account has got, the one queue of writes |
| `src/controllers/sync.js` | Reconciles the store when the engine connects, then hands each event to its domain |
| `src/kinds/` | What a photo or a recording draws in its bubble, a file for each kind of message |
| `src/views/` | The screens, drawn with Light's `lc-conversation-row`, `lc-message-list`, `lc-message`, `lc-composer`, `lc-audio` and `lc-image-viewer`; their styles are in `src/styles/` |
| `src/attach/on-screen.js` | Asks for a photo or a picture only when it comes on screen |
| `src/lib/` | Pure helpers; `engine.js` is the one door to WhatsApp, as types and the list of its calls; `page-engine.js` is that engine over `page.*`, `demo-engine.js` over invented people |
| `src/engine/` | What runs in WhatsApp Web's page: `kit.js` reads its rows, `events.js` tells what happens, `guard.js` holds the budgets, `door.js` is the page's side of the wire, `page.js` puts them together |

### Adding to it

- **A call to WhatsApp**: write it in its domain's file of `engine/calls/` beside its budget, name it in
  `CALLS` and its type in `lib/engine.js`, and answer it in the demo's and the tests' engines. Without
  a budget the engine does not start.
- **Something that happens**: tell it in `engine/events.js` and give it to its domain in `Sync._apply`.
- **A kind of message**: a file in `src/kinds/`, named in its `index.js`.
- **A screen**: a view and a route. Views read controllers only.

`test/structure.test.js` fails when these do not agree.

## What the engine learned from a real account (2026-12-21, wa-js 4.8.6)

- wa-js sends analytics to Google and asks three outside servers for link previews by default.
  `WPP_CONFIG` turns both off, and must be on the page before wa-js is evaluated.
- `chat.list()` asks the server about every group first: 38 s for 98 chats. With
  `ignoreGroupMetadata` it takes 2 ms.
- A chat's last message loads some time after the chats do. Until then `last` is left out, so it
  never replaces the line the app holds, and the app fills the ones it lacks after connecting.
- A page of messages may hold only a group's notices, which the app does not draw. That is not the
  end of the chat, so the engine goes on from its oldest.
- An old message may have no ack, or say it is still pending. Only a message written in this app
  (`own`) is ever called failed or sent again.
- Someone outside the address book has a formatted number and no name.

- Two minutes and forty seconds without a scan and WhatsApp stops making QR codes, but still tells
  the last one, which is dead (`conn.qrcode_idle`). `door.js` asks for new ones four times, then
  waits for the app to be opened again.
- Until the account is linked there is nothing to receive, so the hidden page stays only while the
  app is looked at (`Sync.follow`).

- `getProfilePictureUrl` answers an address that expires, so the page fetches the small picture (about
  4 KB) and the app keeps it. A chat that shows none answers nothing.
- A voice message's length is text (`"4"`), and its `waveform` is 64 levels from 0 to 100.
- Playing a voice message here does not tell its sender it was played.
- Each saved person is there twice, by number (`…@c.us`) and by the id WhatsApp uses now (`…@lid`, with
  `phoneNumber`). `people` answers the second. Reading them is local; `chat.find`, which makes a chat, may
  ask the server.
- A notification's `tag` is its chat's id, or a message's for a reaction (`lib/places.js`, `chatIn`).

## The guard

Every call goes through `src/engine/guard.js`, inside WhatsApp Web's page; `page.js` exports only the
guarded engine, and nothing outside `src/engine/` may name wa-js (`test/structure.test.js` checks it).

| Call | At most |
|---|---|
| Mark a chat read | 3 in 5 s, 20 a minute |
| Send | 3 in 3 s, 15 a minute, 120 an hour, to 5 chats a minute |
| Open a chat, load older messages | 8 in 5 s, 40 a minute |
| Fill a chat's last line, in the background | 1 in 2 s, 20 a minute, for the 20 newest chats |
| Photo preview | 4 in 5 s, 30 a minute, 300 an hour |
| A chat's picture, when it is on screen, then kept for a week | 6 in 5 s, 40 a minute, 300 an hour |
| A part (700 KB) of a recording or a whole photo, when it is opened, then kept | 8 in 5 s, 60 a minute, 400 an hour |
| The list of chats | 2 in 5 s, 10 a minute |
| Names of people | 10 in 5 s, 40 a minute |
| The address book, when a chat is being started | 2 in 5 s, 10 a minute |
| The chat with a person, when they are picked | 4 in 5 s, 20 a minute, 100 an hour |

- A read over its budget waits; past 60 waiting it is refused. The same read asked twice at once is
  one call.
- A send over its budget is refused and shows as failed. It is never queued, so a mistake cannot
  keep sending. One message id is sent once.
- Sends are counted in the page's storage, so a restart does not refill that budget. Reads are
  counted in memory, so reloading WhatsApp Web's page does.
- The numbers are our own caution. WhatsApp publishes no limits for this, so they lower the risk
  and do not remove it.

## Limits and risks

- WhatsApp's terms forbid unofficial clients, and accounts have been banned for automation. The app
  sends only what the person writes, one message at a time.
- It keeps a second copy of the chats on the device. Unlinking the account erases it.
- A message deleted "for me" on another device is not reported and stays here.
- WhatsApp Web may change and break wa-js.
