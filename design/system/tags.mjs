// The components the canvases compose, written as the shell's own tags: @carlos/ui for the system's
// parts and Light's lc-* for the controls. Each function keeps kit.mjs's name and arguments, so a
// screen reads the same; what it returns is the tag the shell itself uses. The few pieces without a
// tag (a pointer list's detail row and header, the progress bar) keep their markup and their small
// stylesheet, `rowsCss`, which every board inlines.
import { existsSync } from "node:fs";
import { apps, palette } from "./tokens.mjs";
import { icon, glyph, kinds } from "./board.mjs";

const escape = (value) =>
  String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// A prop that is an object or array cannot be an attribute: the prerender reads this JSON and sets
// the property on the element before it renders, then removes the attribute.
const props = (value) => ` data-props='${escape(JSON.stringify(value))}'`;

// A palette colour as its own hex, so the tags' colour maths resolve it like the shell's records.
const color = (name) => palette[name] ?? name;

// The shell's own icon for an app (system/shell/icons/os-app-<id>.svg) when it has one, else the
// design's glyph.
const shellIcons = new URL("../../system/shell/icons/", import.meta.url);
const iconOf = (app, glyph) => (existsSync(new URL(`os-app-${app}.svg`, shellIcons)) ? `app-${app}` : glyph);

// A design app as the @carlos/ui AppRecord the marks and windows read.
const record = (app) => {
  const a = apps[app];
  if (!a) return null;
  return { id: app, name: a.name, color: color(a.color), icon: { name: iconOf(app, a.glyph) } };
};

/** An app's icon: its glyph in white on its colour, as `carlos-app-mark`. */
export const appIcon = (app, px = 32) =>
  `<carlos-app-mark${props({ app: record(app) })} style="--carlos-app-mark-size:${px}px"></carlos-app-mark>`;

/**
 * A tile: `size` "s1" (1×1), "s2" (2×1) or "s4" (2×2); `app` names an app's colour and glyph, or
 * `bg` and `g` (an icon) or `text` (a letter) draw a site; `live` is { eyebrow, big, lines } shown
 * beside or over the glyph; `photo`, `cover` (an album class) fill it.
 */
export const tile = ({ size = "s1", app, bg, g, text, textStyle = "", name, count, live, photo, cover, ink = false, sel = false, glyphColor } = {}) => {
  const a = app ? apps[app] : null;
  const back = color(bg ?? a?.color ?? "steel");
  const gl = g ?? a?.glyph;
  const wide = size !== "s1";
  const hasMark = !photo && !cover && !!(text || gl);
  const mark = hasMark ? (text ? `<span slot="glyph" style="${textStyle}">${text}</span>` : `<span slot="glyph"${glyphColor || a?.glyphColor ? ` style="color:${glyphColor ?? a.glyphColor}"` : ""}><lc-icon name="os-${gl}"></lc-icon></span>`) : "";
  const media = photo
    ? `<div slot="cover" style="position:absolute;inset:0;background-image:url(${photo});background-size:cover;background-position:center"></div><div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(0,0,0,0.55))"></div>`
    : cover
      ? `<div slot="cover" class="cover ${cover}" style="position:absolute;inset:0;background-size:cover;background-position:center"></div><div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(0,0,0,0.55))"></div>`
      : "";
  const liveHtml = live
    ? `${live.eyebrow ? `<span slot="live" class="line dim">${live.eyebrow}</span>` : ""}${live.big ? `<span slot="live" class="big">${live.big}</span>` : ""}${(live.lines ?? []).map((line, i) => `<span slot="live" class="line${i > 0 ? " dim" : ""}">${line}</span>`).join("")}`
    : "";
  const wideMark = wide && mark && !photo && !cover;
  const style = [
    "position:relative",
    "width:100%",
    "height:100%",
    `grid-column:span ${size === "s1" ? 1 : 2}`,
    `grid-row:span ${size === "s4" ? 2 : 1}`,
    wideMark ? "--carlos-tile-glyph-inset:0 auto 0 0;--carlos-tile-live-inset:10px 10px 24px 50%" : "",
    sel ? "box-shadow:inset 0 0 0 3px var(--accent)" : "",
  ].filter(Boolean).join(";");
  return `<carlos-tile class="${wideMark ? "wide" : ""}" role="${photo ? "content" : "door"}" name="${escape(name ?? a?.name ?? "")}"${count != null ? ` count="${count}"` : ""}${ink ? " ink" : ""} color="${escape(back)}" style="${style}">${media}${mark}${liveHtml}</carlos-tile>`;
};

