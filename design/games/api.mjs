// Band D: what the Games API gives a game made for carlOS, outside Games itself: Start, Messages, the
// install sheet, the touch controls. Shared by the three concepts.
import { screen, statusBar, navbar, button, field, optRow, tile, art, gtile, gicon, icon, game, artSheet, GAMES } from "./common.mjs";

const css = `
.grid { display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 85px; gap: var(--tile-gap); padding: 6px 16px 0; }
/* A 2 × 2 live tile: the words on the game's colour, its art in the lower half. */
.big4 { position: relative; grid-column: span 2; grid-row: span 2; overflow: hidden; color: #fff; }
.big4 .art-box { position: absolute; right: 0; bottom: 18px; width: 70%; height: 46%; background: transparent !important; }
.msgt { position: relative; grid-column: span 2; background: var(--teal); color: #fff; }
.msgt .ey { position: absolute; left: 10px; top: 10px; font: var(--type-eyebrow); letter-spacing: var(--track-eyebrow); text-transform: uppercase; opacity: 0.85; }
.msgt .bg { position: absolute; left: 10px; top: 26px; font: 300 26px/1.1 var(--font); }
.msgt .nm { position: absolute; left: 10px; bottom: 7px; font: var(--type-caption); }
.big4 .ey { position: absolute; left: 10px; top: 10px; font: var(--type-eyebrow); letter-spacing: var(--track-eyebrow); text-transform: uppercase; opacity: 0.85; }
.big4 .bg { position: absolute; left: 10px; right: 10px; top: 28px; font: 300 22px/1.12 var(--font); }
.big4 .nm { position: absolute; left: 8px; bottom: 6px; font: var(--type-label); }
.big4 .sub { position: absolute; right: 8px; bottom: 7px; font: var(--type-caption); }
.gapp { position: relative; display: grid; place-items: center; background: ${GAMES}; color: #fff; }
.gapp .nm { position: absolute; left: 8px; bottom: 6px; font: var(--type-label); }
/* Messages: the conversation, with Bruno's invite as a card of the game's. */
.msgs { display: flex; flex-direction: column; gap: 6px; padding: 12px 16px; overflow: hidden; }
.msg { max-width: 76%; padding: 9px 12px; font: var(--type-body); }
.msg.them { align-self: flex-start; background: var(--raised); }
.msg.me { align-self: flex-end; background: var(--teal); color: #fff; }
.msgtime { font: var(--type-caption); color: var(--text3); padding: 0 2px 2px; }
.icard { align-self: flex-start; width: 268px; background: var(--raised); }
.icard .art-box { height: 112px; }
.icard .b { padding: 10px 12px 12px; }
.icard .acts { display: flex; gap: 8px; margin-top: 10px; }
.compose { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: var(--bar); flex: none; }
.send { display: grid; place-items: center; width: 44px; height: 44px; flex: none; background: var(--teal); color: #fff; }
.banner { position: absolute; left: 16px; right: 16px; top: var(--statusbar); z-index: 25; padding: 14px; background: var(--chrome); box-shadow: var(--shadow3); }
.banner .top { display: flex; gap: 12px; align-items: flex-start; }
.banner .acts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 12px; }
.banner .acts span { display: grid; place-items: center; height: 40px; background: var(--raised); font: var(--type-label); }
.banner .acts span.p { background: #0b6b3a; color: #fff; }
/* The install sheet, over the game's page. */
.ghead { position: relative; height: 214px; overflow: hidden; color: #fff; flex: none; }
.ghead .art-box { position: absolute; top: 0; bottom: 0; right: 0; }
.ghead .txt { position: absolute; left: 16px; bottom: 16px; }
/* Touch controls drawn by carlOS: the same squares in every game that declares its buttons. */
.ctl { position: absolute; display: grid; place-items: center; background: rgba(8,10,20,0.42); color: #fff; }
.ctl b { font: 300 30px/1 var(--font); }
.ctl small { position: absolute; bottom: -20px; left: 0; right: 0; text-align: center; font: var(--type-caption); color: #fff; text-shadow: 0 1px 4px rgba(0,0,0,0.6); }
.hint { position: absolute; left: 50%; top: 16px; transform: translateX(-50%); display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; background: rgba(8,10,20,0.72); color: #fff; font: var(--type-caption); white-space: nowrap; }
/* The comparison: a reference board, the two kinds side by side. */
.doc { position: absolute; inset: 0; padding: 40px 48px; background: var(--ground); }
.doc .intro { max-width: 700px; margin: 10px 0 22px; color: var(--text2); font: var(--type-body); }
.tbl { display: grid; grid-template-columns: 230px 1fr 1fr; }
.tbl > div { display: flex; align-items: center; min-height: 30px; padding: 5px 12px; font: 13.5px/1.3 var(--font); }
.tbl .h { min-height: 34px; font: var(--type-eyebrow); letter-spacing: var(--track-eyebrow); text-transform: uppercase; color: var(--text2); }
.tbl .h.c { color: #fff; background: ${GAMES}; }
.tbl .r { color: var(--text); }
.tbl .w { color: var(--text2); }
.tbl .c { color: var(--text); }
.tbl .odd { background: var(--surface); }
.code { margin-top: 20px; padding: 14px 18px; background: var(--bar); font: 12.5px/1.6 "Noto Sans Mono", "DejaVu Sans Mono", monospace; color: var(--text); white-space: pre; }
.code .cm { color: var(--text3); }
`;

