# Phone

carlOS's dialer, recents and favourites. The call screen (incoming and ongoing) belongs to the
shell; this app starts calls with `calls.place` and reads the `call`, `person` and `record` rows
through the host API (`calls:all`, `people:all`).

- **Recents** groups consecutive calls to one person, with the number when People does not know it.
  Missed calls are crimson with a count; the provider (the modem or an app) is marked. A tap calls
  back; a long press or More opens the details, where the calls can be removed with `calls.forget`.
- **People** lists favourites first, then everyone with a number. A tap calls; a name asks
  `apps.open("people", "/person/<id>")` to open that person.
- **Keypad** matches people by their number or the T9 digits of their name while numbers are typed,
  and calls the typed number.

It is a system app: it asks for the privileged `calls:all` and `people:all` capabilities and needs
the modem. In a plain tab it runs on the host API's stand-in and seeded demo rows, so `light serve`
shows recents and matches without a phone.