/** The places of an app: Light's `lc-segmented` used as the shell's pivots. */
export const pivots = (items, on = 0, extra = "") =>
  `<lc-segmented class="pivots" block${props({ options: items.map((label, i) => ({ value: String(i), label })) })} value="${on}" ${extra}></lc-segmented>`;

/** The nav pane: `sections` [{ label?, items: [{ icon, text, on }] }], as `carlos-nav-pane`. */
export const navPane = (sections, extra = "") => {
  const mapped = sections.map((section) => ({
    label: section.label,
    items: section.items.map((item, i) => ({ id: String(i), icon: "os-" + item.icon, text: item.text, on: item.on })),
  }));
  return `<carlos-nav-pane${props({ sections: mapped })} ${extra}></carlos-nav-pane>`;
};

/** Commands: the shell's `carlos-command-bar`, from the same items at either size. */
export const commandBar = (cmds, { touch = false, trailing = [] } = {}) => {
  const shown = touch ? cmds.slice(0, 4) : cmds;
  const items = shown.map((cmd, i) => ({
    id: String(i),
    icon: "os-" + cmd.icon,
    short: cmd.text.toLowerCase(),
    long: cmd.text,
    primary: cmd.primary,
  }));
  if (touch && cmds.length > 4) items.push({ id: "more", icon: "os-more", short: "more", long: "More" });
  if (!touch) trailing.forEach((cmd, i) => items.push({ id: "t" + i, icon: "os-" + cmd.icon, short: cmd.text.toLowerCase(), long: cmd.text }));
  return `<carlos-command-bar${props({ items })}></carlos-command-bar>`;
};

export const button = (text, { icon: i, primary = false, flat = false, touch = false } = {}) =>
  `<lc-button${primary ? " primary" : ""}${flat ? " flat" : ""}${touch ? ' size="lg"' : ""}${i ? ` icon="os-${i}"` : ""}>${text ?? ""}</lc-button>`;

export const field = ({ icon: i = "search", text = "", value = "", touch = false, trailing = "", extra = "" } = {}) => {
  const size = touch ? ' size="lg"' : "";
  if (i === "search") {
    const search = `<lc-search${size}${text ? ` placeholder="${escape(text)}"` : ""}${value ? ` query="${escape(value)}"` : ""}></lc-search>`;
    return `<span class="fieldadd" ${extra}>${search}${trailing ? `<span class="fieldtrail">${trailing}</span>` : ""}</span>`;
  }
  const leading = i ? `<span class="${i === "lock" ? "lock" : ""}">${icon(i, touch ? 18 : 15)}</span>` : "";
  const input = `<lc-input${size}${text ? ` placeholder="${escape(text)}"` : ""}${value ? ` value="${escape(value)}"` : ""}></lc-input>`;
  return `<span class="fieldadd" ${extra}>${leading}${input}${trailing ? `<span class="fieldtrail">${trailing}</span>` : ""}</span>`;
};

export const toggle = (on) => `<lc-switch${on ? " checked" : ""}></lc-switch>`;
export const slider = (pct, i) => `<span class="slider">${i ? icon(i, 18) : ""}<lc-slider value="${pct}"></lc-slider></span>`;
export const progress = (pct) => `<div class="progress"><i style="width:${pct}%"></i></div>`;

/**
 * A row: `rich` on touch, the shell's `lc-list-row`; `detail` with a pointer (columns from `cols`,
 * a CSS grid template, and `cells`) keeps the board's own markup, which has no tag.
 */
export const listRow = ({ kind, thumb, name, sub, cells = [], sel = false, rich = false }) => {
  const [c, i] = kinds[kind] ?? kinds.text;
  if (rich) {
    const lead = thumb
      ? `<span slot="leading" class="thumb" style="background-image:url(${thumb})"></span>`
      : `<span slot="leading" class="kind" style="background:${color(c)}">${icon(i, 22)}</span>`;
    return `<lc-list-row class="rich" static label="${escape(name)}"${sub ? ` hint="${escape(sub)}"` : ""}${sel ? " selected" : ""}>${lead}</lc-list-row>`;
  }
  const mark = thumb ? `<span class="thumb" style="width:22px;height:22px;background-image:url(${thumb})"></span>` : `<span class="kind" style="background:${color(c)}">${icon(i, 14)}</span>`;
  return `<div class="lrow detail${sel ? " sel" : ""}"><span class="name">${mark}<span class="clip">${name}</span></span>${cells.map((x) => `<span class="m clip">${x}</span>`).join("")}</div>`;
};

