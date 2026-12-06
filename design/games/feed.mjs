// Concept C, the feed: on the web a game is one tap away, so discovery is a feed of games you can play
// where they are. One game per screen, its preview live under the finger; Play opens it right there,
// Keep puts it on Start. The feed ends.
import { screen, statusBar, navbar, pivots, button, optRow, gtile, gkind, gicon, icon, art, game } from "./common.mjs";

const T = { Z: "#e84d4d", S: "#55d38b", L: "#f39c3d", J: "#4d6cf7", I: "#4dd0e1", O: "#f2c94c", T: "#9b6dff", G: "#5c5a78", g: "rgba(155,109,255,0.28)" };
// A TETR.IO field mid-game: twenty rows of ten, the T falling, its ghost where it lands, garbage below.
const FIELD = [
  "..........", "..........", "..........", "....T.....", "...TTT....", "..........", "..........", "..........",
  "..........", "..........", "..........", "..........", "..........", "I.........", "I....OO...", "IZZ..OO.L.",
  "ISZZggg.L.", "SS.TJgLLLI", "GGGGGG.GGG", "GGG.GGGGGG",
];
const well = (cell) => `<div class="well" style="grid-template-columns:repeat(10,${cell}px);grid-auto-rows:${cell}px">${FIELD.join("").split("").map((c) => `<i${c === "." ? "" : ` style="background:${T[c]}"`}></i>`).join("")}</div>`;
const piece = (cells, color, cell) => `<div class="pc" style="grid-template-columns:repeat(4,${cell}px);grid-auto-rows:${cell}px">${cells.map((on) => `<i${on === "#" ? ` style="background:${color}"` : ""}></i>`).join("")}</div>`;
const queue = (cell) => [piece("####....".split(""), T.I, cell), piece(".##.##..".split(""), T.S, cell), piece("#...###.".split(""), T.J, cell)].join("");
const field = (cell, { hud = true } = {}) => `<div class="tf"><div class="side l">${hud ? `<div class="k">Hold</div>${piece(".##..##.".split(""), T.O, cell * 0.6)}<div class="k" style="margin-top:auto">Score</div><div class="v">12,480</div><div class="k">Lines</div><div class="v">34</div>` : ""}</div>${well(cell)}<div class="side">${hud ? `<div class="k">Next</div>${queue(cell * 0.6)}` : ""}</div></div>`;

