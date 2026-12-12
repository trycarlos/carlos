// The desktop canvas (Expanded, 1920 × 1200): the shell and its apps, composed only from the
// design system's board and the shell's own tags, in bands with the decisions as notes.
import { icon, glyph, board } from "../system/board.mjs";
import { apps, palette } from "../system/tokens.mjs";
import { appIcon, tile, navPane, commandBar, button, field, toggle, slider, progress, listRow, listHead, window, taskbar, notification, quickToggle, captionButtons } from "../system/tags.mjs";
import { downloads, places, tabs, albums, notifications, everyday, pinned, store, shelves, storeKinds, projects, today } from "../system/data.mjs";

const esc = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// A mark with no AppRecord: a site's colour and an icon's name, drawn by the shell's app-mark.
const appGlyph = { mail: "message", messages: "app-messages", store: "app-store", tasks: "app-tasks" };
const appMark = (id, px) => { const a = apps[id]; return mark(palette[a.color] ?? a.color, appGlyph[a.glyph] ?? a.glyph, px); };

const mark = (color, g, px) => `<carlos-app-mark data-props='${esc(JSON.stringify({ app: { id: g, name: "", color, icon: { name: g } } }))}' style="--carlos-app-mark-size:${px}px"></carlos-app-mark>`;

const W = 1920;
const H = 1200;
const css = `
.desk { position: absolute; inset: 0; }
.desk-icons { position: absolute; left: 18px; top: 18px; display: grid; gap: 14px; }
.desk-icons .ic { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 86px; font: var(--type-caption); color: #fff; text-shadow: 0 1px 4px rgba(0,0,0,.7); }
.start-panel { position: absolute; left: 0; bottom: 52px; width: 1000px; height: 760px; display: grid; grid-template-columns: 56px 290px 1fr; background: var(--chrome); box-shadow: var(--shadow3); z-index: 15; }
.start-panel .rail { display: flex; flex-direction: column; align-items: center; padding: 10px 0; color: var(--text2); }
.start-panel .rail span { display: grid; place-items: center; width: 56px; height: 46px; }
.start-panel .apps { padding: 22px 8px 22px 4px; overflow: hidden; }
.start-panel .apps .letter { margin: 14px 12px 4px; font: 300 15px/1 var(--font); }
.start-panel .apps .a { display: flex; align-items: center; gap: 12px; height: 40px; padding: 0 12px; font: var(--type-label); }
.start-panel .apps .a.hot { background: var(--hover); }
.start-panel .groups { padding: 22px 26px; display: flex; flex-direction: column; gap: 20px; }
.start-panel .groups h2 { margin: 0 0 10px; font: var(--type-label); color: var(--text); }
.start-panel .tiles { grid-template-columns: repeat(6, 92px); grid-auto-rows: 92px; }
.tabs { display: flex; align-items: stretch; height: 42px; background: var(--bar); flex: none; }
.tabs .tab { display: flex; align-items: center; gap: 10px; width: 250px; padding: 0 10px 0 14px; color: var(--text2); font: var(--type-label); }
.tabs .tab.on { background: var(--chrome); color: var(--text); box-shadow: inset 0 3px 0 var(--accent); }
.tabs .tab .clip { flex: 1; }
.fav { display: grid; place-items: center; width: 16px; height: 16px; flex: none; font: 700 10px/1 var(--font); }
.toolbar { display: flex; align-items: center; gap: 2px; height: 48px; padding: 0 8px; background: var(--chrome); flex: none; }
.toolbar .tool { display: grid; place-items: center; width: 38px; height: 38px; color: var(--text2); }
.store-main { padding: 28px 40px; overflow: hidden; }
.store-main .tiles { grid-template-columns: repeat(4, 92px); grid-auto-rows: 92px; }
.dhero { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; height: 250px; padding: 28px 32px; color: #fff; overflow: hidden; }
.dhero .art { position: absolute; right: 60px; top: 50px; opacity: 0.92; }
.shelves { display: grid; grid-template-columns: repeat(2, max-content); gap: 26px 56px; margin-top: 26px; }
.dfact { display: flex; gap: 16px; align-items: flex-start; padding: 12px 0; }
.dfact svg { margin-top: 2px; color: var(--text2); }
.optrow { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 54px; }
.trow { display: flex; align-items: center; gap: 14px; height: 44px; padding: 0 14px; }
.trow:hover { background: var(--hover); }
.trow .tb { display: grid; place-items: center; width: 18px; height: 18px; flex: none; box-shadow: inset 0 0 0 1.5px var(--text2); }
.trow.done .tb { background: var(--crimson); box-shadow: none; color: #fff; }
.trow.done .tt { color: var(--text3); text-decoration: line-through; }
.trow .tt { flex: 1; min-width: 0; }
.trow .tm { display: flex; align-items: center; gap: 6px; font: var(--type-caption); color: var(--text2); }
.pdot { width: 9px; height: 9px; flex: none; }
.proj { position: relative; display: flex; align-items: center; gap: 12px; height: 38px; padding: 0 20px; color: var(--text2); font: var(--type-label); }
.tprog { display: flex; align-items: center; gap: 12px; margin: 10px 0 18px; font: var(--type-caption); color: var(--text2); }
.tprog .bar { width: 320px; height: 4px; background: var(--raised); }
.tprog .bar i { display: block; height: 100%; background: var(--crimson); }
.pcard { display: flex; flex-direction: column; justify-content: flex-end; height: 120px; padding: 14px; color: #fff; }
.pop { position: absolute; background: var(--chrome); box-shadow: var(--shadow3); }
.prompt-anchor::before { content: ""; position: absolute; top: -6px; left: 40px; width: 12px; height: 12px; background: var(--chrome); transform: rotate(45deg); }
.site { position: relative; overflow: hidden; background: #fff; }
.site img { position: absolute; top: -83px; left: 50%; transform: translateX(-50%); height: calc(100% + 119px); }
carlos-window[data-custom-titlebar] { grid-template-rows: 1fr; }
carlos-window[data-custom-titlebar] > .titlebar { display: none; }
/* The window's caption-buttons rule also catches a page's caption; a page's is a line of words. */
carlos-window .win-content .caption:not(.row) { display: block; height: auto; flex: none; }
/* The taskbar's built-in doors keep their app's colour, which the shell's stylesheet supplies. */
carlos-taskbar .app-icon.browser { background: var(--cobalt); }
carlos-taskbar .app-icon.files { background: var(--amber); }
carlos-taskbar .app-icon.music { background: var(--magenta); }
carlos-taskbar .app-icon.settings { background: var(--steel); }
/* People, calls and messages (Dec 12): the same cards, recents and conversations as the phone's,
   laid out as a wide window with its places in a nav pane and the detail beside the list. */
.plist { overflow: hidden; }
.prow { position: relative; display: flex; align-items: center; gap: 12px; height: 52px; padding: 0 18px; }
.prow:hover { background: var(--hover); }
.prow.sel { background: var(--accent-soft); }
.prow.sel::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--accent); }
.avatar { display: grid; place-items: center; width: 40px; height: 40px; flex: none; color: #fff; font: 600 16px/1 var(--font); }
.avatar.lg { width: 120px; height: 120px; font: 200 54px/1 var(--font); }
.pletter { display: grid; place-items: center; width: 28px; height: 28px; margin: 16px 18px 6px; background: var(--violet); color: #fff; font: 300 16px/1 var(--font); }
.pm { display: inline-grid; place-items: center; width: 18px; height: 18px; flex: none; color: #fff; }
.pm.sms { background: var(--teal); } .pm.wa { background: #128c4a; } .pm.tel { background: var(--lime); }
.callrow { display: flex; align-items: center; gap: 12px; height: 60px; padding: 0 20px; }
.callrow:hover { background: var(--hover); }
.callrow .who { font: 300 20px/1.2 var(--font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.callrow .who.missed { color: var(--crimson); }
.callrow .how { display: flex; align-items: center; gap: 6px; color: var(--text2); font: var(--type-caption); }
.callrow .how svg { width: 14px; height: 14px; }
.callrow .time { font: var(--type-caption); color: var(--text3); flex: none; }
.callrow .dial { display: grid; place-items: center; width: 36px; height: 36px; color: var(--lime); flex: none; }
.histrow { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 0 20px; }
.histrow .ic { display: grid; place-items: center; width: 32px; height: 32px; flex: none; }
.histrow .when { flex: none; font: var(--type-caption); color: var(--text3); }
.linked { display: flex; align-items: center; gap: 14px; min-height: 60px; padding: 0 20px; }
.linked .kind { display: grid; place-items: center; width: 40px; height: 40px; flex: none; color: #fff; }
.linked .act { flex: none; font: var(--type-label); color: var(--accent); }
.form { padding: 0; }
.form .fl { margin: 14px 0 6px; font: var(--type-caption); color: var(--text2); }
.form .fr { display: flex; align-items: center; gap: 12px; min-height: 46px; padding: 0 12px; background: var(--raised); margin-bottom: 4px; }
.form .two { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.form .add { margin-left: auto; font: var(--type-label); color: var(--accent); }
.note2 { margin: 16px 20px 0; padding: 12px 14px; background: var(--raised); color: var(--text2); font: var(--type-caption); }
.thread { display: flex; align-items: center; gap: 12px; height: 64px; padding: 0 18px; }
.thread:hover { background: var(--hover); }
.thread.sel { background: var(--accent-soft); }
.thread .msgline { color: var(--text2); font: var(--type-caption); }
.thread .meta { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; flex: none; }
.thread .time { font: var(--type-caption); color: var(--text3); }
.unread { display: grid; place-items: center; min-width: 20px; height: 20px; padding: 0 5px; background: var(--teal); color: #fff; font: 600 11px/1 var(--font); }
.msgs { display: flex; flex-direction: column; gap: 4px; padding: 20px 28px; overflow: hidden; }
.msg { max-width: 70%; padding: 10px 14px; font: var(--type-body); }
.msg.them { align-self: flex-start; background: var(--raised); }
.msg.me { align-self: flex-end; background: var(--teal); color: #04211f; }
.msgtime { align-self: flex-start; margin: 2px 0 10px; font: var(--type-caption); color: var(--text3); }
.msgtime.me { align-self: flex-end; }
.composer { display: flex; align-items: center; gap: 10px; padding: 12px 20px; background: var(--chrome); flex: none; }
.composer .send { display: grid; place-items: center; width: 40px; height: 40px; background: var(--teal); color: #04211f; flex: none; }
.dialnum { padding: 8px 0 4px; font: 200 36px/1.1 var(--font); letter-spacing: 1px; text-align: center; min-height: 54px; }
.dialmatch { text-align: center; color: var(--text2); font: var(--type-body); min-height: 24px; }
.dialpad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 10px 0 0; }
.dialpad span { display: grid; place-items: center; align-content: center; height: 54px; background: var(--raised); font: 300 26px/1 var(--font); }
.dialpad small { display: block; margin-top: 2px; color: var(--text3); font: 600 10px/1 var(--font); letter-spacing: 1.5px; }
.dialgo { display: flex; gap: 4px; margin-top: 6px; }
.dialgo .call { flex: 1; display: grid; place-items: center; height: 54px; background: var(--lime); color: #fff; }
.dialgo .back { display: grid; place-items: center; width: 33%; height: 54px; background: var(--surface); color: var(--text2); }
.pickrow { display: flex; align-items: center; gap: 14px; height: 56px; padding: 0 4px; }
.pickrow:hover { background: var(--hover); }
.scrim { position: absolute; inset: 0; background: rgba(6, 8, 18, 0.55); z-index: 40; }
.dialog { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 480px; background: var(--chrome); box-shadow: var(--shadow3); z-index: 41; }
.dialog .dhead { padding: 20px 22px 8px; }
.dialog .dbody { padding: 0 22px; }
.dialog .dfoot { padding: 16px 22px 20px; }
.setrow { display: flex; align-items: center; gap: 14px; height: 60px; padding: 0 20px; }
.setrow .k2 { display: grid; place-items: center; width: 38px; height: 38px; flex: none; color: #fff; }
`;