export const listHead = (cells) => `<div class="lhead">${cells.map((c) => `<span>${c}</span>`).join("")}</div>`;

const minimize = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 12h14"/></svg>`;
const maximize = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="5" y="5" width="14" height="14"/></svg>`;
const restore = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="7" y="4" width="13" height="13"/><path d="M4 8v12h12"/></svg>`;
export const captionButtons = (max = false) => `<div class="caption-btns"><span>${minimize}</span><span>${max ? restore : maximize}</span><span>${icon("x", 15)}</span></div>`;

/** A window: `box` [x, y, w, h], as the shell's `carlos-window`. `titlebar` replaces the frame's
 * own bar with the given markup (the browser's tabs), as the shell does. */
export const window = ({ app, title, box, body, max = false, blur = false, titlebar }) => {
  const [x, y, w, h] = box;
  const content = `<div style="display:flex;flex-direction:column;min-height:0;flex:1">${titlebar ?? ""}${body}</div>`;
  return `<carlos-window${props({ app: record(app), title: title ?? apps[app]?.name ?? "" })}${titlebar ? " data-custom-titlebar" : ""}${max ? " maximized" : ""}${blur ? "" : " focused"} style="--layout-titlebar:var(--titlebar);left:${x}px;top:${y}px;width:${w}px;height:${h}px">${content}</carlos-window>`;
};

/** The taskbar: `running` and `on` name apps; `startOn` lights the Start button; `filter` is the
 * search field's text. */
export const taskbar = ({ pinned = ["browser", "files", "music", "settings"], running = [], on = "", startOn = false, filter = "", blocked = 12, date = "21/11/2026", time = "14:32" } = {}) => {
  const slots = pinned.map((app) => ({
    id: app,
    name: apps[app].name,
    app: record(app),
    open: running.includes(app),
    active: app === on,
    builtin: true,
  }));
  return `<carlos-taskbar${props({ slots })}${startOn ? " startOn" : ""}${filter ? ` filter="${escape(filter)}"` : ""} blocked="${blocked}" time="${time}" date="${date}"></carlos-taskbar>`;
};

// The phone's status bar as the shell draws it: the time, the mobile signal (bars and the network
// type; none without a modem), Wi-Fi, the moon for Do not disturb, the battery's percentage and gauge.
export const statusBar = ({ time = "14:32", style = "", signal = 3, tech = "4G", wifi = true, dnd = false, battery = 82 } = {}) =>
  `<div class="status" style="${style}"><carlos-status-bar time="${time}"${dnd ? " quiet" : ""}${wifi ? " wifi" : ""}${props({ signal: signal === null ? null : { bars: signal, tech, data: true }, battery: { level: battery, charging: false, low: false } })}></carlos-status-bar></div>`;
// The phone's bar: Back on the left (held, the switcher), the mustache in the middle (Start; tapped
// twice, the switcher), Search on the right. With the keyboard up, Back closes it.
export const navbar = ({ keyboard = false } = {}) =>
  `<nav class="navbar" aria-label="Navigation"><carlos-nav-bar${keyboard ? " keyboard" : ""}></carlos-nav-bar></nav>`;

export const notification = ({ kind = "steel", i = "bell", title, sub, extra = "" }) => {
  const app = { id: i, name: title, color: color(kind), icon: { name: i } };
  return `<carlos-notice variant="item"${props({ app })} appId="${escape(i)}" title="${escape(title)}" text="${escape(sub ?? "")}" ${extra}></carlos-notice>`;
};

export const quickToggle = ({ i, text, on = false }) =>
  `<carlos-quick-toggle icon="os-${i}" label="${escape(text)}"${on ? " on" : ""}></carlos-quick-toggle>`;

