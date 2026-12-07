# Translating carlOS

carlOS uses Light's translation (`@lightstart/i18n`, `packages/i18n/` in the Light checkout), so
the rules are Light's: words go through one dictionary per language and are read with `t(key)`, and
a view that reads `t()` draws again when the language changes.

## Where the words go

`src/app.js` names the default language (`locale: "en"`). Each language is one file under
`src/locales/`, which the generation imports into `.light/locales.js` and gives to
`configureI18n`:

```
src/locales/en.js        src/locales/pt.js          one dictionary per language
src/locales/en/shell.js  src/locales/pt/shell.js    one file per area
src/locales/en/settings.js …
```

`en.js` and `pt.js` import one file per area and export them together. An area is a folder of the
shell or of an app: `shell`, `lock`, `home`, `keyboard`, `settings`, `store`, `browser`, `files`,
`photos`, `music`, `phone`, `messages`, `tasks`, `camera`, `onboarding`, `permissions`. Work on one
area touches only its two files, `src/locales/en/<area>.js` and `src/locales/pt/<area>.js`; the
empty `export default {}` in the others is a placeholder, not a mistake.

Keep every area's English and Portuguese key sets equal: `light check`'s `locales-in-parity` rule
compares `en` and `pt` and names a missing or extra key. It is the default language's job to have
every key, and the other language's to match it.

## Keys and sentences

A key is the area and what the word is, joined with dots: `t("settings.display.language")`. Inside
`src/locales/en/settings.js` that is:

```js
export default { display: { language: "Language" } };
```

Never build a sentence by joining translated pieces with `+`: word order differs between languages.
Write the whole sentence as one key with `{holes}` for its values:

```js
t("permissions.prompt.wants", { sentence: t(sentenceKeyOf(permission.id)) });
// en: "wants to {sentence}"   pt: "quer {sentence}"
```

A plural is a tree of the CLDR categories (`one`, `other`, and the rest where a language has them),
and the form is chosen from the `count` parameter:

```js
// en
nights: { one: "{count} night", other: "{count} nights" }
// pt
nights: { one: "{count} noite", other: "{count} noites" }
```

## Formatting

Dates, times, numbers and relative times follow the language through `src/lib/locale.js`, which uses
`Intl`: `clockText`, `formatCount`, `relativeTime`, `shortDate`, `dayMonth`. English is formatted as
`en-GB` so its order matches the words the shell shipped with; Portuguese as `pt-BR`. Do not write
month or weekday names or a number separator by hand.

## The language choice

The person's `setting` row has `language: "en" | "pt"`, chosen in **Settings › Display › Language**.
`controllers/language.js` applies it with `setLanguage` at start and whenever it changes, and
`carlos-root` sets `document.documentElement.lang`. The first-use setup's first screen offers
the language (preselected from the browser's own), and the keyboard follows it until the person
picks one: Portuguese uses the ABNT2 layout.

## Adding a language

1. Add its code to `src/locales/<code>.js` and the same area files under `src/locales/<code>/`.
2. Add it to `LANGUAGE_CHOICES` in `src/lib/settings.js`, named in itself ("Português (Brasil)").
3. Let `controllers/language.js` accept it, and `src/lib/locale.js` map it to its `Intl` locale.
4. Run `light check` so `locales-in-parity` shows the keys still to translate.

## Region and time zone

The interface's language and the system's region are separate choices. `language` changes the
words; `region` (a BCP 47 locale such as `pt-BR` or `en-GB`) changes dates, numbers and the clock,
and `hourCycle` the 12/24-hour form. The system's time zone is its own setting: `timeZone` is the
zone the person picked, and empty means automatic from the mobile network.

Chromium's language, and so what sites see as `navigator.language` and in `Accept-Language`, follows
`language` at the session's start: the backend reads the `setting` row from
`<state>/db/setting.jsonl` before it launches Chromium and adds `--lang=pt-BR` with
`--accept-lang=pt-BR,pt,en-US,en` for Portuguese, or `--lang=en-US` with
`--accept-lang=en-US,en` for English. A change to the language takes effect at the **next session**,
not at once; the page's own `Intl` formatting still follows it immediately. If the row cannot be
read, the backend adds no flag and Chromium keeps its own default.

`timeZone()` reads the system's zone from `/etc/localtime` (else `/etc/timezone`), maps the mobile
network's MCC to a country, and reads the network's UTC offset from ModemManager's `--time` when it
offers one; `countryZones` lists that country's zones from `/usr/share/zoneinfo/zone1970.tab`.
`setTimeZone(zone)` asks the root helper through a request file (never by running a command) and
answers `setting` until the helper's `timezone.json` reports done or refused. A zone and the region
are not the same thing: picking a zone does not change the language, and picking a language does
not move the system's clock.