const boardFor = (file, title, body, note, extra = {}) => ({ file, title, w: extra.w ?? W, h: extra.h ?? H, note, html: board({ title, tokensCss: extra.tokensCss, body, css, bodyClass: "wall" }) });

const favicon = (t) => `<span class="fav" style="background:${t.fav[0]};color:${t.fav[2]};${t.fav[3] ?? ""}">${t.fav[1] || icon("github", 11)}</span>`;
const deskIcons = `<div class="desk-icons"><div class="ic">${appIcon("files", 48)}Home</div><div class="ic">${mark("#3d8bf2", "download", 48)}Downloads</div></div>`;

const startPanel = ({ search = "" } = {}) => {
  const list = search
    ? `<div class="apps" style="grid-column:2/4;padding:22px 32px"><div class="eyebrow">Go to</div>${[["#5277c3", "globe", "nixos.org", "Visited 3 days ago"], ["#24292f", "github", "github.com/NixOS/nixpkgs", "Open in a tab"]].map(([c, i, t, s], n) => `<div class="a${n === 0 ? " hot" : ""}" style="height:56px">${mark(c, i, 34)}<div><div>${t}</div><div class="caption">${s}</div></div></div>`).join("")}<div class="eyebrow" style="margin-top:22px">Search the web</div><div class="a" style="height:56px">${mark("var(--raised)", "search", 34)}<div><div>nix</div><div class="caption">Search the web</div></div></div><div class="eyebrow" style="margin-top:22px">Files</div><div class="a" style="height:56px">${mark("var(--violet)", "archive", 34)}<div><div>nixpkgs-master.zip</div><div class="caption">Home › Downloads</div></div></div></div>`
    : `<div class="apps"><div class="eyebrow" style="margin:6px 12px 8px">All apps</div>${Object.entries(apps).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([id, a], n, all) => `${n === 0 || all[n - 1][1].name[0] !== a.name[0] ? `<div class="letter">${a.name[0]}</div>` : ""}<div class="a${id === "browser" ? " hot" : ""}">${appMark(id, 30)}${a.name}</div>`).join("")}</div><div class="groups"><div><h2>Everyday</h2><div class="tiles">${everyday().join("")}</div></div><div><h2>Pinned sites</h2><div class="tiles">${pinned().join("")}</div></div></div>`;
  return `<section class="start-panel"><div class="rail">${search ? "" : `<span>${icon("list", 19)}</span><div style="flex:1"></div><span>${icon("user", 19)}</span><span>${icon("doc", 19)}</span><span>${icon("settings", 19)}</span><span>${icon("power", 19)}</span>`}</div>${list}</section>`;
};

const browserWindow = ({ active = 1, box = [0, 0, W, H - 52], max = true, flyout = "" } = {}) => window({
  app: "browser", box, max,
  titlebar: `<div class="tabs">${tabs.map((t, i) => `<span class="tab${i === active ? " on" : ""}">${favicon(t)}<span class="clip">${t.title}</span>${icon("x", 13)}</span>`).join("")}<span class="tab" style="width:44px;justify-content:center;padding:0">${icon("plus", 16)}</span>${captionButtons(max)}</div>`,
  body: `<div class="toolbar"><span class="tool">${icon("left", 18)}</span><span class="tool" style="opacity:.4">${icon("right", 18)}</span><span class="tool">${icon("reload", 18)}</span>${field({ icon: "lock", value: `${tabs[active].host}${tabs[active].path}`, extra: 'style="flex:1;margin:0 8px;height:34px"', trailing: icon("star", 15) })}<lc-badge soft primary>${icon("shield", 13)}12 blocked</lc-badge><span class="tool">${icon("download", 18)}</span><span class="tool">${icon("more", 18)}</span></div><div class="site grow"><img src="${tabs[active].shot}" alt=""></div>${flyout}`,
});