const css = `
body { background: #15132b; }
.tf { display: flex; justify-content: center; gap: 12px; }
.tf .side { width: 64px; display: flex; flex-direction: column; gap: 10px; color: #d9d6ff; }
.tf .side.l { align-items: flex-end; text-align: right; }
.tf .k { font: 600 10px/1 var(--font); letter-spacing: 0.14em; text-transform: uppercase; opacity: 0.6; }
.tf .v { font: 300 20px/1 var(--font); margin-top: -4px; }
.well { display: grid; gap: 1px; padding: 1px; background: #0c0a1d; box-shadow: 0 0 0 3px #2c2a5a; }
.well i, .pc i { display: block; }
.well i { background: #1b1838; }
.pc { display: grid; gap: 1px; }
/* The card: the preview fills the screen; what the game is sits at the bottom over a scrim. */
.fc { position: absolute; inset: 0; background: #15132b; }
.fc .play-area { position: absolute; left: 0; right: 0; top: 92px; }
.fc::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 430px; background: linear-gradient(rgba(21,19,43,0), rgba(21,19,43,0.92) 38%, #15132b 60%); }
.chip { position: absolute; left: 16px; top: 52px; z-index: 3; display: flex; align-items: center; gap: 8px; height: 28px; padding: 0 10px; background: rgba(0,0,0,0.5); color: #fff; font: var(--type-caption); }
.chip i { width: 8px; height: 8px; background: #3ddc84; }
.count { position: absolute; right: 16px; top: 52px; z-index: 3; height: 28px; display: flex; align-items: center; color: rgba(255,255,255,0.7); font: var(--type-caption); }
.info { position: absolute; left: 16px; right: 72px; bottom: calc(var(--navbar-clear) + 52px); z-index: 3; color: #fff; }
.info .why { font: var(--type-eyebrow); letter-spacing: var(--track-eyebrow); text-transform: uppercase; color: rgba(255,255,255,0.72); }
.info .nm { font: 300 44px/1.05 var(--font); margin: 6px 0 6px; }
.info .ln { font: var(--type-body); color: rgba(255,255,255,0.88); }
.info .by { display: flex; align-items: center; gap: 8px; margin-top: 10px; font: var(--type-caption); color: rgba(255,255,255,0.7); }
.acts { position: absolute; left: 16px; right: 16px; bottom: calc(var(--navbar-clear) - 8px); z-index: 3; display: flex; gap: 8px; }
.acts span { display: flex; align-items: center; justify-content: center; gap: 8px; height: 52px; font: 600 15px/1 var(--font); color: #fff; }
.acts .p { flex: 1; background: var(--accent); }
.acts .k { width: 132px; background: rgba(255,255,255,0.14); }
.acts svg.solid { fill: currentColor; stroke: none; }
.rail { position: absolute; right: 16px; bottom: calc(var(--navbar-clear) + 56px); z-index: 3; display: flex; flex-direction: column; gap: 8px; }
.rail span { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; width: 48px; height: 56px; background: rgba(255,255,255,0.1); color: #fff; font: 400 10px/1 var(--font); }
/* Playing: the card has grown into the game; a thin strip of the system's is all that stays. */
.strip { position: relative; z-index: 3; display: flex; align-items: center; gap: 10px; height: 44px; padding: 0 8px 0 12px; background: #0c0a1d; color: #fff; flex: none; }
.strip .nm { flex: 1; font: var(--type-label); }
.strip .keep { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; background: var(--accent); font: 600 13px/1 var(--font); }
.strip .x { display: grid; place-items: center; width: 40px; height: 40px; }
.handle { position: absolute; left: 50%; bottom: 8px; width: 64px; height: 4px; margin-left: -32px; background: rgba(255,255,255,0.4); }
.combo { position: absolute; z-index: 4; left: 0; right: 0; top: 300px; text-align: center; color: #fff; font: 300 30px/1 var(--font); letter-spacing: 0.04em; text-shadow: 0 2px 12px rgba(155,109,255,0.8); }
.combo small { display: block; margin-top: 6px; font: 600 11px/1 var(--font); letter-spacing: 0.2em; opacity: 0.8; }
/* The sheet that keeps a game found on the web: what carlOS checked, then three switches. */
.chk { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 12px; margin: 4px 0 12px; }
.chk span { display: flex; align-items: center; gap: 8px; font: var(--type-caption); color: var(--text); }
.chk svg { color: #3ddc84; }
.chk .no svg { color: var(--text3); }
.lb { position: relative; display: flex; align-items: flex-end; padding: 0 0 6px 8px; background: #102a43; color: #fff; font: var(--type-label); overflow: hidden; }
/* Kept: today's games, then what you kept, then what you played and didn't. */
.sec { display: flex; align-items: baseline; justify-content: space-between; margin: 18px 16px 8px; }
.sec .caption { color: var(--text3); }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 85px; gap: var(--tile-gap); padding: 0 16px; }
.trow { display: flex; align-items: center; gap: 14px; height: 64px; padding: 0 16px; }
.trow .grow .caption { display: flex; align-items: center; gap: 6px; }
.trow .done { color: #3ddc84; }
/* The end: the feed stops, and says so. */
.end { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 0 24px; }
.end .big { font: 300 44px/1.08 var(--font); letter-spacing: -0.01em; }
.end .stat { display: flex; gap: 6px; margin: 28px 0 24px; }
.end .stat div { flex: 1; padding: 12px; background: var(--raised); }
.end .stat b { display: block; font: 300 30px/1 var(--font); margin-bottom: 4px; }
.end .col { gap: 8px; }
.end lc-button { width: 100%; }
`;