const big4 = (id, ey, big, sub) => { const g = game(id); return `<div class="big4" style="background:${g.bg}"><div class="ey">${ey}</div><div class="bg">${big}</div>${art(id, { w: "70%", h: "50%", pad: 0, align: "xMaxYMax", style: "position:absolute;right:8px;bottom:22px;left:auto" })}<div class="nm">${g.name}</div><div class="sub">${sub}</div></div>`; };
const start = screen(`${statusBar({ style: "background:transparent" })}<div class="grid">
<div class="msgt"><div class="ey">Messages</div><div class="bg">6 new</div><div class="nm">Mãe, Ana, Bruno</div></div>${tile({ bg: "#60a917", g: "phone", name: "Phone", count: 1 })}${tile({ app: "browser" })}
${big4("truco", "Your turn", "Bruno called truco", "11 × 9")}${gtile("quadrado", { size: "s2", live: true })}${gtile("lichess", { size: "s2", live: true })}
${gtile("mustache-run", { size: "s2", live: true })}${gtile("wordle")}<div class="gapp">${gicon("gamepad", 34)}<span class="nm">Games</span></div>
${tile({ app: "camera" })}${tile({ app: "files" })}${tile({ app: "music" })}${tile({ app: "settings" })}
</div><div class="grow"></div>${navbar()}`);

const invite = screen(`${statusBar()}<div class="head"><div class="eyebrow">Messages</div><div style="font:300 30px/1.1 var(--font);margin-top:2px">Bruno</div></div>
<div class="msgs grow"><div class="msg them">Revanche? I've been practising.</div><div class="msgtime">14:18</div>
<div class="icard">${art("truco", { h: "112px", pad: 4 })}<div class="b"><div>Truco · best of three</div><div class="caption">Bruno invites you. Opens straight into the match.</div><div class="acts">${button("Play", { primary: true })}${button("Not now")}</div></div></div><div class="msgtime">14:19</div>
<div class="msg me">You're on. Deal.</div><div class="msgtime" style="align-self:flex-end">14:21</div>
<div class="msg them">Hand 3. Your move 😏</div><div class="msgtime">14:31</div></div>
<div class="compose">${field({ icon: null, text: "Message", touch: true })}<span class="send">${icon("send", 20)}</span></div>
<div class="banner"><div class="top">${art("truco", { w: "40px", h: "40px", pad: 6, style: "flex:none" })}<div class="grow"><div class="eyebrow">Truco</div><div class="title" style="margin-top:2px">Your turn: Bruno called truco</div><div class="caption">11 × 9 · hand 3 · worth three points</div></div></div><div class="acts"><span class="p">Accept</span><span>Raise to six</span><span>Fold</span></div></div>
${navbar()}`);

