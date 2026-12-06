# Hello: the carlOS app template

A small Light app to copy. It has one screen that shows what carlOS granted it, and a button that
sends a notification through the host API and shows the refusal's reason when it is refused.

Its record is `app.json.example`, not `app.json`, so `apps/catalogue.py` does not pick the template
up as an app. Rename it when the app is ready.

## Make an app from it

1. Copy the folder: `cp -R apps/template apps/<id>`, where `<id>` is `[a-z0-9-]{1,40}`.
2. Rename `app.json.example` to `app.json`, and change `id`, `name`, `description`, `color`,
   `icon`, `categories` and `uses`. Keep `kind: "light"`, `entry: "bundle/"` and `version`;
   raise `version` on every change. `uses` starts as `["notifications"]`: keep it only if the app
   sends notifications, and add only what the app really uses.
3. Rename what says "hello" or "Hello": `package.json`'s `name`, `src/app.js`'s `defineApp` name,
   the dev stand-in's `id` and `name`, `index.html`'s title, and the view's tag
   (`hello-root` in `index.html`, `src/app.js` and `src/views/hello-root.js`).
4. Link the Light checkout and carlOS's packages once:

   ```sh
   pnpm install
   ```

5. Run it in a tab:

   ```sh
   pnpm dev
   ```

   Opened on its own, the app uses the dev stand-in from `@carlos/host/dev`, so `window.carlos`
   answers as carlOS would.

6. Build the bundle and its `files.json`:

   ```sh
   sh build.sh
   ```

7. Test and check it:

   ```sh
   pnpm test
   pnpm verify
   python3 apps/catalogue.py
   ```

8. Read [docs/apps/making.md](../../docs/apps/making.md) for the record and the host client, and
   [docs/apps/testing.md](../../docs/apps/testing.md) and
   [docs/apps/publishing.md](../../docs/apps/publishing.md) for what comes next.

## What is here

| Path | What |
|---|---|
| `app.json.example` | The catalogue record: kind `light`, `uses: ["notifications"]`, version and `entry: "bundle/"` |
| `src/app.js` | The web host, the theme, the root view and the dev stand-in |
| `src/controllers/host.js` | Waits for carlOS, reads `app.info`, sends `notify` |
| `src/lib/capabilities.js` | What the screen says: the granted capabilities and a refusal's reason |
| `src/views/hello-root.js` | The one screen |
| `src/styles.css` | carlOS's dark look with the app's amber |
| `test/hello.test.js` | The screen's text |
| `build.sh` | `light build`, then `bundle/` and `files.json` |
