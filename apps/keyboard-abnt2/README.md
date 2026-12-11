# Português (ABNT2)

A layout keyboard ([ARCHITECTURE.md](../../ARCHITECTURE.md#the-keyboard), "The keyboard"): the Brazilian ABNT2 layout, with ç on the
home row and Portuguese's accents on a long press (á â ã à, é ê, í, ó ô õ, ú ü). It has no code:
`bundle/layout.json` is its layout, which carlOS's keyboard reads (through the backend, checked by
`shell/app/src/lib/keyboard-layout.js`) and draws in the shell's page, as fast as carlOS's own.
Its suggestions are carlOS's Portuguese and English.

Change the layout, raise `version` in `app.json`, and run `sh build.sh`, which writes
`bundle/files.json` and copies the bundle into the shell's page; carlOS ships it as a system
package. Choose it in Settings › Keyboard.
