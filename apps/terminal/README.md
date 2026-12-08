# Terminal

Terminal is carlOS's shell as a Light app of its own: xterm fills the window, fitted on resize,
the person's keys go to the pty and its output comes back. It replaces, in a later step, the
Terminal drawn inside the shell's page.

It asks carlOS for one thing, the `terminal` capability: `terminal.status` says whether a
development environment is reachable (a VM's vsock or the agent's own socket), and then
`terminal.open`, `terminal.attach`, `terminal.write`, `terminal.resize` and `terminal.close` drive
the session. Output and the shell's exit arrive as `terminal.data` and `terminal.exit`. With no
carlOS and no shell, the page shows "No development environment on this machine." and nothing else.

## Structure

| Path | What |
|---|---|
| `src/app.js` | The web host, the theme, the root view, the dev stand-in, and the resume key |
| `src/controllers/terminal.js` | The backend calls, the session id (kept by `resume`), the events |
| `src/views/terminal-root.js` | xterm and FitAddon (loaded from `public/xterm/`) filling the window; keys, data, exit and resize |
| `src/lib/terminal.js` | The exit text, a theme token, and the resume decision, kept for node tests |
| `src/styles.css` | The vendored xterm styles and the window's fill |
| `public/xterm/` | The vendored xterm and FitAddon, copied as they are, with their licences |
| `test/terminal.test.js` | The exit text, the token, and reuse-or-open |
| `test/unavailable.browser.test.js` | The app in a tab, with no `terminal.*` answer |
| `app.json` | The catalogue record: kind `light`, `system`, `uses: ["terminal"]`, `api: 2` |
| `build.sh` | Builds with `light build` and writes `bundle/` and `files.json` |

## Sleeping

The session id is a controller prop bound with `sync: "resume"`, so an app carlOS puts to sleep
comes back to the same pty: on start it calls `terminal.attach(id)` and, when that still exists,
resizes it to the new fit and draws nothing. When the pty is gone it opens a fresh session.

**Output while asleep is not kept.** The backend keeps the session, not its scrollback, so a woken
Terminal shows only what the shell writes after it is attached; whatever scrolled by while the app
was asleep is gone. `setResumeKey(info.window)` runs before controllers bind, and a window that is
not a resume (`info.resumed` is false) clears its stale keys first.

## Build

The app links a Light checkout (see `package.json`), so install once with `pnpm install`, then:

```sh
sh build.sh
```

`build.sh` runs `light build`, replaces `bundle/` with the build's files and writes
`bundle/files.json`: the version from `app.json` and every file with its size, sorted by path.
`bundle/` is committed so the catalogue can serve it from GitHub. Raise `version` in `app.json` on
every change before rebuilding.
