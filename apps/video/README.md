# Video

Studio's project editor as a carlOS app: makes a video from a `studio/0.1` project, with the
timeline, canvas, captions, filters and renders to MP4. It draws the editor views from
[`@carlos/studio`](../../packages/carlos-studio) (the core, its controllers and its views), wired
to carlOS's host in [`src/lib/seams.js`](src/lib/seams.js).

- **Projects** are folders in `Videos/Projects`: `Videos/Projects/media/<slug>/` holds the
  `studio/0.1` project, so it is a file the person owns. Routes: `/` the projects,
  `/project/:slug` the editor, `/templates` the templates.
- **Files** come from carlOS's `files.*` when it serves API level 6 and granted `files:videos`
  (`files.read`, `files.write`, `files.stat`, `files.list`, `files.createFolder`, `files.remove`,
  `files.rename`). Outside carlOS, or when those are absent or refused, the editor runs on an
  in-memory backend seeded with the `public/seed/demo` project.
- **The library** is `library.list` for the insert browser and `media.pick` for the Pick media
  button, with the memory library beside it. Dialogs (`confirm`, `prompt`) draw as carlOS's
  `lc-modal` sheet.
- **The phone** (below 700 px) puts the insert browser and the inspector in bottom sheets opened
  from the Media and Inspector buttons in the editor's top row; the canvas takes the width and the
  timeline sits under the transport. The desktop keeps the editor's layout.
- **Look** is carlOS's theme through `followSystemTheme`, with the page's fonts.

Run it with `pnpm install`, then `npx light serve` here and open `/project/demo`. It is in the
catalogue: `app.json` records its icon (`camera`), its crimson (`#a20025`) and its uses.