const filesWindow = ({ box = [110, 60, 1500, 900], place = 1, sel = 2, overlay = "", status = "" } = {}) => window({
  app: "files", title: places[place].text, box,
  body: `${commandBar([{ icon: "plus", text: "New folder", primary: true }, { icon: "notes", text: "Rename" }, { icon: "folder", text: "Move to" }, { icon: "x", text: "Delete" }], { trailing: [{ icon: "list", text: "Sort" }, { icon: "gridview", text: "View" }] })}
  <div class="row" style="gap:6px;padding:8px 10px">${icon("left", 17)}${icon("right", 17, 'style="opacity:.4"')}${icon("reload", 17)}${field({ icon: "", value: `Home › ${places[place].text}`, extra: 'style="flex:1;margin-left:6px"' })}${field({ text: `Search ${places[place].text}`, extra: 'style="width:300px"' })}</div>
  <div class="grow" style="display:grid;grid-template-columns:250px 1fr;min-height:0">${navPane([{ label: "Places", items: places.map((p, i) => ({ ...p, on: i === place })) }, { label: "Development", items: [{ icon: "terminal", text: "light (VM)" }, { icon: "terminal", text: "os (VM)" }] }])}
  <div style="--cols:1fr 200px 170px 110px;position:relative">${listHead(["Name", "Date modified", "Type", "Size"])}<div class="rows">${downloads.map((r, i) => listRow({ ...r, sel: i === sel })).join("")}</div>${overlay}</div></div>
  <div class="row caption" style="gap:20px;height:30px;padding:0 16px;background:var(--chrome);flex:none">${status || `<span>${downloads.length} items</span><span>1 item selected, 604 MB</span><span style="margin-left:auto">22.6 GB free on Data</span>`}</div>`,
});

const musicWindow = () => window({
  app: "music", box: [70, 40, 1780, 1056],
  body: `<div class="grow" style="display:grid;grid-template-columns:240px 1fr;min-height:0">${navPane([{ items: [{ icon: "home", text: "Home", on: true }, { icon: "disc", text: "Albums" }, { icon: "user", text: "Artists" }, { icon: "music", text: "Songs" }] }, { label: "Playlists", items: [{ icon: "list", text: "Focus" }, { icon: "list", text: "Late night" }, { icon: "list", text: "Running" }] }])}
  <main style="overflow:hidden"><div class="row" style="gap:32px;align-items:flex-end;height:330px;padding:0 40px 34px;background:var(--raised)"><div class="cover c11" style="width:230px;height:230px;flex:none;box-shadow:var(--shadow3)"></div><div><div class="eyebrow">Now playing · album</div><div style="font:200 58px/1.05 var(--font);letter-spacing:-0.02em;margin:6px 0 4px">Night Lines</div><div class="t2">The Static Field · 2021 · 3 songs</div><div class="row" style="gap:10px;margin-top:20px">${button("Pause", { icon: "pause", primary: true })}${button("Shuffle", { icon: "shuffle" })}${button("Add to playlist", { icon: "plus" })}</div></div></div>
  <div style="padding:26px 40px 0"><div class="title" style="margin-bottom:14px">recently added</div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:18px">${albums.slice(0, 7).map(([c, t, a]) => `<div><div class="cover ${c}" style="aspect-ratio:1"></div><div class="label clip" style="margin-top:8px">${t}</div><div class="caption">${a}</div></div>`).join("")}</div></div></main></div>
  <footer style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;height:86px;padding:0 20px;background:var(--bar);flex:none"><div class="row" style="gap:12px"><div class="cover c11" style="width:56px;height:56px"></div><div><div class="label">Night Lines</div><div class="caption">The Static Field</div></div></div><div class="col" style="align-items:center;gap:8px"><div class="row" style="gap:24px">${icon("shuffle", 18, 'style="color:var(--text3)"')}${icon("prev", 19)}<span style="display:grid;place-items:center;width:40px;height:40px;background:var(--magenta)">${icon("pause", 18)}</span>${icon("next", 19)}${icon("repeat", 18, 'style="color:var(--text3)"')}</div><div class="row caption" style="gap:10px;width:560px">2:14<div class="grow">${progress(27).replace("var(--accent)", "var(--magenta)")}</div>8:08</div></div><div class="row" style="justify-content:flex-end;gap:12px;color:var(--text2)"><div style="width:140px">${slider(64, "volume")}</div>${icon("list", 18)}</div></footer>`,
});

const settingsWindow = (page) => {
  const pagesNav = [{ icon: "wifi", text: "Network" }, { icon: "sun", text: "Display" }, { icon: "volume", text: "Sound" }, { icon: "shield", text: "Privacy" }, { icon: "download", text: "Updates" }, { icon: "notes", text: "Fonts and languages" }, { icon: "terminal", text: "Development" }, { icon: "settings", text: "About" }];
  const row = (title, sub, end) => `<div class="row" style="gap:16px;padding:16px 20px;background:var(--raised)"><div class="grow"><div>${title}</div>${sub ? `<div class="caption">${sub}</div>` : ""}</div>${end}</div>`;
  const content = page === "privacy"
    ? `<div class="headline">privacy</div><div class="caption" style="margin:6px 0 24px">What sites may ask for, and what the system blocks before they load.</div><div class="col" style="gap:4px">${row("Block ads and trackers", "StevenBlack's list, 80,412 hosts, updated with the system", toggle(true))}${row("Blocked today", "Across every tab", '<span class="t2">1,284 requests</span>')}</div><div class="eyebrow" style="margin:28px 0 10px">What sites may ask for</div><div class="col" style="gap:4px">${row("Location", "Asks each time", '<span class="t2">Ask</span>')}${row("Camera and microphone", "Asks each time", '<span class="t2">Ask</span>')}${row("Notifications", "Never asked: sites are refused", '<span class="t2">Block</span>')}${row("Pop-ups", "Opened as tabs", '<span class="t2">As tabs</span>')}</div>`
    : `<div class="headline">about</div><div class="caption" style="margin:6px 0 24px">This machine and the system it runs.</div><div class="col" style="gap:4px">${row("carlOS 20261121", "Sealed: the system is read-only and checked as it loads", `<lc-badge soft variant="success">${icon("shield", 13)}verified</lc-badge>`)}${row("Hostname", "", '<span class="t2">os</span>')}${row("Kernel", "", '<span class="t2">6.18.63</span>')}${row("Graphics", "virgl over the host's GPU", '<span class="t2">hardware</span>')}${row("Memory", "4 GB, 1.5 GB in use", '<span class="t2">38%</span>')}${row("Storage", "Data: 7.4 GB of 30 GB", '<span class="t2">25%</span>')}</div>`;
  return window({ app: "settings", box: [360, 110, 1200, 860], body: `<div class="grow" style="display:grid;grid-template-columns:260px 1fr;min-height:0">${navPane([{ items: pagesNav.map((p) => ({ ...p, on: p.text.toLowerCase() === page })) }])}<main style="padding:32px 40px;overflow:hidden">${content}</main></div>` });
};

const trayFlyout = `<section class="pop" style="right:12px;bottom:64px;width:420px;padding:18px;z-index:15"><div class="row" style="justify-content:space-between;align-items:baseline;margin-bottom:14px"><span class="display" style="font-size:44px">14:32</span><span class="caption">Saturday, 21 November</span></div><div style="display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:82px;gap:6px">${quickToggle({ i: "wifi", text: "Home-5G", on: true })}${quickToggle({ i: "bluetooth", text: "Bluetooth" })}${quickToggle({ i: "moon", text: "Do not disturb" })}${quickToggle({ i: "shield", text: "Blocking", on: true })}</div><div class="col" style="gap:12px;margin:18px 0">${slider(70, "sun")}${slider(45, "volume")}</div><div class="eyebrow" style="margin-bottom:10px">Notifications</div><div class="col" style="gap:6px">${notifications.map((n) => notification(n)).join("")}</div></section>`;

