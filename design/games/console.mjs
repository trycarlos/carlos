// Concept B, the console: Games as a launcher led by the art, for a thumb or a controller, in portrait,
// on its side or on a television; games stay suspended for a quick resume, and a game bar opens over
// any game.
import { screen, statusBar, navbar, button, art, gkind, gicon, icon, game } from "./common.mjs";

const INK = "#07080b";
const css = `
body { background: ${INK}; }
.c-art { position: absolute; left: 0; right: 0; top: 0; }
.c-art::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 70%; background: linear-gradient(rgba(7,8,11,0), rgba(7,8,11,0.7) 45%, ${INK} 80%); }
.c-main { position: relative; z-index: 2; color: #fff; }
.c-state { display: flex; align-items: center; gap: 8px; font: var(--type-eyebrow); letter-spacing: var(--track-eyebrow); text-transform: uppercase; color: rgba(255,255,255,0.8); }
.c-state .dot { width: 8px; height: 8px; background: #3ddc84; flex: none; }
.c-name { font: 300 46px/1.02 var(--font); letter-spacing: -0.01em; margin: 8px 0 8px; }
.c-line { font: var(--type-body); color: rgba(255,255,255,0.82); }
.c-acts { display: flex; gap: 8px; margin-top: 16px; }
.c-acts .resume { flex: 1; display: flex; align-items: center; justify-content: center; gap: 10px; height: 52px; background: var(--accent); color: #fff; font: 600 15px/1 var(--font); }
.c-acts .sq { display: grid; place-items: center; width: 52px; height: 52px; background: rgba(255,255,255,0.12); color: #fff; }
.c-acts svg.solid { fill: currentColor; stroke: none; }
.c-row { display: flex; gap: 8px; overflow: hidden; }
.c-cover { position: relative; flex: none; }
.c-cover .art-box { width: 100%; height: 100%; }
.c-cover.on::after { content: ""; position: absolute; inset: 0; box-shadow: inset 0 0 0 3px var(--accent), inset 0 0 0 5px ${INK}; }
.c-cover .zz { position: absolute; left: 6px; bottom: 6px; width: 8px; height: 8px; background: #3ddc84; box-shadow: 0 0 0 2px ${INK}; }
.c-lbl { margin-top: 6px; font: var(--type-caption); color: rgba(255,255,255,0.75); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.c-ey { font: var(--type-eyebrow); letter-spacing: var(--track-eyebrow); text-transform: uppercase; color: rgba(255,255,255,0.6); }
/* A controller's buttons, drawn as the buttons are: round, a letter on each. */
.pb { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: rgba(255,255,255,0.92); color: #111; font: 700 11px/1 var(--font); flex: none; }
.pb.lt { border-radius: 4px; width: 26px; }
.hints { display: flex; gap: 16px; align-items: center; font: var(--type-caption); color: rgba(255,255,255,0.85); }
.hints span { display: flex; align-items: center; gap: 6px; }
/* The game bar: a solid panel down from the top edge, over the game held still under a scrim. */
.gb-game { position: absolute; inset: 0; }
.gb-hud { position: absolute; left: 24px; bottom: 22px; color: #fff; font: 300 34px/1 var(--font); }
.gb-hud small { display: block; font: var(--type-caption); opacity: 0.8; margin-top: 4px; }
.gb-scrim { position: absolute; inset: 0; background: rgba(4,6,12,0.62); }
.gb { position: absolute; left: 0; right: 0; top: 0; padding: 14px 24px 18px; background: var(--chrome); box-shadow: var(--shadow3); color: var(--text); }
.gb .top { display: flex; align-items: center; gap: 12px; }
.gb .top .who { flex: 1; }
.gb .top .who b { display: block; font: 350 20px/1.2 var(--font); }
.gb .top .caption { display: flex; align-items: center; gap: 6px; }
.gb .top .right { text-align: right; }
.gb .btns { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin-top: 14px; }
.gb .btns span { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; height: 84px; background: var(--raised); font: var(--type-caption); text-align: center; }
.gb .btns span.go { background: var(--accent); color: #fff; }
.gb .btns span.on svg { color: var(--accent); }
.gb .btns span small { color: var(--text3); font: var(--type-caption); margin-top: -6px; }
.gb .grip { width: 40px; height: 4px; margin: 14px auto -8px; background: var(--text3); }
/* Quick resume: each suspended game as its frozen frame. */
.qr { position: relative; height: 136px; margin: 0 16px 8px; overflow: hidden; color: #fff; }
.qr .art-box { position: absolute; inset: 0; }
.qr::before { content: ""; position: absolute; inset: 0; z-index: 1; background: linear-gradient(90deg, rgba(7,8,11,0.88), rgba(7,8,11,0.25) 70%); }
.qr .txt { position: absolute; left: 16px; bottom: 14px; z-index: 2; }
.qr .nm { font: 300 26px/1.1 var(--font); }
.qr .cost { position: absolute; right: 12px; top: 12px; z-index: 2; display: flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px; background: rgba(7,8,11,0.72); font: var(--type-caption); }
.qr.next .cost { background: var(--accent); }
`;

