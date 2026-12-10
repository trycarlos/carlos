# Classic card faces

The court figures here are cropped and recoloured from Adrian Kennard's (RevK) copyright-free
playing cards; everything else in the deck — the A–10 faces, their ranks, pips and ornaments, and
the court frames — is carlOS's own and released under the same MIT licence as the rest of this
package.

- Source: https://www.me.uk/cards/ (the deck generator at https://www.me.uk/cards/makeadeck.cgi)
- Author: Adrian Kennard
- Licence: CC0 1.0 Universal Public Domain Dedication, https://creativecommons.org/publicdomain/zero/1.0/

The author's page says of the deck:

> Released under CC0 Public Domain licence … No attribution required … You can do what you like
> with these designs.

The unmodified court SVG originals are kept in `source/` as the build's inputs. `build.mjs` keeps
one figure per rank — the Jack from `source/JS.svg`, the Queen from `source/QS.svg` and the King
from `source/KS.svg` — extracting only the six portrait layers of each, cropping them to the
portrait frame, and recolouring them to the deck's palette. Each is written once as `court-J.svg`,
`court-Q.svg` or `court-K.svg` and shared by all four suits; a suit's own court face is the frame
with its corner indices and two suit pips, and the shared figure sits over it in the portrait box.
Kennard's own corner indices and card frame are dropped; the outer frame and indices on every face
are carlOS's. The original zip's Fancy ace of spades (with its QR code and URL) is not used.
