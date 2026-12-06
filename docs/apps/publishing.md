# Publishing an app

The catalogue is a folder per app in this repository. Publishing is a pull request. A reviewer
reads it, and `main` is what the Store fetches.

## Contents

- [The pull request](#the-pull-request)
- [What reviewers check](#what-reviewers-check)
- [Versions and updates](#versions-and-updates)
- [Signing (coming)](#signing-coming)

## The pull request

1. Put the app in `apps/<id>/`: `app.json`, a `README.md`, and for a bundle the built `bundle/`
   with its `files.json`. For a site, its adapter beside the record when it has one.
2. Run `python3 apps/catalogue.py` and commit the regenerated `apps/catalogue.json` and
   `apps/README.md`.
3. Open a pull request with the folder and the regenerated files.

The app's README says what it is, how it works, its limits and risks, and the service's terms. A
description is one line on what it is, not marketing.

## What reviewers check

- [ ] The record's fields are right: an `id` that matches the folder, a `kind`, a `name`, a
      `description`, an `entry`, and a `version` for a bundle.
- [ ] `uses` is justified by what the app does. Every permission is explained in the README or the
      review, and none is there for later.
- [ ] A site's adapter follows the rules: select by ids, roles and `data-testid`, never by generated
      class names; switch itself off when an anchor is missing; change layout only; never read,
      store or send the person's content.
- [ ] The size limits hold: at most 500 files, 5 MB each and 30 MB in total, and `files.json`
      matches the bundle and its version.
- [ ] No tracking: no analytics, no telemetry, no advertising, and no request to a host the app
      does not need. A bundle loads no font or script from a third party.
- [ ] The app's terms are stated, and the app does not break the service's.
- [ ] The app was tested on a phone, and `tested` says when, on what device and on what system.
- [ ] `python3 apps/catalogue.py` passes.

A reviewer can ask for a smaller `uses`, a smaller bundle, or an adapter that does less. A record
that is not true about what the app does is refused.

## Versions and updates

- Raise `version` in `app.json` on every change. For a bundle, rebuild so `files.json` carries the
  same version.
- An installed app keeps the version it was installed from. An adapter is the one fetched at
  install; a bundle is kept with its version beside it.
- A site's adapter changes only when the app is installed again, so raise its `version` too.
- Today an installed app gets a new version through **Update** in the Store's sheet. Per-app updates
  in the Store, and a rollback to the previous version (already kept), are coming.

## Signing (coming)

The catalogue is fetched from GitHub's `main` today, and the review is what makes it trustworthy.
Signing the catalogue and its bundles with carlOS's key, so the backend refuses what does not
verify, is coming. When it arrives, a published version will be signed once and never changed; a
fix is a new version.
