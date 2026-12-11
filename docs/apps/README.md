# Making apps for carlOS

An app on carlOS is one record, `app.json`, and what that record names: a website, a bundle of
files, or a package that fills a part of the system. It runs in a frame of its own, with its own
storage, and asks carlOS for what it needs through the carlOS API. This guide is for people who make
one.

## Contents

- [Kinds of app](#kinds-of-app)
- [Which to choose](#which-to-choose)
- [The guide](#the-guide)
- [The carlOS API](#the-carlos-api)
- [The template](#the-template)

## Kinds of app

| Kind | What it is | Where it comes from |
|---|---|---|
| `site` | A website as an app, with an adapter when it needs a phone layout. | The catalogue, or Add a site |
| `pwa` | A site with a web manifest: its own name, icon and colour. | The catalogue, or Add a site |
| `light` | A Light app as a bundle of files, on an origin of its own. | The catalogue, or the template |
| `lockscreen` | A lock screen's look: a Light bundle that draws the face, with its colour presets. | The catalogue, or carlOS itself |
| `home` | A home: a Light bundle that draws the person's apps and lines, with its own settings. | The catalogue, or carlOS itself |
| `keyboard` | A keyboard: a layout the page draws, or its own page in a frame. | The catalogue, or carlOS itself |

`lockscreen`, `home` and `keyboard` are components: they fill one slot of the system, and may call
only their own part of the carlOS API. [ARCHITECTURE.md](../../ARCHITECTURE.md#components) has their model.

## Which to choose

- **The site already works on a phone**: make a `site` or a `pwa`. Add an adapter only for the
  layout, and only when the site's own layout does not fit.
- **You are writing the app**: make a `light` app from the [template](../../apps/template/). It runs
  at its own origin, keeps its own storage and asks through the carlOS API.
- **You are replacing the lock screen, the home or the keyboard**: make a package of that kind.
  Start from a real one: [lock-glance](../../apps/lock-glance/),
  [home-mustache](../../apps/home-mustache/) or [keyboard-abnt2](../../apps/keyboard-abnt2/).

## The guide

- [Making an app](making.md): the record, `uses`, the bundle, the host client, and a component.
- [Testing an app](testing.md): a tab with the dev stand-in, `light test`, the catalogue's check,
  and carlOS itself.
- [Publishing an app](publishing.md): the catalogue as a pull request, what reviewers check,
  versions and signing.

## The carlOS API

Every method an app may call, its permission, its arguments, its answers and its errors are in
[the reference](../api/reference.md), with [its levels](../api/levels.md) and
[the promise](../api/README.md). The reference is generated from the tables the host checks; do not
edit it. An app's `api` names the lowest level it needs.

## The template

[`apps/template/`](../../apps/template/) is a small Light app to copy: one screen that shows what
carlOS granted it, and a button that sends a notification. Its README has the steps.