// The store: the phone's pivots as the nav pane, the same catalogue, tiles at the desktop unit.
const brandGlyph = { whatsapp: "app-whatsapp", claude: "app-claude", deepseek: "app-deepseek", chatgpt: "app-chatgpt" };
const storeTile = (e) => tile({ ...e.t, g: brandGlyph[e.t.g] ?? e.t.g, textStyle: e.t.textStyle ?? (e.t.text ? "font-size:40px" : ""), name: e.name });
const storeNav = (on) => navPane([{ items: [{ icon: "star", text: "Discover", on: on === 0 }, { icon: "grid", text: "Categories", on: on === 1 }, { icon: "download", text: "Installed", on: on === 2 }] }, { label: "Categories", items: [["message", "Messaging"], ["star", "AI"], ["doc", "Read"], ["disc", "Play"], ["notes", "Make"]].map(([i, t]) => ({ icon: i, text: t })) }]);
const storeWindow = (main) => window({ app: "store", box: [180, 50, 1560, 1050], body: `<div class="grow" style="display:grid;grid-template-columns:250px 1fr;min-height:0">${storeNav(0)}${main}</div>` });
const dfact = (i, title, text) => `<div class="dfact">${glyph(i, 22)}<div><div>${title}</div><div class="caption">${text}</div></div></div>`;
const optRow = (title, text, on) => `<div class="optrow"><div><div>${title}</div><div class="caption">${text}</div></div>${toggle(on)}</div>`;
const storeDiscover = `<main class="store-main"><div class="row" style="justify-content:space-between;align-items:center"><div class="headline">discover</div>${field({ text: "Search apps and sites", extra: 'style="width:360px"' })}</div><div class="dhero" style="background:#6965db;margin-top:22px"><span class="art">${glyph("notes", 150)}</span><span class="eyebrow" style="color:#fff;opacity:.8">This week</span><div style="font:200 52px/1.05 var(--font);letter-spacing:-0.02em">Excalidraw</div><div style="font:var(--type-body)">Diagrams that look drawn by hand. Works offline.</div><div style="margin-top:12px">${button("Install", { primary: true })}</div></div><div class="shelves">${shelves.map(([c, label]) => `<div><div class="eyebrow" style="margin-bottom:10px">${label}</div><div class="tiles">${store.filter((e) => e.cat === c).slice(0, 4).map(storeTile).join("")}</div></div>`).join("")}</div></main>`;
const storeApp = `<main style="display:grid;grid-template-columns:420px 1fr;min-height:0"><div style="display:flex;flex-direction:column;gap:6px;padding:72px 36px 36px;background:#128c4a;color:#fff">${glyph("whatsapp", 84)}<div style="font:200 48px/1.05 var(--font);letter-spacing:-0.02em;margin-top:18px">WhatsApp</div><div style="opacity:.8">web.whatsapp.com · Messaging</div><div style="margin-top:22px">${button("Install", { primary: true })}</div></div><div style="padding:36px 44px;overflow:hidden"><div style="font:var(--type-body);color:var(--text2);max-width:640px;margin-bottom:14px">Your chats and calls, from the account on your phone: link it once with its QR code.</div>${dfact("phone", storeKinds.adapter, "On a phone, an adapter lays it out one pane at a time with a back button. Layout only: it never reads your messages. On the desktop it opens as it is.")}${dfact("bell", "Notifications", "New messages on its tile and in the tray.")}${dfact("shield", "Tested", "Redmi Note 9 Pro Max and the carlOS VM · 21 November · works")}${dfact("github", "From", "carlOS/apps, reviewed in the open")}</div></main>`;
const installDialog = `<carlos-sheet open title="Install WhatsApp" caption="It opens as an app of its own, logged in as it is in the browser."><div class="tiles" style="grid-template-columns:repeat(2,92px);grid-auto-rows:92px;margin-bottom:8px">${tile({ size: "s2", bg: "#128c4a", g: "app-whatsapp", name: "WhatsApp" })}</div>${optRow("Pin to Start", "Its tile, live with new messages", true)}${optRow("Notifications", "Banners, and the list in the tray", true)}${optRow(storeKinds.adapter, "Used on narrow windows and phones", true)}<div slot="actions" style="display:flex;gap:8px;justify-content:flex-end">${button("Cancel")}${button("Install", { primary: true })}</div></carlos-sheet>`;

// Tasks on the desktop: the phone's pivots as the nav pane, each project under them in its colour.
const projectOf = (id) => projects.find((p) => p.id === id);
const doneCount = today.filter((t) => t.done).length;
const taskRow = (t) => {
  const p = t.p ? projectOf(t.p) : null;
  const meta = t.time ? `${t.duty ? icon("repeat", 14) : ""}${t.time}` : p ? `<span class="pdot" style="background:${p.color}"></span>${p.name}` : "";
  return `<div class="trow${t.done ? " done" : ""}"><span class="tb">${t.done ? icon("check", 14) : ""}</span><span class="tt">${t.title}</span><span class="tm">${meta}</span></div>`;
};
const tasksNav = navPane([{ items: [{ icon: "sun", text: "Today", on: true }, { icon: "list", text: "Projects" }, { icon: "repeat", text: "Duties" }] }]).replace("</carlos-nav-pane>", `<div class="label eyebrow" style="margin:18px 0 6px 14px">Projects</div>${projects.map((p) => `<div class="proj"><span class="pdot" style="background:${p.color};margin:0 4px"></span><span>${p.name}</span><span class="caption" style="margin-left:auto;padding-right:10px">${p.open}</span></div>`).join("")}</carlos-nav-pane>`);
const tasksWindow = window({ app: "tasks", box: [260, 70, 1400, 940], body: `${commandBar([{ icon: "plus", text: "Add task", primary: true }, { icon: "list", text: "Plan the day" }])}<div class="grow" style="display:grid;grid-template-columns:260px 1fr 360px;min-height:0">${tasksNav}<main style="padding:26px 36px;overflow:hidden"><div class="headline">today</div><div class="tprog"><span class="bar"><i style="width:${Math.round((doneCount / today.length) * 100)}%"></i></span>${doneCount} of ${today.length} done</div>${today.filter((t) => !t.done).map(taskRow).join("")}<div class="eyebrow" style="margin:18px 14px 6px">Done</div>${today.filter((t) => t.done).map(taskRow).join("")}</main><aside style="padding:26px 24px;background:var(--surface);display:flex;flex-direction:column;gap:8px;overflow:hidden"><div class="eyebrow" style="margin-bottom:6px">Projects</div>${projects.map((p) => `<div class="pcard" style="background:${p.color}"><div class="caption" style="color:rgba(255,255,255,.85)">${p.open} open · next: ${p.next}</div><div style="font:300 22px/1.2 var(--font)">${p.name}</div></div>`).join("")}</aside></div>` });