// The pieces with no tag: a pointer list's detail row and header, the progress bar, and the skins
// the phone's bars need when a board has no shell around them (the shell dresses them with
// html[data-size="compact"], which a design canvas is not).
export const rowsCss = `
.rows { display: flex; flex-direction: column; }
.tiles { display: grid; grid-auto-flow: dense; gap: var(--tile-gap); }
/* A wide tile's mark sits centred in the tile's left square, whose side is the tile's height. */
carlos-tile.wide [part~=carlos-tile-glyph] { aspect-ratio: 1; }
/* A board's commands keep their label on one line, as the shell's bar does. */
carlos-command-bar [part~=carlos-command-bar-item] { flex: none; white-space: nowrap; }
.lrow { position: relative; display: flex; align-items: center; gap: 14px; padding: 0 var(--margin); }
.lrow.detail { height: 36px; display: grid; grid-template-columns: var(--cols); gap: 0; padding: 0 22px; }
.lrow .kind { display: grid; place-items: center; flex: none; color: #fff; }
.lrow.rich .kind { width: 48px; height: 48px; }
.lrow.detail .kind { width: 22px; height: 22px; }
.lrow .thumb { flex: none; width: 48px; height: 48px; background-size: cover; background-position: center; }
/* A rich list row is Files' row on a phone: 64 px tall, a 48 px kind square beside the words. */
lc-list-row.rich { --lc-list-row-gap: 14px; --lc-list-row-padding: 0 16px; }
lc-list-row.rich [part~=lc-list-row-row] { height: 64px; }
lc-list-row.rich .kind, lc-list-row.rich .thumb { flex: none; width: 48px; height: 48px; }
lc-list-row.rich .kind { display: grid; place-items: center; color: #fff; }
lc-list-row.rich .thumb { background-size: cover; background-position: center; }
lc-list-row.rich .kind svg { width: 22px; height: 22px; }
.lrow .name { display: flex; align-items: center; gap: 12px; min-width: 0; }
.lrow .m { color: var(--text2); }
.lrow.sel { background: var(--accent-soft); }
.lrow.sel::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--accent); }
.lhead { display: grid; grid-template-columns: var(--cols); height: 34px; align-items: center; padding: 0 22px; color: var(--text2); font: var(--type-caption); }
.caption-btns { display: flex; height: 100%; margin-left: auto; }
.caption-btns span { display: grid; place-items: center; width: 46px; color: var(--text2); }
.progress { flex: 1; height: 4px; background: var(--hover); }
.progress i { display: block; height: 100%; background: var(--accent); }
.dim { opacity: 0.75; }
.fieldadd { display: inline-flex; align-items: center; gap: 8px; }
.fieldadd > :is(lc-input, lc-search) { flex: 1; min-width: 0; }
.fieldadd .lock { color: var(--secure); }
.fieldtrail { margin-left: auto; display: flex; align-items: center; gap: 8px; }
.slider { display: flex; align-items: center; gap: 12px; }
.slider lc-slider { flex: 1; }

/* The phone's status bar: the tag is display:contents, so the wrapper lays its readings out. */
.status { display: flex; align-items: center; height: var(--statusbar); padding: 0 var(--margin); font: 600 14px/1 var(--font); flex: none; }
.status .statusbar-state { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.status .signal { display: flex; align-items: center; gap: 4px; }
.status .bars { display: flex; align-items: flex-end; gap: 2px; height: 10px; }
.status .bars i { width: 3px; background: currentColor; opacity: 0.35; }
.status .bars i:nth-child(1) { height: 3px; } .status .bars i:nth-child(2) { height: 5px; } .status .bars i:nth-child(3) { height: 7px; } .status .bars i:nth-child(4) { height: 9px; }
.status .bars i.on { opacity: 1; }
.status .tech { font-size: 10px; letter-spacing: 0.02em; }
.status .battery { display: flex; align-items: center; gap: 5px; }
.status .gauge { position: relative; width: 20px; height: 10px; box-shadow: inset 0 0 0 1.5px currentColor; }
.status .gauge i { position: absolute; left: 3px; top: 3px; bottom: 3px; background: currentColor; }
.status .wifi lc-icon { display: block; width: 16px; height: 16px; }
.status .quiet lc-icon { display: block; width: 15px; height: 15px; }

/* The phone's navigation bar: the tag is display:contents, so these are its buttons. */
.navbar { position: absolute; left: 0; right: 0; bottom: var(--navbar-inset); height: var(--navbar); display: flex; padding: 0 var(--navbar-side); background: transparent; z-index: 30; }
.navbar carlos-nav-bar { display: contents; }
.navbar carlos-nav-bar button { flex: 1; display: grid; place-items: center; min-height: 44px; padding: 0; border: 0; background: transparent; color: var(--text); font: inherit; cursor: pointer; }
.navbar carlos-nav-bar button:active { transform: scale(var(--motion-press)); }
.navbar carlos-nav-bar button lc-icon, .navbar carlos-nav-bar button svg { width: 22px; height: 22px; }
.navbar carlos-nav-bar button.nav-home lc-icon, .navbar carlos-nav-bar button.nav-home svg { width: 30px; height: 30px; }
`;