const playFill = `<svg class="solid" width="18" height="18" viewBox="0 0 24 24"><path d="M7 4.5l13 7.5-13 7.5z"/></svg>`;
const g = game("tetrio");
const card = (extra = "") => `<div class="fc"><div class="play-area">${field(19)}</div></div>
${statusBar({ style: "background:transparent;color:#fff;position:relative;z-index:3" })}
<div class="chip"><i></i>Live preview · muted</div><div class="count">4 of 30 this week</div>
<div class="info"><div class="why">Because you kept 2048</div><div class="nm">${g.name}</div><div class="ln">${g.line}</div><div class="by">${gkind(g)}<span>${g.host} · keyboard or controller</span></div></div>
<div class="rail"><span>${icon("send", 20)}Send</span><span>${icon("more", 20)}More</span></div>
<div class="acts"><span class="p">${playFill}Play</span><span class="k">${icon("plus", 18)}Keep</span></div>${extra}`;

const feed = screen(`${card()}<div class="grow"></div>${navbar()}`, "");

const playing = screen(`<div class="fc" style="background:#15132b"></div>
<div class="strip">${art("tetrio", { w: "24px", h: "24px", pad: 6, style: "flex:none" })}<span class="nm">TETR.IO</span><span class="keep">${icon("plus", 14)}Keep</span><span class="x">${icon("x", 20)}</span></div>
<div style="position:relative;z-index:2;padding-top:40px">${field(26, { hud: false })}</div>
<div style="position:relative;z-index:2;display:flex;justify-content:space-between;padding:20px 24px 0;color:#d9d6ff"><div><div class="tf"><div class="side" style="width:auto"><div class="k">Score</div><div class="v">12,480</div></div></div></div><div class="tf"><div class="side" style="width:auto"><div class="k">Lines</div><div class="v">34</div></div></div><div class="tf"><div class="side" style="width:auto;align-items:flex-end"><div class="k">Next</div><div style="display:flex;gap:10px">${queue(9)}</div></div></div></div>
<div class="combo">TRIPLE<small>B2B × 3</small></div>
<div class="handle"></div>`, "nobar");

const lbArt = `<svg viewBox="0 0 176 85" width="176" height="85" style="position:absolute;inset:0"><path d="M0 50 L56 50 L56 36" stroke="#ffd166" stroke-width="3" fill="none"/><path d="M56 36 L140 16" stroke="#ffd166" stroke-width="3" stroke-dasharray="6 5" fill="none"/><rect x="140" y="9" width="14" height="14" fill="#06d6a0"/><rect x="36" y="38" width="10" height="12" fill="#ef476f"/></svg>`;
const sheet = screen(`${card()}<div class="scrim"></div>
<div class="sheet" style="padding:0 20px var(--navbar-clear)"><div class="grip"></div>
<div class="title">Keep Lightbridge</div><div class="caption" style="margin:6px 0 14px">From the web, not reviewed. carlOS opened it and checked:</div>
<div class="chk"><span>${icon("check", 16)}Works with touch</span><span>${icon("check", 16)}Fills the screen</span><span>${icon("check", 16)}Works offline</span><span>${gicon("bolt", 16)}3 trackers blocked</span><span class="no">${icon("info", 16)}Saves on this phone only</span><span class="no">${icon("info", 16)}Asks for nothing yet</span></div>
<div style="display:grid;grid-template-columns:176px 1fr;gap:12px;align-items:center;margin-bottom:6px"><div class="lb" style="height:85px">${lbArt}<span style="position:relative">Lightbridge</span></div><div class="caption">Its tile on Start. lightbridge.itch.io · 4.2 MB kept for offline</div></div>
${optRow("Pin to Start", "Its tile, beside your apps", true)}
${optRow("Fill the screen", "The bar hides; swipe up from the edge for it", true)}
${optRow("Sound off until I tap", "", true)}
<div class="row" style="gap:8px;margin:12px 0 18px">${button("Cancel", { touch: true }).replace("<lc-button", '<lc-button style="flex:1"')}${button("Keep", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="flex:1"')}</div></div>
<div class="grow"></div>${navbar()}`, "");

