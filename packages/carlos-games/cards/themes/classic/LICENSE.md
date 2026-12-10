# Classic card faces

The court cards here are cropped and recoloured from Adrian Kennard's (RevK) copyright-free playing
cards; everything else in the deck — the A–10 faces, their ranks, pips and ornaments — is carlOS's
own and released under the same MIT licence as the rest of this package.

- Source: https://www.me.uk/cards/ (the deck generator at https://www.me.uk/cards/makeadeck.cgi)
- Author: Adrian Kennard
- Licence: CC0 1.0 Universal Public Domain Dedication, https://creativecommons.org/publicdomain/zero/1.0/

The author's page says of the deck:

> Released under CC0 Public Domain licence … No attribution required … You can do what you like
> with these designs.

The unmodified court SVG originals are kept in `source/` as the build's inputs. `build.mjs` extracts
only the six portrait layers of each J, Q and K, crops them to the portrait frame with a nested
`<svg viewBox>`, and recolours them to the deck's palette. Kennard's own corner indices and card frame
are dropped; the outer frame and indices on every face are carlOS's. The original zip's Fancy ace of
spades (with its QR code and URL) is not used.