// People, calls and messages (Dec 12): the phone band's data and helpers, redrawn for a wide window.
const dPeople = [
  { name: "Ana Souza", number: "+55 21 5550-0142", kind: "mobile" },
  { name: "Bruno Lima", number: "+55 21 5550-0177", kind: "mobile" },
  { name: "Camila Rocha", number: "+55 11 5550-0123", kind: "mobile" },
  { name: "Dentist", number: "+55 21 5550-0190", kind: "work" },
  { name: "Elena Martins", number: "+55 21 5550-0158", kind: "mobile" },
  { name: "Mãe", number: "+55 21 5550-0101", kind: "home" },
];
const dGroupedRecents = [
  { who: "Ana Souza", how: "out", time: "14:20", count: 3, providers: ["tel", "whatsapp"], line: "mobile" },
  { who: "+55 21 5550-0164", how: "missed", time: "12:02", count: 3, providers: ["tel"], line: "Rio de Janeiro" },
  { who: "Mãe", how: "out", time: "09:41", providers: ["whatsapp"], line: "WhatsApp call" },
  { who: "Dentist", how: "in", time: "Yesterday", providers: ["tel"], line: "work" },
  { who: "Bruno Lima", how: "out", time: "Yesterday", providers: ["tel"], line: "mobile" },
  { who: "Camila Rocha", how: "missed", time: "Sun", providers: ["tel"], line: "mobile" },
];
const dProviderThreads = [
  { name: "Ana", provider: "sms", last: "Are we still on for coffee at 4?", time: "14:32", unread: 2 },
  { name: "Ana", provider: "whatsapp", last: "Sent the photo from the beach", time: "14:20" },
  { name: "Bruno", provider: "whatsapp", last: "Sent the photos from Saturday", time: "13:10" },
  { name: "Dentist", provider: "sms", last: "Reminder: cleaning on Thu 26 Nov at 16:00", time: "Tue" },
  { name: "Camila", provider: "whatsapp", last: "I'll bring the limes", time: "Mon" },
  { name: "Elena", provider: "sms", last: "The book is yours whenever", time: "Sun" },
];
const dHowText = { in: "Incoming", out: "Outgoing", missed: "Missed" };
const dHowIcon = { in: "callin", out: "callout", missed: "callin" };
const dAvatarColours = ["cobalt", "violet", "amber", "crimson", "emerald", "mauve", "orange", "magenta", "steel"];
const dAvatar = (name, cls = "") => {
  const n = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return `<span class="avatar${cls ? " " + cls : ""}" style="background:var(--${dAvatarColours[n % dAvatarColours.length]})">${name[0].toUpperCase()}</span>`;
};
const dProviderMark = (p) => p === "whatsapp"
  ? `<span class="pm wa" aria-label="WhatsApp">${glyph("whatsapp", 12)}</span>`
  : p === "tel"
    ? `<span class="pm tel" aria-label="Phone">${icon("phone", 12)}</span>`
    : `<span class="pm sms" aria-label="SMS">${glyph("messages", 12)}</span>`;

const dPersonRow = (p, { sel = false, line, marks = "" } = {}) => `<div class="prow${sel ? " sel" : ""}">${dAvatar(p.name)}<div class="grow"><div class="row" style="gap:6px"><span class="clip" style="font:300 20px/1.2 var(--font)">${p.name}</span>${marks}</div><div class="caption clip">${line ?? `${p.kind} · ${p.number}`}</div></div></div>`;
const dMeRow = `<div class="prow">${dAvatar("Jane")}<div class="grow"><div class="row" style="gap:6px"><span style="font:300 20px/1.2 var(--font)">Jane</span><span class="caption">Me</span></div><div class="caption">+55 21 5550-0100</div></div>${icon("star", 18, 'style="color:var(--violet)"')}</div>`;
const dPeopleList = (selected = "Ana Souza") => {
  const letters = [...new Set(dPeople.map((p) => p.name[0]))];
  return `${dMeRow}${letters.map((letter) => `<div class="pletter">${letter.toLowerCase()}</div>${dPeople.filter((p) => p.name[0] === letter).map((p) => dPersonRow(p, {
    sel: p.name === selected,
    marks: p.name === "Ana Souza" ? dProviderMark("whatsapp") : "",
    line: p.name === "Ana Souza" ? "WhatsApp · +55 21 5550-0142" : undefined,
  })).join("")}`).join("")}`;
};
const dPeopleNav = (on) => navPane([{ label: "People", items: [
  { icon: "user", text: "All", on: on === "all" },
  { icon: "star", text: "Favourites", on: on === "fav" },
  { icon: "cloud", text: "Accounts", on: on === "accounts" },
] }]);

const dLinkRow = ({ i, isGlyph = false, color, title, sub, act = "Unlink" }) => `<div class="linked"><span class="kind" style="background:${color}">${isGlyph ? glyph(i, 20) : icon(i, 20)}</span><div class="grow"><div>${title}</div><div class="caption clip">${sub}</div></div><span class="act">${act}</span></div>`;
const dHistoryRow = ({ p, title, sub, when }) => `<div class="histrow"><span class="ic">${dProviderMark(p)}</span><div class="grow"><div class="clip">${title}</div><div class="caption clip">${sub}</div></div><span class="when">${when}</span></div>`;

const dPersonDetail = `<main style="display:flex;flex-direction:column;min-height:0">
  <div class="row" style="gap:24px;align-items:flex-start;padding:26px 28px 6px">
    ${dAvatar("Ana Souza", "lg")}
    <div class="grow">
      <div style="font:300 38px/1.1 var(--font)">Ana Souza</div>
      <div class="caption" style="margin-top:4px">Favourite · mobile · Rio de Janeiro</div>
      <div class="row" style="gap:8px;margin-top:18px;flex-wrap:wrap">${button("Call", { icon: "phone", primary: true })}${button("Text", { icon: "message" })}${button("WhatsApp", { icon: "message" })}${button("Mail", { icon: "message" })}</div>
    </div>
  </div>
  <div class="grow" style="display:grid;grid-template-columns:1fr 340px;min-height:0;overflow:hidden">
    <div style="overflow:hidden">
      ${dLinkRow({ i: "phone", color: "var(--lime)", title: "Call mobile", sub: "+55 21 5550-0142", act: "Call" })}
      ${dLinkRow({ i: "message", color: "var(--teal)", title: "Text", sub: "SMS · in Messages", act: "Text" })}
      ${dLinkRow({ i: "whatsapp", isGlyph: true, color: "#128c4a", title: "WhatsApp", sub: "+55 21 5550-0142", act: "Open" })}
      ${dLinkRow({ i: "mail", color: "var(--mauve)", title: "Mail", sub: "ana.souza@gmail.com", act: "Write" })}
      <div class="eyebrow" style="margin:16px 20px 2px">History</div>
      ${dHistoryRow({ p: "tel", title: "Missed call", sub: "mobile · Today", when: "12:02" })}
      ${dHistoryRow({ p: "sms", title: "Message · SMS", sub: "Are we still on for coffee at 4?", when: "14:26" })}
      ${dHistoryRow({ p: "whatsapp", title: "Message · WhatsApp", sub: "Sent the photo from the beach", when: "Yesterday" })}
    </div>
    <aside style="background:var(--pane);overflow:hidden">
      <div class="eyebrow" style="margin:20px 20px 4px">Linked records</div>
      ${dLinkRow({ i: "phone", color: "var(--lime)", title: "This phone", sub: "mobile · +55 21 5550-0142" })}
      ${dLinkRow({ i: "cloud", color: "var(--cobalt)", title: "Google", sub: "CardDAV · ana.souza@gmail.com" })}
      ${dLinkRow({ i: "whatsapp", isGlyph: true, color: "#128c4a", title: "WhatsApp", sub: "WhatsApp Web · +55 21 5550-0142" })}
      <div class="linked"><span class="kind" style="background:var(--raised);color:var(--violet)">${icon("plus", 20)}</span><div class="grow"><div>Link another person</div><div class="caption">Join a record from another source</div></div></div>
      <div class="note2">Unlinking keeps each source's record exactly as it came; it only stops this card being made of it.</div>
    </aside>
  </div>
</main>`;

const dEditPane = `<main style="display:flex;flex-direction:column;min-height:0;padding:20px 28px;overflow:hidden">
  <div class="eyebrow">People</div>
  <div style="font:300 32px/1.1 var(--font);margin:2px 0 10px">Edit person</div>
  <div class="grow" style="overflow:hidden">
    <div class="form">
      <div class="fl">Name</div><div class="two">${field({ icon: null, value: "Ana" })}${field({ icon: null, value: "Souza" })}</div>
      <div class="row" style="justify-content:space-between;align-items:center"><span class="fl">Numbers</span><span class="add">Add number</span></div>
      <div class="fr"><span class="caption" style="width:56px">mobile</span><div class="grow">+55 21 5550-0142</div></div>
      <div class="fr"><span class="caption" style="width:56px">home</span><div class="grow">+55 21 5550-0101</div></div>
      <div class="fr"><span class="caption" style="width:56px">work</span><div class="grow">+55 21 5550-0190</div></div>
      <div class="fl">Email</div>${field({ icon: "message", value: "ana.souza@gmail.com", extra: 'style="display:flex;width:100%"' })}
      <div class="fl">Birthday</div>${field({ icon: "calendar", value: "14 March 1990", extra: 'style="display:flex;width:100%"' })}
      <div class="fl">Notes</div><div class="fr" style="min-height:84px;align-items:flex-start;padding-top:12px">Prefers WhatsApp; allergic to shellfish.</div>
    </div>
  </div>
</main>`;