const playFill = `<svg class="solid" width="18" height="18" viewBox="0 0 24 24"><path d="M7 4.5l13 7.5-13 7.5z"/></svg>`;
const cover = (id, px, { on = false, ready = false, label = true } = {}) => `<div style="width:${px}px;flex:none"><div class="c-cover${on ? " on" : ""}" style="width:${px}px;height:${px}px">${art(id, { pad: 10 })}${ready ? '<span class="zz"></span>' : ""}</div>${label ? `<div class="c-lbl">${game(id).name}</div>` : ""}</div>`;

const home = screen(`<div class="c-art" style="height:500px">${art("celeste", { pad: -16, lift: 4 })}</div>
${statusBar({ style: "background:transparent;color:#fff;position:relative;z-index:3" })}
<div class="grow"></div>
<div class="c-main" style="padding:0 16px">
  <div class="c-state"><span class="dot"></span>Suspended 20 min ago</div>
  <div class="c-name">Celeste Classic</div>
  <div class="row" style="gap:8px">${gkind("celeste")}<span class="c-line" style="font:var(--type-caption)">Controller · frozen where you left it</span></div>
  <div class="c-acts"><span class="resume">${playFill}Resume</span><span class="sq">${icon("info", 20)}</span></div>
  <div class="c-ey" style="margin:22px 0 10px">Ready to play</div>
  <div class="c-row">${cover("celeste", 96, { on: true, ready: true })}${cover("mustache-run", 96, { ready: true })}${cover("truco", 96, { ready: true })}${cover("tetrio", 96)}</div>
  <div class="c-ey" style="margin:18px 0 10px">New on the web this week</div>
  <div class="c-row">${["geoguessr", "skribbl", "slither", "hextris", "cookie", "alchemy"].map((id) => cover(id, 64, { label: false })).join("")}</div>
</div>
<div style="height:16px"></div>${navbar()}`, "");

const landscape = `<div style="position:absolute;inset:0;background:${INK}">${art("celeste", { align: "xMaxYMid", pad: -18, style: "position:absolute;inset:0" })}</div>
<div style="position:absolute;inset:0;background:linear-gradient(90deg, rgba(7,8,11,0.94), rgba(7,8,11,0.7) 42%, rgba(7,8,11,0) 72%)"></div>
<div style="position:absolute;left:0;right:0;bottom:0;height:150px;background:linear-gradient(rgba(7,8,11,0), rgba(7,8,11,0.9))"></div>
<div class="c-main" style="position:absolute;left:32px;top:22px;right:32px;display:flex;justify-content:space-between;align-items:center"><span class="c-ey">Games</span><span class="hints">${gicon("gamepad", 18)}<span>Controller</span><span style="opacity:.7">14:32 · 82 %</span></span></div>
<div class="c-main" style="position:absolute;left:32px;top:62px;width:360px">
  <div class="c-state"><span class="dot"></span>Suspended 20 min ago</div>
  <div class="c-name" style="font-size:42px">Celeste Classic</div>
  <div class="row" style="gap:8px">${gkind("celeste")}<span class="c-line" style="font:var(--type-caption)">Frozen where you left it</span></div>
  <div class="c-acts" style="width:300px;margin-top:14px"><span class="resume"><span class="pb">A</span>Resume</span><span class="sq" style="width:auto;padding:0 14px;gap:8px;display:flex;font:var(--type-label)"><span class="pb">Y</span>Details</span></div>
</div>
<div class="c-main" style="position:absolute;left:32px;bottom:22px;right:32px;display:flex;align-items:flex-end;justify-content:space-between">
  <div class="c-row" style="align-items:flex-end">${cover("celeste", 76, { on: true, ready: true, label: false })}${["mustache-run", "truco", "tetrio", "lichess", "adarkroom", "2048"].map((id, i) => cover(id, 60, { ready: i < 2, label: false })).join("")}</div>
  <div class="hints"><span><span class="pb lt">LB</span><span class="pb lt">RB</span>Browse</span><span><span class="pb">≡</span>Game bar</span></div>
</div>`;

