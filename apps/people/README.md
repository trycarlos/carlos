# People

People is carlOS's contacts as a framed system app: the hub with all and favourites, Me first and
the rest grouped by letter under tappable letter tiles that open a jump list, and search; a person's page with Call, Text and Mail;
new and edit; the records a person is made of, with Link and Unlink; and Settings' import and
export. It is a Light app of kind `light`, `system: true`, `api: 4`, asking for `people:all`.

Its colour is the design palette's **violet `#6a00ff`**, chosen because Phone is lime and Messages
is teal; the icon is the shell's `user` glyph, because there is no `app-people` icon yet.

## Data

The shell keeps the rows. Inside carlOS the app reads `person`, `record` and `link` as live stores
(`@carlos/host/stores`), so a change the backend makes appears at once; every write goes through
the level 4 `people.*` calls (`create`, `update`, `remove`, `favorite`, `setMe`, `link`, `unlink`,
`import`, `export`). In a plain tab the generated worker's memory stores hold the demo rows from
`src/seed.js`, which the build loads into the worker in a tab; inside carlOS the app reads only the shell's rows.

## Routes

| Route | Screen |
|---|---|
| `/` | The hub: pivots, search, Me, groups by letter |
| `/jump` | The jump list: every letter as a square, the empty ones dimmed |
| `/person/:id` | A person: picture or initial, numbers with Call and Text, mail, birthday, notes |
| `/person/:id/edit` | Edit that person |
| `/new` | A new person |
| `/person/:id/sources` | The linked records, Unlink, Link another person |
| `/settings` | Accounts, Import a .vcf, Export all, the SIM's contacts note |

## What lives where

| Path | What |
|---|---|
| `src/app.js` | The web host, the theme, the dev stand-in and the stores |
| `src/connect.js` | The shell's stores in carlOS, the worker's memory stores in a tab |
| `src/controllers/people.js` | The live rows, the pivot and search, and every action |
| `src/lib/people.js` | Letters, groups, search, contacts, the edit card, routes and vCards |
| `src/models/` | The `person`, `record` and `link` models from `@carlos/models` |
| `src/views/people-hub.js` | The hub |
| `src/views/people-jump.js` | The jump list of letter squares |
| `src/views/people-person.js` | A person |
| `src/views/people-edit.js` | New and edit |
| `src/views/people-sources.js` | Linked records, Link and Unlink |
| `src/views/people-settings.js` | Accounts, import, export and the SIM note |
| `src/seed.js` | The demo people a tab shows |
| `src/locales/en.js`, `src/locales/pt.js` | The app's words |

## Build and check

```sh
~/.local/share/pnpm/pnpm install --offline
./node_modules/.bin/light typecheck
./node_modules/.bin/light check
./node_modules/.bin/light test test/*.test.*
sh build.sh
```

`build.sh` runs `light build` and writes `bundle/` and `files.json` (the version from `app.json` and
every file's size). It leaves the shell's page copy to the shell, so it touches only this folder.
Raise `version` on every change.

## What the shell and catalogue still need

- `apps/catalogue.py`'s `SYSTEM_APPS` must gain `people` (and its `API_LEVEL` must become 4) before
  the catalogue accepts this record; its `people:all` use is privileged and needs the system flag.
- The shell's icon set has no `app-people`, so the record uses `user`; add the icon and this record's
  `icon.name` can become `app-people`.