const dAccountsList = `<div class="grow" style="overflow:hidden">
  <div class="caption" style="padding:14px 20px 4px">Where your people come from. A source keeps its own records; a person links them.</div>
  <div class="eyebrow" style="margin:12px 20px 2px">Accounts</div>
  <div class="setrow"><span class="k2" style="background:var(--cobalt)">${icon("cloud", 20)}</span><div class="grow"><div style="font:300 20px/1.2 var(--font)">Google</div><div class="caption">CardDAV · 214 people · synced 14:20</div></div><span class="act" style="font:var(--type-label);color:var(--accent)">Sync</span><span class="act" style="font:var(--type-label);color:var(--text2);margin-left:14px">Remove</span></div>
  <div class="setrow"><span class="k2" style="background:var(--violet)">${icon("plus", 20)}</span><div class="grow"><div>Add account</div><div class="caption">CardDAV, or an app that provides contacts</div></div></div>
  <div class="eyebrow" style="margin:18px 20px 2px">Files</div>
  <div class="setrow"><span class="k2" style="background:var(--violet)">${icon("download", 20)}</span><div class="grow"><div>Import a .vcf</div><div class="caption">From Google Contacts, or an old phone's export</div></div></div>
  <div class="setrow"><span class="k2" style="background:var(--mauve)">${icon("phone", 20)}</span><div class="grow"><div>Import from SIM</div><div class="caption">Ask the modem for its phonebook</div></div></div>
  <div class="setrow"><span class="k2" style="background:var(--mauve)">${icon("send", 20)}</span><div class="grow"><div>Export all</div><div class="caption">Every person here, as one .vcf</div></div></div>
  <div class="note2">The SIM's contacts may not be readable: ModemManager has no phonebook on every modem. If it is empty, export them from the old phone as a .vcf and import it here.</div>
</div>`;

const dAddAccountPane = `<main style="display:flex;flex-direction:column;min-height:0;padding:20px 28px;overflow:hidden">
  <div class="eyebrow">Accounts</div>
  <div style="font:300 32px/1.1 var(--font);margin:2px 0 4px">Add account</div>
  <div class="caption" style="margin-bottom:10px">A CardDAV server keeps its people where it always did; People reads them here.</div>
  <div class="grow">
    <div class="form">
      <div class="fl">Name</div>${field({ icon: null, value: "Google", extra: 'style="display:flex;width:100%"' })}
      <div class="fl">Server</div>${field({ icon: "globe", value: "dav.google.com", extra: 'style="display:flex;width:100%"' })}
      <div class="fl">Username</div>${field({ icon: "user", value: "ana.souza@gmail.com", extra: 'style="display:flex;width:100%"' })}
      <div class="fl">Password</div>${field({ icon: "lock", value: "••••••••", extra: 'style="display:flex;width:100%"' })}
    </div>
    <div class="note2">The password is kept in the system's sealed store. People never shows it again.</div>
  </div>
  <div class="row" style="gap:8px;justify-content:flex-end">${button("Cancel")}${button("Add account", { primary: true, icon: "check" })}</div>
</main>`;

const dPhoneNav = navPane([{ items: [
  { icon: "clock", text: "Recents", on: true },
  { icon: "user", text: "People" },
  { icon: "keypad", text: "Keypad" },
] }]);
const dCallRow = (r) => `<div class="callrow">${r.who.startsWith("+") ? `<span class="avatar" style="background:var(--surface)">${icon("user", 22)}</span>` : dAvatar(r.who)}<div class="grow"><div class="who${r.how === "missed" ? " missed" : ""}">${r.who}${r.count ? ` (${r.count})` : ""}</div><div class="how">${icon(dHowIcon[r.how], 14)}${dHowText[r.how]} · ${r.line}${r.providers.map(dProviderMark).join("")}</div></div><span class="time">${r.time}</span><span class="dial">${icon("phone", 20)}</span></div>`;
const dKeypad = `<div class="dialnum">21 5550-01</div><div class="eyebrow" style="margin:2px 0 4px;text-align:center">Matching people</div><div class="rows">${[dPeople[0], dPeople[5]].map((p) => `<div class="prow">${dAvatar(p.name)}<div class="grow"><div style="font:300 19px/1.2 var(--font)">${p.name}</div><div class="caption">${p.kind} · ${p.number}</div></div><span style="display:grid;place-items:center;width:36px;height:36px;color:var(--lime)">${icon("phone", 20)}</span></div>`).join("")}</div><div class="grow"></div><div class="dialpad">${[["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"], ["*", ""], ["0", "+"], ["#", ""]].map(([d, l]) => `<span>${d}<small>${l || "&nbsp;"}</small></span>`).join("")}</div><div class="dialgo"><span class="call">${icon("phone", 22)}</span><span class="back">${icon("left", 20)}</span></div>`;

const dThreadRow = (t) => `<div class="thread${t.name === "Ana" && t.provider === "sms" ? " sel" : ""}">${dAvatar(t.name)}<div class="grow"><div class="row" style="gap:6px"><span class="clip" style="font:var(--type-body)">${t.name}</span>${dProviderMark(t.provider)}<span class="caption">${t.provider === "sms" ? "SMS" : "WhatsApp"}</span></div><div class="msgline clip">${t.last}</div></div><div class="meta"><span class="time">${t.time}</span>${t.unread ? `<span class="unread">${t.unread}</span>` : ""}</div></div>`;
const dMessagesNav = navPane([{ label: "Messages", items: [{ icon: "message", text: "Conversations", on: true }] }, { label: "Providers", items: [{ icon: "messages", text: "SMS" }, { icon: "app-whatsapp", text: "WhatsApp" }] }]);
const dConversation = `<main style="display:flex;flex-direction:column;min-height:0;background:var(--surface)">
  <header style="display:flex;align-items:center;gap:12px;padding:12px 20px;background:var(--chrome);flex:none">${dAvatar("Ana")}<div class="grow"><div style="font:300 22px/1.2 var(--font)">Ana Souza</div><div class="caption row" style="gap:6px">${dProviderMark("sms")} SMS · +55 21 5550-0142</div></div>${button("Call", { icon: "phone" })}</header>
  <div class="msgs grow">
    <div class="msg them">Morning! Are we still on for coffee today?</div>
    <div class="msg them">I can be there a little early.</div>
    <div class="msgtime">14:26</div>
    <div class="msg me">Yes, 4 at the usual place?</div>
    <div class="msgtime me">14:28</div>
    <div class="msg them">Perfect.</div>
    <div class="msg them">Bring the book you mentioned</div>
    <div class="msgtime">14:30</div>
  </div>
  <div class="composer">${field({ icon: null, text: "Message", extra: 'style="flex:1"' })}<span class="send">${icon("send", 20)}</span></div>
</main>`;

const dPickDialog = `<div class="scrim"></div><section class="dialog">
  <div class="dhead"><div class="title" style="font-size:20px">Choose a person</div><div class="caption" style="margin-top:4px">Files asks for a phone number.</div></div>
  <div class="dbody">
    <div style="margin:14px 0 8px">${field({ text: "Search people" })}</div>
    <div class="rows" style="max-height:300px;overflow:hidden">${dPeople.slice(0, 5).map((p) => `<div class="pickrow">${dAvatar(p.name)}<div class="grow"><div>${p.name}</div><div class="caption">${p.kind} · ${p.number}</div></div>${icon("chevron", 18)}</div>`).join("")}</div>
  </div>
  <div class="dfoot"><div class="caption">Only the people you pick are shared with Files.</div><div class="row" style="gap:8px;justify-content:flex-end;margin-top:14px">${button("Cancel")}${button("Share", { primary: true })}</div></div>
</section>`;

