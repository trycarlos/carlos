# Passwords

**Status: built in the shell; to try on the phone.** carlOS keeps the person's logins for sites and
fills them in, without a third-party password manager and without the keyboard ever seeing one.

## What carlOS does

In a password field in a Browser tab or an installed web app's window, the keyboard's suggestion
strip offers the site's saved logins by username, and a tap fills the username and the password into
the form. In a new-password field, or on a site with no saved login, it also offers **Strong
password**: carlOS makes one, fills it into the password field and the form's empty confirmation
field, and saves it for that site at once.

When a form is sent with a password carlOS does not know, the shell asks **Save password for
example.com?** (or **Update password…** when the username is saved with another password). *Save*
keeps it, *Not now* forgets it, and *Never for this site* adds the site to the never-save list.

carlOS saves for any `https://` site, and for `http://localhost` and `http://127.0.0.1`. A plain
`http://` site gets no offers and no fill. Settings › Passwords lists every saved login by site,
with its username; one can be opened to show or copy its password, or removed. The same page lists
the sites carlOS never saves for and lets each be offered again.

## Where they are kept

The phone's backend keeps the logins in `passwords.json` in carlOS's state folder, written with mode
`0600`. They are protected by the disk encryption and the lock like the rest of the person's data.
The demo backend in a browser tab answers with two made-up GitHub logins, held in memory only. The
shell asks for a password when it fills one, and Settings asks for the PIN (the lock's secret, which
the identity service checks against its own record) before showing or copying one, once per visit
to the page.

## Who sees a password

The system sees it: the password manager is part of the shell, not the keyboard. The keyboard is
given the username labels the strip shows and the field's role, never a password. A keyboard
package is told even less: it gets the field as before, with no logins in this round.

A fill checks the frame's own `location.origin` against the origin the login was saved for, so a
saved password goes only into the site it belongs to; a frame on any other origin fills nothing.
The password is set through the field's native value setter and followed by `input` and `change`, so
pages built on frameworks notice it.

## What is not done yet

- Keyboard packages get no logins: `keyboard.field` carries nothing about them.
- There is no import from another password manager.
- Passwords are not in the Settings export; a restore does not bring them back.