const today = (id, sub, done) => `<div class="trow">${art(id, { w: "48px", h: "48px", pad: 8, style: "flex:none" })}<div class="grow"><div>${game(id).name}</div><div class="caption">${done ? `<span class="done">${icon("check", 14)}</span>` : ""}${sub}</div></div>${done ? "" : button("Play", { primary: true })}</div>`;
const kept = screen(`${statusBar()}<div class="head"><div class="eyebrow">Games</div>${pivots(["kept", "feed"], 0)}</div>
${`<div class="sec"><span class="eyebrow">Today</span></div>`}
${today("quadrado", "Not played yet · streak 23 days", false)}
${today("wordle", "Solved in 3 · streak 12", true)}
<div class="sec"><span class="eyebrow">Kept</span><span class="caption">6 from the feed this month</span></div>
<div class="grid">${gtile("truco", { size: "s2", live: true })}${gtile("lichess", { size: "s2", live: true })}${gtile("tetrio")}${gtile("2048")}${gtile("mustache-run")}${gtile("celeste")}${gtile("adarkroom")}${gtile("paperclips")}${gtile("alchemy")}${gtile("hextris")}</div>
<div class="sec"><span class="eyebrow">Played, not kept</span></div>
<div class="trow">${art("slither", { w: "48px", h: "48px", pad: 8, style: "flex:none" })}<div class="grow"><div>slither.io</div><div class="caption">Played 6 min yesterday, from the feed</div></div>${button("Keep")}</div>
<div class="grow"></div>${navbar()}`);

const end = screen(`${statusBar()}<div class="end"><div class="eyebrow" style="margin-bottom:14px">Games · this week</div><div class="big">That's this week's thirty.</div><div class="caption" style="margin-top:12px;font:var(--type-body);color:var(--text2)">New games come on Monday. Until then, the web is all yours.</div>
<div class="stat"><div><b>11</b><span class="caption">played</span></div><div><b>2</b><span class="caption">kept</span></div><div><b>38 min</b><span class="caption">in the feed</span></div></div>
<div class="col">${button("Search the web for games", { primary: true, touch: true, icon: "search" })}${button("Your games", { touch: true })}</div></div>${navbar()}`);

export default (B) => ({
  title: "C · The feed",
  date: "Dec 6",
  note: "On the web a game is one tap away, with nothing to download, and only the web can do this: discovery is a feed of games you can play where they are. One game fills the screen with its preview, live once the finger rests on it; Play grows it into the game right there, Keep puts it on Start, a swipe up brings the next. It is the most fun and the most the web's own. It risks data, battery and the feel of a social feed, so: only the card under the finger runs, never two; previews load on Wi-Fi (Settings › Games › Live previews); no likes, no counts of strangers, no ads between cards, and the feed ends at thirty a week.",
  boards: [
    B("FeedCard.dc.html", "The feed: one game, live, Play or Keep", feed, "The preview is the game itself, muted, running once the finger has rested on the card for a moment; until then a still. Why it is here leads (because you kept 2048), then the name, the line, the kind and what it plays with. Play and Keep are the two answers. The count says where you are in the week's thirty: the feed has an end.", { css }),
    B("FeedPlaying.dc.html", "Play: the card grows into the game", playing, "The card grows into the game from where it was (origin motion), the status and navigation bars give way, and one strip of the system's stays at the top: the game's name, Keep, and X back to the same place in the feed. A swipe up from the edge handle brings the bar back.", { css, }),
    B("FeedKeep.dc.html", "Keep: a game found on the web", sheet, "Lightbridge came from a search of the web, not from the catalogue, so the sheet says so and says what carlOS found when it opened the game: touch, full screen, offline, trackers blocked, and the limits of a web game (saves on this phone only). A web game asks nothing at install; the camera or microphone are asked when it needs them, as in the browser.", { css }),
    B("FeedKept.dc.html", "Kept: today, your games, and what you played", kept, "The other place is what you kept: today's games first, done or not, then the tiles exactly as Start shows them, then what you played from the feed and didn't keep, a tap away from keeping. Nothing here was installed without a Keep.", { css }),
    B("FeedEnd.dc.html", "The end of the week's feed", end, "The feed stops at thirty and says so, with what the week was in three numbers. Search goes to the web; there is no endless next.", { css }),
  ],
});