const dCallDialog = `<div class="scrim"></div><section class="dialog" style="width:420px">
  <div class="dhead"><div class="title" style="font-size:20px">Call +55 21 5550-0142?</div><div class="caption" style="margin-top:6px">Ana Souza · mobile. The site asks Phone to place the call.</div></div>
  <div class="dfoot"><div class="row" style="gap:8px;justify-content:flex-end">${button("Cancel")}${button("Call", { primary: true, icon: "phone" })}</div></div>
</section>`;

const appWindow = ({ id, name, color, iconName, box = [240, 90, 1440, 900], body }) => {
  const [x, y, w, h] = box;
  const app = { id, name, color, icon: { name: iconName } };
  return `<carlos-window data-props='${esc(JSON.stringify({ app, title: name }))}' focused style="--layout-titlebar:40px;left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div style="display:flex;flex-direction:column;min-height:0;flex:1">${body}</div></carlos-window>`;
};

const dPeopleBody = (right) => {
  const accounts = right === "add";
  const bar = right === "edit"
    ? commandBar([{ icon: "check", text: "Save", primary: true }, { icon: "x", text: "Cancel" }])
    : accounts
      ? commandBar([{ icon: "plus", text: "Add account", primary: true }, { icon: "reload", text: "Sync" }, { icon: "download", text: "Import" }])
      : commandBar([{ icon: "plus", text: "New person", primary: true }, { icon: "notes", text: "Edit" }, { icon: "star", text: "Favourite" }, { icon: "send", text: "Share" }]);
  const middle = accounts
    ? dAccountsList
    : `<div style="display:flex;flex-direction:column;min-height:0;background:var(--pane)"><div style="padding:14px 16px 8px">${field({ text: "Search people" })}</div><div class="plist grow">${dPeopleList()}</div></div>`;
  return `${bar}<div class="grow" style="display:grid;grid-template-columns:230px ${accounts ? "420px" : "380px"} 1fr;min-height:0">${dPeopleNav(accounts ? "accounts" : "all")}${middle}${right === "edit" ? dEditPane : accounts ? dAddAccountPane : dPersonDetail}</div>`;
};

