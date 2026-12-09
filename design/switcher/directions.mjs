// The switcher canvas: the open apps on a phone (Compact). The list, every open app as its window in
// a row and again as a row with what it does and costs, and the shelf, the quick way in from the bar.
// Each preview is the phone canvas's own board of that app, shrunk, as the switcher shrinks the window.
import { icon, glyph, board as systemBoard } from "../system/board.mjs";
import { kitCss } from "../system/kit.mjs";
import { statusBar, navbar, button, toggle } from "../system/tags.mjs";

const W = 390;
const H = 844;
// An app's content in its window: the phone's screen under the status bar and above the bar's room.
const TOP = 44;
const CONTENT = 738;

// The open apps, the one last in front first. `live` is what the app is doing, as the shell can tell
// it (a song, a copy, a call); `mem` the summed memory of its renderer, which the backend can read
// since every app is a frame of its own; `asleep` an app the shell put to sleep when memory ran short.
const open = [
  { id: "messages", name: "Messages", color: "#00aba9", g: "message", file: "Messages", live: "Ana · 2 new", mem: 190 },
  { id: "browser", name: "Browser", color: "#0050ef", g: "globe", file: "Browser", live: "en.wikipedia.org · 4 tabs", mem: 410 },
  { id: "music", name: "Music", color: "#d80073", g: "music", file: "Music", live: "Playing · Águas de Março", mem: 150, audio: true },
  { id: "tasks", name: "Tasks", color: "#a20025", g: "tasks", file: "TasksToday", live: "3 of 7 done today", mem: 120 },
  { id: "files", name: "Files", color: "#f0a30a", g: "folder", file: "Files", live: "Copying 3 files · 40 %", mem: 95 },
  { id: "photos", name: "Photos", color: "#008a00", g: "image", file: "Photos", live: "Pictures · 2 new", mem: 230 },
  { id: "phone", name: "Phone", color: "#60a917", g: "phone", file: "Phone", live: "1 missed call", mem: 0, asleep: true },
  { id: "settings", name: "Settings", color: "#4d5b70", g: "settings", file: "Settings", live: "Wi-Fi", mem: 0, asleep: true },
];
const app = (id) => open.find((a) => a.id === id);
const awake = open.filter((a) => !a.asleep);
const totalMem = awake.reduce((n, a) => n + a.mem, 0);
const gb = (mb) => (mb / 1000).toFixed(1).replace(/\.0$/, "") + " GB";

const css = `
.screen { position: absolute; inset: 0; display: flex; flex-direction: column; color: var(--text); padding-bottom: var(--navbar-clear); }
.mk { display: grid; place-items: center; flex: none; color: #fff; }
/* A shrunk window: the app's board in a frame, cut to its content. */
.shot { position: relative; overflow: hidden; flex: none; background: var(--ground); }
.shot iframe { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; border: 0; transform-origin: 0 0; pointer-events: none; }
.shot.sel::after { content: ""; position: absolute; inset: 0; z-index: 3; box-shadow: inset 0 0 0 3px var(--accent); }
.shot.zz iframe { opacity: 0.35; }
.zzlabel { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; align-items: center; gap: 6px; color: var(--text); font: var(--type-caption); }
.bar { display: flex; align-items: center; justify-content: space-between; height: 40px; padding: 0 16px; flex: none; }
.bar .eyebrow b { color: var(--text); font-weight: 600; }
.bar .act { display: flex; align-items: center; gap: 6px; font: var(--type-label); color: var(--text); }
.x { display: grid; place-items: center; width: 32px; height: 32px; color: var(--text2); flex: none; }
.moon { color: var(--text2); }
/* The list: every app as its window in a row, then as a row with what it does and costs. */
.strip { display: flex; gap: 8px; padding: 2px 16px 0; overflow: hidden; flex: none; }
.strip .sc { flex: none; }
.strip .lbl { display: flex; align-items: center; gap: 6px; height: 26px; font: var(--type-caption); color: var(--text); white-space: nowrap; }
.arow.sel::before { content: ""; position: absolute; left: 0; top: 8px; bottom: 8px; width: 4px; background: var(--accent); }
.arow { position: relative; display: flex; align-items: center; gap: 12px; height: 50px; padding: 0 8px 0 16px; background: var(--ground); }
.arow .t { flex: 1; min-width: 0; }
.arow .t .caption { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 5px; }
.arow .m { font: var(--type-caption); color: var(--text2); text-align: right; min-width: 52px; }
.arow.swiped { transform: translateX(-104px); box-shadow: var(--shadow-1); }
.closing { position: absolute; right: 0; display: grid; place-items: center; width: 104px; height: 50px; background: #a20025; color: #fff; font: var(--type-label); }
.foot { display: flex; align-items: center; gap: 12px; padding: 10px 16px 12px; background: var(--bar); flex: none; }
.foot .grow .meter { height: 4px; margin-top: 7px; background: var(--raised); display: flex; }
.foot .grow .meter i { display: block; height: 100%; }
.live-dot { width: 7px; height: 7px; background: #3ddc84; flex: none; }
/* The list's sheet: one app, what it is doing and what it costs. */
.scrim { position: absolute; inset: 0; background: var(--scrim); z-index: 21; }
.sheet { position: absolute; left: 0; right: 0; bottom: 0; z-index: 22; padding: 0 20px var(--navbar-clear); background: var(--chrome); box-shadow: var(--shadow-4); }
.sheet .grip { width: 36px; height: 4px; margin: 10px auto 14px; background: var(--text3); }
.stat { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 14px 0 6px; }
.stat div { padding: 10px 12px; background: var(--raised); }
.stat b { display: block; font: 300 24px/1.1 var(--font); }
.use { display: flex; align-items: center; gap: 12px; min-height: 52px; }
.use .t { flex: 1; }
/* The shelf. The app in front steps back, the last ones wait under it. */
.shelf-app { position: absolute; left: 50%; top: 64px; transform: translateX(-50%); box-shadow: var(--shadow-3); }
.shelf { position: absolute; left: 0; right: 0; bottom: var(--navbar-clear); padding: 12px 0 14px; background: var(--bar); box-shadow: var(--shadow-1); }
.shelf .row { display: flex; gap: 8px; padding: 0 16px; overflow: hidden; }
.shelf .sc .lbl { display: flex; align-items: center; gap: 5px; margin-top: 6px; font: var(--type-caption); white-space: nowrap; }
.all { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; width: 70px; flex: none; background: var(--raised); font: var(--type-caption); color: var(--text); text-align: center; }
`;