const g = game("truco");
const install = screen(`${statusBar({ style: `background:${g.bg};color:#fff` })}<div class="ghead" style="background:${g.bg}">${art("truco", { w: "250px", align: "xMaxYMid" })}<div class="txt"><div class="eyebrow" style="color:#fff;opacity:.85">Cards · 2 or 4 players</div><div style="font:300 42px/1.05 var(--font);margin:4px 0 2px">Truco</div></div></div>
<div class="scrim"></div><div class="sheet" style="padding:0 20px var(--navbar-clear)"><div class="grip"></div>
<div class="title">Install Truco</div><div class="caption" style="margin:6px 0 14px">Made for carlOS. It asks for what it uses, and you can change each later in Settings › Apps.</div>
<div style="display:flex;gap:12px;align-items:center;margin-bottom:4px"><div style="display:grid;grid-template-columns:repeat(2,85px);grid-auto-rows:85px;gap:6px;flex:none">${gtile("truco", { size: "s2", live: true })}</div><div class="caption">Its tile on Start says when it's your turn.</div></div>
${optRow("Saves in Files › Games", "Kept if you remove it and install it again", true)}
${optRow("People from Messages", "Only the ones you pick. Never your messages.", true)}
${optRow("Notifications for your turn", "A banner, and the count on its tile", true)}
${optRow("Vibration", "On a card played and a hand won", true)}
<div class="caption" style="margin:10px 0 0">3.1 MB · works offline · from carlOS/games, reviewed in the open</div>
<div class="row" style="gap:8px;margin:12px 0 18px">${button("Cancel", { touch: true }).replace("<lc-button", '<lc-button style="flex:1"')}${button("Install", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="flex:1"')}</div></div>
${navbar()}`);

const chev = (d) => `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${d}deg)"><path d="M9 6l6 6-6 6"/></svg>`;
const controls = `<div style="position:absolute;inset:0">${art("mustache-run", { pad: -18, lift: -9, style: "position:absolute;inset:0" })}</div>
<div style="position:absolute;left:24px;top:18px;color:#fff;font:300 30px/1 var(--font)">2,140 m<div class="caption" style="color:#fff;opacity:.8;margin-top:4px">best 4,812 m · Ana 5,030 m</div></div>
<div class="hint">${gicon("dpad", 16)}Controls drawn by carlOS · hold one to move it</div>
<div class="ctl" style="right:20px;top:16px;width:44px;height:44px">${icon("pause", 20)}</div>
<div class="ctl" style="left:84px;bottom:150px;width:60px;height:60px">${chev(-90)}</div>
<div class="ctl" style="left:84px;bottom:30px;width:60px;height:60px">${chev(90)}</div>
<div class="ctl" style="left:24px;bottom:90px;width:60px;height:60px">${chev(180)}</div>
<div class="ctl" style="left:144px;bottom:90px;width:60px;height:60px">${chev(0)}</div>
<div class="ctl" style="left:84px;bottom:90px;width:60px;height:60px"></div>
<div class="ctl" style="right:132px;bottom:118px;width:72px;height:72px"><b>B</b><small>Slide</small></div>
<div class="ctl" style="right:28px;bottom:44px;width:88px;height:88px;background:rgba(244,236,216,0.34)"><b>A</b><small>Jump</small></div>`;

const rows = [
  ["Install as an app", "Yes: a tile, a window, no address bar", "Yes"],
  ["Full screen, the bar hidden", "Yes", "Yes"],
  ["The game bar", "Screenshot, Do not disturb, quit", "The same, with Saved and Invite"],
  ["Controller", "The web's Gamepad API", "The same, its buttons mapped by carlOS"],
  ["Pause", "Freezes the frame", "The game is told, and saves"],
  ["Saves", "The site's storage, on this phone", "Files › Games, kept through a reinstall"],
  ["Back after closing", "From the start, unless the site saved", "Where you were"],
  ["Live tile", "Its art and name; an adapter may read a turn (Lichess)", "What the game sends: your turn, a streak"],
  ["Friends", "The site's own accounts", "People from Messages, the ones you pick"],
  ["Turns as notifications", "If the site asks, as a site", "As the game, on the lock screen's rules"],
  ["Touch controls", "The page's own", "Drawn by carlOS, moved where you like"],
  ["Vibration", "The web's vibrate, if allowed", "Named effects through feedbackd"],
  ["Progress", "On the site's own pages", "On its page in Games"],
  ["Offline", "If it is a PWA that caches", "Always: it is a bundle of files"],
];
const compare = `<div class="doc"><div class="eyebrow">Games · the API</div><div class="headline" style="margin-top:4px">two kinds of game</div>
<div class="intro">Every game in Games is in carlOS's catalogue, reviewed and tried on a phone. A web game works because carlOS is the web; a game made for carlOS also speaks the Games API, part of the host API over @lightstart/rpc, each call needing what was granted at install.</div>
<div class="tbl"><div class="h"></div><div class="h">Web game · any site or PWA</div><div class="h c">Made for carlOS</div>${rows.map(([r, w, c], i) => `<div class="r${i % 2 ? "" : " odd"}">${r}</div><div class="w${i % 2 ? "" : " odd"}">${w}</div><div class="c${i % 2 ? "" : " odd"}">${c}</div>`).join("")}</div>
<div class="code"><span class="cm">// A sketch, not the final API.</span>
const games = await host.games();                <span class="cm">// granted at install</span>
await games.save({ hand: 3, score: [11, 9] });    <span class="cm">// Files › Games › Truco</span>
games.onPause(() => table.hold());               <span class="cm">// the game bar, a call, the screen off</span>
await games.tile({ eyebrow: "Your turn", text: "Bruno called truco" });
const match = await games.invite();              <span class="cm">// people from Messages, picked by the person</span>
games.controls([{ id: "jump", label: "A" }, { id: "slide", label: "B" }]);
games.vibrate("card");                           <span class="cm">// feedbackd's named effects</span></div></div>`;

export default (B) => ({
  title: "D · Made for carlOS: the Games API",
  date: "Dec 6",
  note: "Whichever concept is chosen, a game made for carlOS reaches past Games: its tile on Start, its invites in Messages, its turns as notifications, its controls drawn by the system. The Games API is part of the host API (@lightstart/rpc), each call needing a capability granted at the install sheet. The line stays honest: any web game works and gets an app's place, full screen and the game bar; a game made for carlOS also gets saves in your Files, a real pause and resume, a live tile, friends from Messages with no account, the system's touch controls and vibration.",
  boards: [
    B("ApiCompare.dc.html", "Two kinds of game, side by side", compare, "The reference for the line between the two kinds, and a sketch of what a game calls. Each answer for a web game is what the web already gives; nothing is promised that a site can't back.", { css, w: 900, h: 844 }),
    B("ApiStart.dc.html", "Start, with games on it", start, "A live tile says what the game sends through the API: your turn in Truco, today's Quadrado, Ana's new best. Lichess is a web game; its adapter reads whose move it is. A plain web game's tile is its art and name. Games itself is a tile in its own red.", { css, wall: true }),
    B("ApiInvite.dc.html", "An invite is a message; a turn is a notification", invite, "Bruno's invite is a card in the conversation: the game's art, what it is, Play. No account: the game opens straight into the match. Later his turn arrives as a banner with the game's own answers (accept, raise to six, fold), played without opening anything.", { css }),
    B("ApiInstall.dc.html", "Install: what a game made for carlOS asks", install, "The sheet names each thing the game uses, as a switch, in plain words: saves, people from Messages (never the messages), turns as notifications, vibration. Each can be changed later. Size, offline and where it was reviewed close it.", { css }),
    B("ApiControls.dc.html", "Touch controls, drawn by carlOS", controls, "A game declares its buttons; carlOS draws them the same way in every game, translucent squares over the corners, and a vibration on each press. Hold one to move or resize it, and the layout is kept per game. With a controller connected they go away and the buttons map to it.", { css, w: 844, h: 390 }),
    B("GamesArt.dc.html", "The games' tiles", artSheet(), "Every game's tile as these boards draw it: its colour and a picture standing in for the game's own icon, which the catalogue carries as it does for any app.", {}),
  ],
});