export default (tokensCss) => {
  const B = (file, title, body, note) => ({ ...boardFor(file, title, body, note, { tokensCss }) });
  const Bw = (file, title, body, note) => ({ ...boardFor(file, title, body, note, { tokensCss, w: 1440, h: 900 }) });
  return {
    title: "carlOS · desktop (Expanded)",
    bands: [
      { title: "The shell", date: "Nov 21", note: "The desktop: the wallpaper, two desktop icons (Home and Downloads, both open Files), the taskbar. Start is a panel over the desktop (level 3) with every app by letter and the same tiles the phone's Start shows, in the same order. Typing turns it into search. The tray opens quick settings and the notifications in one flyout.", boards: [
        B("Desktop.dc.html", "The desktop: icons, the taskbar, nothing open", `${deskIcons}${taskbar({ running: [] })}`, "Nothing running: the taskbar's slots are pinned apps; a running app gets a bar under its slot, the focused one the accent."),
        B("Start.dc.html", "Start: every app by letter, the tiles", `${deskIcons}${browserWindow({ box: [120, 60, 1500, 940], max: false })}${startPanel()}${taskbar({ running: ["browser"], startOn: true })}`, "Start rises from its button over whatever is open. The tiles are the phone's, in the same order, at the desktop unit (92 px)."),
        B("Search.dc.html", "Search: typed into the taskbar", `${deskIcons}${startPanel({ search: "nix" })}${taskbar({ running: [], startOn: true, filter: "nix" })}`, "One field for apps, files and the web: Enter goes to the first row. The same results, in the same order, as the phone's search."),
        B("Tray.dc.html", "Quick settings and notifications, from the tray", `${deskIcons}${filesWindow({ box: [110, 60, 1300, 800] })}${trayFlyout}${taskbar({ running: ["files"], on: "files" })}`, "The tray is the phone's pull-down at the desktop's size: the same toggles, sliders and notifications. Toggles show only what the system can back."),
      ] },
      { title: "Browser", date: "Nov 21", note: "The browser opens maximised: tabs in its title bar (the active one with an accent bar on top), the address under them with the lock, the blocked count and the downloads button. A site's request for a permission hangs from the address as a flyout; downloads open as a flyout from their button.", boards: [
        B("Browser.dc.html", "A page, maximised; tabs in the title bar", `${browserWindow()}${taskbar({ running: ["files"], on: "browser" })}`, "Maximised windows lose their shadow: they no longer float. The page is the site's own; nothing of the system's style reaches into it."),
        B("BrowserAsk.dc.html", "A site asks: the prompt hangs from the address", `${browserWindow({ flyout: `<div class="pop prompt-anchor" style="left:380px;top:96px;width:420px;padding:20px;z-index:5"><div class="row" style="gap:14px;align-items:flex-start">${mark("var(--warning)", "bell", 36)}<div><div class="title" style="font-size:16px">github.com wants to send notifications</div><div class="caption" style="margin-top:6px">Sites get nothing until you allow it. Change it later in Settings, Privacy.</div></div></div><div class="row" style="gap:8px;justify-content:flex-end;margin-top:18px">${button("Don't allow")}${button("Allow", { primary: true })}</div></div>` })}${taskbar({ running: ["files"], on: "browser" })}`, "The one decision a site can ask for, in words: who, what, and that nothing happens until the person says so. 'Don't allow' is as easy as 'Allow'."),
        B("BrowserDownloads.dc.html", "Downloads: a flyout from its button", `${browserWindow({ flyout: `<div class="pop" style="right:54px;top:92px;width:420px;padding:14px;z-index:5"><div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="label" style="font-weight:600">Downloads</span><span class="caption" style="color:var(--accent-text)">Open folder</span></div><div class="col" style="gap:6px">${notification({ kind: "violet", i: "archive", title: "nixpkgs-master.zip", sub: "62 of 101 MB · 4 s left" })}<div style="margin:-2px 12px 6px 60px">${progress(62)}</div>${notification({ kind: "cobalt", i: "disk", title: "os-sealed-20261121.qcow2", sub: "604 MB · github.com" })}${notification({ kind: "steel", i: "notes", title: "evil.txt", sub: "Saved as evil.txt; the site asked for ../../evil.txt" })}</div></div>` })}${taskbar({ running: ["files"], on: "browser" })}`, "A download says where it went. A name the site sent that would leave the folder is cut to its file name, and the row says so."),
      ] },
      { title: "Files", date: "Nov 21", note: "Files is a window: its commands under the title (New folder first, in the accent), the address with back, forward and refresh, the search, the places as a nav pane, the details in columns, a status bar. The phone shows the same places as pivots, the same rows rich, the same commands as circles.", boards: [
        B("Files.dc.html", "Files: Downloads, one file selected", `${deskIcons}${filesWindow()}${taskbar({ running: ["browser"], on: "files" })}`, "Selected: the accent at 20% and a bar at the row's start. The status bar names the space left on the data partition, where everything the person keeps lives."),
        B("FilesRename.dc.html", "Rename: in place, in the row", `${deskIcons}${filesWindow({ overlay: `<div style="position:absolute;left:52px;top:${34 + 36 * 2 + 4}px;width:440px">${field({ icon: "", value: "os-sealed-20261121.qcow2", extra: 'style="background:var(--surface);box-shadow:0 0 0 2px var(--accent);height:30px"' })}</div>` })}${taskbar({ running: ["browser"], on: "files" })}`, "Rename edits the name where it is, the name selected without its extension. Enter keeps it, Escape leaves it; a clash says so in the status bar instead of a dialog."),
        B("FilesDelete.dc.html", "Delete asks first", `${deskIcons}${filesWindow({ overlay: "" })}<carlos-sheet open title="Delete “os-sealed-20261121.qcow2”?" caption="604 MB. It goes straight away: there is no trash yet."><div slot="actions" style="display:flex;gap:8px;justify-content:flex-end">${button("Cancel")}${button("Delete", { primary: true })}</div></carlos-sheet>${taskbar({ running: ["browser"], on: "files" })}`, "A dialog is the only thing that blocks, and only for what cannot be undone. Its buttons say what they do."),
      ] },
      { title: "Music", date: "Nov 21", note: "Music keeps the album playing at the top of Home and the player at the window's foot, in the app's colour (magenta) as its accent. On the phone the player is the whole screen.", boards: [
        B("Music.dc.html", "Music: the album playing, recently added, the player", `${musicWindow()}${taskbar({ running: ["browser", "files"], on: "music" })}`, "An app may use its own colour as its accent inside its window: here the play button and the progress. Everywhere else the system's accent stays."),
      ] },
      { title: "Settings", date: "Nov 21", note: "Settings is one window with its pages in the nav pane; each page is a column of rows, a label and a line under it, the control or value at the end. The phone shows the same pages as a list of words.", boards: [
        B("SettingsAbout.dc.html", "About: the machine and the sealed system", `${deskIcons}${settingsWindow("about")}${taskbar({ running: ["browser"], on: "settings" })}`, "The system's seal is shown as a fact (verified), not a warning. Graphics names what the browser really uses."),
        B("SettingsPrivacy.dc.html", "Privacy: blocking and what sites may ask for", `${deskIcons}${settingsWindow("privacy")}${taskbar({ running: ["browser"], on: "settings" })}`, "Every permission a site can ask for is listed with what happens now; the browser's prompt changes these rows."),
      ] },
      { title: "Today", date: "Nov 22", note: "Tasks on the desktop: the same today, projects and duties as the phone's pivots, here the nav pane with every project under them in its colour; today's list in the middle, the projects as tiles beside it. Start's panel shows the same Today tile the phone's Start leads with.", boards: [
        B("Tasks.dc.html", "Tasks: today, with the projects beside it", `${deskIcons}${tasksWindow}${taskbar({ running: ["browser"], on: "tasks" })}`, "The day's list takes the middle; ticking here ticks on the phone's Start and lock screen too, once the two share their tasks."),
      ] },
      { title: "Store", date: "Nov 22", note: "The phone's store at the desktop's size: the same three places (discover, categories, installed) in the nav pane, the same catalogue and shelves, the tiles at the desktop unit as Start shows them. An app's page splits in two: the app in its colour with Install, the facts beside it. Installing is a dialog with the same three switches. An installed app opens in a window of its own, without the browser's tabs or address.", boards: [
        B("Store.dc.html", "Store: discover", `${deskIcons}${storeWindow(storeDiscover)}${taskbar({ running: ["browser"], on: "store" })}`, "The week's pick, then the shelves two by two."),
        B("StoreApp.dc.html", "An app's page", `${deskIcons}${storeWindow(storeApp)}${taskbar({ running: ["browser"], on: "store" })}`, "The same facts as on the phone, worded for where it runs: the adapter only applies on a narrow window."),
        B("StoreInstall.dc.html", "Install: a dialog", `${deskIcons}${storeWindow(storeApp)}${installDialog}${taskbar({ running: ["browser"], on: "store" })}`, "The phone's sheet as a dialog: the tile it gets and the three switches."),
      ] },
      { title: "People, calls and messages", date: "Dec 12", note: "People is an app of its own; Phone and Messages name people through it. Every record says where it came from, and every call and conversation carries its provider's mark (calls lime, SMS teal, WhatsApp green). On a desktop each is a wide window with its places in a nav pane, the list beside it and the detail in the right pane; the picker and the dialer's confirm are dialogs over the app that asked.", boards: [
        Bw("PeopleDesktop.dc.html", "People: the list by letter, the person on the right", `${appWindow({ id: "people", name: "People", color: "#6a00ff", iconName: "app-people", box: [0, 0, 1440, 848], body: dPeopleBody("detail") })}${taskbar({})}`, "The list keeps the phone's letters, now in People's violet; the selected person's page takes the right pane with every handle, the history across providers and the records it is made of."),
        Bw("PeopleEditDesktop.dc.html", "Editing a person in the right pane", `${appWindow({ id: "people", name: "People", color: "#6a00ff", iconName: "app-people", box: [0, 0, 1440, 848], body: dPeopleBody("edit") })}${taskbar({})}`, "Editing a person changes this phone's own record only; every other source keeps its record as it came. Save and Cancel sit in the command bar."),
        Bw("PeopleAccountsDesktop.dc.html", "Accounts: the CardDAV account, and Add account open beside it", `${appWindow({ id: "people", name: "People", color: "#6a00ff", iconName: "app-people", box: [0, 0, 1440, 848], body: dPeopleBody("add") })}${taskbar({})}`, "A CardDAV account and when it last synced; Add account's form open in the right pane; import from a .vcf or the SIM; export all. The SIM line is honest: not every modem exposes a phonebook."),
        Bw("PhoneDesktop.dc.html", "Phone: recents grouped by person, the keypad beside", `${appWindow({ id: "phone", name: "Phone", color: "#60a917", iconName: "app-phone", box: [0, 0, 1440, 848], body: `${commandBar([{ icon: "phone", text: "Call back", primary: true }, { icon: "message", text: "Message" }, { icon: "trash", text: "Remove" }])}<div class="grow" style="display:grid;grid-template-columns:230px 1fr 380px;min-height:0">${dPhoneNav}<div style="display:flex;flex-direction:column;min-height:0"><div class="headline" style="font-size:30px;padding:16px 20px 4px">recents</div><div class="grow" style="overflow:hidden">${dGroupedRecents.map(dCallRow).join("")}</div><div class="caption" style="padding:0 20px 12px">Calls from Phone and WhatsApp, one row per person; missed calls are crimson.</div></div><aside style="background:var(--pane);display:flex;flex-direction:column;min-height:0;padding:18px 20px">${dKeypad}</aside></div>` })}${taskbar({})}`, "The phone's recents, grouped by person and marked by provider, with the keypad beside instead of behind a pivot. Missed calls stay crimson."),
        Bw("MessagesDesktop.dc.html", "Messages: the conversations, and one open beside them", `${window({ app: "messages", title: "Messages", box: [0, 0, 1440, 848], body: `${commandBar([{ icon: "plus", text: "New message", primary: true }, { icon: "search", text: "Search" }, { icon: "trash", text: "Delete" }])}<div class="grow" style="display:grid;grid-template-columns:220px 340px 1fr;min-height:0">${dMessagesNav}<div style="display:flex;flex-direction:column;min-height:0;background:var(--pane)"><div style="padding:14px 14px 8px">${field({ text: "Search conversations" })}</div><div class="grow" style="overflow:hidden">${dProviderThreads.map(dThreadRow).join("")}</div></div>${dConversation}</div>` })}${taskbar({})}`, "The conversation list keeps SMS and WhatsApp apart, one conversation per provider, and the unread count as a square in Messages' teal. The bubbles are square: theirs raised, mine teal; the composer sits at the foot."),
        Bw("PickPersonDesktop.dc.html", "The people picker: a dialog over the app that asked", `${filesWindow({ box: [0, 0, 1440, 848] })}${dPickDialog}${taskbar({ running: ["files"], on: "files" })}`, "The system's picker is a dialog over the dimmed app that asked; it names the asking app and says only the person picked, and only the field asked for, is shared."),
        Bw("DialConfirmDesktop.dc.html", "A site's tel: link asks before it calls", `${browserWindow({ box: [0, 0, 1440, 848] })}${dCallDialog}${taskbar({ running: ["browser"], on: "browser" })}`, "A site's tel: link never places a call on its own: the shell's confirm names the number and the person, with Cancel the same size as Call."),
      ] },
    ],
  };
};