const btn = (i, label, cls = "", sub = "") => `<span class="${cls}">${gicon(i, 24)}${label}${sub ? `<small>${sub}</small>` : ""}</span>`;
const gamebar = `<div class="gb-game">${art("mustache-run", { pad: -18, lift: -9, style: "position:absolute;inset:0" })}<div class="gb-hud">2,140 m<small>best 4,812 m</small></div></div><div class="gb-scrim"></div>
<div class="gb"><div class="top">${art("mustache-run", { w: "40px", h: "40px", pad: 6, style: "flex:none" })}<div class="who"><b>Mustache Run</b><span class="caption">${gicon("saved", 14)}Paused · saved 12 s ago</span></div><div class="right"><div style="font:350 20px/1.2 var(--font)">14:32</div><div class="caption">82 % · about 2 h of play</div></div></div>
<div class="btns">${btn("play", "Resume", "go")}${btn("screenshot", "Screenshot")}${btn("record", "Last 30 s")}${btn("moon", "Do not disturb", "on", "On")}${btn("dpad", "Controls")}${btn("users", "Invite")}${btn("x", "Quit")}</div><div class="grip"></div></div>
<div class="hints" style="position:absolute;right:24px;bottom:20px"><span><span class="pb">B</span>Back to the game</span></div>`;

const qr = (id, ago, cost, costIcon, { next = false } = {}) => `<div class="qr${next ? " next" : ""}">${art(id, { pad: -22, style: "position:absolute;inset:0" })}<span class="cost">${gicon(costIcon, 14)}${cost}</span><div class="txt"><div class="nm">${game(id).name}</div><div class="caption" style="color:rgba(255,255,255,.8)">${ago}</div></div></div>`;
const resume = screen(`${statusBar()}<div class="head"><div class="eyebrow">Games</div><div class="headline" style="margin-top:2px">quick resume</div></div>
<div class="caption" style="padding:8px 16px 14px">Four games, each held where you left it. A fifth closes the oldest.</div>
${qr("mustache-run", "Suspended 3 min ago", "Saved · closes at no cost", "saved")}
${qr("celeste", "Suspended 20 min ago", "In memory · 140 MB", "web")}
${qr("truco", "Suspended 1 h ago · Bruno's turn", "Saved · closes at no cost", "saved")}
${qr("tetrio", "Suspended 3 h ago", "Closes next · 260 MB", "web", { next: true })}
<div class="grow"></div>${navbar()}`);

export default (B) => ({
  title: "B · The console",
  date: "Dec 6",
  note: "Games opens as a console: the game in focus fills the screen with its art, and everything works with a thumb or a controller, in portrait, on its side, or on a television through a dock. Games are kept suspended and resume at once; a game bar opens over any game. It is the most spectacular and the most ready for a controller and a big screen. It leaves Metro's calm chrome for art, and needs good art for every game, which the web doesn't always give: Games uses the manifest's screenshots and icons, then the page's preview image, else the game's colour and its name.",
  boards: [
    B("ConsoleHome.dc.html", "The launcher: the game in focus, then the row", home, "The art of the game in focus reaches the top edge, under a status bar gone transparent. Its state leads (suspended 20 minutes ago, ready), then the name at nearly Display size and one button, Resume. Ready to play is the row the thumb or the controller moves along: the focused cover carries the accent frame, a green square marks a suspended game. Under it what is new on the web this week.", { css }),
    B("ConsoleLandscape.dc.html", "On its side, or on a television", landscape, "The same launcher with the phone turned or docked: the art fills the screen, the words sit on the left over a scrim, the row runs along the bottom. With a controller connected, each action shows its button (A Resume, Y Details, the bumpers browse, Menu opens the game bar). The navigation bar is hidden here; a swipe from the bottom edge brings it back.", { css, w: 844, h: 390 }),
    B("ConsoleGameBar.dc.html", "The game bar, over a game", gamebar, "Pulled down from the top edge, or the controller's home button: the game holds still under a scrim and the bar is a solid panel with level 3's shadow. Mustache Run is made for carlOS, so it was told to pause and says when it last saved, and it can invite a friend. A web game gets the same bar without Saved and Invite; its pause freezes the frame instead of telling the game.", { css, w: 844, h: 390 }),
    B("ConsoleResume.dc.html", "Quick resume: what is held, and what it costs", resume, "Each suspended game is its frozen last frame. What each costs is said on it: a game made for carlOS saves, so closing it costs nothing and it comes back where it was; a web game stays in memory, so its size shows, and the oldest says it closes next. Reached from a long press on Resume or the controller's home button held.", { css }),
  ],
});
