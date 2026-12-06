// Concept A, the hub: Games as one Metro hub, the heir of Windows Phone's Xbox hub. Three pivots
// (play, discover, friends); your games are live tiles, discovery is shelves, friends are the people
// in Messages.
import { screen, statusBar, navbar, pivots, field, button, progress, keyboard, art, gtile, gkind, gmark, gicon, icon, fact, game, GAMES } from "./common.mjs";

const css = `
.hub-wait { padding: 6px 16px 0; font: var(--type-body); color: var(--text2); }
.hub-wait b { color: var(--text); font-weight: 400; }
.sec { display: flex; align-items: baseline; justify-content: space-between; margin: 18px 16px 8px; }
.sec .caption { color: var(--text3); }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); grid-auto-rows: 85px; gap: var(--tile-gap); padding: 0 16px; }
/* Continue: the last game, its art across the width, where it stopped and one button to go back. */
.cont { position: relative; height: 164px; margin: 14px 16px 0; overflow: hidden; color: #fff; flex: none; }
.cont .art-box { position: absolute; inset: 0; }
.cont .txt { position: absolute; left: 16px; bottom: 18px; right: 96px; }
.cont .nm { font: 300 28px/1.1 var(--font); margin: 2px 0 4px; }
.cont .go { position: absolute; right: 16px; bottom: 18px; display: grid; place-items: center; width: 56px; height: 56px; background: #f4ecd8; color: #2457c5; }
.cont .go svg { fill: currentColor; }
.cont .run { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: rgba(255,255,255,0.22); }
.cont .run i { display: block; width: 44%; height: 100%; background: #f4ecd8; }
.morerow { display: flex; align-items: center; justify-content: space-between; height: 52px; margin: 6px 16px 0; color: var(--text2); }
/* This week: the hero of discover, the game's art on the right, its words on the left. */
.feat { position: relative; height: 168px; margin: 14px 16px 0; overflow: hidden; color: #fff; flex: none; }
.feat .art-box { position: absolute; inset: 0; }
.feat .txt { position: absolute; left: 16px; top: 16px; bottom: 16px; width: 186px; display: flex; flex-direction: column; justify-content: flex-end; gap: 4px; }
.feat .nm { font: 300 28px/1.1 var(--font); }
.make { display: flex; flex-direction: column; justify-content: space-between; padding: 8px; background: var(--raised); color: var(--text2); font: var(--type-label); }
/* Friends: a person per row, their square cut from the name, what they did, one thing to do back. */
.frow { display: flex; align-items: center; gap: 14px; height: 74px; padding: 0 16px; }
.frow .av { display: grid; place-items: center; width: 52px; height: 52px; flex: none; color: #fff; font: 300 24px/1 var(--font); }
.frow .who { font: 300 20px/1.2 var(--font); }
.frow .grow .caption { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.invite { display: flex; margin: 0 16px; background: var(--raised); }
.invite .art-box { width: 96px; height: 96px; flex: none; }
.invite .txt { flex: 1; padding: 10px 12px; display: flex; flex-direction: column; justify-content: space-between; }
.invite .acts { display: flex; gap: 8px; }
.board-row { position: relative; display: flex; align-items: center; gap: 14px; height: 46px; padding: 0 16px; }
.board-row .n { width: 22px; font: 300 24px/1 var(--font); color: var(--text2); }
.board-row .m { margin-left: auto; font: var(--type-body); }
.board-row.me { background: var(--accent-soft); }
.board-row.me::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--accent); }
/* A game's page: the game's colour from the top edge, the art large on the right. */
.ghead { position: relative; height: 214px; overflow: hidden; color: #fff; flex: none; }
.ghead .art-box { position: absolute; inset: 0; }
.ghead .txt { position: absolute; left: 16px; bottom: 16px; }
.ghead .nm { font: 300 42px/1.05 var(--font); margin: 4px 0 2px; }
.gbody { padding: 14px 16px 0; }
.gbody .chips { display: flex; gap: 6px; align-items: center; }
.gbody p { margin: 12px 0 14px; font: var(--type-body); color: var(--text); }
.prog { margin: 16px 16px 6px; }
.prog .row { justify-content: space-between; margin-bottom: 8px; }
.prog .progress i { background: #19a35a; }
.ach { display: flex; gap: 6px; margin-top: 10px; }
.ach span { display: flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; background: var(--raised); font: var(--type-caption); }
.ach span svg { color: #f0a30a; }
/* Search: the catalogue first, honest about having nothing; then the web, unreviewed but checked. */
.srow { display: flex; align-items: center; gap: 14px; height: 64px; padding: 0 16px; }
.srow .mk { display: grid; place-items: center; width: 48px; height: 48px; flex: none; color: #fff; font: 300 24px/1 var(--font); }
.srow .grow .caption { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.empty { padding: 0 16px; font: var(--type-body); color: var(--text2); }
`;