const board = (title, tokensCss, body) => systemBoard({ title, tokensCss, body, css: `${kitCss}\n${css}` }).replace('<html lang="en">', '<html lang="en" data-size="compact">');

/** An app's window, shrunk to `w`, cut to `h` from its top (its whole content when left out). */
const shot = (a, w, { h = null, sel = false, label = true } = {}) => {
  const s = w / W;
  const full = Math.round(CONTENT * s);
  return `<div class="shot${sel ? " sel" : ""}${a.asleep ? " zz" : ""}" style="width:${w}px;height:${h ?? full}px"><iframe src="../mobile/${a.file}.dc.html" scrolling="no" tabindex="-1" style="transform:translateY(${-TOP * s}px) scale(${s})"></iframe>${a.asleep && label ? `<div class="zzlabel">${icon("moon", 18)}Asleep</div>` : ""}</div>`;
};
const mark = (a, px = 24, g = Math.round(px * 0.55)) => `<span class="mk" style="width:${px}px;height:${px}px;background:${a.color}">${glyph(a.g, g)}</span>`;
const closeX = (px = 18) => `<span class="x">${icon("x", px)}</span>`;
const liveLine = (a) => a.asleep ? `${icon("moon", 12)}Asleep · opens again in a moment` : `${a.audio ? '<span class="live-dot"></span>' : ""}${a.live}`;