const head = (items, on) => `<div class="head"><div class="eyebrow">Games</div>${pivots(items, on)}</div>`;
const sec = (label, right = "") => `<div class="sec"><span class="eyebrow">${label}</span>${right ? `<span class="caption">${right}</span>` : ""}</div>`;
const playGlyph = `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M7 4.5l13 7.5-13 7.5z"/></svg>`;

const play = screen(`${statusBar()}${head(["play", "discover", "friends"], 0)}
<div class="hub-wait"><b>3 wait for you:</b> your turn in Truco and Lichess, and today's Quadrado.</div>
<div class="cont">${art("mustache-run", { align: "xMaxYMid", pad: 4 })}<div class="txt"><div class="eyebrow" style="color:#f4ecd8">Continue</div><div class="nm">Mustache Run</div><div class="caption" style="color:#f4ecd8">Paused 2 h ago · 2,140 m into the run</div></div><span class="go">${playGlyph}</span><div class="run"><i></i></div></div>
${sec("Your games", "14")}
<div class="grid">${gtile("truco", { size: "s2", live: true })}${gtile("lichess", { size: "s2", live: true })}${gtile("quadrado", { size: "s2", live: true })}${gtile("wordle")}${gtile("2048")}${gtile("adarkroom")}${gtile("paperclips")}${gtile("tetrio")}${gtile("celeste")}</div>
<div class="morerow"><span>All 14 games</span>${icon("right", 18)}</div>
<div class="grow"></div>${navbar()}`);

const discover = screen(`${statusBar()}${head(["play", "discover", "friends"], 1)}
<div style="padding:10px 16px 0">${field({ text: "Search games and the web", touch: true })}</div>
<div class="feat">${art("celeste", { align: "xMaxYMid", pad: 2 })}<div class="txt"><div class="eyebrow" style="color:#fff;opacity:.8">This week</div><div class="nm">Celeste Classic</div><div class="caption" style="color:#fff">The mountain that became Celeste, in 128 pixels. Best with a controller.</div></div></div>
${sec("Play now · nothing to install")}<div class="grid">${["slither", "tetrio", "geoguessr", "skribbl"].map((id) => gtile(id)).join("")}</div>
${sec("Made for carlOS")}<div class="grid">${["truco", "mustache-run", "quadrado"].map((id) => gtile(id)).join("")}<div class="make">${icon("plus", 22)}<span>Make one</span></div></div>
${sec("Quiet ones · offline")}<div class="grid">${["adarkroom", "paperclips", "alchemy", "hextris"].map((id) => gtile(id)).join("")}</div>
<div class="grow"></div>${navbar()}`);

const person = (initial, color, who, what, act) => `<div class="frow"><span class="av" style="background:${color}">${initial}</span><div class="grow"><div class="who">${who}</div><div class="caption">${what}</div></div>${button(act)}</div>`;
const friends = screen(`${statusBar()}${head(["play", "discover", "friends"], 2)}
${sec("Waiting for you")}
<div class="invite">${art("truco", { w: "96px", h: "96px", pad: 6 })}<div class="txt"><div><div>Bruno invites you to Truco</div><div class="caption">Best of three · sent 12 min ago in Messages</div></div><div class="acts">${button("Play", { primary: true })}${button("Not now")}</div></div></div>
${sec("Playing")}
${person("A", "#6a00ff", "Ana", "Beat your Mustache Run: 5,030 m", "Run")}
${person("B", "#00aba9", "Bruno", "Called truco · it's your turn", "Play")}
${person("M", "#d80073", "Mãe", "Today's Quadrado in 4 moves", "Play")}
${sec("This week · Mustache Run")}
<div class="board-row"><span class="n">1</span><span>Ana</span><span class="m">5,030 m</span></div>
<div class="board-row me"><span class="n">2</span><span>You</span><span class="m">4,812 m</span></div>
<div class="board-row"><span class="n">3</span><span>Bruno</span><span class="m">3,377 m</span></div>
<div class="caption" style="padding:12px 16px 0;color:var(--text3)">Friends are your contacts. Only games made for carlOS see them, and only the ones you pick.</div>
<div class="grow"></div>${navbar()}`);

const g = game("truco");
const page = screen(`${statusBar({ style: `background:${g.bg};color:#fff` })}
<div class="ghead" style="background:${g.bg}">${art("truco", { w: "250px", align: "xMaxYMid", pad: 0, style: "left:auto;right:0" })}<div class="txt"><div class="eyebrow" style="color:#fff;opacity:.85">Cards · 2 or 4 players</div><div class="nm">Truco</div><div class="caption" style="color:#fff;opacity:.9">carlOS games · 3.1 MB</div></div></div>
<div class="gbody"><div class="chips">${gkind(g)}<span class="gkind">${gicon("offline", 12)}Works offline</span></div><p>The Brazilian card game, with the people in your Messages. Call truco, bluff, win the hand.</p><div class="wide">${button("Play", { primary: true, touch: true })}</div></div>
<div class="prog"><div class="row"><span class="eyebrow">Your progress</span><span class="caption">12 of 30</span></div>${progress(40)}<div class="ach"><span>${gicon("trophy", 16)}Zap three times</span><span>${gicon("trophy", 16)}Beat Bruno</span></div></div>
${fact("saved", "Saves in Files › Games", "Kept if you remove it and install it again.")}
${fact("users", "With the people in Messages", "You pick who. It never reads your messages.")}
${fact("bell", "Your turn, on its tile", "And a notification when Bruno plays.")}
${fact("shield", "Tested", "Redmi Note 9 Pro Max · 4 December · works")}
<div class="grow"></div>${navbar()}`);

const webRow = (letter, color, name, host, checked) => `<div class="srow"><span class="mk" style="background:${color}">${letter}</span><div class="grow"><div>${name}</div><div class="caption">${host} · ${checked}</div></div>${button("Play")}</div>`;
const search = screen(`${statusBar()}<div style="padding:4px 16px 0">${field({ value: "tower", touch: true })}</div>
${sec("From the catalogue")}<div class="empty">Nothing in the catalogue yet.</div>
${sec("From the web · not reviewed")}
${webRow("P", "#b23a48", "Paper Towers", "itch.io", "touch · 2 trackers blocked")}
${webRow("L", "#2d6a4f", "Lanterns TD", "itch.io", "touch · full screen")}
${webRow("B", "#7b2cbf", "Bastion Bloom", "bastionbloom.com", "needs a keyboard")}
<div class="srow"><span class="mk" style="background:var(--raised);color:var(--text)">${icon("search", 20)}</span><div class="grow"><div>tower</div><div class="caption">Search the web for games</div></div></div>
<div class="grow"></div>${keyboard(["tower", "towers", "tower defense"])}${navbar({ keyboard: true })}`);

export default (B) => ({
  title: "A · The hub",
  date: "Dec 6",
  note: "Games is one Metro hub, the heir of Windows Phone's Xbox hub: three pivots under the eyebrow. Play is what you have, as live tiles, with the last game to continue on top. Discover is shelves, each a row of tiles exactly as Start will show them. Friends are the people already in Messages, with no account to make. It is the closest to carlOS: the same pivots, tiles and rows as Files or the Store, so nothing new to learn. The cost is spectacle: the art is a tile's worth, and a game is picked the way an app is.",
  boards: [
    B("HubPlay.dc.html", "Play: what waits, the last game, your games", play, "What waits leads, in one sentence. Continue is the last game played, its art across the width with where it stopped (a thin line for how far into the run) and one button back into it. Your games are live tiles: what a game made for carlOS sends (your turn in Truco, today's Quadrado), what Lichess's adapter reads (your move), and for the rest their art and name.", { css }),
    B("HubDiscover.dc.html", "Discover: this week, then shelves", discover, "The week's pick in its own art, then shelves. Play now is the web's strength said plainly: these open at once, with nothing to install. Made for carlOS ends with Make one, which opens the Workshop: a game is an app the system can make too.", { css }),
    B("HubFriends.dc.html", "Friends: the people in Messages who play", friends, "An invite is a message, so it waits here and in Messages alike. Each person says what they did last and offers the one thing to do back. The week's board is only your friends, never the world. No account: friends are contacts, seen only by games made for carlOS, and only the ones you pick.", { css }),
    B("HubGame.dc.html", "A game's page: Truco, made for carlOS", page, "The game's colour runs from the top edge, as the Store's pages do, with its art large. Play is the only button: a game made for carlOS installs as it opens (3.1 MB), and Remove is a long press away. Progress comes from the game through the API. The facts say what it gets and what it never sees.", { css }),
    B("HubSearch.dc.html", "Search: the catalogue first, then the web", search, "Search says when the catalogue has nothing, then brings the web. A web result isn't reviewed, so it plays in a tab first; the system has opened it and says what it found: touch works, full screen, trackers blocked, or that it needs a keyboard. Keep, from the tab's More, makes it an app.", { css }),
  ],
});