// The list.
const rowOf = (a, { swiped = false, sel = false } = {}) => `<div style="position:relative">${swiped ? '<div class="closing">Close</div>' : ""}<div class="arow${swiped ? " swiped" : ""}${sel ? " sel" : ""}">${mark(a, 40, 22)}<div class="t"><div>${a.name}</div><div class="caption">${liveLine(a)}</div></div><span class="m">${a.asleep ? "" : a.mem + " MB"}</span>${closeX()}</div></div>`;
const meter = () => `<div class="meter">${awake.map((a) => `<i style="width:${(a.mem / 5600) * 100}%;background:${a.color}"></i>`).join("")}</div>`;
// Every open app twice: as its window in a row that scrolls sideways, and as a row in the list.
const listScreen = ({ swiped = null, sheet = "" } = {}) => `<div class="screen">${statusBar()}<div class="bar"><span class="eyebrow"><b>${open.length}</b> open · ${awake.length} awake</span><span class="act">${icon("trash", 16)}Close all</span></div>
<div class="strip">${open.map((a, i) => `<div class="sc">${shot(a, 124, { h: 176, sel: i === 0 })}<div class="lbl">${mark(a, 16, 10)}<span>${a.name}</span></div></div>`).join("")}</div>
<div style="flex:1;overflow:hidden;margin-top:8px">${open.map((a, i) => rowOf(a, { swiped: a.id === swiped, sel: i === 0 })).join("")}</div>
<div class="foot"><div class="grow"><div class="caption" style="color:var(--text)">${gb(totalMem)} of 5.6 GB in use by apps</div>${meter()}</div></div>${sheet}${navbar()}</div>`;
const m = app("music");
const musicSheet = `<div class="scrim"></div><div class="sheet"><div class="grip"></div><div class="row" style="gap:14px">${mark(m, 52, 28)}<div><div class="title">Music</div><div class="caption"><span style="display:inline-flex;align-items:center;gap:6px"><span class="live-dot"></span>Playing · Águas de Março</span></div></div></div>
<div class="stat"><div><b>150 MB</b><span class="caption">memory now</span></div><div><b>2 min</b><span class="caption">of the processor, last hour</span></div></div>
<div class="use">${icon("volume", 20)}<div class="t"><div>Playing sound</div><div class="caption">Kept awake while it plays</div></div></div>
<div class="use">${icon("moon", 20)}<div class="t"><div>Never put to sleep</div><div class="caption">When memory runs short, other apps sleep first</div></div>${toggle(false)}</div>
<div class="row" style="gap:8px;margin:12px 0 18px">${button("App info", { touch: true }).replace("<lc-button", '<lc-button style="flex:1"')}${button("Close", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="flex:1"')}</div></div>`;

// The shelf, over the app in front.
const shelf = () => {
  const front = app("messages");
  const rest = open.slice(1, 5);
  return `<div class="screen" style="background:#05060a">${statusBar({ style: "background:transparent" })}<div class="shelf-app">${shot(front, 300)}</div>
<div class="shelf"><div class="row">${rest.map((a) => `<div class="sc">${shot(a, 70, { h: 132 })}<div class="lbl">${mark(a, 14, 9)}${a.name}</div></div>`).join("")}<div class="all" style="height:132px">${icon("gridview", 22)}All ${open.length}</div></div></div>${navbar()}</div>`;
};

export default (tokensCss) => {
  const B = (file, title, body, note) => ({ file, title, w: W, h: H, note, html: board(title, tokensCss, body) });
  return {
    title: "carlOS · the switcher",
    bands: [
      { title: "The list", date: "Dec 9", note: "A switcher that is also a task manager, with every open app shown twice. Across the top, the windows in a row that scrolls sideways, newest first: for the app you recognise by its picture. Under it, the same apps in the same order as rows: each one's mark, name, what it is doing now (playing, copying, two new), what it holds in memory, and close: for the app you recognise by its name, and for what the phone is doing. Asleep apps say so and cost nothing. The foot is the memory in use, coloured by app. A tap on a window or a row opens the app; the app you came from is marked in both.", boards: [
        B("List.dc.html", "The list: every app as a window, then as a row", listScreen(), "Eight windows run across the top, almost three in sight; the list under them holds all eight with no scrolling. The two move together: scrolling the row brings the matching rows into view when there are more apps than fit. Memory is each app's own renderer, which the backend reads; the shell already puts the least recently used app to sleep when memory runs short, and the list is where that becomes visible. A long press on either opens the app's sheet."),
        B("ListSwipe.dc.html", "A row swiped away", listScreen({ swiped: "files" }), "A swipe to the left uncovers Close, in crimson; let go past it and the app is gone from the row and the list at once. A window swiped up does the same. Files is copying, so closing it asks first (not drawn)."),
        B("ListApp.dc.html", "Long press: what an app does and costs", listScreen({ sheet: musicSheet }), "The sheet says what Music is doing now and what it costs: its memory, its share of the processor in the last hour. What it uses right now (sound; elsewhere the microphone, the camera, the location) is the same indicator the status bar would show. Never put to sleep keeps an app the person relies on awake; App info opens its page in Settings."),
      ] },
      { title: "The shelf", date: "Dec 9", note: "Not a switcher of its own but a way in: a short swipe up from the bar sets the app in front back a step and raises a shelf of the next four apps under it, by the thumb. A tap on one goes there; All 8 opens the list. Most switching is between the last two or three apps, and this does it without leaving the app's context.", boards: [
        B("Shelf.dc.html", "The shelf: the next apps under the one in front", shelf(), "The app in front shrinks to 300 px wide and stays live; the shelf sits on the bar's surface with the next four windows and All 8. Let go on a card to go there; let go on nothing and the app comes back."),
      ] },
    ],
  };
};
