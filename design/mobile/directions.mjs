// The mobile canvas (Compact, 390 × 844): the same OS as the desktop canvas, from the same kit and
// the same data, laid out for a phone. Each band mirrors one of the desktop's.
import { icon, glyph, board as systemBoard } from "../system/board.mjs";
import { appIcon, tile as drawTile, pivots, commandBar, button as drawButton, field as drawField, toggle, slider, progress, listRow, statusBar, navbar, notification, quickToggle } from "../system/tags.mjs";
import { kitCss } from "../system/kit.mjs";
import { apps, markOn, palette as tilePalette, seeds, themeClasses, themes as themeRoles } from "../system/tokens.mjs";
import { downloads, places, tabs, albums, notifications, store, shelves, storeKinds, projects, today } from "../system/data.mjs";

// Every board is a phone, so the shell's tags draw their compact size; the boards still writing
// kit's classes directly get kit's stylesheet until the next pass converts them.
const board = ({ css = "", ...rest }) => systemBoard({ ...rest, css: `${kitCss}\n${css}` }).replace('<html lang="en">', '<html lang="en" data-size="compact">');

// The shell's tags draw the same tiles the boards were drawn with; the design's own variants (a site
// that lets the picture through, the album beside what plays, a photo's greeting) keep their canvas
// classes until the next pass writes them as the tag's parts. A glyph the shell has no icon for uses
// the nearest one it does.
const brandGlyph = { whatsapp: "app-whatsapp", claude: "app-claude", deepseek: "app-deepseek", chatgpt: "app-chatgpt", store: "app-store", pin: "globe" };
const tile = (opts = {}, extra = []) => {
  const { photo, g, ...rest } = opts;
  if (g) rest.g = brandGlyph[g] ?? g;
  const size = rest.size ?? "s1";
  const html = photo
    ? drawTile(rest).replace("</carlos-tile>", `<div slot="cover" class="photo" style="position:absolute;inset:0;background-image:url(${photo});background-size:cover;background-position:center"></div><div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 45%,rgba(0,0,0,0.55))"></div></carlos-tile>`)
    : drawTile(rest);
  const cls = ["tile", size, ...(size !== "s1" ? ["wide"] : []), ...extra].join(" ");
  return html.replace(/^<carlos-tile\b[^>]*>/, (tag) => tag.replace(/\sclass="[^"]*"/, "").replace("<carlos-tile", `<carlos-tile class="${cls}"`));
};
const field = (opts = {}) => drawField({ ...opts, ...(typeof opts.value === "string" ? { value: opts.value.replace(/<[^>]*>/g, "") } : {}) });
const button = (text, opts) => drawButton(text, opts);

const W = 390;
const H = 844;
const css = `
.screen { position: absolute; inset: 0; display: flex; flex-direction: column; color: var(--text); padding-bottom: var(--navbar-clear); }
.screen.nobar { padding-bottom: 0; }
.start { flex: 1; overflow: hidden; padding: 6px 16px 0; }
.start .tiles { grid-template-columns: repeat(4, 1fr); grid-auto-rows: 85px; }
.start h2 { margin: 14px 0 8px; font: var(--type-label); }
.start .group { margin: 14px 0 8px; font: var(--type-eyebrow); letter-spacing: var(--track-eyebrow); text-transform: uppercase; color: var(--text2); }
.start .turn { padding: 9px 0 0; }
.start .tile.s4 .shade { background: linear-gradient(180deg, rgba(0,0,0,0.48), rgba(0,0,0,0.8)); }
.dockrow { display: flex; align-items: center; gap: 8px; height: 60px; padding: 0 16px 4px; margin-bottom: -12px; flex: none; }
.dockrow .field { flex: 1; background: rgba(16, 18, 24, 0.86); }
.appgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px 8px; padding: 0 16px; }
.appgrid .cell { display: flex; flex-direction: column; align-items: center; gap: 6px; font: var(--type-caption); }
.caret { display: inline-block; width: 2px; height: 20px; vertical-align: middle; background: var(--accent); }
.dockrow .allapps { display: grid; place-items: center; width: 48px; height: 48px; flex: none; background: rgba(16, 18, 24, 0.86); color: var(--text); }
.tile .weather { position: absolute; top: 10px; right: 10px; bottom: 6px; z-index: 2; display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between; text-align: right; }
.tile .weather .now { display: flex; align-items: center; gap: 6px; }
.tile .weather .big { font-size: 26px; font-weight: 300; line-height: 1.05; }
.head { padding: 4px 16px 0; flex: none; }
.head .pivots { font-size: 34px; margin-top: 2px; }
.crumb { padding: 12px 16px 8px; }
/* A sheet and its scrim stack over the tiles (whose names and live text carry a z-index of their own). */
.scrim { z-index: 21; }
.sheet { z-index: 22; }
.sheet .grip { width: 36px; height: 4px; margin: 10px auto 14px; background: var(--text3); }
/* The address bar reaches down behind the navigation bar: the strip there is its colour. */
.urlbar { display: flex; align-items: center; gap: 4px; margin-bottom: calc(-1 * var(--navbar-clear)); padding: 8px 10px calc(8px + var(--navbar-clear)); background: var(--bar); box-shadow: var(--shadow1); flex: none; }
.urlbar .nb { display: grid; place-items: center; width: 42px; height: 44px; color: var(--text2); }
.count { display: grid; place-items: center; width: 24px; height: 24px; box-shadow: inset 0 0 0 2px var(--text); font: 700 12px/1 var(--font); color: var(--text); }
/* The shell's keyboard: keys across the whole width, the second row in by half a key; it reaches down
   behind the navigation bar, so the strip there is the keyboard's colour. */
.keys { display: grid; grid-template-rows: auto repeat(4, 46px); gap: 7px; height: auto; margin-bottom: calc(-1 * var(--navbar-clear)); padding: 8px 3px calc(8px + var(--navbar-clear)); background: var(--bar); flex: none; }
.keys .kr { display: flex; gap: 4px; }
/* Suggestions above the keys: three words, the likeliest in the middle and a step brighter; a tap
   types it whole with a space after. Empty between words, so nothing flickers. */
.keys .sugg { display: flex; height: 38px; margin: -4px -3px 0; border-bottom: 1px solid var(--surface); }
.keys .sugg span { flex: 1; display: grid; place-items: center; color: var(--text2); font: 400 16px/1 var(--font); }
.keys .sugg span + span { border-left: 1px solid var(--surface); }
.keys .sugg span.best { color: var(--text); font-weight: 600; }
.keys .kr.in { padding: 0 5%; }
.keys .k { display: grid; place-items: center; flex: 1; background: var(--raised); font-size: 20px; }
.keys .k.w { flex: 1.5; font-size: 13px; } .keys .k.sp { flex: 5; font-size: 14px; color: var(--text2); } .keys .k.go { flex: 1.5; background: var(--accent); }
.keys .k svg { width: 20px; height: 20px; }
.keys .k.held { position: relative; background: var(--accent); }
.keys .accents { position: absolute; left: -6px; bottom: calc(100% + 8px); display: flex; gap: 3px; padding: 4px; background: var(--chrome); box-shadow: var(--shadow3); z-index: 3; }
.keys .accents span { display: grid; place-items: center; width: 38px; height: 46px; font-size: 20px; }
.keys .accents span.on { background: var(--accent); }
/* The key under the finger, shown above it (the thumb hides the key itself): a tile a little wider
   than the key, in the accent, the letter large and light, with the level 3 shadow. */
.keys .k.press { position: relative; background: var(--accent); }
/* Photos (emerald): a grid of square thumbnails by day, two pixels apart, under the day as an
   eyebrow; the viewer is the photo alone on black, its date and camera above, its commands below. */
.pday { margin: 18px 0 8px; padding: 0 var(--margin); }
.pgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px; }
.pgrid span { aspect-ratio: 1; background-size: cover; background-position: center; }
.viewer { position: absolute; inset: 0; background: #000; }
.viewer .ph { position: absolute; left: 0; right: 0; top: 50%; transform: translateY(-52%); aspect-ratio: 3 / 4; background-size: cover; background-position: center; }
.viewer .vtop { position: absolute; left: 0; right: 0; top: 0; padding: calc(var(--statusbar) + 10px) var(--margin) 28px; background: linear-gradient(rgba(0,0,0,.6), rgba(0,0,0,0)); color: #fff; }
.viewer .vband { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-around; padding: 10px 0 calc(10px + var(--navbar-clear)); background: rgba(0,0,0,.55); color: #fff; }
.viewer .vband span { display: grid; justify-items: center; gap: 4px; font: var(--type-caption); }
/* Phone (lime): recents, people and the keypad as pivots; a call is the caller, large and light,
   over the whole screen, with square buttons, lime to answer and crimson to end. */
.callrow { display: flex; align-items: center; gap: 14px; height: 64px; padding: 0 var(--margin); }
.callrow .grow { min-width: 0; }
.callrow .who { font: 300 20px/1.2 var(--font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.callrow .who.missed { color: var(--crimson); }
.callrow .how { display: flex; align-items: center; gap: 6px; color: var(--text2); font: var(--type-caption); }
.callrow .how svg { width: 14px; height: 14px; }
.callrow .time { font: var(--type-caption); color: var(--text3); flex: none; }
.callrow .dial { display: grid; place-items: center; width: 44px; height: 44px; color: var(--lime); flex: none; }
.letter { display: grid; place-items: center; width: 40px; height: 40px; margin: 14px var(--margin) 6px; background: var(--lime); color: #fff; font: 300 22px/1 var(--font); }
.dialnum { padding: 18px var(--margin) 4px; font: 200 40px/1.1 var(--font); letter-spacing: 1px; text-align: center; min-height: 64px; }
.dialmatch { padding: 0 var(--margin); text-align: center; color: var(--text2); font: var(--type-body); min-height: 24px; }
.dialpad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 12px var(--margin) 0; }
.dialpad span { display: grid; place-items: center; align-content: center; height: 62px; background: var(--raised); font: 300 28px/1 var(--font); }
.dialpad small { display: block; margin-top: 2px; color: var(--text3); font: 600 10px/1 var(--font); letter-spacing: 1.5px; }
.dialgo { display: flex; gap: 4px; padding: 4px var(--margin) 0; }
.dialgo .call { flex: 1; display: grid; place-items: center; height: 58px; background: var(--lime); color: #fff; }
.dialgo .back { display: grid; place-items: center; width: 33%; height: 58px; background: var(--surface); color: var(--text2); }
/* People, calls and messages (Dec 11): the person is records from sources linked into one card;
   every call and conversation carries the mark of the provider it came from. */
.pm { display: inline-grid; place-items: center; width: 18px; height: 18px; flex: none; color: #fff; }
.pm.sms { background: var(--teal); }
.pm.wa { background: #128c4a; }
.pm.tel { background: var(--lime); }
.jumpgrid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; padding: 10px var(--margin); }
.jumpgrid span { display: grid; place-items: center; aspect-ratio: 1; background: var(--raised); color: var(--text3); font: 300 22px/1 var(--font); }
.jumpgrid span.on { background: var(--lime); color: #fff; }
.jumpgrid span.dim { opacity: .4; }
.linked { display: flex; align-items: center; gap: 14px; min-height: 60px; padding: 0 var(--margin); }
.linked .grow { min-width: 0; }
.linked .act { flex: none; font: var(--type-label); color: var(--accent); }
.form { padding: 2px var(--margin) 0; }
.form .fl { margin: 14px 0 6px; font: var(--type-caption); color: var(--text2); }
.form .add { margin-left: auto; font: var(--type-label); color: var(--accent); }
.form .fr { display: flex; align-items: center; gap: 12px; min-height: 50px; padding: 0 14px; background: var(--raised); margin-bottom: 4px; }
.form .fr .grow { min-width: 0; }
.form .two { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
.note2 { margin: 14px var(--margin) 0; padding: 12px 14px; background: var(--raised); color: var(--text2); font: var(--type-caption); }
.histrow { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 0 var(--margin); }
.histrow .grow { min-width: 0; }
.histrow .ic { display: grid; place-items: center; width: 32px; height: 32px; flex: none; }
.histrow .when { flex: none; font: var(--type-caption); color: var(--text3); }
.personchip { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px 0 4px; background: var(--raised); font: var(--type-body); }
.personchip .avatar { width: 28px; height: 28px; font: 600 13px/1 var(--font); }
.personchip .x { color: var(--text2); margin-left: 4px; }
.pickrow { display: flex; align-items: center; gap: 14px; min-height: 56px; }
.pickrow .grow { min-width: 0; }
.contact .bigname { padding: 6px var(--margin) 0; font: 300 36px/1.1 var(--font); }
.contact .photo { width: 120px; height: 120px; margin: 18px var(--margin) 8px; display: grid; place-items: center; color: #fff; font: 200 56px/1 var(--font); }
.callscreen { position: absolute; inset: 0; display: flex; flex-direction: column; padding: calc(var(--statusbar) + 22px) var(--margin) calc(var(--navbar-clear) + 20px); background: var(--bg); }
.callscreen .state { color: var(--text2); font: var(--type-label); letter-spacing: 1.5px; text-transform: uppercase; }
.callscreen .caller { margin-top: 8px; font: 200 44px/1.05 var(--font); }
.callscreen .line { margin-top: 6px; color: var(--text2); font: var(--type-body); }
.callscreen .photo { width: 168px; height: 168px; margin-top: 28px; display: grid; place-items: center; color: #fff; font: 200 72px/1 var(--font); }
.callbtns { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
.callbtns span { display: grid; place-items: center; gap: 6px; align-content: center; height: 76px; background: var(--raised); color: var(--text); font: var(--type-caption); }
.callbtns span.on { background: var(--accent); color: #fff; }
.callbtns span.off { color: var(--text3); }
.callend { display: flex; gap: 4px; margin-top: 4px; }
.callend span { flex: 1; display: flex; align-items: center; justify-content: center; gap: 10px; height: 64px; color: #fff; font: var(--type-label); }
.callend .answer { background: var(--lime); }
.callend .decline, .callend .end { background: var(--crimson); }
.keys .preview { position: absolute; left: -7px; right: -7px; bottom: calc(100% + 6px); height: 58px; display: grid; place-items: center; background: var(--accent); color: #fff; font: 300 32px/1 var(--font); box-shadow: var(--shadow3); z-index: 3; }
.wk { flex: 1; overflow: hidden; background: #fff; color: #202122; }
.wk .bar { display: flex; align-items: center; gap: 14px; height: 52px; padding: 0 16px; background: #f8f9fa; }
.wk .logo { font: 400 21px Georgia, serif; } .wk .logo small { font-size: 15px; }
.wk .body { padding: 14px 16px; }
.wk h1 { margin: 0 0 6px; font: 400 30px Georgia, serif; }
.wk .tabsw { display: flex; gap: 18px; padding: 8px 0; margin-bottom: 12px; font-size: 13.5px; color: #36c; box-shadow: 0 1px 0 #eaecf0; }
.wk .tabsw b { color: #202122; font-weight: 600; }
.wk p { margin: 0 0 12px; font: 15.5px/1.6 var(--font); } .wk a { color: #36c; }
.wk .box { margin: 4px 0 14px; padding: 12px; background: #f8f9fa; font-size: 13px; line-height: 1.6; }
.wk .box div { display: flex; justify-content: space-between; }
.cards { flex: 1; display: grid; grid-template-columns: 1fr 1fr; grid-auto-rows: 250px; gap: 10px; padding: 0 16px; overflow: hidden; }
.card { display: flex; flex-direction: column; background: var(--raised); }
.card .top { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 8px 0 10px; font: var(--type-caption); color: var(--text); }
.card .shot { flex: 1; background: #fff center top / cover no-repeat; }
.card.on { box-shadow: inset 0 0 0 3px var(--accent); }
.fav { display: grid; place-items: center; width: 16px; height: 16px; flex: none; font: 700 10px/1 var(--font); }
.ring { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--text); }
.setrow { display: flex; align-items: center; gap: 16px; padding: 12px 16px; }
.setrow .k2 { display: grid; place-items: center; width: 44px; height: 44px; flex: none; color: #fff; }
.pin-screen { padding: 12px 26px 40px; }
.pin-top { margin-top: 24px; }
.pin-time { font-weight: 300; }
.pin-top .eyebrow { margin-top: 22px; color: #fff; opacity: 0.7; }
.pin-dots { display: flex; justify-content: center; gap: 16px; height: 16px; margin: 30px 0 34px; }
.pin-dots .dot { width: 14px; height: 14px; border-radius: 50%; background: #fff; }
.pin-pad { display: grid; grid-template-columns: repeat(3, 84px); justify-content: center; gap: 8px; }
.pin-key { display: grid; place-items: center; width: 84px; height: 84px; background: var(--raised); color: var(--text); font: 300 32px/1 var(--font); }
.pin-key.blank { background: transparent; }
.pin-key svg { width: 28px; height: 28px; }
.pin-wrong { margin-top: 14px; text-align: center; color: var(--danger); }
.pin-cancel { align-self: center; margin-top: 20px; padding: 12px 20px; font: var(--type-label); color: var(--text); }
.pin-lockout .pin-pad { opacity: 0.4; }
.thread { display: flex; align-items: center; gap: 14px; height: 64px; padding: 0 var(--margin); }
.avatar { display: grid; place-items: center; width: 48px; height: 48px; flex: none; color: #fff; font: 600 20px/1 var(--font); }
.thread .msgline { color: var(--text2); font: var(--type-caption); }
.thread .meta { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; flex: none; }
.thread .time { font: var(--type-caption); color: var(--text3); }
.unread { display: grid; place-items: center; min-width: 20px; height: 20px; padding: 0 4px; background: var(--teal); color: #fff; font: 600 11px/1 var(--font); }
.msgs { display: flex; flex-direction: column; gap: 6px; padding: 12px var(--margin); overflow: hidden; }
.msg { max-width: 76%; padding: 9px 12px; font: var(--type-body); }
.msg.them { align-self: flex-start; background: var(--raised); }
.msg.me { align-self: flex-end; background: var(--teal); color: #fff; }
.msgtime { font: var(--type-caption); color: var(--text3); padding: 0 2px 2px; }
.compose { display: flex; align-items: center; gap: 8px; padding: 10px 12px; background: var(--bar); flex: none; }
.compose .field { flex: 1; }
.send { display: grid; place-items: center; width: 44px; height: 44px; flex: none; background: var(--teal); color: #fff; }
.banner { position: absolute; left: var(--margin); right: var(--margin); top: var(--statusbar); display: flex; gap: 12px; align-items: flex-start; padding: 14px; background: var(--raised); box-shadow: var(--shadow3); z-index: 25; }
.wifirow { display: flex; align-items: center; gap: 12px; height: 56px; padding: 0 var(--margin); }
.wifirow .name { display: flex; flex-direction: column; justify-content: center; flex: 1; min-width: 0; font: var(--type-body); }
.wifirow .caption { margin-top: 1px; }
.wifirow .meta { display: flex; align-items: center; gap: 10px; flex: none; color: var(--text2); }
.wifirow.connected .meta { color: var(--text); }
.wifirow.connected .meta svg:first-child { color: var(--accent); }
/* The lock screen is Start, locked: tiles in Start's places, showing only what anyone may see. */
.locked .tile.glass { background: rgba(10, 12, 20, 0.5); backdrop-filter: blur(10px); }
.locked .tile.s4 .live .big { font-size: 64px; font-weight: 200; letter-spacing: -0.03em; }
.locked .tile .lockmark { position: absolute; top: 10px; left: 10px; z-index: 2; opacity: 0.8; }
.locked .up { display: flex; flex-direction: column; align-items: center; gap: 2px; margin: auto 0 18px; font: var(--type-caption); }
.powerrow { display: flex; align-items: center; gap: 16px; height: 56px; font: var(--type-body); }
.powerrow .caption { margin-top: 1px; }
/* Today: the day at the top of Start, in Tasks' colour; on the lock screen the same tile in glass. */
/* The messages hub: every app that brings messages in one tile, the latest on top, one square per
   app with its count at the foot. */
.hub { position: relative; grid-column: span 2; grid-row: span 2; display: flex; flex-direction: column; padding: 10px; background: var(--teal); color: #fff; }
.hub .from { display: flex; align-items: center; gap: 7px; margin-top: 10px; font: 600 14px/1.2 var(--font); }
.hub .from .ago { font: var(--type-caption); opacity: 0.8; font-weight: 400; }
.hub .hubmsg { align-self: stretch; margin-top: 4px; font: 15px/1.3 var(--font); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.hub .apps { display: flex; gap: 6px; margin-top: auto; }
.appct { display: flex; align-items: center; gap: 6px; height: 28px; padding-right: 8px; background: rgba(0, 0, 0, 0.2); font: 600 13px/1 var(--font); }
.appct .sq { display: grid; place-items: center; width: 28px; height: 28px; }
.hubstrip { grid-column: span 4; display: flex; align-items: center; gap: 6px; padding: 0 10px; background: var(--teal); color: #fff; }
.hubstrip .big { font: 300 26px/1 var(--font); white-space: nowrap; }
.tasks4 { grid-column: span 4; display: flex; flex-direction: column; gap: 3px; padding: 8px 12px 6px; background: var(--crimson); color: #fff; }
.tasks4.glass { background: rgba(10, 12, 20, 0.5); backdrop-filter: blur(10px); justify-content: center; gap: 8px; }
.tasks4 .th { display: flex; align-items: center; gap: 10px; font: var(--type-caption); }
.tasks4 .th .eyebrow { color: #fff; }
.tasks4 .th .when { display: flex; align-items: center; gap: 4px; opacity: 0.9; white-space: nowrap; }
.tasks4 .bar { flex: 1; height: 4px; background: rgba(255, 255, 255, 0.28); }
.tasks4 .bar i { display: block; height: 100%; background: #fff; }
.tasks4.glass .bar i { background: var(--crimson); }
.tasks4 .it { display: flex; align-items: center; gap: 10px; height: 23px; font: 15px/1 var(--font); }
.tasks4 .box { width: 15px; height: 15px; flex: none; box-shadow: inset 0 0 0 1.5px #fff; }
.tasks4 .it .t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tasks4 .it .m { display: flex; align-items: center; gap: 6px; font: var(--type-caption); opacity: 0.9; }
.timetile { position: relative; grid-column: span 2; grid-row: span 2; display: flex; flex-direction: column; justify-content: flex-end; padding: 10px; background: rgba(10, 12, 20, 0.5); backdrop-filter: blur(10px); color: #fff; }
.timetile .clock { font: 200 58px/1 var(--font); letter-spacing: -0.03em; }
.timetile .lockmark { position: absolute; top: 10px; left: 10px; opacity: 0.8; }
.today { position: relative; grid-column: span 4; grid-row: span 2; display: flex; flex-direction: column; padding: 10px 12px 9px; background: var(--crimson); color: #fff; }
.today.glass { background: rgba(10, 12, 20, 0.5); backdrop-filter: blur(10px); }
.today .hd { display: flex; align-items: center; gap: 8px; }
.today .av { width: 28px; height: 28px; flex: none; background: url(../assets/profile.jpg) center / cover; }
.today .hi { font: 400 17px/1.1 var(--font); }
.today .when { display: flex; align-items: center; gap: 6px; margin-left: auto; font: var(--type-caption); opacity: 0.9; }
.today .items { display: flex; flex-direction: column; gap: 2px; margin-top: 9px; }
.today .it { display: flex; align-items: center; gap: 10px; height: 25px; font: 15px/1 var(--font); }
.today .box { width: 16px; height: 16px; flex: none; box-shadow: inset 0 0 0 1.5px #fff; }
.today .it .t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.today .it .m { display: flex; align-items: center; gap: 6px; font: var(--type-caption); opacity: 0.9; }
.pdot { width: 8px; height: 8px; flex: none; box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.5); }
.today .ft { display: flex; align-items: center; gap: 10px; margin-top: auto; font: var(--type-caption); }
.today .bar { flex: 1; height: 4px; background: rgba(255, 255, 255, 0.28); }
.today .bar i { display: block; height: 100%; background: #fff; }
.today.glass .bar i { background: var(--crimson); }
.today .clock { margin-top: 4px; font: 200 72px/1 var(--font); letter-spacing: -0.03em; }
/* Tasks: rows a box wide, the box ticked in Tasks' colour; a duty's time carries the repeat mark. */
.trow { display: flex; align-items: center; gap: 14px; min-height: 56px; padding: 0 16px; }
.trow .tb { display: grid; place-items: center; width: 22px; height: 22px; flex: none; box-shadow: inset 0 0 0 2px var(--text2); }
.trow.done .tb { background: var(--crimson); box-shadow: none; color: #fff; }
.trow.done .tt { color: var(--text3); text-decoration: line-through; }
.trow .tt { flex: 1; min-width: 0; font: var(--type-body); }
.trow .tm { display: flex; align-items: center; gap: 6px; flex: none; font: var(--type-caption); color: var(--text2); }
.tprog { display: flex; align-items: center; gap: 10px; padding: 6px 16px 10px; font: var(--type-caption); color: var(--text2); }
.tprog .bar { flex: 1; height: 4px; background: var(--raised); }
.tprog .bar i { display: block; height: 100%; background: var(--crimson); }
.prow { display: flex; align-items: center; gap: 14px; height: 72px; padding: 0 16px; }
.prow .sq { display: grid; place-items: center; width: 52px; height: 52px; flex: none; color: #fff; font: 300 24px/1 var(--font); }
.phead { display: flex; flex-direction: column; justify-content: flex-end; height: 150px; padding: 0 16px 14px; color: #fff; flex: none; }
.chips { display: flex; gap: 6px; flex-wrap: wrap; }
.chip2 { display: flex; align-items: center; gap: 6px; height: 30px; padding: 0 10px; background: var(--raised); font: var(--type-caption); color: var(--text); }
.chip2.on { box-shadow: inset 0 0 0 2px var(--crimson); }
.radio { width: 20px; height: 20px; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--text2); flex: none; }
.radio.on { box-shadow: inset 0 0 0 6px var(--accent); }
.reminder .acts { display: flex; gap: 8px; margin-top: 10px; }
/* Camera: the picture fills the screen under the status bar; the controls sit on a dark band above the
   navigation bar, the shutter a white ring in the middle, the last photo on the left. */
.cam { position: absolute; inset: 0; background: #000 center / cover no-repeat; }
.cam ~ .status { position: relative; z-index: 2; }
.cam::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 110px; background: linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0)); }
.camtop { position: absolute; left: 0; right: 0; top: var(--statusbar); display: flex; justify-content: center; padding-top: 8px; }
.camchip { display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; background: rgba(0, 0, 0, 0.45); color: #fff; font: var(--type-caption); }
.camband { position: absolute; left: 0; right: 0; bottom: 0; display: flex; align-items: center; justify-content: space-between; height: calc(124px + var(--navbar-clear)); padding: 0 34px var(--navbar-clear); background: rgba(0, 0, 0, 0.55); }
.shutter { width: 76px; height: 76px; border-radius: 50%; box-shadow: inset 0 0 0 5px #fff; display: grid; place-items: center; }
.shutter i { width: 58px; height: 58px; border-radius: 50%; background: #fff; }
.lastshot { width: 52px; height: 52px; background: #333 center / cover; box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.8); }
.camside { width: 52px; height: 52px; display: grid; place-items: center; color: #fff; opacity: 0.35; }
.camtoast { position: absolute; left: 50%; bottom: calc(150px + var(--navbar-clear)); transform: translateX(-50%); padding: 8px 14px; background: rgba(0, 0, 0, 0.7); color: #fff; font: var(--type-caption); white-space: nowrap; }
.storerow { grid-template-columns: repeat(4, 1fr); grid-auto-rows: 85px; }
.hero { position: relative; display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; height: 136px; padding: 14px 16px; overflow: hidden; color: #fff; }
.hero .art { position: absolute; right: 20px; top: 20px; opacity: 0.92; }
.apphead { display: flex; flex-direction: column; justify-content: flex-end; height: 176px; padding: 0 16px 16px; color: #fff; flex: none; }
.wide .btn { width: 100%; height: 48px; justify-content: center; }
.wide lc-button { width: 100%; height: 48px; }
.fieldadd { width: 100%; }
.fact { display: flex; gap: 14px; align-items: flex-start; padding: 9px 16px; }
.fact svg { margin-top: 2px; color: var(--text2); }
.optrow { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 56px; }
.joinfield { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 16px; background: var(--field); color: var(--text); font: var(--type-body); }
.joinfield .dots { letter-spacing: 0.28em; }
/* Today, three rows tall: the open items, then the day's projects as marks with their open counts, then
   the progress. It holds what the project tiles used to say, so they are gone from Start. */
.today.tall { grid-row: span 2; }
.today .add { display: grid; place-items: center; width: 28px; height: 28px; margin: -4px -4px -4px auto; background: rgba(0, 0, 0, 0.2); color: #fff; }
.today .projs { display: flex; flex-wrap: nowrap; gap: 6px; margin-top: auto; overflow: hidden; }
.today .proj { display: flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px; flex: none; white-space: nowrap; background: rgba(0, 0, 0, 0.2); font: var(--type-caption); }
.today .proj b { font-weight: 600; }
.today.tall .ft { margin-top: 8px; }
.today.tall .items { gap: 2px; margin-top: 6px; }
.today.tall .it { height: 25px; font-size: 15px; }
.do.sheetdo { margin: 0; padding: 0; background: none; }
/* Now playing: the album on the tile's left square, what plays beside it. */
.tile.np .cover { right: auto; width: 50%; }
.tile.np .live { left: calc(50% + 10px) !important; }
.tile.np .name { left: calc(50% + 10px); }
/* Suggested: the assistant's tile, 2×2 in the accent. One offer at a time: what it would do, large and
   light, and where it saw the need, as a caption; a tap opens the plan. It turns to the next offer. */
.tile.ai { display: flex; flex-direction: column; padding: 10px 10px 8px; color: #fff; }
.tile.ai .eyebrow { color: #fff; opacity: 0.85; }
.tile.ai .q { margin-top: 10px; font: 300 22px/1.15 var(--font); }
.tile.ai .why { margin-top: 6px; font: var(--type-caption); opacity: 0.85; }
.tile.ai .name { position: static; margin-top: auto; }
/* The dock row on the tile grid: Phone, the Browser, Messages and Camera, one column each; a missed
   call is a count on Phone, the new messages a count on Messages. Search is the bar's. */
.dock4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--tile-gap); height: 56px; margin: 0 16px -8px; flex: none; }
.dock4 .sq { position: relative; display: grid; place-items: center; color: #fff; }
.dock4 .sq .n { position: absolute; right: 8px; bottom: 5px; font: 300 16px/1 var(--font); }
.dock4 .field { grid-column: span 2; height: 56px; background: var(--field); }
/* A test (Nov 27): the coloured tiles are glass too, less so; the picture over their colour at a third. */
.screen.tint .tile:not(.see)::before, .screen.tint .hub::before, .screen.tint .today::before { content: ""; position: absolute; inset: 0; background: url(../assets/wallpaper-aurora.png) center / 390px 844px fixed; opacity: 0.34; }
.screen.tint .hub > *, .screen.tint .today > *, .screen.tint .tile.ai > * { position: relative; }
.screen.tint .tile.ai > .name { left: 0; bottom: 0; }
/* A test of the picture (Nov 27): the glass tiles show it sharp, with no veil, on a dark ground. */
.screen.crisp .tile.see, .screen.crisp .dock4 .sq.see { background: url(../assets/wallpaper-aurora.png) center / 390px 844px fixed !important; }
.screen.dark { background: #05070d; }
/* All glass: on the dark ground every tile is a window onto the picture, the live ones too; their
   colour stays only in their marks (the hub's squares, the projects', the album). The photo and the
   album are content, so they stay. */
/* On the dark ground the picture in each tile is dimmed, more toward the foot where the names sit,
   and the text carries a soft shadow, so the words read over the aurora's brightest curtains. */
.screen.dark .tile, .screen.dark .hub, .screen.dark .today, .screen.dark .dock4 .sq.see { background: linear-gradient(rgba(2, 4, 10, 0.22), rgba(2, 4, 10, 0.46)), url(../assets/wallpaper-aurora.png) center / 390px 844px fixed !important; }
.screen.dark .start, .screen.dark .dock4 { text-shadow: 0 1px 3px rgba(0, 0, 0, 0.6); }
/* Start, revised Nov 27: a site's tile may let the picture through (its own window of the wallpaper under
   a flat tint), with the site's colour in its mark. */
body.wall { background: linear-gradient(rgba(4, 6, 14, 0.1), rgba(4, 6, 14, 0.3)), url(../assets/wallpaper-aurora.png) center / cover; }
.tile.see, .dock4 .sq.see { background: linear-gradient(rgba(170, 230, 255, 0.13), rgba(170, 230, 255, 0.13)), url(../assets/wallpaper-aurora.png) center / 390px 844px fixed !important; }
/* A tile's count is a number, not the browser's tab counter (which shares the class name). */
.tile > .count { display: block; width: auto; height: auto; box-shadow: none; font: 300 18px/1 var(--font); right: 10px; bottom: 7px; }
/* Made apps: a plan the system shows whole before it makes or sends anything (the Do card under the
   field), the Runs app, the ask sheet, a change's banner, the Workshop's history rows. */
.do { margin: 0 16px; padding: 14px 14px 12px; background: var(--raised); }
.do .t { font: 300 26px/1.15 var(--font); }
.do .c { margin-top: 4px; font: var(--type-caption); color: var(--text2); }
.do .preview { display: flex; align-items: center; gap: 14px; margin-top: 12px; }
.do .facts { display: flex; flex-direction: column; gap: 7px; margin-top: 12px; }
.do .fact2 { display: flex; align-items: center; gap: 10px; font: var(--type-label); }
.do .fact2 svg { color: var(--text2); }
.do .acts { display: flex; gap: 8px; margin-top: 14px; }
.do .acts .btn { height: 44px; padding: 0 20px; }
.do .acts .btn.primary { flex: 1; justify-content: center; }
.runs .big { padding: 12px 16px 0; font: 300 48px/1 var(--font); letter-spacing: -0.02em; }
.runs .sub { padding: 4px 16px 10px; font: var(--type-caption); color: var(--text2); }
.runrow { display: flex; align-items: center; gap: 14px; height: 56px; padding: 0 16px; }
.runrow .day { width: 40px; font: var(--type-label); color: var(--text2); }
.runrow .km { flex: 1; font: var(--type-body); }
.runrow .m { font: var(--type-caption); color: var(--text2); }
.chart { display: flex; align-items: flex-end; gap: 6px; height: 72px; padding: 0 16px; }
.chart i { flex: 1; background: var(--raised); }
.chart i.on { background: var(--cyan); }
.days { display: flex; gap: 6px; padding: 4px 16px 8px; font: var(--type-caption); color: var(--text3); }
.days span { flex: 1; text-align: center; }
.pointed { box-shadow: inset 0 0 0 3px var(--accent); }
.hrow { display: flex; align-items: center; gap: 14px; min-height: 56px; padding: 0 16px; }
.hrow .when { margin-left: auto; font: var(--type-caption); color: var(--text3); flex: none; }
.this { display: flex; align-items: center; gap: 8px; margin: 8px 0 14px; font: var(--type-caption); color: var(--text2); }
.this i { width: 12px; height: 12px; flex: none; box-shadow: inset 0 0 0 2px var(--accent); }
/* The mustache lock: the boot splash's cobalt and cream, the clock as a poster, the mustache to slide. */
.mu { background: #2457c5; --text: #f3ead8; --text2: rgba(243, 234, 216, 0.9); --text3: rgba(243, 234, 216, 0.9); color: var(--text); --mu-ground: #2457c5; }
.mu-mark { display: block; fill: currentColor; }
.mu-boot { position: absolute; inset: 0; display: grid; place-items: center; }
.mu-face { flex: 1; display: flex; flex-direction: column; padding: 36px 24px 0; }
.mu-date { font: 600 11px/1 var(--font); letter-spacing: 0.14em; text-transform: uppercase; color: var(--text2); }
.mu-clock { margin: 16px 0 0 -10px; font: 300 184px/0.84 var(--font); letter-spacing: -0.05em; font-feature-settings: "tnum"; }
.mu-clock span { display: block; }
.mu-glance { display: grid; grid-template-columns: 88px 1fr; gap: 16px 12px; margin: auto 0 36px; align-items: baseline; }
.mu-glance dt { font: 600 11px/1.5 var(--font); letter-spacing: 0.14em; text-transform: uppercase; color: var(--text2); }
.mu-glance dd { margin: 0; font: 400 16px/1.4 var(--font); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mu-glance dd small { font-size: 14px; color: var(--text2); }
/* What is playing, when something is: the song on the line's column, a thin line of how far it is with
   the time left, and the three controls under it, numbers and glyphs in the cream. */
.mu-glance dd.mu-music { min-width: 0; white-space: normal; overflow: visible; }
.mu-song { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mu-secbars { margin-top: 10px; }
.mu-secday { margin-top: 6px; font: 400 13px/1.3 var(--font); color: var(--text2); }
.mu-progress { display: flex; align-items: center; gap: 10px; margin-top: 10px; font: 400 13px/1 var(--font); color: var(--text2); font-feature-settings: "tnum"; }
.mu-progress .line { flex: 1; height: 2px; background: rgba(243, 234, 216, 0.3); }
.mu-progress .line i { display: block; height: 100%; background: var(--text); }
.mu-controls { display: flex; align-items: center; gap: 8px; margin: 6px 0 0 -10px; }
.mu-controls span { display: grid; place-items: center; width: 44px; height: 44px; }
.mu-controls .pp { width: 52px; height: 52px; }
.mu-slide { position: relative; height: 64px; margin: 0 24px 44px; flex: none; }
.mu-handle { position: absolute; left: 0; top: 0; width: 84px; height: 64px; display: flex; align-items: center; }
.mu-hint { position: absolute; left: 84px; right: 56px; top: 0; height: 64px; display: flex; align-items: center; justify-content: center; font: 400 14px/1 var(--font); color: var(--text2); }
.mu-slide.sliding .mu-hint { visibility: hidden; }
.mu-lock { position: absolute; right: 0; top: 6px; width: 52px; height: 52px; display: grid; place-items: center; color: var(--text); }
.mu-lock.ready, .mu-lock.docked { background: var(--text); color: var(--mu-ground); }
.mu-slide.sliding .mu-handle { left: 132px; transform: rotate(-7deg); }
.mu.leaving .mu-face { opacity: 0.6; }
.mu.lifting .mu-face { opacity: 0.3; transform: translateY(-28px); }
.mu-pintop { display: flex; flex-direction: column; align-items: center; gap: 16px; padding-top: 52px; }
.mu-pintime { font: 300 34px/1 var(--font); letter-spacing: -0.02em; }
.mu-dots { display: flex; justify-content: center; gap: 18px; margin: 34px 0 0; }
.mu-dots i { width: 12px; height: 12px; box-shadow: inset 0 0 0 2px var(--text); }
.mu-dots i.on { background: var(--text); }
.mu-pad { display: grid; grid-template-columns: repeat(3, 1fr); margin: auto 24px 0; }
.mu-key { height: 78px; display: grid; place-items: center; font: 300 36px/1 var(--font); }
.mu-key svg { width: 28px; height: 28px; }
.mu-cancel { text-align: center; padding: 18px 0 40px; font: 400 15px/1 var(--font); }
.lookpick { display: flex; gap: 12px; padding: 12px 16px 4px; }
.lookpick .look { flex: 1; display: flex; flex-direction: column; gap: 8px; font: var(--type-label); }
.lookpick .thumb { position: relative; width: 104px; height: 225px; overflow: hidden; }
.lookpick .thumb > .scaled { position: absolute; left: 0; top: 0; width: 390px; height: 844px; transform: scale(0.2667); transform-origin: 0 0; }
.lookpick .look.on .thumb::after { content: ""; position: absolute; inset: 0; box-shadow: inset 0 0 0 3px var(--accent); }
.lookpick .look .check { position: absolute; right: 0; top: 0; z-index: 2; display: grid; place-items: center; width: 24px; height: 24px; background: var(--accent); color: #fff; }
.look-time { position: absolute; inset: 0; background: #000; color: #eef0f4; display: flex; flex-direction: column; align-items: center; padding-top: 220px; gap: 12px; }
.look-time .t { font: 300 120px/1 var(--font); letter-spacing: -0.04em; }

/* The mustache home (Dec 3): the lock's ground and ink on the other side of the lock. A: the lock
   opened, its lines staying as doors and the pinned apps as words; B: poster words; C: the grid
   recoloured. The dock is four glyphs in the ink; the bar is the shell's, as everywhere. */
.mh-face { flex: 1; display: flex; flex-direction: column; min-height: 0; padding: 28px 24px 0; }
.mh-hi { margin: 10px 0 0 -1px; font: 300 34px/1.1 var(--font); letter-spacing: -0.01em; }
.mh .mu-glance { margin: 26px 0 0; gap: 14px 12px; }
.mh-pages { display: flex; gap: 24px; width: max-content; margin-top: auto; padding-bottom: 6px; }
.mh-pages.second { transform: translateX(-340px); }
.mh-apps { display: grid; grid-template-columns: 150px 150px; gap: 0 16px; width: 316px; flex: none; align-content: start; }
.mh-app { display: flex; align-items: center; gap: 12px; height: 48px; font: 400 16px/1.2 var(--font); white-space: nowrap; overflow: hidden; }
.mh-app .clip { overflow: hidden; text-overflow: ellipsis; }
.mh-app small { font-size: 13px; color: var(--text2); }
.mh-app .sq { display: grid; place-items: center; width: 24px; height: 24px; flex: none; color: #fff; }
.mh-app .sq b { font: 700 13px/1 var(--font); }
.mh-app .g { display: grid; place-items: center; width: 24px; height: 24px; flex: none; }
.mh-app .g b { font: 600 18px/1 var(--font); }
.mh-dock { display: flex; justify-content: space-around; align-items: center; height: 56px; margin: 0 16px -8px; flex: none; }
.mh-dock span { display: flex; align-items: center; gap: 7px; height: 44px; padding: 0 10px; font: 300 17px/1 var(--font); }
/* B: every pinned app a big light word, its live state as a caption; fewer apps, each a poster. */
.mh-poster { display: flex; flex-direction: column; gap: 9px; margin-top: 18px; }
.mh-word span { display: block; font: 300 36px/1.05 var(--font); letter-spacing: -0.02em; }
.mh-word small { display: block; margin-top: 1px; font: 400 13px/1.3 var(--font); color: var(--text2); }
/* C: Start's grid as it is, every surface in the ink at steps of opacity on the ground; photos and
   covers stay (they are content), everything the system draws loses its colour. */
.mh-tiles .tiles, .mh-tiles .tiles * { color: var(--text) !important; }
.mh-tiles .tile, .mh-tiles .hub, .mh-tiles .today, .mh-tiles .tile.ai, .mh-tiles .tile.np { background: rgba(243, 234, 216, 0.16) !important; }
.mh-tiles .tile.see { background: rgba(243, 234, 216, 0.08) !important; }
.mh-tiles .appct { background: rgba(243, 234, 216, 0.1) !important; }
.mh-tiles .appct .sq, .mh-tiles .proj { background: rgba(243, 234, 216, 0.18) !important; }
.mh-tiles .pdot, .mh-tiles .today .bar i, .mh-tiles .today .ft .bar i { background: var(--text) !important; }
.mh-tiles .today .bar, .mh-tiles .today .ft .bar { background: rgba(243, 234, 216, 0.25) !important; }
.mh-tiles .dock4 .sq { color: var(--text) !important; }
.mh-tiles .dock4 .sq.see { background: rgba(243, 234, 216, 0.08) !important; }
/* The unlock mid-way (A): the clock shrinking into the status bar's time, the greeting arriving under it,
   the lines where they were, the apps rising in, the foot's mustache on its way to the bar. */
.mh-clockgo { margin: 8px 0 0 -3px; font: 300 72px/0.9 var(--font); letter-spacing: -0.04em; opacity: 0.55; font-feature-settings: "tnum"; }
.mh-clockgo span { display: inline; }
.mh-clockgo span + span { margin-left: 10px; }
.mh.opening .mh-hi { opacity: 0.45; }
.mh.opening .mh-pages { opacity: 0.4; transform: translateY(14px); }
.mh.opening .mh-dock { opacity: 0.4; }
.mh-foot-go { position: absolute; left: 24px; right: 24px; bottom: 44px; height: 64px; display: flex; align-items: center; opacity: 0.7; }
.mh-foot-go .mu-mark { margin-left: 86px; }
.mh.opening .navbar .nb:nth-child(2) { opacity: 0.35; }

/* Themes and layouts (Dec 3): every theme as a class; a screen inside one reads its roles, the
   Mustache looks included (their own colours give way to the theme's). */
${themeClasses()}
.themed.mu { background: var(--ground); --mu-ground: var(--ground); color: var(--text); }
.themed .tile.ai { color: var(--on-accent); }
.themed .tile.ai .eyebrow, .themed .tile.ai .name { color: var(--on-accent) !important; }
.themed .mu-lock.ready, .themed .mu-lock.docked { background: var(--text); color: var(--ground); }
.themed .tile.see, .themed .dock4 .sq.see { background: color-mix(in srgb, var(--text) 8%, transparent) !important; }
.mh-g { display: grid; place-items: center; width: 24px; height: 24px; flex: none; color: var(--text); }
.mh-g b { font: 600 17px/1 var(--font); }
.lookcards { display: flex; gap: 12px; padding: 12px 16px 4px; }
.lookcards .look { flex: 1; display: flex; flex-direction: column; gap: 8px; font: var(--type-label); }
.lookcards .thumb { position: relative; width: 104px; height: 225px; overflow: hidden; }
.lookcards .thumb > .scaled { position: absolute; left: 0; top: 0; width: 390px; height: 844px; transform: scale(0.2667); transform-origin: 0 0; }
.lookcards .look.on .thumb::after { content: ""; position: absolute; inset: 0; box-shadow: inset 0 0 0 3px var(--accent); }
.lookcards .look .check { position: absolute; right: 0; top: 0; z-index: 2; display: grid; place-items: center; width: 24px; height: 24px; background: var(--accent); color: var(--on-accent); }
.lookcards .soon { display: grid; place-items: center; height: 100%; background: var(--surface); color: var(--text3); font: var(--type-label); }
.swatches { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; padding: 12px 16px 4px; }
.swatch { display: flex; flex-direction: column; gap: 6px; font: var(--type-caption); color: var(--text2); }
.swatch .sw { position: relative; height: 44px; display: grid; place-items: center; font: 300 22px/1 var(--font); }
.swatch.on .sw::after { content: ""; position: absolute; inset: -3px; box-shadow: 0 0 0 2px var(--accent); }
.seg { display: flex; background: var(--field); }
.seg span { height: 34px; padding: 0 11px; display: grid; place-items: center; font: var(--type-label); color: var(--text2); white-space: nowrap; }
.seg span.on { background: var(--accent); color: var(--on-accent); font-weight: 600; }
.optrow2 { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 16px 4px; padding: 10px 14px; background: var(--raised); }
.optrow2 .caption { color: var(--text2); }
/* The website (trycarlos.dev): its teal and espresso, the live phone, its controls under it. */
.web { position: absolute; inset: 0; background: #0abfbc; color: #29221f; display: grid; grid-template-columns: 420px 1fr; gap: 48px; padding: 48px 64px; }
.web .phonebox { display: flex; flex-direction: column; gap: 14px; }
.web .frame { width: 285px; height: 599px; padding: 6px; border: 1.5px solid #29221f; }
.web .frame .scaledphone { position: relative; width: 270px; height: 584px; overflow: hidden; }
.web .frame .scaledphone > div { position: absolute; left: 0; top: 0; width: 390px; height: 844px; transform: scale(0.6923); transform-origin: 0 0; }
.web .live { font: 600 11px/1 var(--font); letter-spacing: 0.14em; text-transform: uppercase; display: flex; align-items: center; gap: 8px; }
.web .live i { width: 8px; height: 8px; background: #fc354c; }
.web .ctl { display: flex; flex-direction: column; gap: 8px; width: 284px; }
.web .ctl .ey { font: 600 11px/1 var(--font); letter-spacing: 0.14em; text-transform: uppercase; }
.web .ctl .sws { display: flex; gap: 6px; flex-wrap: wrap; }
.web .ctl .sws span { width: 28px; height: 28px; display: grid; place-items: center; font: 300 13px/1 var(--font); }
.web .ctl .sws span.on { outline: 2px solid #29221f; outline-offset: 2px; }
.web .ctl .segs { display: flex; border: 1.5px solid #29221f; }
.web .ctl .segs span { flex: 1; height: 34px; display: grid; place-items: center; font: 600 12px/1 var(--font); }
.web .ctl .segs span.on { background: #29221f; color: #0abfbc; }
.web .ctl .segs span.soon { color: rgba(41, 34, 31, 0.45); }
.web .pitch { display: flex; flex-direction: column; justify-content: flex-start; gap: 18px; padding-top: 150px; }
.web .pitch .h1 { margin: 0; font: 300 52px/1.05 var(--font); color: #29221f; }
.web .pitch .h1 b { display: block; font-weight: 700; }
.web .pitch .p { margin: 0; max-width: 460px; font: 400 16px/1.55 var(--font); }

/* Edge to edge (Dec 3): an app runs to the bottom edge; the bar floats over its content, which
   scrolls on behind it; a list ends with the bar's room; fixed controls sit above the bar. The
   buttons read over anything on a soft scrim: the theme's ground over the shell's apps, a neutral
   dark one over a site, whose colours carlOS cannot know. */
.screen.e2e { padding-bottom: 0; }
.e2e .endroom { height: var(--navbar-clear); flex: none; }
.navscrim { position: absolute; left: 0; right: 0; bottom: 0; height: 112px; z-index: 29; pointer-events: none; background: linear-gradient(color-mix(in srgb, var(--ground) 0%, transparent), color-mix(in srgb, var(--ground) 88%, transparent) 70%); }
.e2e .navbar.onsite .nb { color: #fff; }
.e2e .cmdbar.touch.above { margin-bottom: var(--navbar-clear); box-shadow: none; padding-bottom: 6px; height: 70px; }
.hn { flex: 1; overflow: hidden; background: #f6f6ef; color: #000; font: 13px/1.35 Verdana, sans-serif; }
.hn .top { display: flex; align-items: center; gap: 8px; height: 30px; padding: 0 6px; background: #ff6600; }
.hn .top b { display: grid; place-items: center; width: 18px; height: 18px; border: 1px solid #fff; color: #fff; font-size: 12px; }
.hn ol { margin: 0; padding: 8px 10px 0 34px; }
.hn li { margin-bottom: 9px; }
.hn li small { display: block; color: #828282; font-size: 11px; }

/* Security (Dec 4): one app for the phone's doors and the servers the person runs. Calm: counts sit
   in the ordinary text steps, the app's olive is its square, and only a server that needs the person
   gets the warning colour, never red. */
.secrow { display: flex; align-items: center; gap: 14px; min-height: 56px; padding: 0 16px; }
.secrow .sq { display: grid; place-items: center; width: 40px; height: 40px; flex: none; color: #fff; }
.secrow .grow { min-width: 0; }
.secrow .val { margin-left: auto; flex: none; text-align: right; font: var(--type-caption); color: var(--text2); }
.secrow .val b { display: block; font: 400 15px/1.2 var(--font); color: var(--text); }
.setrow .val { margin-left: auto; flex: none; text-align: right; font: var(--type-caption); color: var(--text2); }
.setrow .val b { display: block; font: 400 15px/1.2 var(--font); color: var(--text); }
.secsec { margin: 16px 16px 4px; }
.approw { display: flex; align-items: center; gap: 14px; height: 64px; padding: 0 16px; }
.approw .sq { display: grid; place-items: center; width: 44px; height: 44px; flex: none; color: #fff; font: 600 17px/1 var(--font); }
.approw .grow { min-width: 0; }
.approw .host { color: var(--text2); font: var(--type-caption); }
.hostrow { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 0 16px; }
.hostrow .grow { min-width: 0; }
.hostrow .rule { flex: none; width: 74px; text-align: right; font: var(--type-label); color: var(--text2); }
.hostrow .rule.allowed { color: var(--secure); }
.hostrow .rule.redirected { color: var(--warning); }
.hostrow .rule.faked { color: var(--text3); }
.jailrow { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 0 16px; }
.jailrow .grow { min-width: 0; }
.jailrow .n { flex: none; text-align: right; font: var(--type-caption); color: var(--text2); }
.jailrow .n b { font: 400 15px/1.2 var(--font); color: var(--text); }
.srvrow { display: flex; align-items: center; gap: 14px; min-height: 76px; padding: 0 16px; }
.srvrow .sq { display: grid; place-items: center; width: 44px; height: 44px; flex: none; color: #fff; }
.srvrow .grow { min-width: 0; }
.srvrow .host { color: var(--text3); font: var(--type-caption); }
.srvrow .svc { color: var(--text2); font: var(--type-caption); }
.state { width: 10px; height: 10px; flex: none; background: var(--text); }
.state.need { background: #f0a30a; }
.devrow { display: flex; align-items: center; gap: 14px; min-height: 56px; padding: 0 16px; }
.devrow .grow { min-width: 0; }
.devrow .act { flex: none; font: var(--type-label); color: var(--text2); }
.bigrow { display: flex; align-items: flex-start; gap: 14px; min-height: 100px; padding: 14px 16px; background: var(--raised); }
.bigrow + .bigrow { margin-top: 4px; }
.bigrow .grow { min-width: 0; }
.bigrow .nm { font: 300 20px/1.2 var(--font); }
.bigrow .radio { margin-top: 2px; }
.pfapps { display: flex; gap: 4px; margin-top: 10px; }
.pfapps span { display: grid; place-items: center; width: 28px; height: 28px; color: #fff; }
/* The Security tile is Suggested's shape in the app's olive, its words white on any theme. */
.tile.sec { display: flex; flex-direction: column; padding: 10px 10px 8px; color: #fff; }
.tile.sec .eyebrow { color: #fff; opacity: 0.85; }
.tile.sec .q { margin-top: 10px; font: 300 22px/1.15 var(--font); }
.tile.sec .why { margin-top: 6px; font: var(--type-caption); opacity: 0.85; }
.tile.sec .name { position: static; margin-top: auto; color: #fff !important; }
.dash { padding: 12px 16px 0; }
.dash-hero { display: flex; align-items: flex-end; gap: 14px; margin-bottom: 14px; }
.dash-fig { font: 300 56px/0.9 var(--font); letter-spacing: -0.02em; }
.dash-hero .caption { padding-bottom: 2px; }
.dash-axis { display: flex; justify-content: space-between; margin-top: 6px; font: var(--type-caption); color: var(--text3); }
.dash-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin-top: 18px; }
.dash-cell { display: flex; align-items: center; gap: 12px; height: 56px; padding: 0 14px; background: var(--raised); }
.dash-cell .eyebrow { margin: 0; }
.dash-v { margin-top: 3px; font: var(--type-body); }
.dash-h { margin: 20px 0 8px; }
.dash-hb { margin-bottom: 10px; }
.dash-hbl { display: flex; justify-content: space-between; gap: 12px; font: var(--type-caption); color: var(--text2); }
.dash-hbl span:last-child { color: var(--text); }
.dash-track { height: 6px; margin-top: 5px; background: rgba(243, 234, 216, 0.16); }
.dash-track i { display: block; height: 100%; background: var(--text); }
.dash-srv { display: flex; align-items: center; gap: 12px; height: 40px; }
.dash-srvn { display: flex; align-items: center; gap: 8px; width: 118px; flex: none; font: var(--type-caption); }
.dash-srvt { margin-left: auto; font: var(--type-caption); color: var(--text2); white-space: nowrap; }
.web.secweb { grid-template-columns: 300px 420px 1fr; gap: 40px; }
.secweb .phonebox { align-items: center; }
.secweb .pitch { padding-top: 120px; }
.secweb .side { padding-top: 120px; }
.secweb .side .h2 { margin: 0 0 10px; font: 300 34px/1.1 var(--font); }
.secweb .side .p { margin: 0; max-width: 320px; font: 400 15px/1.55 var(--font); }
.secweb .side .facts { display: flex; flex-direction: column; gap: 10px; margin-top: 18px; font: 600 12px/1.2 var(--font); letter-spacing: 0.04em; }

`;


// The mustache lock's pieces: the mark (the brand's own geometry), the face and its foot.
const mustache = (w, extra = "") => `<svg class="mu-mark" viewBox="6 76 244 102" width="${w}" ${extra} aria-hidden="true"><path d="M128 114 C136 104 146 101 156 102 C170 104 182 116 195 127 C205 135 217 133 223 124 C229 114 228 99 217 93 C209 89 199 90 192 96 C199 84 214 79 228 83 C242 88 247 106 243 124 C239 146 224 161 200 168 C180 174 160 175 146 172 C138 170 132 165 128 158 Z M 128 114 C 120 104 110 101 100 102 C 86 104 74 116 61 127 C 51 135 39 133 33 124 C 27 114 28 99 39 93 C 47 89 57 90 64 96 C 57 84 42 79 28 83 C 14 88 9 106 13 124 C 17 146 32 161 56 168 C 76 174 96 175 110 172 C 118 170 124 165 128 158 Z"/></svg>`;
const muRows = [["Messages", "Ana, João <small>· 3 new</small>"], ["Next", "Book the flat <small>· 14:00</small>"], ["Weather", "27° clear <small>· Rio</small>"], ["Playing", "Águas de Março <small>· Elis &amp; Tom</small>"]];
const muMusic = (playing = true) => `<div class="mu-song">Águas de Março <small>· Elis &amp; Tom</small></div><div class="mu-progress"><span class="line"><i style="width:38%"></i></span><span>-2:41</span></div><div class="mu-controls"><span aria-label="Previous">${icon("prev", 22)}</span><span class="pp" aria-label="${playing ? "Pause" : "Play"}">${playing ? `<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" style="display:block"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>` : `<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" style="display:block"><path d="M7 5l12 7-12 7z"/></svg>`}</span><span aria-label="Next">${icon("next", 22)}</span></div>`;
const muRowsMusic = (playing = true) => [["Messages", "Ana, João <small>· 3 new</small>"], ["Next", "Book the flat <small>· 14:00</small>"], [playing ? "Playing" : "Paused", muMusic(playing)]];
const muRowsCounts = [["Messages", "3 new"], ["Next", "2 left today"], ["Weather", "27° clear <small>· Rio</small>"]];
const muFoot = (state = "") => `<div class="mu-slide ${state}" role="button" aria-label="Unlock">${state === "docked" ? "" : `<span class="mu-handle">${mustache(76)}</span>`}<span class="mu-hint">${state === "docked" ? "" : "Slide to unlock"}</span><span class="mu-lock ${state === "sliding" ? "ready" : state}">${state === "docked" ? mustache(36) : icon("lock", 24)}</span></div>`;
const muFace = (rows = muRows) => `<div class="mu-face"><div class="mu-date">Wednesday · 2 December</div><div class="mu-clock"><span>14</span><span>32</span></div><dl class="mu-glance">${rows.map(([key, value]) => `<dt>${key}</dt><dd${value.includes("mu-song") ? ' class="mu-music"' : ""}>${value}</dd>`).join("")}</dl></div>`;
const muScreen = ({ rows = muRows, foot = "", cls = "" } = {}) => `<div class="screen nobar mu ${cls}">${statusBar({ time: "" })}${muFace(rows)}${muFoot(foot)}</div>`;

const favicon = (t) => `<span class="fav" style="background:${t.fav[0]};color:${t.fav[2]};${t.fav[3] ?? ""}">${t.fav[1] || icon("github", 11)}</span>`;
const backspaceKey = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 6H9l-6 6 6 6h12z"/><path d="M13 9.5l5 5M18 9.5l-5 5"/></svg>`;
const shiftKey = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 4l7 8h-4v7H9v-7H5z"/></svg>`;
const enterKey = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 6v7H6"/><path d="M10 9l-4 4 4 4"/></svg>`;
const suggestions = (words) => `<div class="sugg">${words.map((w, i) => `<span${i === 1 ? ' class="best"' : ""}>${w}</span>`).join("")}</div>`;
const keyboard = `<div class="keys">${suggestions(["", "", ""])}<div class="kr">${"qwertyuiop".split("").map((c) => `<span class="k">${c}</span>`).join("")}</div><div class="kr in">${"asdfghjkl".split("").map((c) => `<span class="k">${c}</span>`).join("")}</div><div class="kr"><span class="k w">${shiftKey}</span>${"zxcvbnm".split("").map((c) => `<span class="k">${c}</span>`).join("")}<span class="k w">${backspaceKey}</span></div><div class="kr"><span class="k w">&amp;123</span><span class="k">,</span><span class="k sp">space</span><span class="k">.</span><span class="k go">${enterKey}</span></div></div>`;
const wiki = `<div class="wk"><div class="bar">${icon("list", 20)}<span class="logo">W<small>IKIPEDIA</small></span><span style="flex:1"></span>${icon("search", 20)}</div><div class="body"><h1>Linux</h1><div class="tabsw"><b>Article</b><span>Talk</span><span style="margin-left:auto">166 languages</span></div><p><b>Linux</b> is a family of <a>free and open-source</a> <a>Unix-like</a> operating systems based on the <a>Linux kernel</a>, first released on 17 September 1991 by <a>Linus Torvalds</a>.</p><div class="box"><div><span>Developer</span><a>Linus Torvalds</a></div><div><span>Initial release</span><span>17 September 1991</span></div><div><span>Kernel type</span><a>Monolithic</a></div></div><p>Linux is typically <a>packaged</a> as a <a>distribution</a>, which includes the kernel alongside supporting system software.</p></div></div>`;
const urlbar = `<div class="urlbar"><span class="nb">${icon("left", 20)}</span>${field({ icon: "lock", value: "en.wikipedia.org", touch: true, extra: 'style="flex:1;height:44px"', trailing: `<span class="badge">${icon("shield", 12)}12</span>` })}<span class="nb"><span class="count">4</span></span><span class="nb">${icon("more", 20)}</span></div>`;
const backspace = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 6H9l-6 6 6 6h12z"/><path d="M13 9.5l5 5M18 9.5l-5 5"/></svg>`;

// A long press on a letter: its accents in a row above it, the one under the finger lit.
const keyboardPress = keyboard.replace(suggestions(["", "", ""]), suggestions(["dias", "dia", "disse"])).replace('<span class="k">a</span>', '<span class="k press">a<span class="preview">a</span></span>');
const keyboardAccents = keyboard.replace('<span class="k">e</span>', `<span class="k held">e<span class="accents">${["é", "è", "ê", "ë"].map((c, i) => `<span${i === 0 ? ' class="on"' : ""}>${c}</span>`).join("")}</span></span>`);

const powerRow = (i, title, text) => `<div class="powerrow">${icon(i, 22)}<div><div>${title}</div>${text ? `<div class="caption">${text}</div>` : ""}</div></div>`;

// The store: web apps from a reviewed catalogue, installed as apps of their own.
const storeTile = (e, extra = {}) => tile({ ...e.t, textStyle: e.t.textStyle ?? (e.t.text ? "font-size:40px" : ""), name: e.name, ...extra });
const storeHead = (on) => `<div class="head"><div class="eyebrow">Store</div>${pivots(["discover", "categories", "installed"], on)}</div>`;
const shelf = (cat) => `<div class="eyebrow" style="margin:16px 0 8px">${shelves.find(([c]) => c === cat)[1]}</div><div class="tiles storerow">${store.filter((e) => e.cat === cat).slice(0, 4).map((e) => storeTile(e)).join("")}</div>`;
const fact = (i, title, text) => `<div class="fact">${glyph(i, 20)}<div><div>${title}</div><div class="caption">${text}</div></div></div>`;
const whatsappPage = `<div class="screen">${statusBar({ style: "background:#128c4a;color:#fff" })}<div class="apphead" style="background:#128c4a">${glyph("whatsapp", 52)}<div style="font:300 34px/1.1 var(--font);margin-top:12px">WhatsApp</div><div class="caption" style="color:rgba(255,255,255,.8)">web.whatsapp.com · Messaging</div></div><div class="wide" style="padding:16px 16px 10px">${button("Install", { primary: true, touch: true })}</div><div class="caption" style="padding:0 16px 6px;font:var(--type-body);color:var(--text2)">Your chats and calls, from the account on your phone: link it once with its QR code.</div>${fact("phone", storeKinds.adapter, "An adapter lays it out for a phone: one pane at a time, a back button. Layout only: it never reads your messages.")}${fact("bell", "Notifications", "New messages on its tile and in quick settings.")}${fact("shield", "Tested", "Redmi Note 9 Pro Max · 21 November · works")}${fact("github", "From", "carlOS/apps, reviewed in the open")}<div style="flex:1"></div>${navbar()}</div>`;
const optRow = (title, text, on) => `<div class="optrow"><div><div>${title}</div><div class="caption">${text}</div></div>${toggle(on)}</div>`;
const installSheet = `<div class="scrim"></div><div class="sheet" style="padding:0 20px var(--navbar-clear)"><div class="grip"></div><div class="title">Install WhatsApp</div><div class="caption" style="margin:6px 0 14px">It opens as an app of its own, logged in as it is in the browser.</div><div class="tiles" style="grid-template-columns:repeat(4,85px);grid-auto-rows:85px;margin-bottom:6px">${tile({ size: "s2", bg: "#128c4a", g: "whatsapp", name: "WhatsApp" })}</div>${optRow("Pin to Start", "Its tile, live with new messages", true)}${optRow("Notifications", "Banners, and the list in quick settings", true)}${optRow(storeKinds.adapter, "The adapter from carlOS", true)}<div class="row" style="gap:8px;margin:14px 0 18px">${button("Cancel", { touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}${button("Install", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}</div></div>`;
const storeMark = (e) => `<span class="kind" style="background:${e.t.bg};color:${e.t.ink ? "#15171c" : "#fff"}">${e.t.g ? glyph(e.t.g, 22) : `<b style="font-size:${e.t.text.length > 2 ? 11 : 20}px">${e.t.text}</b>`}</span>`;
const installedRow = (e, sub) => `<div class="lrow rich">${storeMark(e)}<div class="grow"><div class="clip" style="font:var(--type-body)">${e.name}</div><div class="caption clip">${sub}</div></div></div>`;
const byId = (id) => store.find((e) => e.id === id);

// Today and the projects: what the day holds, at the top of Start and on the lock screen.
const projectOf = (id) => projects.find((p) => p.id === id);
const doneCount = today.filter((t) => t.done).length;
const todayItem = (t) => {
  const p = t.p ? projectOf(t.p) : null;
  const meta = t.time ? (t.go ? `${t.time} · ${t.go}` : t.time) : p ? `<span class="pdot" style="background:${p.color}"></span>${p.name}` : "";
  return `<div class="it"><span class="box"></span><span class="t">${t.title}</span><span class="m">${meta}</span></div>`;
};
const todayFoot = (text) => `<div class="ft"><span class="bar"><i style="width:${Math.round((doneCount / today.length) * 100)}%"></i></span>${text}</div>`;
const todayTile = () => `<div class="today"><div class="hd"><span class="eyebrow" style="color:#fff">Today</span><span class="when">Sun 22 · ${icon("sun", 14)}27°</span></div><div class="items">${today.filter((t) => !t.done).slice(0, 4).map(todayItem).join("")}</div>${todayFoot(`${doneCount} of ${today.length} done`)}</div>`;
const todayLocked = () => `<div class="today glass"><div class="hd">${icon("lock", 16)}<span class="when">Sunday, 22 November · ${icon("sun", 14)}27° Rio</span></div><div class="clock">14:32</div>${todayFoot(`${doneCount} of ${today.length} · next: ${today.find((t) => !t.done).title}`)}</div>`;

// The Tasks app: its places, a task's row, a project's row.
const tasksHead = (on) => `<div class="head"><div class="eyebrow">Tasks</div>${pivots(["today", "projects", "duties"], on)}</div>`;
const taskRow = (t, { showProject = true } = {}) => {
  const p = t.p ? projectOf(t.p) : null;
  const meta = t.time ? `${t.duty ? icon("repeat", 14) : ""}${t.time}` : p && showProject ? `<span class="pdot" style="background:${p.color}"></span>${p.name}` : "";
  return `<div class="trow${t.done ? " done" : ""}"><span class="tb">${t.done ? icon("check", 16) : ""}</span><span class="tt clip">${t.title}</span><span class="tm">${meta}</span></div>`;
};
const projectRow = (p) => `<div class="prow"><span class="sq" style="background:${p.color}">${p.open}</span><div class="grow" style="min-width:0"><div style="font:var(--type-body)">${p.name}</div><div class="caption clip">next: ${p.next}</div></div><span class="caption" style="display:flex;align-items:center;gap:4px">${icon("lock", 13)}${p.lock}</span></div>`;
const tasksProgress = `<div class="tprog"><span class="bar"><i style="width:${Math.round((doneCount / today.length) * 100)}%"></i></span>${doneCount} of ${today.length} done</div>`;
const carlosTasks = [
  { title: "Lock screen on the phone", done: true },
  { title: "Tasks: the app and Today on Start" },
  { title: "Store: install a web app" },
  { title: "Borderless window, no Esc notice" },
  { title: "Calls: the dialer" },
];
const duties = [
  { title: "Run 5 km", time: "07:00", streak: 12, done: true },
  { title: "Standup", time: "10:00", days: "weekdays", streak: 31, done: true },
  { title: "Inbox to zero", streak: 4 },
  { title: "Read 30 minutes", time: "21:00", streak: 9 },
  { title: "Water the plants", days: "Mon, Thu", streak: 6 },
];
const dutyRow = (d) => `<div class="trow${d.done ? " done" : ""}"><span class="tb">${d.done ? icon("check", 16) : ""}</span><div class="grow" style="min-width:0"><div class="tt clip">${d.title}</div><div class="caption">${d.days ?? "every day"}${d.time ? " · " + d.time : ""} · ${d.streak} days in a row</div></div></div>`;
const reminderBanner = `<div class="banner reminder"><span class="app-icon" style="width:40px;height:40px;background:var(--crimson)">${glyph("tasks", 20)}</span><div class="grow"><div class="eyebrow">Tasks · duty · 21:00</div><div class="title" style="margin-top:2px">Read 30 minutes</div><div class="acts">${button("Done", { primary: true, touch: true })}${button("In 10 min", { touch: true })}</div></div></div>`;

const meTile = () => tile({ size: "s4", photo: "../assets/profile.jpg", name: "Jane" });
const tasksStripLocked = () => `<div class="tasks4 glass"><div class="th"><span class="eyebrow">Today</span><span class="bar"><i style="width:${Math.round((doneCount / today.length) * 100)}%"></i></span>${doneCount} of ${today.length} done</div><div class="it"><span class="t">next: ${today.find((t) => !t.done).title}</span><span class="m"><span class="pdot" style="background:${projectOf("lisbon").color}"></span>Lisbon trip</span></div></div>`;
const timeTile = () => `<div class="timetile"><span class="lockmark">${icon("lock", 16)}</span><div class="clock">14:32</div><div class="caption" style="color:#fff">Sunday, 22 November</div><div class="caption" style="color:rgba(255,255,255,.8);display:flex;align-items:center;gap:6px;margin-top:2px">${icon("sun", 14)}27° · Rio de Janeiro</div></div>`;

// The messages hub: SMS, WhatsApp, Instagram and any other app that brings messages, in one tile.
const hubApps = [["#00807e", "messages", 2], ["#128c4a", "whatsapp", 3], ["#c13584", "instagram", 1]];
const appCounts = () => hubApps.map(([c, g, n]) => `<span class="appct"><span class="sq" style="background:${c}">${glyph(g, 16)}</span>${n}</span>`).join("");
const hubTile = () => `<div class="hub"><span class="eyebrow" style="color:#fff">Messages · 6 new</span><div class="from"><span style="display:grid;place-items:center;width:18px;height:18px;background:#128c4a">${glyph("whatsapp", 12)}</span>Mãe<span class="ago">2 min</span></div><div class="hubmsg">Chegou bem? Me liga quando puder</div><div class="apps">${appCounts()}</div></div>`;
const hubStrip = () => `<div class="hubstrip"><span class="eyebrow" style="color:#fff;margin-right:4px">Messages</span><span class="big">6 new</span><span style="flex:1"></span>${appCounts()}</div>`;

// The Camera app: the viewfinder (a stand-in picture here) and the controls on a dark band.
const viewfinder = ({ shot = false } = {}) => `<div class="screen nobar" style="padding-bottom:0"><div class="cam" style="background-image:url(../assets/wallpaper-dawn.png)"></div>${statusBar({ style: "background:transparent;color:#fff" })}<div class="camtop"><span class="camchip">${icon("camera", 14)}Macro · 5 MP</span></div>${shot ? `<div class="camtoast">Saved to Pictures</div>` : ""}<div class="camband"><span class="lastshot" style="${shot ? "background-image:url(../assets/wallpaper-dawn.png)" : ""}"></span><span class="shutter"><i></i></span><span class="camside">${icon("reload", 24)}</span></div>${navbar()}</div>`;

// Stand-in photos: skies, sea, leaves, a sunset, a night street and a desk lamp, as gradients.
const photoLooks = [
  "linear-gradient(#7aa6d6, #cfe0ef 55%, #6b8f5a 56%, #3f5f36)",
  "linear-gradient(#f4b26b, #e0785a 50%, #2a3550 51%, #1b2236)",
  "radial-gradient(circle at 30% 30%, #9fd18a, #3f7d3a 60%, #1f3d1d)",
  "linear-gradient(#bfe3f5, #5aa9d6 48%, #1d6f9c 49%, #0f4565)",
  "radial-gradient(circle at 70% 25%, #ffd27a 8%, #2b2f45 9%, #141826)",
  "linear-gradient(135deg, #e8d8c4, #b89c7c 60%, #6d5642)",
  "radial-gradient(circle at 40% 60%, #f7e3a1, #c98d3b 45%, #3a2a1c)",
  "linear-gradient(#c9d3dc, #8d9aa6 60%, #4b5561)",
  "url(../assets/wallpaper-dawn.png)",
  "url(../assets/profile.jpg)",
];
const photo = (i) => photoLooks[i % photoLooks.length];
const photosScreen = ({ overlay = "" } = {}) => `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Photos</div><div style="font:300 30px/1.1 var(--font);margin-top:2px">photos</div></div><div class="grow" style="overflow:hidden"><div class="eyebrow pday">Today</div><div class="pgrid">${[8, 1, 4, 3, 6].map((i) => `<span style="background-image:${photo(i)}"></span>`).join("")}</div><div class="eyebrow pday">Yesterday</div><div class="pgrid">${[2, 0, 5, 7, 9, 1, 3].map((i) => `<span style="background-image:${photo(i)}"></span>`).join("")}</div><div class="eyebrow pday">Saturday 21 November</div><div class="pgrid">${[4, 6, 0, 2, 8, 5, 7, 1].map((i) => `<span style="background-image:${photo(i)}"></span>`).join("")}</div></div>${overlay}${navbar()}</div>`;
const photoViewer = ({ overlay = "" } = {}) => `<div class="screen nobar" style="padding-bottom:0"><div class="viewer"><div class="ph" style="background-image:${photo(8)}"></div><div class="vtop"><div style="font:300 20px/1.2 var(--font)">Today, 14:32</div><div class="caption" style="color:rgba(255,255,255,.75)">Ultrawide · 8 MP · 3264 × 2448</div></div><div class="vband"><span>${icon("info", 22)}Info</span><span>${icon("trash", 22)}Delete</span></div></div>${statusBar({ style: "position:relative;z-index:2;background:transparent;color:#fff" })}${overlay}${navbar()}</div>`;

// The phone's people and calls: made-up names and 555 numbers, never anyone's real ones.
const people = [
  { name: "Ana Souza", number: "+55 21 5550-0142", kind: "mobile" },
  { name: "Bruno Lima", number: "+55 21 5550-0177", kind: "mobile" },
  { name: "Camila Rocha", number: "+55 11 5550-0123", kind: "mobile" },
  { name: "Dentist", number: "+55 21 5550-0190", kind: "work" },
  { name: "Elena Martins", number: "+55 21 5550-0158", kind: "mobile" },
  { name: "Mãe", number: "+55 21 5550-0101", kind: "home" },
];
const recents = [
  { who: "Ana Souza", how: "in", time: "14:20" },
  { who: "+55 21 5550-0164", how: "missed", time: "12:02", count: 2 },
  { who: "Mãe", how: "out", time: "09:41" },
  { who: "Dentist", how: "in", time: "Yesterday" },
  { who: "Bruno Lima", how: "out", time: "Yesterday" },
  { who: "Camila Rocha", how: "missed", time: "Sun" },
  { who: "Elena Martins", how: "in", time: "Sat" },
];
const howText = { in: "Incoming", out: "Outgoing", missed: "Missed" };
const howIcon = { in: "callin", out: "callout", missed: "callin" };
const phoneHead = (on) => `<div class="head"><div class="eyebrow">Phone</div>${pivots(["recents", "people", "keypad"], on)}</div>`;
const callRow = (r) => `<div class="callrow">${r.who.startsWith("+") ? `<span class="avatar" style="background:var(--surface)">${icon("user", 22)}</span>` : avatar(r.who)}<div class="grow"><div class="who${r.how === "missed" ? " missed" : ""}">${r.who}${r.count ? ` (${r.count})` : ""}</div><div class="how">${icon(howIcon[r.how], 14)}${howText[r.how]} · ${r.who.startsWith("+") ? "Rio de Janeiro" : "mobile"}</div></div><span class="time">${r.time}</span><span class="dial">${icon("phone", 20)}</span></div>`;
const photoFor = (name) => avatar(name).replace('class="avatar"', 'class="photo"');
const callScreen = ({ state, name, line, buttons }) => `<div class="screen nobar" style="padding-bottom:0"><div class="callscreen"><div class="state">${state}</div><div class="caller">${name}</div><div class="line">${line}</div>${photoFor(name)}<div class="grow"></div>${buttons}</div>${statusBar({ style: "position:relative;z-index:2;background:transparent" })}${navbar()}</div>`;

const avatarColours = ["cobalt", "violet", "amber", "crimson", "emerald", "mauve", "orange", "magenta", "steel"];
const avatar = (name) => {
  const n = [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return `<span class="avatar" style="background:var(--${avatarColours[n % avatarColours.length]})">${name[0].toUpperCase()}</span>`;
};
const messagesIcon = (px = 32) => `<span class="app-icon" style="width:${px}px;height:${px}px;background:var(--teal)">${glyph("messages", px / 2)}</span>`;
const threads = [
  { name: "Ana", last: "Are we still on for coffee at 4?", time: "14:32", unread: 2 },
  { name: "Bruno", last: "Sent the photos from Saturday", time: "13:10" },
  { name: "Dentist", last: "Reminder: cleaning on Thu 26 Nov at 16:00", time: "Tue" },
  { name: "Camila", last: "I'll bring the limes", time: "Mon" },
  { name: "Elena", last: "The book is yours whenever", time: "Sun" },
  { name: "Tennis group", last: "Court booked for 8 on Saturday", time: "Fri" },
];
const threadRow = (t) => `<div class="thread">${avatar(t.name)}<div class="grow"><div class="clip" style="font:var(--type-body)">${t.name}</div><div class="msgline clip">${t.last}</div></div><div class="meta"><span class="time">${t.time}</span>${t.unread ? `<span class="unread">${t.unread}</span>` : ""}</div></div>`;
const messageBanner = `<div class="banner">${messagesIcon(40)}<div class="grow"><div class="eyebrow">Messages</div><div class="title" style="margin-top:2px">Ana</div><div class="caption clip">Are we still on for coffee at 4?</div></div></div>`;

// People, calls and messages (Dec 11): a person is records from sources linked into one card; every
// call and conversation carries the mark of the provider it came from, and numbers are +55 E.164.
const providerMark = (p) => p === "whatsapp"
  ? `<span class="pm wa" aria-label="WhatsApp">${glyph("whatsapp", 12)}</span>`
  : p === "tel"
    ? `<span class="pm tel" aria-label="Phone">${icon("phone", 12)}</span>`
    : `<span class="pm sms" aria-label="SMS">${glyph("messages", 12)}</span>`;
const personRow = (p, { line = `${p.kind} · ${p.number}`, marks = "", trailing = "" } = {}) => `<div class="thread">${avatar(p.name)}<div class="grow"><div class="row" style="gap:6px"><span class="clip" style="font:300 20px/1.2 var(--font)">${p.name}</span>${marks}</div><div class="msgline clip">${line}</div></div>${trailing}</div>`;
const sourceRow = ({ i, glyph: isGlyph = false, color, title, sub, act = "Unlink" }) => `<div class="linked"><span class="kind" style="width:44px;height:44px;background:${color};display:grid;place-items:center;color:#fff">${isGlyph ? glyph(i, 20) : icon(i, 20)}</span><div class="grow"><div>${title}</div><div class="caption clip">${sub}</div></div><span class="act">${act}</span></div>`;
const historyRow = ({ mark, title, sub, when }) => `<div class="histrow"><span class="ic">${mark}</span><div class="grow"><div class="clip">${title}</div><div class="caption clip">${sub}</div></div><span class="when">${when}</span></div>`;
const groupedRecents = [
  { who: "Ana Souza", how: "out", time: "14:20", count: 3, providers: ["tel", "whatsapp"], line: "mobile" },
  { who: "+55 21 5550-0164", how: "missed", time: "12:02", count: 3, providers: ["tel"], line: "Rio de Janeiro" },
  { who: "Mãe", how: "out", time: "09:41", providers: ["whatsapp"], line: "WhatsApp call" },
  { who: "Dentist", how: "in", time: "Yesterday", providers: ["tel"], line: "work" },
  { who: "Bruno Lima", how: "out", time: "Yesterday", providers: ["tel"], line: "mobile" },
  { who: "Camila Rocha", how: "missed", time: "Sun", providers: ["tel"], line: "mobile" },
];
const providerThreads = [
  { name: "Ana", provider: "sms", last: "Are we still on for coffee at 4?", time: "14:32", unread: 2 },
  { name: "Ana", provider: "whatsapp", last: "Sent the photo from the beach", time: "14:20" },
  { name: "Bruno", provider: "whatsapp", last: "Sent the photos from Saturday", time: "13:10" },
  { name: "Dentist", provider: "sms", last: "Reminder: cleaning on Thu 26 Nov at 16:00", time: "Tue" },
  { name: "Camila", provider: "whatsapp", last: "I'll bring the limes", time: "Mon" },
  { name: "Elena", provider: "sms", last: "The book is yours whenever", time: "Sun" },
];
const personThreadRow = (t) => `<div class="thread">${avatar(t.name)}<div class="grow"><div class="row" style="gap:6px"><span class="clip" style="font:var(--type-body)">${t.name}</span>${providerMark(t.provider)}<span class="caption">${t.provider === "sms" ? "SMS" : "WhatsApp"}</span></div><div class="msgline clip">${t.last}</div></div><div class="meta"><span class="time">${t.time}</span>${t.unread ? `<span class="unread">${t.unread}</span>` : ""}</div></div>`;
const groupedRecentRow = (r) => `<div class="callrow">${r.who.startsWith("+") ? `<span class="avatar" style="background:var(--surface)">${icon("user", 22)}</span>` : avatar(r.who)}<div class="grow"><div class="who${r.how === "missed" ? " missed" : ""}">${r.who}${r.count ? ` (${r.count})` : ""}</div><div class="how">${icon(howIcon[r.how], 14)}${howText[r.how]} · ${r.line}${r.providers.map(providerMark).join("")}</div></div><span class="time">${r.time}</span><span class="dial">${icon("phone", 20)}</span></div>`;
const pickerSheet = `<div class="scrim"></div><div class="sheet" style="padding:0 16px calc(var(--navbar-clear) + 8px)"><div class="grip"></div><div class="title">Choose a person</div><div class="caption" style="margin-top:4px">Files asks for a phone number.</div><div style="margin:12px 0 6px">${field({ text: "Search people", touch: true })}</div><div class="rows">${people.map((p) => `<div class="pickrow">${avatar(p.name)}<div class="grow"><div>${p.name}</div><div class="caption">${p.kind} · ${p.number}</div></div>${icon("chevron", 18)}</div>`).join("")}</div><div class="caption" style="margin-top:10px">Only the person you pick is shared with Files.</div></div>`;
const composeSheet = `<div class="scrim"></div><div class="sheet" style="padding:0 16px calc(var(--navbar-clear) + 10px)"><div class="grip"></div><div class="title">New message</div><div class="eyebrow" style="margin:12px 0 6px">To</div><div class="personchip">${avatar("Ana Souza")}<span>Ana Souza</span><span class="x">${icon("x", 16)}</span></div><div class="caption" style="margin:4px 0 12px">mobile · +55 21 5550-0142</div><div class="eyebrow" style="margin-bottom:6px">Send with</div><div class="seg"><span class="on">SMS</span><span>WhatsApp</span></div><div class="eyebrow" style="margin:14px 0 6px">Message</div><div class="field touch" style="align-items:flex-start;height:auto;min-height:72px;padding:10px 16px"><span class="v">Are we still on for coffee at 4?</span></div><div style="margin-top:14px">${button("Send", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="width:100%;justify-content:center"')}</div><div class="caption" style="margin-top:8px">Sent as SMS from this phone. WhatsApp sends through WhatsApp Web.</div></div>`;



const filesScreen = ({ sel = -1, overlay = "", touchCmds = true } = {}) => `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Files</div>${pivots(["downloads", "documents", "music", "pictures"], 0)}</div><div class="crumb caption">home › downloads · ${downloads.length} items</div><div class="rows grow" style="overflow:hidden">${downloads.slice(0, 8).map((r, i) => listRow({ ...r, rich: true, sel: i === sel })).join("")}</div>${touchCmds ? commandBar(sel >= 0 ? [{ icon: "right", text: "Open" }, { icon: "notes", text: "Rename" }, { icon: "folder", text: "Move" }, { icon: "x", text: "Delete" }, { icon: "more", text: "More" }] : [{ icon: "plus", text: "New folder" }, { icon: "search", text: "Search" }, { icon: "list", text: "Sort" }, { icon: "gridview", text: "Select" }], { touch: true }) : ""}${overlay}${navbar()}</div>`;

const signalGlyph = (value) => {
  const arcs = [
    [value >= 25, "M9 16a5 5 0 0 1 6 0"],
    [value >= 55, "M5.5 12.5a10 10 0 0 1 13 0"],
    [value >= 80, "M2 9a15 15 0 0 1 20 0"],
  ];
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" style="flex:none;display:block">${arcs.map(([on, d]) => `<path d="${d}" stroke-opacity="${on ? 1 : 0.25}"/>`).join("")}</svg>`;
};
const checkGlyph = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;display:block"><path d="M5 12.5l4.5 4.5L19 7"/></svg>`;
const tileGlyph = (body) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="flex:none;display:block">${body}</svg>`;
const mobileTile = tileGlyph('<path d="M5 19v-4M12 19v-8M19 19V5"/>');
const planeTile = tileGlyph('<path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2v5l-2 1.5V22l3.5-1 3.5 1v-1.5L14 19v-5z"/>');
const qtile = ({ svg, text, on = false }) => `<div class="qtoggle${on ? " on" : ""}">${svg}<span>${text}</span></div>`;
const wifiRow = ({ name, signal, secure, active = false }) => `<div class="wifirow${active ? " connected" : ""}"><span class="name clip"><span class="clip">${name}</span>${active ? '<span class="caption">Connected</span>' : ""}</span><span class="meta">${active ? checkGlyph : ""}${signalGlyph(signal)}${secure ? icon("lock", 18) : ""}</span></div>`;

// Start, revised Nov 27: Today leads, the person in its header; then the messages hub beside the phone and
// the photos; the projects as counts (their next tasks are in Today); the doors to four sites; the apps
// the person made, with the Workshop beside them. Nothing is said twice: a thing lives in one tile.
const hubNext = () => `<div class="hub"><span class="eyebrow" style="color:#fff">Messages · 6 new</span><div class="from"><span style="display:grid;place-items:center;width:18px;height:18px;background:#00807e">${glyph("messages", 12)}</span>Ana<span class="ago">14:32</span></div><div class="hubmsg">Are we still on for coffee at 4?</div><div class="apps">${appCounts()}</div></div>`;
const hubCount = () => `<div class="hub"><span class="eyebrow" style="color:#fff">Messages</span><div style="margin-top:auto;font:300 34px/1 var(--font)">6 new</div><div class="caption" style="color:#fff;margin:4px 0 8px">Mãe, Ana, Bruno</div><div class="apps">${appCounts()}</div></div>`;
const meLive = (turned = false) => turned
  ? tile({ size: "s4", photo: "../assets/profile.jpg", name: "Jane" })
  : tile({ size: "s4", photo: "../assets/profile.jpg", live: { eyebrow: "Good afternoon", big: "Jane", lines: ["Sunday 22 November", "27° · clear until 19:00"] } });
const projectCount = (p, back = false) => tile({ bg: p.color, live: back ? { eyebrow: "done", big: p.done } : { eyebrow: "open", big: p.open }, name: p.name });
// Apps and sites that only open something let the picture through, their colour in their mark; tiles
// with live state stay solid.
const see = (opts, color = "#fff") => tile({ ...opts, bg: "transparent", glyphColor: color, textStyle: `${opts.textStyle ?? ""};color:${color}` }, ["see"]);
// The apps the person made: Runs, live (the week, or its last run, or still being made).
const runsTile = (state = "live") => state === "making"
  ? tile({ bg: "cyan", live: { eyebrow: "Making", lines: ["1 min left"] }, name: "Runs" })
  : state === "back"
    ? tile({ bg: "cyan", live: { big: "5.2", lines: ["km · Tue"] }, name: "Runs" })
    : tile({ bg: "cyan", live: { big: "12.4", lines: ["km · week"] }, name: "Runs" });
const doors = (opts = {}) => [
  see({ g: "store", name: "Store" }, "#8fd3f5"),
  runsTile(opts.runs),
  see({ text: "Y", textStyle: "font-size:40px", name: "Hacker News" }, "#ff8a3d"),
  see({ g: "github", name: "GitHub" }),
].join("");
// The last row: what is playing, the camera, and an app the system suggests making from what it has
// seen (the Lisbon trip's bills, split between the person and Ana in three apps).
const nowPlaying = (turned = false) => tile({ size: "s2", bg: "magenta", cover: "c11", live: turned ? { big: "2:14", lines: ["of 8:08"] } : { lines: ["Night Lines", "The Static Field"] }, name: "Music" }, ["np"]);
const suggestTile = (turned = false) => `<div class="tile s4 ai" style="background:var(--accent)"><span class="eyebrow">${turned ? "From Today" : "From Messages"}</span><span class="q">${turned ? "Send the receipts to Ana?" : "Make an app for the Lisbon bills?"}</span><span class="why">${turned ? "Three found in Files › Taxes 2026; she asked on Friday." : "You and Ana paid in three places this week."}</span><span class="name">Suggested</span></div>`;
const lastRow = (live = false) => suggestTile(live) + nowPlaying(live) + see({ app: "files", name: "Files" }, "#f6c454") + see({ g: "wrench", name: "Workshop" });
const todayBig = () => `<div class="today tall"><div class="hd"><span class="eyebrow" style="color:#fff">Today</span><span class="add" role="button" aria-label="New task">${icon("plus", 18)}</span></div><div class="items">${today.filter((t) => !t.done).slice(0, 3).map(todayItem).join("")}</div><div class="projs">${projects.filter((p) => p.id !== "taxes").map((p) => `<span class="proj"><span class="pdot" style="background:${p.color}"></span>${p.name}<b>${p.open}</b></span>`).join("")}</div>${todayFoot(`${doneCount} of ${today.length} done`)}</div>`;
// Start: the person beside what waits, the day under them (with its projects), the doors, the made apps.
const startTiles = ({ live = false, runs = "live" } = {}) => `<div class="tiles">${meLive(live)}${live ? hubNext() : hubCount()}${todayBig()}${doors({ runs: live ? "back" : runs })}${lastRow(live)}</div>`;
// The dock: the four things a phone opens all day, on Start's grid. Search is the bar's now.
const dockRow = `<div class="dock4"><span class="sq see" style="color:#8fdc4a" aria-label="Phone, 1 missed call">${glyph("phone", 28)}<span class="n" style="color:#fff">1</span></span><span class="sq see" style="color:#7aa7ff" aria-label="Browser">${glyph("browser", 28)}</span><span class="sq see" style="color:#4fd2c8" aria-label="Messages, 6 new">${glyph("messages", 28)}<span class="n" style="color:#fff">6</span></span><span class="sq see" style="color:#ff9a4d" aria-label="Camera">${glyph("camera", 28)}</span></div>`;
const startScreen = (opts = {}) => `<div class="screen${opts.ground ? ` crisp ${opts.ground}` : ""}${opts.tint ? " tint" : ""}">${statusBar()}<div class="start">${startTiles(opts)}</div>${dockRow}${navbar()}</div>`;

// Made apps: what the field makes of a request, shown whole before anything happens.
const doCard = ({ title, text, facts = [], preview = "", primary, secondary = "Change" }) => `<div class="do"><div class="t">${title}</div><div class="c">${text}</div>${preview}${facts.length ? `<div class="facts">${facts.map(([i, f]) => `<div class="fact2">${icon(i, 16)}<span>${f}</span></div>`).join("")}</div>` : ""}<div class="acts">${button(primary, { primary: true, touch: true })}${button(secondary, { touch: true })}</div></div>`;
const askScreen = (value, body) => `<div class="screen">${statusBar()}<div style="padding:4px 16px">${field({ value, touch: true })}</div>${body}<div style="flex:1"></div>${keyboard}${navbar({ keyboard: true })}</div>`;
const webRow = (q) => `<div class="eyebrow" style="margin:16px 16px 6px">Search the web</div><div class="lrow rich"><span class="kind" style="background:var(--raised)">${icon("search", 20)}</span><div><div>${q}</div><div class="caption">Search the web</div></div></div>`;
const goRow = (name, sub, i = "message") => `<div class="eyebrow" style="margin:16px 16px 6px">Go to</div><div class="lrow rich"><span class="kind" style="background:var(--raised)">${icon(i, 20)}</span><div><div>${name}</div><div class="caption">${sub}</div></div></div>`;
const runsPreview = `<div class="preview"><div class="tiles" style="grid-template-columns:85px;grid-auto-rows:85px">${tile({ bg: "cyan", g: "pin", name: "Runs" })}</div><div class="caption">Its tile on Start, in cyan.<br>Asks for Location when a run starts.<br>Changed any time from inside.</div></div>`;
const makeAsk = askScreen("make an app for my runs: distance, time, a map", `<div class="eyebrow" style="margin:18px 16px 8px">Make</div>${doCard({ title: "Runs, an app of yours", text: "Logs each run with its distance and time and draws it on a map. Made in the Workshop, installed like the store's.", preview: runsPreview, primary: "Make" })}${webRow("make an app for my runs")}`);
const sendAsk = askScreen("send runs to ana", `<div class="eyebrow" style="margin:18px 16px 8px">Send</div>${doCard({ title: "Send Runs to Ana", text: "As an app she installs with a tap: its tile, no store, no account. 212 KB, in Messages.", facts: [["user", "Ana Souza · mobile"], ["shield", "Her phone asks her before Location"], ["reload", "Changes you make later are offered to her"]], primary: "Send" })}${goRow("Ana", "A conversation in Messages")}`);
const suggestSheet = `<div class="scrim"></div><div class="sheet" style="padding:0 16px var(--navbar-clear)"><div class="grip"></div><div class="eyebrow" style="margin-bottom:10px">Suggested</div>${doCard({ title: "Lisbon bills, an app of yours", text: "You and Ana have paid for the trip in three places: the flight by card, the flat by transfer, dinners in WhatsApp. This keeps who paid what and who owes whom, and adds each new bill as it comes.", facts: [["message", "From Messages and WhatsApp with Ana, this week"], ["doc", "Invoice 2026-11.pdf, in Files › Downloads"], ["user", "Sent to Ana once it is made, if you say so"]], primary: "Make", secondary: "Not now" }).replace('class="do"', 'class="do sheetdo"')}<div style="height:12px"></div></div>`;
const runList = [["Tue", "5.2 km", "28 min · 5:23 /km"], ["Sun", "4.1 km", "23 min · 5:36 /km"], ["Fri", "3.1 km", "18 min · 5:48 /km"]];
const runRow = (r) => `<div class="runrow"><span class="day">${r[0]}</span><span class="km">${r[1]}</span><span class="m">${r[2]}</span></div>`;
const runsChart = `<div class="chart">${[0, 5.2, 0, 0, 3.1, 0, 4.1].map((v) => `<i class="${v ? "on" : ""}" style="height:${Math.max(4, Math.round((v / 5.2) * 72))}px"></i>`).join("")}</div><div class="days">${["M", "T", "W", "T", "F", "S", "S"].map((d) => `<span>${d}</span>`).join("")}</div>`;
const runsScreen = ({ chart = false, overlay = "", pointed = false } = {}) => `<div class="screen runs">${statusBar()}<div class="head"><div class="eyebrow">Runs</div>${pivots(["this week", "runs", "map"], 0)}</div><div class="big">12.4 km</div><div class="sub">3 runs · 1 h 9 min · 5:34 /km</div>${chart ? runsChart : ""}<div class="rows grow${pointed ? " pointed" : ""}" style="overflow:hidden">${runList.map(runRow).join("")}</div>${commandBar([{ icon: "play", text: "Start" }, { icon: "message", text: "Ask" }, { icon: "more", text: "More" }], { touch: true })}${overlay}${navbar()}</div>`;
const askSheet = `<div class="scrim"></div><div class="sheet" style="padding:0 16px var(--navbar-clear)"><div class="grip"></div><div class="eyebrow" style="margin-bottom:8px">Ask Runs</div>${field({ icon: "", value: "make this a chart of the week", touch: true })}<div class="this"><i></i>this: the list of runs, tapped behind the sheet</div>${button("Change", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="width:100%;justify-content:center"')}<div class="eyebrow" style="margin:18px 0 2px">Changes</div><div class="hrow" style="padding:0"><div><div>Made: distance, time, a map</div><div class="caption">From Start's field</div></div><span class="when">14:20</span></div></div>`;
const changedBanner = `<div class="banner reminder"><span class="app-icon" style="width:40px;height:40px;background:var(--cyan)">${glyph("pin", 20)}</span><div class="grow"><div class="eyebrow">Runs changed</div><div class="title" style="margin-top:2px">The week as a chart</div><div class="caption">Under the total; the list kept. The Workshop keeps the version before.</div><div class="acts">${button("Undo", { touch: true })}</div></div></div>`;
const madeApps = [["cyan", "pin", "Runs", "2 changes · today · on Start · sent to Ana"], ["mauve", "list", "Groceries", "1 change · Tuesday · on Start"]];
const workshop = `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Workshop</div>${pivots(["apps", "making", "shared"], 0)}</div><div class="rows grow" style="overflow:hidden;padding-top:8px">${madeApps.map(([c, g, name, sub]) => `<div class="lrow rich"><span class="kind" style="background:var(--${c})">${glyph(g, 22)}</span><div class="grow"><div>${name}</div><div class="caption">${sub}</div></div></div>`).join("")}</div>${commandBar([{ icon: "plus", text: "New app" }], { touch: true })}${navbar()}</div>`;
const workshopApp = `<div class="screen">${statusBar({ style: "background:var(--cyan);color:#fff" })}<div class="phead" style="background:var(--cyan)"><div class="eyebrow" style="color:#fff;opacity:.8">App</div><div style="font:300 34px/1.1 var(--font)">Runs</div><div class="caption" style="color:#fff;opacity:.9">Made today · 212 KB · Location · on Start</div></div><div class="eyebrow" style="margin:16px 16px 2px">Changes</div><div class="hrow"><div><div>The week as a chart</div><div class="caption">Asked inside Runs, pointing at the list</div></div><span class="when">14:41</span></div><div class="hrow"><div><div>Made: distance, time, a map</div><div class="caption">From Start's field</div></div><span class="when">14:20</span></div><div class="eyebrow" style="margin:16px 16px 2px">Shared</div><div class="hrow"><div><div>Ana Souza</div><div class="caption">Installed · gets your changes when she says yes</div></div><span class="when">14:50</span></div><div class="grow"></div>${commandBar([{ icon: "right", text: "Open" }, { icon: "message", text: "Ask" }, { icon: "send", text: "Send" }, { icon: "bag", text: "Store" }], { touch: true })}${navbar()}</div>`;

// The mustache home's pieces: the pinned apps as words (a mark before each, in three styles), the
// lines the lock had, the greeting where the clock was, and the dock as glyphs in the ink.
const mhApps = [
  { name: "Browser", color: "var(--cobalt)", g: "globe" },
  { name: "Files", color: "var(--amber)", g: "folder" },
  { name: "Photos", color: "var(--emerald)", g: "image", live: "2 new" },
  { name: "Settings", color: "var(--steel)", g: "settings" },
  { name: "Hacker News", color: "#ff6600", text: "Y" },
  { name: "GitHub", color: "#24292e", g: "github" },
  { name: "Runs", color: "var(--cyan)", g: "pin", live: "12.4 km" },
  { name: "Store", color: "var(--cyan)", g: "bag" },
  { name: "Workshop", color: "#4b5563", g: "wrench" },
  { name: "Terminal", color: "#0b0e14", g: "terminal", glyphColor: "#6ff0b0" },
];
// An app's colour in a theme: its palette name (var(--cobalt)) through the theme's app palette.
const hexIn = (color, theme) => {
  const name = /^var\(--([a-z]+)\)$/.exec(color)?.[1];
  return name ? (seeds[theme].apps?.[name] ?? tilePalette[name]) : color;
};
const mhMark = (a, style, theme = "cobalt") => style === "plain" ? ""
  : style === "glyph" || markOn(hexIn(a.color, theme), themeRoles[theme].ground) === "ink" ? `<span class="mh-g">${a.text ? `<b>${a.text}</b>` : icon(a.g, 22)}</span>`
  : `<span class="sq" style="background:${a.color}${a.glyphColor ? `;color:${a.glyphColor}` : ""}">${a.text ? `<b>${a.text}</b>` : glyph(a.g, 14)}</span>`;
const mhApps2 = [
  { name: "Calendar", color: "var(--crimson)", g: "calendar" },
  { name: "Camera", color: "var(--orange)", g: "camera" },
  { name: "Groceries", color: "var(--mauve)", g: "list" },
  { name: "Mail", color: "var(--mauve)", g: "mail", live: "3 new" },
  { name: "Messages", color: "var(--teal)", g: "messages", live: "6 new" },
  { name: "Music", color: "var(--magenta)", g: "music" },
  { name: "Notes", color: "var(--violet)", g: "notes" },
  { name: "Phone", color: "var(--lime)", g: "phone", live: "1 missed" },
  { name: "Tasks", color: "var(--crimson)", g: "tasks", live: "4 left" },
  { name: "WhatsApp", color: "#128c4a", g: "whatsapp", live: "3 new" },
];
const mhAppRow = (a, style, theme) => `<div class="mh-app">${mhMark(a, style, theme)}<span class="clip">${a.name}${a.live ? ` <small>· ${a.live}</small>` : ""}</span></div>`;
const mhLines = [["Messages", "Mãe, Ana, Bruno <small>· 6 new</small>"], ["Next", "Book the flat <small>· 14:00 · 3 of 7 done</small>"], ["Playing", "Águas de Março <small>· Elis &amp; Tom</small>"], ["Weather", "27° clear <small>· Rio</small>"], ["Suggested", "Make an app for the Lisbon bills?"]];
const mhGlanceOf = (lines) => `<dl class="mu-glance">${lines.map(([key, value]) => `<dt>${key}</dt><dd${value.includes("mu-song") ? ' class="mu-music"' : ""}>${value}</dd>`).join("")}</dl>`;
const mhGlance = mhGlanceOf(mhLines);
// While a song is loaded, its line is the lock's music block: the song, how far it is, the controls.
const mhLinesMusic = (playing = true) => [mhLines[0], mhLines[1], mhLines[4], [playing ? "Playing" : "Paused", muMusic(playing)]];
const mhDock = `<div class="mh-dock"><span aria-label="Phone, 1 missed call">${icon("phone", 26)}1</span><span aria-label="Browser">${icon("globe", 26)}</span><span aria-label="Messages, 6 new">${icon("message", 26)}6</span><span aria-label="Camera">${icon("camera", 26)}</span></div>`;
const mhDate = `<div class="mu-date">Wednesday · 2 December</div>`;
// The apps as blocks of ten, two columns each, side by side: the next block's first column shows at
// the screen's edge, so a swipe is offered without a dot or an arrow being drawn.
const mhBlocks = (style, second = false, theme = "cobalt") => `<div class="mh-pages${second ? " second" : ""}">${[mhApps, mhApps2].map((block) => `<div class="mh-apps">${block.map((a) => mhAppRow(a, style, theme)).join("")}</div>`).join("")}</div>`;
const mhHome = (style = "square", cls = "", second = false, lines = mhLines, theme = "cobalt") => `<div class="screen mu mh ${cls}">${statusBar()}<div class="mh-face">${mhDate}<div class="mh-hi">Good afternoon, Alan</div>${mhGlanceOf(lines)}${mhBlocks(style, second, theme)}</div>${mhDock}${navbar()}</div>`;
const mhWords = [["Messages", "6 new · Mãe, Ana, Bruno"], ["Today", "Book the flat · 14:00 · 3 of 7 done"], ["Music", "Águas de Março · Elis &amp; Tom"], ["Browser", ""], ["Photos", "2 new"], ["Files", ""], ["Runs", "12.4 km this week"], ["Store", ""], ["Workshop", ""]];
const mhPoster = `<div class="screen mu mh">${statusBar()}<div class="mh-face">${mhDate}<div class="mh-poster">${mhWords.map(([word, state]) => `<div class="mh-word"><span>${word}</span>${state ? `<small>${state}</small>` : ""}</div>`).join("")}</div></div>${mhDock}${navbar()}</div>`;
const mhTiles = `<div class="screen mu mh-tiles">${statusBar()}<div class="start">${startTiles()}</div>${dockRow}${navbar()}</div>`;
const mhOpening = `<div class="screen mu mh opening">${statusBar({ time: "" })}<div class="mh-face">${mhDate}<div class="mu-clock mh-clockgo"><span>14</span><span>32</span></div><div class="mh-hi">Good afternoon, Alan</div>${mhGlance}${mhBlocks("square")}</div>${mhDock}<div class="mh-foot-go">${mustache(56)}</div>${navbar()}</div>`;

// Themes and layouts: a screen drawn in a theme (its class on the screen's root), the Settings
// pages as words in it, Metro's Start on the theme's ground, Settings › Look and the website.
const themed = (theme, markup) => markup.replace('class="screen', `class="theme-${theme} themed screen`);
const settingsList = () => `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Settings</div>${pivots(["system", "privacy"], 0)}</div><div style="padding-top:10px">${[["cobalt", "wifi", "network", "Home-5G · connected"], ["violet", "gridview", "look", "Mustache · Cobalt"], ["violet", "lock", "lock screen", "what it shows"], ["magenta", "volume", "sound", "speaker · 45%"], ["teal", "download", "updates", "20261122 ready · restart to install"], ["crimson", "settings", "about", "carlOS 20261121 · sealed"]].map(([c, i, t, sub]) => `<div class="setrow"><span class="k2" style="background:var(--${c})">${icon(i, 20)}</span><div><div style="font:300 20px/1.2 var(--font)">${t}</div><div class="caption">${sub}</div></div></div>`).join("")}</div>${navbar()}</div>`;
const metroOnGround = () => `<div class="screen">${statusBar()}<div class="start">${startTiles()}</div>${dockRow}${navbar()}</div>`;
const themeOrder = ["cobalt", "palette", "night", "day", "forest", "crimson", "graphite", "plum"];
const swatches = (on) => `<div class="swatches">${themeOrder.map((id) => `<div class="swatch${id === on ? " on" : ""}"><span class="sw" style="background:${seeds[id].ground};color:${seeds[id].ink}">Aa</span>${seeds[id].name}</div>`).join("")}</div>`;
const lookCard = (name, inner, on) => `<div class="look${on ? " on" : ""}"><div class="thumb">${inner}${on ? `<span class="check">${icon("check", 16)}</span>` : ""}</div>${name}</div>`;
const layoutCards = (theme, on = "mustache") => `<div class="lookcards">${lookCard("Mustache", `<div class="scaled">${themed(theme, mhHome("square", "", false, mhLines, theme))}</div>`, on === "mustache")}${lookCard("Metro", `<div class="scaled">${themed(theme, metroOnGround())}</div>`, on === "metro")}${lookCard("Android", `<div class="soon">Coming</div>`, false)}</div>`;
const seg = (choices, on) => `<div class="seg">${choices.map((c) => `<span${c === on ? ' class="on"' : ""}>${c}</span>`).join("")}</div>`;
const settingsLook = (theme = "cobalt") => `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Settings</div><div class="title" style="font:300 34px/1.15 var(--font)">look</div></div><div class="eyebrow" style="margin:12px 16px 0">Layout</div>${layoutCards(theme)}<div class="eyebrow" style="margin:14px 16px 0">Theme</div>${swatches(theme)}<div class="eyebrow" style="margin:14px 16px 8px">Mustache</div><div class="optrow2"><div>Home</div>${seg(["Lines and apps", "Words"], "Lines and apps")}</div><div class="optrow2"><div>App marks</div>${seg(["Colours", "Glyphs", "Names"], "Colours")}</div><div class="optrow2"><div><div>Lock screen and home</div><div class="caption">Mustache's, or any other</div></div>${icon("chevron", 18)}</div>${navbar()}</div>`;
const onboardingLook = (theme = "palette") => `<div class="screen">${statusBar()}<div style="padding:24px 16px 0"><div class="eyebrow">Step 3 of 4</div><div style="font:300 34px/1.15 var(--font);margin-top:6px">Your look</div><div class="caption" style="margin-top:6px">A layout and a theme; both change any time in Settings › Look.</div></div><div class="eyebrow" style="margin:18px 16px 0">Layout</div>${layoutCards(theme)}<div class="eyebrow" style="margin:16px 16px 0">Theme</div>${swatches(theme)}<div style="flex:1"></div><div style="display:flex;justify-content:flex-end;padding:0 16px 18px">${button("Next", { primary: true, touch: true })}</div>${navbar()}</div>`;
const siteControls = `<div class="ctl"><span class="ey">Theme</span><div class="sws">${themeOrder.map((id) => `<span${id === "palette" ? ' class="on"' : ""} style="background:${seeds[id].ground};color:${seeds[id].ink}" title="${seeds[id].name}">Aa</span>`).join("")}</div><span class="ey" style="margin-top:6px">Layout</span><div class="segs"><span class="on">Mustache</span><span>Metro</span><span class="soon">Android · soon</span></div></div>`;
const websiteBoard = `<div class="web"><div class="phonebox"><div class="frame"><div class="scaledphone"><div>${themed("palette", mhHome("square", "", false, mhLines, "palette"))}</div></div></div><div class="live"><i></i>Running in this tab · tap around</div>${siteControls}</div><div class="pitch"><div style="font:600 11px/1 var(--font);letter-spacing:.14em;text-transform:uppercase;color:#29221f">carlOS · experimental</div><div class="h1">Give your old Android <b>a second life.</b></div><div class="p">carlOS is a web-first mobile operating system, built on Linux. Pick a layout and a theme under the phone: it changes as it runs, in this tab.</div></div></div>`;

// Edge to edge: the shell's apps and a site running to the bottom edge, the bar over them.
const e2e = (markup) => markup.replace('class="theme-', 'class="e2e theme-').replace('<nav class="navbar"', '<div class="navscrim"></div><nav class="navbar"');
const settingsRows = [["cobalt", "wifi", "network", "Home-5G · connected"], ["violet", "gridview", "look", "Mustache · Cobalt"], ["violet", "lock", "lock screen", "what it shows"], ["magenta", "volume", "sound", "speaker · 45%"], ["teal", "shield", "privacy", "12 blocked today"], ["emerald", "lock", "security", "PIN · encrypted"], ["teal", "download", "updates", "20261122 ready"], ["crimson", "settings", "about", "carlOS 20261121"], ["steel", "notes", "fonts and languages", "on demand"], ["night", "terminal", "development", "2 VMs"]];
const settingsScrolled = () => `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Settings</div>${pivots(["system", "privacy"], 0)}</div><div style="padding-top:10px;flex:1;overflow:hidden">${settingsRows.map(([c, i, t, sub]) => `<div class="setrow"><span class="k2" style="background:var(--${c})">${icon(i, 20)}</span><div><div style="font:300 20px/1.2 var(--font)">${t}</div><div class="caption">${sub}</div></div></div>`).join("")}<div class="endroom"></div></div>${navbar()}</div>`;
const musicAbove = () => `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Music</div>${pivots(["now playing", "collection"], 0)}</div><div style="padding:14px 16px 0;flex:1" class="col"><div class="cover c11" style="width:358px;height:330px;box-shadow:var(--shadow3)"></div><div style="font:200 40px/1.05 var(--font);margin-top:18px">Night Lines</div><div class="eyebrow" style="margin-top:8px;color:var(--text)">The Static Field <span class="t3">· 2021</span></div><div class="row caption" style="gap:10px;margin-top:18px">2:14<div class="grow">${progress(27).replace("var(--accent)", "var(--magenta)")}</div>8:08</div><div class="row" style="justify-content:space-between;margin-top:14px"><span class="ring" style="opacity:.45">${icon("shuffle", 19)}</span><span class="ring">${icon("prev", 19)}</span><span class="ring" style="width:72px;height:72px;background:var(--magenta);box-shadow:none">${icon("pause", 26)}</span><span class="ring">${icon("next", 19)}</span><span class="ring" style="opacity:.45">${icon("repeat", 19)}</span></div><div class="endroom"></div></div>${navbar()}</div>`;
const filesAbove = () => filesScreen().replace('class="cmdbar touch', 'class="cmdbar touch above');
const hnStories = ["Laravel for COBOL", "How Far Behind Are Open-Weight Models?", "A tiny Linux phone that boots in nine seconds", "The case for boring technology, revisited", "Show HN: A web-first OS for old Android phones", "Why Plymouth themes are a script", "Postmortem: the day our CDN cached the 404", "The quiet return of the PDA", "Ask HN: What do you run on your old phone?", "Writing a compositor in a weekend", "Fonts that look good at 360 pixels", "Selawik and Segoe UI, side by side"];
const hnSite = () => `<div class="screen e2e" style="background:#000">${statusBar({ style: "background:#ff6600;color:#fff" })}<div class="hn"><div class="top"><b>Y</b><strong>Hacker News</strong> new | past | comments | ask | show</div><ol>${hnStories.map((t, i) => `<li>${t}<small>${130 - i * 7} points · ${i + 1} hour${i ? "s" : ""} ago · ${40 + i * 3} comments</small></li>`).join("")}</ol></div><div class="endroom"></div>${navbar().replace('class="navbar"', 'class="navbar onsite"')}</div>`;

// Security (Dec 4): one app for what protects the phone and the servers the person runs. fail2zig
// guards the phone's open doors; carlOS adds outbound rules and the radios' events, and reads the
// person's own servers over SSH. Calm: the counts are ordinary text, the app's olive is its square,
// and only a server that needs the person gets the warning colour. Olive is the Windows Phone
// palette's muted green beside steel and mauve, owned by no other app.
const SEC = "#6d8764";
const secHead = (on) => `<div class="head"><div class="eyebrow">Security</div>${pivots(["overview", "network", "hotspot", "servers", "radios"], on)}</div>`;
const secK2 = (i) => `<span class="k2" style="background:${SEC}">${icon(i, 20)}</span>`;
const secSetRow = (i, title, sub, end = "") => `<div class="setrow">${secK2(i)}<div class="grow"><div style="font:300 20px/1.2 var(--font)">${title}</div><div class="caption">${sub}</div></div>${end}</div>`;
const secSquare = (background, g, text = "", size = 44) => `<span class="sq" style="background:${background}">${text ? `<b>${text}</b>` : glyph(g, Math.round(size * 0.45))}</span>`;
// The tile is Suggested's shape (2×2, the offer large and light): the day's count, then what needs
// the person, if anything.
const secTile = () => `<div class="tile s4 sec" style="background:${SEC}"><span class="eyebrow">Protected</span><span class="q">1,284 requests blocked today</span><span class="why">Office gateway needs you: 41 bans in the last hour.</span><span class="name">Security</span></div>`;
const securityStart = () => `<div class="screen">${statusBar()}<div class="start"><div class="tiles">${meLive()}${hubCount()}${todayBig()}${doors()}${secTile()}${nowPlaying()}${see({ app: "files", name: "Files" }, "#f6c454")}${see({ g: "wrench", name: "Workshop" })}</div></div>${dockRow}${navbar()}</div>`;
// The overview is a dashboard: one figure (what was blocked today) with the day so far by hour,
// the four parts' states, what was blocked most, and each server's last 24 hours on one shared scale
// so a spike reads as one. One baseline under every chart; an empty hour is no bar, not a tick. Marks are square and in the ink; amber is only a state, with its words.
const blockedByHour = [30, 18, 11, 8, 6, 10, 42, 98, 156, 168, 128, 116, 178, 188, 127]; // 00:00 to now (14:32), 1,284
const hourBars = (vals, { slots = 24, h = 64, w = 358, now = vals.length - 1, max = Math.max(...vals), dim = 0.5 } = {}) => {
  const step = w / slots;
  const bars = Array.from({ length: slots }, (_, i) => {
    const x = (i * step).toFixed(1), bw = (step - 2).toFixed(1);
    if (i >= vals.length || !vals[i]) return "";
    const bh = Math.max(2, Math.round((vals[i] / max) * (h - 2)));
    return `<rect x="${x}" y="${h - bh}" width="${bw}" height="${bh}" opacity="${i === now ? 1 : dim}"/>`;
  }).join("");
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="currentColor" style="display:block"><rect x="0" y="${h - 1}" width="${w}" height="1" opacity="0.3"/>${bars}</svg>`;
};
const dayAxis = `<div class="dash-axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>`;
const dashState = (label, value, need = false) => `<div class="dash-cell"><span class="state${need ? " need" : ""}"></span><div><div class="eyebrow">${label}</div><div class="dash-v">${value}</div></div></div>`;
const topBlocked = [["ads.tracker.example", 412], ["pixel.metrics.example", 266], ["cdn.adnet.example", 198], ["telemetry.app.example", 141]];
const hbar = ([name, n], max) => `<div class="dash-hb"><div class="dash-hbl"><span class="clip">${name}</span><span>${n}</span></div><div class="dash-track"><i style="width:${Math.round((n / max) * 100)}%"></i></div></div>`;
// Each server's bans over the last 24 hours, by hour, the newest last.
const serverBans = [
  ["Lisbon VPS", [0, 1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 0, 2, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1], "12 bans", false],
  ["Home box", Array(24).fill(0), "No bans", false],
  ["Office gateway", [0, 0, 1, 0, 0, 0, 2, 0, 1, 0, 0, 3, 0, 1, 0, 2, 0, 0, 1, 4, 6, 9, 17, 41], "41 this hour", true],
];
const serverSpark = ([name, vals, total, need]) => `<div class="dash-srv"><div class="dash-srvn"><span class="state${need ? " need" : ""}"></span><span class="clip">${name}</span></div>${hourBars(vals, { w: 150, h: 28, max: 41, dim: 0.85, now: -1 })}<span class="dash-srvt">${total}</span></div>`;
const secOverview = () => `<div class="screen">${statusBar()}${secHead(0)}<div class="dash"><div class="dash-hero"><span class="dash-fig">1,284</span><div class="caption">requests blocked today<br>out of 14,210, from 14 apps</div></div><div role="img" aria-label="Requests blocked by hour today: highest 188 at 13:00, 127 so far this hour">${hourBars(blockedByHour)}</div>${dayAxis}<div class="dash-grid">${dashState("This phone", "Protected")}${dashState("Hotspot", "Off")}${dashState("Servers", "1 needs you", true)}${dashState("Radios", "1 event")}</div><div class="eyebrow dash-h">Blocked most</div>${topBlocked.map((t) => hbar(t, 412)).join("")}<div class="eyebrow dash-h">Servers · last 24 hours</div>${serverBans.map(serverSpark).join("")}</div>${navbar()}</div>`;
const netRows = [
  ["#0050ef", "globe", "", "Browser", "212 requests · 38 blocked", "news.rio.example"],
  ["#1f5c45", "", "R", "The Rio Ledger", "96 requests · 0 blocked", "cdn.rio.example"],
  ["#c13584", "instagram", "", "Instagram", "188 requests · 12 blocked", "cdn.instagram.com"],
  ["#128c4a", "whatsapp", "", "WhatsApp", "74 requests · 0 blocked", "media.whatsapp.net"],
  ["#ff6600", "", "Y", "Hacker News", "41 requests · 3 blocked", "news.ycombinator.com"],
  ["#f0a30a", "folder", "", "Files", "36 requests · 0 blocked", "api.carlos.example"],
  ["#008a00", "image", "", "Photos", "18 requests · 0 blocked", "cdn.photos.example"],
  ["#1ba1e2", "bag", "", "Store", "24 requests · 0 blocked", "store.carlos.example"],
];
const netRow = ([color, g, text, name, counts, host]) => `<div class="approw">${secSquare(color, g, text)}<div class="grow"><div class="clip">${name}</div><div class="caption">${counts}</div></div><span class="host clip" style="max-width:124px;text-align:right">${host}</span></div>`;
const secNetwork = () => `<div class="screen">${statusBar()}${secHead(1)}<div style="padding:6px 16px 2px">${field({ text: "Search apps and hosts", touch: true })}</div><div class="eyebrow secsec">Apps and sites</div><div>${netRows.map(netRow).join("")}</div>${navbar()}</div>`;
const reqHosts = [
  ["news.rio.example", "96 requests · 0 blocked", "Allowed", "allowed"],
  ["ads.tracker.example", "42 requests · 38 blocked", "Blocked", ""],
  ["fonts.type.example", "26 requests · 0 blocked", "Redirected", "redirected"],
  ["pixel.metrics.example", "8 requests · 8 faked", "Faked", "faked"],
];
const reqRow = ([host, counts, rule, cls]) => `<div class="hostrow"><div class="grow"><div class="clip">${host}</div><div class="caption">${counts}</div></div><span class="rule ${cls}">${rule}</span></div>`;
const reqSheet = `<div class="scrim"></div><div class="sheet" style="padding:0 20px var(--navbar-clear)"><div class="grip"></div><div class="title">ads.tracker.example</div><div class="caption" style="margin:6px 0 12px">42 requests today · blocked for this app</div><div class="seg" style="margin-bottom:4px"><span class="on">this app</span><span>every app</span></div><div class="optrow"><div><div>Allow</div><div class="caption">Let this host through</div></div><span class="radio"></span></div><div class="optrow"><div><div>Block</div><div class="caption">Refuse it; count what it asked</div></div><span class="radio on"></span></div><div class="optrow"><div><div>Redirect to…</div><div class="caption">Send the request somewhere else</div></div><span class="radio"></span></div><div class="joinfield">${icon("globe", 18)}<span class="grow">127.0.0.1</span></div><div class="optrow"><div><div>Fake</div><div class="caption">Answer with an empty response</div></div><span class="radio"></span></div></div>`;
const secRequest = () => `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Security · outbound</div><div style="font:var(--type-headline);letter-spacing:var(--track-headline);margin-top:2px">The Rio Ledger</div></div><div class="eyebrow secsec">Hosts contacted today</div><div>${reqHosts.map(reqRow).join("")}</div>${reqSheet}${navbar()}</div>`;
const secHotspot = () => `<div class="screen">${statusBar()}${secHead(2)}<div style="padding-top:10px">${secSetRow("wifi", "Hotspot", "On · 3 devices", toggle(true))}${secSetRow("keypad", "Name", "What the devices see", `<span class="val"><b>Jane's phone</b></span>`)}${secSetRow("lock", "Password", "Hidden until you show it", `<span class="val" style="display:flex;align-items:center;gap:12px"><b style="display:inline">••••••••</b><span class="t2">Show</span></span>`)}</div><div class="eyebrow secsec">Connected devices</div>${[["Ana's iPhone", "214 MB this session"], ["Pixel 7", "96 MB this session"], ["Kindle", "12 MB this session"]].map(([n, d]) => `<div class="devrow"><div class="grow"><div>${n}</div><div class="caption">${d}</div></div><span class="act">Block</span></div>`).join("")}<div class="eyebrow secsec">Banned on the hotspot</div><div class="secrow"><span class="sq" style="background:${SEC}">${icon("shield", 20)}</span><div class="grow"><div>2 addresses banned</div><div class="caption">Both tried the SSH port over the hotspot</div></div></div>${navbar()}</div>`;
const srvRows = [
  ["Lisbon VPS", "vps.lisbon.example", "fail2zig 0.4.13 · 4 jails · 12 bans", true],
  ["Home box", "home.lan", "fail2zig 0.4.13 · 3 jails · no bans", true],
  ["Office gateway", "gw.office.example", "fail2zig 0.4.13 · 5 jails · 41 bans this hour", false],
];
const srvRow = ([name, host, svc, ok]) => `<div class="srvrow"><span class="sq" style="background:${SEC}">${icon("terminal", 20)}</span><div class="grow"><div>${name}</div><div class="host clip">${host}</div><div class="svc clip">${svc}</div></div><span class="state${ok ? "" : " need"}"></span></div>`;
const secServers = () => `<div class="screen">${statusBar()}${secHead(3)}<div class="eyebrow secsec">Your servers</div><div>${srvRows.map(srvRow).join("")}</div><div class="caption" style="padding:12px 16px">Read over SSH. No password is kept on screen.</div><div class="grow"></div>${commandBar([{ icon: "plus", text: "Add server" }, { icon: "search", text: "Search" }], { touch: true })}${navbar()}</div>`;
const jailRows = [["sshd", "41 bans", "1,208 failures"], ["recidive", "12 bans", "640 failures"], ["postfix", "3 bans", "88 failures"]];
const lastBans = [["198.51.100.23", "sshd · 14:28"], ["203.0.113.88", "recidive · 14:22"], ["192.0.2.44", "sshd · 14:10"]];
const secServer = () => `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Security · server</div><div style="font:var(--type-headline);letter-spacing:var(--track-headline);margin-top:2px">Office gateway</div><div class="caption" style="margin-top:2px">gw.office.example · fail2zig 0.4.13</div></div><div class="dash" style="padding-top:12px"><div class="dash-hero"><span class="dash-fig">41</span><div class="caption">bans this hour<br>88 in the last 24 hours</div></div><div role="img" aria-label="Bans by hour over the last 24 hours, rising to 41 this hour">${hourBars(serverBans[2][1], { max: 41 })}</div><div class="dash-axis"><span>15:00</span><span>21:00</span><span>03:00</span><span>09:00</span><span>now</span></div></div><div class="eyebrow secsec">Jails</div>${jailRows.map(([j, bans, fails]) => `<div class="jailrow"><div class="grow"><div>${j}</div><div class="caption">${fails}</div></div><span class="n"><b>${bans.split(" ")[0]}</b> ${bans.split(" ")[1]}</span></div>`).join("")}<div class="eyebrow secsec">Last bans</div>${lastBans.map(([addr, meta]) => `<div class="hostrow"><div class="grow"><div>${addr}</div><div class="caption">${meta}</div></div><span class="rule">Unban</span></div>`).join("")}<div class="secrow" style="margin-top:10px"><span class="sq" style="background:${SEC}">${icon("check", 20)}</span><div class="grow"><div>Storage healthy</div><div class="caption">checked 2 min ago, over SSH</div></div></div>${navbar()}</div>`;
const secRadios = () => `<div class="screen">${statusBar()}${secHead(4)}<div class="eyebrow secsec">Events</div><div class="col" style="gap:6px;padding:0 16px">${notification({ kind: SEC, i: "bluetooth", title: "An unknown device asked to pair 3 times", sub: "14:02 · Refused; Bluetooth stays hidden for an hour." })}${notification({ kind: SEC, i: "wifi", title: "Another access point is calling itself Home", sub: "11:40 · Kept to the real one; the copy will not be joined." })}${notification({ kind: SEC, i: "phone", title: "The modem fell back to 2G for 4 minutes", sub: "Yesterday · Mobile data paused until 4G came back." })}</div>${navbar()}</div>`;
const profileRows = [
  ["Everyday", "The apps you open all day and Start as it is. Cobalt.", [["#60a917", "phone"], ["#0050ef", "globe"], ["#00aba9", "message"], ["#fa6800", "camera"], ["#f0a30a", "folder"]], false],
  ["Creative", "Camera, Photos, Music, Notes and the Workshop up front, Start laid out for making. Palette.", [["#fa6800", "camera"], ["#008a00", "image"], ["#d80073", "music"], ["#6a00ff", "notes"], ["#4d5b70", "wrench"]], false],
  ["Security", "Mustache with Security's line on the home; outbound requests ask before they leave. Cobalt.", [[SEC, "shield"], ["#0050ef", "globe"], ["#0b0e14", "terminal"], ["#f0a30a", "folder"]], true],
];
const profileRow = ([name, desc, apps, on]) => `<div class="bigrow"><div class="grow"><div class="nm">${name}</div><div class="caption" style="margin-top:2px">${desc}</div><div class="pfapps">${apps.map(([c, i]) => `<span style="background:${c}">${icon(i, 16)}</span>`).join("")}</div></div><span class="radio${on ? " on" : ""}"></span></div>`;
const secProfiles = () => `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Settings</div><div style="font:var(--type-headline);letter-spacing:var(--track-headline);margin-top:2px">profile</div></div><div class="caption" style="padding:10px 16px 14px">A profile is a set of apps, a Start, a theme and what asks first. Switching keeps every file.</div><div style="padding:0 16px">${profileRows.map(profileRow).join("")}</div><div style="flex:1"></div>${navbar()}</div>`;
// On the Mustache home, Security is a line like the others; when something needs the person it grows
// into a block, as the music line does, and comes last, nearest the thumb: what needs them, the
// day's counts, and the day so far by hour in the ink.
const muSecBlock = `<div class="mu-song">Office gateway needs you</div><div class="mu-secday">41 bans this hour · 1,284 blocked today</div><div class="mu-secbars">${hourBars(blockedByHour, { w: 230, h: 22 })}</div>`;
// HomeMustache as it is, its lines and its apps, with Security's line added last; every line is a door.
const mhLinesSecurity = [...mhLines, ["Security", muSecBlock]];
const mhHomeSecurity = mhHome("square", "", false, mhLinesSecurity);
const secSiteControls = `<div class="ctl"><span class="ey">Theme</span><div class="sws">${themeOrder.map((id) => `<span${id === "cobalt" ? ' class="on"' : ""} style="background:${seeds[id].ground};color:${seeds[id].ink}" title="${seeds[id].name}">Aa</span>`).join("")}</div><span class="ey" style="margin-top:6px">Layout</span><div class="segs"><span class="on">Mustache</span><span>Metro</span><span class="soon">Android · soon</span></div><span class="ey" style="margin-top:6px">Profile</span><div class="segs"><span>Everyday</span><span>Creative</span><span class="on">Security</span></div></div>`;
const websiteProfilesBoard = `<div class="web secweb"><div class="pitch"><div style="font:600 11px/1 var(--font);letter-spacing:.14em;text-transform:uppercase;color:#29221f">carlOS · profiles</div><div class="h1">One phone.<b>Three ways to use it.</b></div><div class="p">Everyday, Creative and Security are the same system with different apps, a different Start, a different theme and different defaults. Pick one under the phone: the phone changes as it runs, and every file stays where it was.</div></div><div class="phonebox"><div class="frame"><div class="scaledphone"><div>${themed("cobalt", mhHomeSecurity)}</div></div></div><div class="live"><i></i>Running in this tab · tap around</div>${secSiteControls}</div><div class="side"><div class="eyebrow" style="color:#29221f">Security profile</div><div class="h2">Calm by default.</div><div class="p">The Mustache home, with Security's line among the others; it grows when something needs you. Outbound requests ask before they leave. The theme is Cobalt.</div><div class="facts"><span>LAYOUT · MUSTACHE</span><span>THEME · COBALT</span><span>OUTBOUND · ASK</span><span>FILES · KEPT</span></div></div></div>`;

export default (tokensCss) => {
  const B = (file, title, body, note, wall = false) => ({ file, title, w: W, h: H, note, html: board({ title, tokensCss, body, css, bodyClass: wall ? "wall" : "" }) });
  return {
    title: "carlOS · phone (Compact)",
    bands: [
      { title: "The shell", date: "Nov 21, revised Dec 3", note: "The phone's home is Start: over the wallpaper, the person's own tiles in four columns, each in its own solid colour. Today leads, the person in its header; then what waits (the messages hub, the phone, the photos); the projects as counts; the doors to four sites; the apps the person made with the Workshop beside them. The dock row above the bar holds the four things a phone opens all day: Phone, the Browser, Messages, Camera. The bar is Windows Phone's: Back (held, the switcher), the mustache (Start; twice, the switcher), Search, the one field for everything. The status bar holds the time and only what the system can back; quick settings and the notifications pull down from it, the same flyout the desktop's tray opens. Tiles turn over to show new live content, one at a time.", boards: [
        B("Lock.dc.html", "Lock: the person, the time, today, what waits", `<div class="screen nobar locked">${statusBar({ time: "" })}<div class="start" style="flex:1;display:flex;flex-direction:column"><div class="tiles">${meTile()}${timeTile()}${tasksStripLocked()}${hubStrip()}${projects.map((p) => p.lock === "hidden" ? "" : projectCount(p)).join("")}</div><div class="up"><span class="ring" style="width:60px;height:60px">${icon("lock", 24)}</span></div></div></div>`, "Locked, the hub is a strip under today's: how many are new and each app's square with its count, never who or what. With nothing new the strip isn't there. The lock button at the foot opens the PIN at once (no swipe: a tap is the whole gesture); the tiles turn away only once the PIN is right, or at the tap when there is none.", true),
        B("LockPin.dc.html", "Unlock: the PIN", `<div class="screen nobar pin-screen">${statusBar()}<div class="pin-top"><div class="title pin-time">14:32</div><div class="eyebrow">Enter PIN</div></div><div class="pin-dots"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="dot"></span></div><div class="pin-pad">${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => `<div class="pin-key">${n}</div>`).join("")}<div class="pin-key blank"></div><div class="pin-key">0</div><div class="pin-key">${backspace}</div></div><div class="pin-cancel">Cancel</div></div>`, "A swipe up asks for the PIN: the keypad has no OK key, so the shell tries when the typing pauses. A wrong PIN shakes the dots, clears them and says so; five wrong ones dim the keypad and count down “Try again in 30 s”. Cancel goes back to the lock face.", true),
        B("Start.dc.html", "Start: the person, what waits, today, the projects, the doors, the made apps", startScreen(), "Start fits the screen and doesn't scroll: seven rows above the dock row. The person's photo greets them, with the date and the weather where they are, beside the messages hub (how many are new, from whom, one square per app with its count; a square opens that app). Under them Today, as tall as the photo, with + to add a task in its corner (the same sheet as the field's Add): the next three things with their projects and times (the dentist with when to leave), the day's projects in one line with their open counts, how many are done. Then the doors: the Store, Runs (an app the person made, live with the week), two sites. Last, the assistant's tile, Suggested: one thing the system offers to do (here, make an app for the Lisbon bills) and where it saw the need; beside it what is playing, Files and the Workshop, where the person's apps are made. Tiles with live state are solid in their colour; tiles that only open something let the wallpaper through, their colour in their mark. Nothing is said twice. The dock row sits on the same grid, the four squares a phone opens all day: Phone (a missed call is its count), the Browser, Messages (how many are new), Camera. Search is the bar's, at the right: it takes an address, an app, a question or a request, and lists every app; a swipe to the left opens all apps. The bar: Back, the mustache (Start), Search. Held, Back opens the switcher; so does the mustache tapped twice, and a swipe up from the bar.", true),
        B("StartTint.dc.html", "Test: the colours glassed too, less", startScreen({ tint: true }), "Start with its coloured tiles turned to glass as well, less than the doors: each keeps its colour, with the picture showing through it at a third, so the aurora runs under the whole grid and the colours still say which tile is which.", true),
        B("StartDark.dc.html", "Test: every tile glass, the ground dark", startScreen({ ground: "dark allglass" }), "Every tile is glass, the live ones too, showing the picture sharp; around the tiles the ground is near black, so the picture is seen only through the tiles (Windows Phone 8.1's transparent tiles). Colour stays only in the marks: the hub's app squares, the projects', the album; the person's photo stays a photo.", true),
        B("SearchApps.dc.html", "Search: tapped, every app under the field", `<div class="screen">${statusBar()}<div style="padding:4px 16px">${field({ value: '<span class="caret"></span>', touch: true })}</div><div class="eyebrow" style="margin:18px 16px 12px">All apps</div><div class="appgrid">${["browser", "files", "messages", "settings", "terminal"].map((a) => `<div class="cell">${appIcon(a, 56)}<span>${apps[a].name}</span></div>`).join("")}</div><div style="flex:1"></div>${keyboard}${navbar({ keyboard: true })}</div>`, "The dock's search field opens this, the keyboard already up: every app by name under the field, so an app is one tap away and an address is typed straight over it. Typing filters the apps first, then Go to and Search the web as in Search. A swipe to the left on Start opens the same list as a page."),
        B("Power.dc.html", "Power: from quick settings' Power tile", `<div class="screen">${statusBar()}<div class="start">${startTiles()}</div><div class="scrim"></div><div class="sheet" style="padding:0 20px var(--navbar-clear)"><div class="grip"></div>${powerRow("lock", "Lock", "")}${powerRow("user", "Sign out", "Back to the login screen, where another session can start")}${powerRow("reload", "Restart", "")}${powerRow("power", "Power off", "")}<div style="height:12px"></div></div>${navbar()}</div>`, "Quick settings' Power tile (and holding the power key) opens this sheet: Lock, Sign out, Restart, Power off. Signing out is here, with the other ways to end something, not on the lock screen."),
        B("Search.dc.html", "Search: typed, with the keyboard up", `<div class="screen">${statusBar()}<div style="padding:4px 16px">${field({ value: 'nix<span style="opacity:.45">os.org</span>', touch: true })}</div><div class="eyebrow" style="margin:18px 16px 6px">Go to</div><div class="lrow rich sel"><span class="kind" style="background:#5277c3">${icon("globe", 20)}</span><div><div>nixos.org</div><div class="caption">Visited 3 days ago</div></div></div><div class="lrow rich"><span class="kind" style="background:#24292f">${icon("github", 20)}</span><div><div>github.com/NixOS/nixpkgs</div><div class="caption">Open in a tab</div></div></div><div class="eyebrow" style="margin:16px 16px 6px">Search the web</div><div class="lrow rich"><span class="kind" style="background:var(--raised)">${icon("search", 20)}</span><div><div>nix</div><div class="caption">Search the web</div></div></div><div style="flex:1"></div>${keyboard}${navbar({ keyboard: true })}</div>`, "The same results as the desktop's search, in the same order: Go to, Search the web, then Files. Go opens the first row."),
        B("QuickSettings.dc.html", "Quick settings and notifications, pulled down", `<div class="screen" style="background:rgba(12,13,22,.94)">${statusBar()}<div style="padding:0 16px"><div class="row" style="justify-content:space-between;align-items:baseline;margin:4px 0 16px"><span class="display" style="font-size:48px">14:32</span><span class="caption">Sat 21 Nov · 82%</span></div><div style="display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:82px;gap:6px">${quickToggle({ i: "wifi", text: "Home-5G", on: true })}${qtile({ svg: mobileTile, text: "Mobile data", on: true })}${qtile({ svg: planeTile, text: "Airplane mode" })}${quickToggle({ i: "bluetooth", text: "Bluetooth" })}${quickToggle({ i: "moon", text: "Do not disturb" })}${quickToggle({ i: "shield", text: "Blocking", on: true })}${quickToggle({ i: "sun", text: "Night light" })}${quickToggle({ i: "lock", text: "Rotation lock" })}${quickToggle({ i: "power", text: "Power" })}${quickToggle({ i: "settings", text: "All settings" })}</div><div class="col" style="gap:14px;margin:18px 0">${slider(70, "sun")}${slider(45, "volume")}</div><div class="eyebrow" style="margin-bottom:10px">Notifications</div><div class="col" style="gap:6px">${notifications.map((n) => notification(n)).join("")}</div></div>${navbar()}</div>`, "The desktop's tray flyout at the phone's size: Wi-Fi, mobile data and airplane mode first when the phone has them, then the other toggles, the same sliders, the same notifications.", true),
      ] },
      { title: "Browser", date: "Nov 21", note: "On a phone the address sits at the bottom, under the thumb, with the blocked count, the tab counter and More. Tabs are a page of cards behind the counter; a site's request and the downloads come up as sheets from the bottom, the desktop's flyouts at this size.", boards: [
        B("Browser.dc.html", "A page; the address at the bottom", `<div class="screen" style="background:#fff">${statusBar({ style: "background:#fff;color:#111" })}${wiki}${urlbar}${navbar()}</div>`, "The page takes everything but the status bar and the address bar. Scrolling down hides the address bar; scrolling up brings it back."),
        B("Tabs.dc.html", "Tabs: a page of cards", `<div class="screen">${statusBar()}<div class="head" style="padding-bottom:14px">${pivots(["tabs", "downloads"], 0)}</div><div class="cards">${tabs.map((t, i) => `<div class="card${i === 0 ? " on" : ""}"><div class="top">${favicon(t)}<span class="clip grow">${t.title}</span>${icon("x", 13)}</div><div class="shot" style="${t.shot ? `background-image:url(${t.shot})` : "background:#f6f6ef"}"></div></div>`).join("")}</div><div style="display:flex;justify-content:center;padding:14px 0 38px">${button("New tab", { icon: "plus", primary: true, touch: true })}</div>${navbar()}</div>`, "The desktop's tab strip as cards: the same tabs in the same order, the active one framed in the accent. Downloads is the next pivot."),
        B("BrowserAsk.dc.html", "A site asks: a sheet from the bottom", `<div class="screen" style="background:#fff">${statusBar({ style: "background:#fff;color:#111" })}${wiki}<div class="scrim"></div><div class="sheet" style="padding:0 20px var(--navbar-clear)"><div class="grip"></div><div class="row" style="gap:14px;align-items:flex-start"><span class="app-icon" style="width:40px;height:40px;background:var(--warning)">${icon("bell", 20)}</span><div><div class="title">en.wikipedia.org wants to send notifications</div><div class="caption" style="margin-top:6px">Sites get nothing until you allow it. Change it later in Settings, Privacy.</div></div></div><div class="row" style="gap:8px;margin-top:22px">${button("Don't allow", { touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}${button("Allow", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}</div></div>${navbar()}</div>`, "The desktop's prompt as a sheet: the same words, the same two buttons, side by side and equally large."),
        B("Downloads.dc.html", "Downloads: the next pivot after the tabs", `<div class="screen">${statusBar()}<div class="head" style="padding-bottom:10px">${pivots(["tabs", "downloads"], 1)}</div><div class="col" style="gap:6px;padding:0 16px">${notification({ kind: "violet", i: "archive", title: "nixpkgs-master.zip", sub: "62 of 101 MB · 4 s left" })}<div style="margin:-2px 12px 6px 60px">${progress(62)}</div>${notification({ kind: "cobalt", i: "disk", title: "os-sealed-20261121.qcow2", sub: "604 MB · github.com" })}${notification({ kind: "steel", i: "notes", title: "evil.txt", sub: "Saved as evil.txt; the site asked for ../../evil.txt" })}</div><div style="flex:1"></div>${commandBar([{ icon: "folder", text: "Open folder" }, { icon: "x", text: "Clear" }], { touch: true })}${navbar()}</div>`, "The same rows as the desktop's downloads flyout."),
      ] },
      { title: "Files", date: "Nov 21", note: "Files on a phone: the places as pivots (the desktop's nav pane), the same rows rich, the commands at the bottom. With nothing selected the bar offers New folder, Search, Sort and Select; a selection swaps it for what acts on the file.", boards: [
        B("Files.dc.html", "Files: Downloads", filesScreen(), "The same ten downloads the desktop shows, in the same order."),
        B("FilesSelected.dc.html", "A file selected: the commands change", filesScreen({ sel: 2 }), "Long-press selects; the bar's commands are the desktop's (Open, Rename, Move, Delete), More holds the rest."),
        B("FilesDelete.dc.html", "Delete asks first, at the bottom", filesScreen({ sel: 2, touchCmds: false, overlay: `<div class="scrim"></div><div class="sheet" style="padding:0 20px var(--navbar-clear)"><div class="grip"></div><div class="title">Delete “os-sealed-20261121.qcow2”?</div><div class="caption" style="margin:8px 0 22px">604 MB. It goes straight away: there is no trash yet.</div><div class="row" style="gap:8px">${button("Cancel", { touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}${button("Delete", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}</div></div>` }), "The desktop's dialog, full width at the bottom where the thumb is."),
      ] },
      { title: "Music", date: "Nov 21", note: "Music's two places are pivots: now playing, the whole screen for the album playing, and the collection. Magenta, the app's colour, is its accent.", boards: [
        B("Music.dc.html", "Now playing", `<div class="screen">${statusBar()}<div class="head">${`<div class="eyebrow">Music</div>`}${pivots(["now playing", "collection"], 0)}</div><div style="padding:14px 16px 0;flex:1" class="col"><div class="cover c11" style="width:358px;height:358px;box-shadow:var(--shadow3)"></div><div style="font:200 40px/1.05 var(--font);margin-top:22px">Night Lines</div><div class="eyebrow" style="margin-top:8px;color:var(--text)">The Static Field <span class="t3">· 2021</span></div><div class="row caption" style="gap:10px;margin-top:22px">2:14<div class="grow">${progress(27).replace("var(--accent)", "var(--magenta)")}</div>8:08</div><div class="row" style="justify-content:space-between;margin-top:20px"><span class="ring" style="opacity:.45">${icon("shuffle", 19)}</span><span class="ring">${icon("prev", 19)}</span><span class="ring" style="width:72px;height:72px;background:var(--magenta);box-shadow:none">${icon("pause", 26)}</span><span class="ring">${icon("next", 19)}</span><span class="ring" style="opacity:.45">${icon("repeat", 19)}</span></div></div>${navbar()}</div>`, "The desktop's player bar becomes the whole screen; the play button takes the app's colour."),
        B("Collection.dc.html", "The collection", `<div class="screen">${statusBar()}<div class="head">${`<div class="eyebrow">Music</div>`}${pivots(["now playing", "collection"], 1)}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:16px 12px;padding:16px;flex:1;overflow:hidden">${albums.slice(0, 6).map(([c, t, a]) => `<div><div class="cover ${c}" style="aspect-ratio:1"></div><div class="label clip" style="margin-top:8px">${t}</div><div class="caption">${a}</div></div>`).join("")}</div><div class="row" style="gap:12px;padding:10px 16px 36px;background:var(--bar)"><div class="cover c11" style="width:48px;height:48px"></div><div class="grow"><div class="label">Night Lines</div><div class="caption">The Static Field</div></div>${icon("pause", 22)}</div>${navbar()}</div>`, "The player shrinks to a strip at the foot while browsing; tapping it goes back to now playing."),
      ] },
      { title: "Settings", date: "Nov 21", note: "Settings' pages are the desktop's nav pane, here a list of words with a line under each; a page opens full screen with the same rows.", boards: [
        B("Settings.dc.html", "Settings: the pages as words", `<div class="screen">${statusBar()}<div class="head">${`<div class="eyebrow">Settings</div>`}${pivots(["system", "privacy"], 0)}</div><div style="padding-top:10px">${[["cobalt", "wifi", "network", "Home-5G · connected"], ["violet", "sun", "display", "brightness, night light, text size"], ["magenta", "volume", "sound", "speaker · 45%"], ["teal", "download", "updates", "20261122 ready · restart to install"], ["steel", "notes", "fonts and languages", "on demand"], ["night", "terminal", "development", "2 VMs"], ["crimson", "settings", "about", "carlOS 20261121 · sealed"]].map(([c, i, t, s]) => `<div class="setrow"><span class="k2" style="background:var(--${c})">${icon(i, 20)}</span><div><div style="font:300 20px/1.2 var(--font)">${t}</div><div class="caption">${s}</div></div></div>`).join("")}</div>${navbar()}</div>`, "The same pages, in the same order, as the desktop's Settings window."),
        B("SettingsPrivacy.dc.html", "Privacy", `<div class="screen">${statusBar()}<div class="head">${`<div class="eyebrow">Settings</div>`}${pivots(["system", "privacy"], 1)}</div><div class="col" style="gap:4px;padding:14px 16px">${[["Block ads and trackers", "80,412 hosts, updated with the system", toggle(true)], ["Blocked today", "Across every tab", '<span class="t2">1,284</span>'], ["Location", "Asks each time", '<span class="t2">Ask</span>'], ["Camera and microphone", "Asks each time", '<span class="t2">Ask</span>'], ["Notifications", "Sites are refused", '<span class="t2">Block</span>'], ["Pop-ups", "Opened as tabs", '<span class="t2">As tabs</span>']].map(([t, s, e]) => `<div class="row" style="gap:14px;padding:14px 16px;background:var(--raised)"><div class="grow"><div>${t}</div><div class="caption">${s}</div></div>${e}</div>`).join("")}</div>${navbar()}</div>`, "The desktop's Privacy page, row for row."),
        B("SettingsWifi.dc.html", "Wi-Fi networks", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Settings</div><div style="font:var(--type-headline);letter-spacing:var(--track-headline);margin-top:2px">network</div></div><div style="padding-top:10px"><div class="setrow"><span class="k2" style="background:var(--cobalt)">${icon("wifi", 20)}</span><div class="grow"><div style="font:300 20px/1.2 var(--font)">Wi-Fi</div><div class="caption">On</div></div>${toggle(true)}</div></div><div class="eyebrow" style="margin:18px var(--margin) 4px">Networks</div><div>${wifiRow({ name: "Home", signal: 92, secure: true, active: true })}${wifiRow({ name: "Office", signal: 74, secure: true })}${wifiRow({ name: "Cafe Wi-Fi", signal: 58, secure: true })}${wifiRow({ name: "Guest", signal: 26, secure: false })}</div><div class="caption" style="margin:14px var(--margin)">A saved open network joins straight away; a secured one asks for its password.</div>${navbar()}</div>`, "The switch first, the connected network with a check, then the networks in reach: 56 px rows with the signal's three arcs and a lock when secured. Names here are made up; a real phone shows the person's own and they are never logged."),
        B("SettingsWifiJoin.dc.html", "Joining a network", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Settings</div><div style="font:var(--type-headline);letter-spacing:var(--track-headline);margin-top:2px">network</div></div><div style="padding-top:10px"><div class="setrow"><span class="k2" style="background:var(--cobalt)">${icon("wifi", 20)}</span><div class="grow"><div style="font:300 20px/1.2 var(--font)">Wi-Fi</div><div class="caption">On</div></div>${toggle(true)}</div></div><div class="eyebrow" style="margin:18px var(--margin) 4px">Networks</div><div>${wifiRow({ name: "Home", signal: 92, secure: true, active: true })}${wifiRow({ name: "Office", signal: 74, secure: true })}${wifiRow({ name: "Cafe Wi-Fi", signal: 58, secure: true })}${wifiRow({ name: "Guest", signal: 26, secure: false })}</div><div class="scrim"></div><div class="sheet" style="bottom:calc(280px + var(--navbar-clear));padding:0 20px 18px"><div class="grip"></div><div class="title">Cafe Wi-Fi</div><div class="caption" style="margin:6px 0 14px">Enter the password to join.</div><div class="joinfield">${icon("lock", 18)}<span class="dots grow">••••••••</span><span class="caption">Show</span></div><div class="row" style="gap:8px;margin-top:18px">${button("Cancel", { touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}${button("Join", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}</div></div>${keyboard}${navbar({ keyboard: true })}</div>`, "A sheet from the bottom above the keyboard: the network's name, the password (with Show), Cancel and Join. The password goes to nmcli on its stdin, never on a command line."),
      ] },
      { title: "Messages", date: "Nov 22", note: "Messages owns teal. Conversations are one place for now, kept as a pivot so it sits where the other apps' places do; each conversation is a rich row with a square avatar cut from the name, and the unread count is a small square in the app's colour. A conversation is bubbles with square corners: theirs on the raised surface, mine in teal, the time a caption under each group. New message and Search sit in the command bar. Until the phone has contacts, a conversation, its tile on Start and its notification show the number where these boards show a name. A notification arriving is a banner from the top, and the same notification later waits in Quick settings.", boards: [
        B("Messages.dc.html", "Messages: the conversations", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Messages</div>${pivots(["conversations"], 0)}</div><div class="rows grow" style="overflow:hidden">${threads.map(threadRow).join("")}</div>${commandBar([{ icon: "plus", text: "New message" }, { icon: "search", text: "Search" }], { touch: true })}${navbar()}</div>`, "One place for now, so the pivot reads “conversations” and the app still names its places the way every app does. Avatars are square tiles cut from the name's letters, not photographs."),
        B("Conversation.dc.html", "A conversation, with the keyboard up", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Messages</div><div style="font:300 30px/1.1 var(--font);margin-top:2px">Ana</div></div><div class="msgs grow"><div class="msg them">Morning! Are we still on for coffee today?</div><div class="msg them">I can be there a little early.</div><div class="msgtime" style="align-self:flex-start">14:26</div><div class="msg me">Yes — 4 at the usual place?</div><div class="msgtime" style="align-self:flex-end">14:28</div><div class="msg them">Perfect.</div><div class="msg them">Bring the book you mentioned</div><div class="msgtime" style="align-self:flex-start">14:30</div></div><div class="compose">${field({ icon: null, text: "Message", touch: true })}<span class="send">${icon("send", 20)}</span></div>${keyboard}${navbar({ keyboard: true })}</div>`, "The name is the title; Back in the navigation bar returns to the conversations. Bubbles have square corners, and the time is a caption under each group rather than on every bubble. With the keyboard up, Back is a chevron down and closes it."),
        B("NewMessage.dc.html", "New message: to a person", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Messages</div><div style="font:300 30px/1.1 var(--font);margin-top:2px">New message</div></div><div style="padding:6px var(--margin) 4px">${field({ icon: "user", text: "Name or number", touch: true })}</div><div class="eyebrow" style="margin:16px var(--margin) 4px">Suggestions</div><div class="rows">${["Ana", "Bruno", "Camila", "Elena", "Tennis group"].map((name) => `<div class="thread">${avatar(name)}<div class="grow"><div>${name}</div><div class="msgline">Message</div></div></div>`).join("")}</div><div style="flex:1"></div><div class="compose">${field({ icon: null, text: "Message", touch: true })}<span class="send">${icon("send", 20)}</span></div>${navbar()}</div>`, "A name or a number goes in the To field; the people the person writes to most are the suggestions under it, as the same rich rows. The compose field waits at the bottom, where the keyboard will meet it."),
        B("Typing.dc.html", "Typing: the key under the finger", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Messages</div><div style="font:300 30px/1.1 var(--font);margin-top:2px">Ana</div></div><div style="flex:1"></div><div class="compose">${field({ icon: "", value: 'Bom di<span class="caret"></span>', touch: true })}<span class="send">${icon("send", 20)}</span></div>${keyboardPress}${navbar({ keyboard: true })}</div>`, "Above the keys, three words for the one being typed (Portuguese and English, and the person's own words as they type them), the likeliest in the middle; a tap types it whole. A pressed letter shows above the finger, larger, in the accent, and types when the finger lifts; sliding to the next key moves it there first. Every touch goes to the nearest key, the margins beside a and l and the gaps between keys included, and a second thumb coming down types the first letter at once."),
        B("Accents.dc.html", "Accents: a long press on a letter", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Messages</div><div style="font:300 30px/1.1 var(--font);margin-top:2px">Ana</div></div><div style="flex:1"></div><div class="compose">${field({ icon: "", value: 'At<span class="caret"></span>', touch: true })}<span class="send">${icon("send", 20)}</span></div>${keyboardAccents}${navbar({ keyboard: true })}</div>`, "Held, a letter shows its accents above it; sliding picks one and letting go types it. A sentence starts with a capital, and two spaces end it with a full stop."),
        B("Notification.dc.html", "A message arrives over Files", filesScreen({ overlay: messageBanner }), "The banner slides from under the status bar, full width minus the margins, on the raised surface with the level 3 shadow. It leaves on its own after a few seconds; a tap opens the conversation, a swipe up dismisses it."),
        B("QuickSettingsMessages.dc.html", "The same notification, waiting in Quick settings", `<div class="screen" style="background:rgba(12,13,22,.94)">${statusBar()}<div style="padding:0 16px"><div class="row" style="justify-content:space-between;align-items:baseline;margin:4px 0 16px"><span class="display" style="font-size:48px">14:32</span><span class="caption">Sat 22 Nov · 82%</span></div><div style="display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:82px;gap:6px">${quickToggle({ i: "wifi", text: "Home-5G", on: true })}${qtile({ svg: mobileTile, text: "Mobile data", on: true })}${qtile({ svg: planeTile, text: "Airplane mode" })}${quickToggle({ i: "bluetooth", text: "Bluetooth" })}${quickToggle({ i: "moon", text: "Do not disturb" })}${quickToggle({ i: "shield", text: "Blocking", on: true })}${quickToggle({ i: "sun", text: "Night light" })}${quickToggle({ i: "lock", text: "Rotation lock" })}${quickToggle({ i: "power", text: "Power" })}${quickToggle({ i: "settings", text: "All settings" })}</div><div class="col" style="gap:14px;margin:18px 0">${slider(70, "sun")}${slider(45, "volume")}</div><div class="eyebrow" style="margin-bottom:10px">Notifications</div><div class="col" style="gap:6px">${notification({ kind: "teal", i: "message", title: "Ana", sub: "Are we still on for coffee at 4?" })}${notifications.map((n) => notification(n)).join("")}</div></div>${navbar()}</div>`, "The banner that went away is not lost: the same message waits as a notification row in Quick settings, with the Messages icon on teal, the app's colour.", true),
      ] },
      { title: "Today", date: "Nov 22", note: "carlOS keeps track of what the person is working on. Tasks (crimson) holds projects, which can be anything (carlOS, a trip, the taxes), each with its own colour and what the lock screen may show of it (titles, counts or nothing), and duties, the things that come back every day, some at a time that reminds. Start leads with Today: the person, the day and the weather, the next things to do with their boxes, how many are done; then the messages, then the projects as live tiles, then the sites. The lock screen is Start locked: Today becomes the time, the progress and what is next; each project shows what it allows.", boards: [
        B("TasksToday.dc.html", "Tasks: today", `<div class="screen">${statusBar()}${tasksHead(0)}${tasksProgress}<div class="rows grow" style="overflow:hidden">${today.filter((t) => !t.done).map((t) => taskRow(t)).join("")}<div class="eyebrow" style="margin:14px 16px 4px">Done</div>${today.filter((t) => t.done).map((t) => taskRow(t)).join("")}</div>${commandBar([{ icon: "plus", text: "Add" }, { icon: "list", text: "Plan" }], { touch: true })}${navbar()}</div>`, "The day in one list: duties at their times, among the tasks planned for today, each task with its project's colour. A tap on the box ticks it, here and on Start; what is done moves under Done. Plan picks tasks from the projects for today."),
        B("TasksProjects.dc.html", "Tasks: projects", `<div class="screen">${statusBar()}${tasksHead(1)}<div class="rows grow" style="overflow:hidden;padding-top:6px">${projects.map(projectRow).join("")}</div>${commandBar([{ icon: "plus", text: "New project" }], { touch: true })}${navbar()}</div>`, "Every project, anything at all, in its colour with how many tasks are open and the next one."),
        B("TasksProject.dc.html", "A project", `<div class="screen">${statusBar({ style: "background:#4f46e5;color:#fff" })}<div class="phead" style="background:#4f46e5"><div class="eyebrow" style="color:#fff;opacity:.8">Project</div><div style="font:300 34px/1.1 var(--font)">carlOS</div><div class="caption" style="color:rgba(255,255,255,.85)">4 open · 12 done</div></div><div class="rows grow" style="overflow:hidden;padding-top:6px">${carlosTasks.filter((t) => !t.done).map((t) => taskRow(t)).join("")}<div class="trow"><span class="t2">${icon("check", 18)}</span><span class="tt t2">12 done</span></div><div class="trow" style="margin-top:8px;box-shadow:inset 0 1px 0 var(--line)"><span class="t2">${icon("lock", 18)}</span><span class="tt">On the lock screen</span><span class="tm">Titles ${icon("chevron", 14)}</span></div></div>${commandBar([{ icon: "plus", text: "Add" }, { icon: "settings", text: "Edit" }], { touch: true })}${navbar()}</div>`, "A project's page in its own colour: its open tasks, what is done, and what the lock screen may show of it."),
        B("TasksProjectLock.dc.html", "What the lock screen shows of a project", `<div class="screen">${statusBar({ style: "background:#4f46e5;color:#fff" })}<div class="phead" style="background:#4f46e5"><div class="eyebrow" style="color:#fff;opacity:.8">Project</div><div style="font:300 34px/1.1 var(--font)">carlOS</div><div class="caption" style="color:rgba(255,255,255,.85)">4 open · 12 done</div></div><div style="flex:1"></div><div class="scrim"></div><div class="sheet" style="padding:0 20px var(--navbar-clear)"><div class="grip"></div><div class="title">On the lock screen</div><div class="caption" style="margin:6px 0 10px">Anyone holding the phone can see the lock screen.</div>${[["Titles", "4 open, and the next task by its name", true], ["Counts", "Only how many are open", false], ["Hidden", "Nothing of this project", false]].map(([t, c, on]) => `<div class="optrow"><div><div>${t}</div><div class="caption">${c}</div></div><span class="radio${on ? " on" : ""}"></span></div>`).join("")}<div style="height:14px"></div></div>${navbar()}</div>`, "Three choices per project: titles, counts, or nothing. Today's tile on the lock screen follows the same rule for the next task."),
        B("TasksDuties.dc.html", "Tasks: duties", `<div class="screen">${statusBar()}${tasksHead(2)}<div class="rows grow" style="overflow:hidden;padding-top:6px">${duties.map(dutyRow).join("")}</div>${commandBar([{ icon: "plus", text: "Add duty" }], { touch: true })}${navbar()}</div>`, "What comes back: every day or on some days, some at a time that reminds. Each morning they start unticked; the run of days in a row is kept."),
        B("AddTask.dc.html", "Adding from search", `<div class="screen">${statusBar()}<div style="padding:4px 16px">${field({ value: 'call the bank tomorrow', touch: true })}</div><div class="eyebrow" style="margin:18px 16px 6px">Add</div><div class="lrow rich sel"><span class="kind" style="background:var(--crimson)">${icon("plus", 20)}</span><div class="grow"><div>Call the bank</div><div class="caption">Tomorrow · a task</div></div></div><div class="chips" style="padding:8px 16px 4px"><span class="chip2 on">Inbox</span>${projects.map((p) => `<span class="chip2"><span class="pdot" style="background:${p.color}"></span>${p.name}</span>`).join("")}</div><div class="eyebrow" style="margin:16px 16px 6px">Search the web</div><div class="lrow rich"><span class="kind" style="background:var(--raised)">${icon("search", 20)}</span><div><div>call the bank tomorrow</div><div class="caption">Search the web</div></div></div><div style="flex:1"></div>${keyboard}${navbar({ keyboard: true })}</div>`, "Anything typed into search can become a task: Add is the first row, with the day read from the words (tomorrow) and the project to put it in, Inbox unless one is picked."),
        B("Reminder.dc.html", "A duty reminds", filesScreen({ overlay: reminderBanner }), "At its time a duty comes down as a banner over whatever is open, with Done and In 10 min; the same reminder waits in quick settings until it's done."),
      ] },
      { title: "Camera", date: "Nov 23", note: "Camera (orange) is the picture and one button. The viewfinder fills the screen under a transparent status bar; the controls sit on a dark band above the navigation bar: the last photo on the left (it opens Pictures), the shutter, a white ring, in the middle, and switching cameras on the right, dimmed while the phone has one that works. A chip at the top names the camera in use. A photo goes to Pictures and says so for a moment; nothing else asks for attention.", boards: [
        B("Camera.dc.html", "Camera: the viewfinder", viewfinder(), "Edge to edge, as the camera sees it; the bars stay transparent over the picture, white, with a soft shade at the top so the status bar reads on a bright scene."),
        B("CameraShot.dc.html", "A photo taken", viewfinder({ shot: true }), "The last photo takes its place on the left and a short note says where it went."),
      ] },
      { title: "Phone", date: "Nov 24", note: "Phone (lime) holds calls and the people they're with: recents, people and the keypad are its pivots, and Messages names the same people. A call takes the whole screen, over any app and over the lock screen (answering doesn't unlock the phone): the caller large and light, square buttons, lime to answer and crimson to end. Missed calls are crimson in recents and wait in the hub.", boards: [
        B("Phone.dc.html", "Phone: recents", `<div class="screen">${statusBar()}${phoneHead(0)}<div class="grow" style="overflow:hidden">${recents.map(callRow).join("")}</div>${navbar()}</div>`, "Calls newest first: who (missed in crimson, with how many), in or out and the line, when; the phone on the right calls back. A tap opens the person."),
        B("PhoneKeypad.dc.html", "Phone: the keypad", `<div class="screen">${statusBar()}${phoneHead(2)}<div class="dialnum">21 5550-01</div><div class="dialmatch">Ana Souza · Mãe · 4 more</div><div class="grow"></div><div class="dialpad">${[["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"], ["*", ""], ["0", "+"], ["#", ""]].map(([d, l]) => `<span>${d}<small>${l || "&nbsp;"}</small></span>`).join("")}</div><div class="dialgo"><span class="call">${icon("phone", 24)}</span><span class="back">${icon("left", 22)}</span></div><div style="height:12px"></div>${navbar()}</div>`, "The number large and light; under it, the people whose numbers or names (by the keys' letters) match. Square keys, a long press on 0 for +. Call is lime and wide."),
        B("PhonePeople.dc.html", "Phone: people", `<div class="screen">${statusBar()}${phoneHead(1)}<div class="grow" style="overflow:hidden">${["A", "B", "C", "D", "E", "M"].map((letter) => `<div class="letter">${letter.toLowerCase()}</div>${people.filter((p) => p.name.startsWith(letter)).map((p) => `<div class="thread">${avatar(p.name)}<div class="grow"><div style="font:300 20px/1.2 var(--font)">${p.name}</div><div class="msgline">${p.kind}</div></div></div>`).join("")}`).join("")}</div>${navbar()}</div>`, "By letter, each letter a lime square as Windows Phone had them: a tap on one shows every letter to jump to. People come from a .vcf file (Google Contacts and Android export one) or are added here."),
        B("Contact.dc.html", "A person", `<div class="screen contact">${statusBar()}<div class="head"><div class="eyebrow">Phone</div></div><div class="bigname">Ana Souza</div>${photoFor("Ana Souza")}<div class="lrow rich"><span class="kind" style="background:var(--lime)">${icon("phone", 20)}</span><div class="grow"><div>Call mobile</div><div class="caption">+55 21 5550-0142</div></div></div><div class="lrow rich"><span class="kind" style="background:var(--teal)">${icon("message", 20)}</span><div class="grow"><div>Text</div><div class="caption">In Messages</div></div></div><div class="eyebrow" style="margin:18px var(--margin) 4px">Recent</div>${callRow(recents[0])}<div class="grow"></div>${navbar()}</div>`, "The name large, the picture as a square, then what can be done: call, text. Recent calls with them below. Edit and Delete are in the commands, as in Files."),
        B("IncomingCall.dc.html", "A call comes in", callScreen({ state: "Incoming call", name: "Ana Souza", line: "mobile · +55 21 5550-0142", buttons: `<div class="callend"><span class="decline">${icon("hangup", 22)}Decline</span><span class="answer">${icon("phone", 22)}Answer</span></div>` }), "Over everything, the lock screen included, while it rings and vibrates. Answer is lime on the right, where the thumb is; Decline crimson. The power key silences it."),
        B("InCall.dc.html", "On a call", callScreen({ state: "04:12", name: "Ana Souza", line: "mobile · +55 21 5550-0142", buttons: `<div class="callbtns"><span class="on">${icon("volume", 22)}Speaker</span><span>${icon("micoff", 22)}Mute</span><span>${icon("keypad", 22)}Keypad</span></div><div class="callend"><span class="end">${icon("hangup", 22)}End call</span></div>` }), "The time on the call where the state was. Speaker, mute and the keypad as square toggles (on in the accent); End is crimson and wide. The screen turns off at the ear."),
      ] },
      { title: "Photos", date: "Nov 24", note: "Photos (emerald) is the camera's other half: every photo in ~/Pictures by day, newest first, as square thumbnails two pixels apart, and one photo at a time on black. The camera's last photo opens the viewer on it; Files' Pictures opens the grid.", boards: [
        B("Photos.dc.html", "Photos: every photo by day", photosScreen(), "Days are eyebrows (Today, Yesterday, then the date), four thumbnails a row, the backend making and keeping them small so the grid scrolls fast. A tap opens the viewer; a long press selects, as in Files."),
        B("PhotoViewer.dc.html", "One photo", photoViewer(), "The photo alone on black, the whole of it; swipe for the next or the previous, pinch to zoom, a tap hides the bars. Above, when and with which camera; below, Info and Delete."),
        B("PhotoDelete.dc.html", "Delete asks first", photoViewer({ overlay: `<div class="scrim"></div><div class="sheet" style="padding:0 20px var(--navbar-clear)"><div class="grip"></div><div class="title">Delete this photo?</div><div class="caption" style="margin:8px 0 22px">It stays in Trash for 30 days, then goes for good.</div><div class="row" style="gap:8px">${button("Cancel", { touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}${button("Delete", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}</div></div>` }), "As in Files: a sheet from the bottom, Delete beside Cancel. Deleted photos wait in a Trash for 30 days, so a slip can be undone from Files."),
      ] },
      { title: "Store", date: "Nov 22", note: "The store installs web apps: sites and PWAs from a catalogue reviewed in the open (carlOS's apps/), some with an adapter that lays a site out for a phone. An installed app is an app, not a tab: its tile on Start, its row in All apps, its own window and card in the switcher, no address bar, the browser's logins. Installing is where it may notify. Its places are pivots here and the nav pane on the desktop: discover, categories, installed. The browser's More offers Install on a site the catalogue knows or one with a manifest; search finds what isn't installed yet.", boards: [
        B("Store.dc.html", "Store: discover", `<div class="screen">${statusBar()}${storeHead(0)}<div style="padding:10px 16px 0">${field({ text: "Search apps and sites", touch: true })}</div><div class="grow" style="overflow:hidden;padding:14px 16px 0"><div class="hero" style="background:#6965db"><span class="art">${glyph("notes", 64)}</span><span class="eyebrow" style="color:#fff;opacity:.8">This week</span><div style="font:300 28px/1.1 var(--font)">Excalidraw</div><div class="caption" style="color:#fff">Diagrams that look drawn by hand. Works offline.</div></div>${shelf("messaging")}${shelf("ai")}${shelf("read")}</div>${navbar()}</div>`, "The week's pick in its own colour, then the shelves, each a row of the apps' tiles exactly as Start will show them. A tile opens the app's page."),
        B("StoreApp.dc.html", "An app's page", whatsappPage, "The app's colour fills the top and, by the bars' rule, the status bar. Install is the one primary action. The facts say what it is and what it may do: the kind (here an adapter, layout only), notifications, where it was tested and where it comes from."),
        B("StoreInstall.dc.html", "Install: what it gets, then Install", whatsappPage.replace(`<div style="flex:1"></div>${navbar()}</div>`, `<div style="flex:1"></div>${installSheet}${navbar()}</div>`), "The sheet shows the tile it will get and three switches: Start, notifications, the adapter. Nothing else is asked; other permissions (the camera, the microphone) are asked by the app when it needs them, as in the browser."),
        B("StoreInstalled.dc.html", "Installed", `<div class="screen">${statusBar()}${storeHead(2)}<div class="rows grow" style="overflow:hidden;padding-top:8px">${[[byId("whatsapp"), "Phone layout · notifications"], [byId("lichess"), "Phone layout"], [byId("claude"), "Works offline · notifications"], [byId("hn"), "A site"], [byId("lobsters"), "A site"]].map(([e, sub]) => installedRow(e, sub)).join("")}</div>${commandBar([{ icon: "plus", text: "Add a site" }, { icon: "search", text: "Search" }], { touch: true })}${navbar()}</div>`, "What is installed, with what each one got. A long press offers Open, Notifications on or off, and Remove. Add a site installs any address: a PWA brings its own name, icon and colour; any other site gets its letter on the colour of its icon."),
        B("SearchStore.dc.html", "Search finds it in the store", `<div class="screen">${statusBar()}<div style="padding:4px 16px">${field({ value: 'lich', touch: true })}</div><div class="eyebrow" style="margin:18px 16px 6px">From the store</div><div class="lrow rich sel">${storeMark(byId("lichess"))}<div class="grow"><div>Lichess</div><div class="caption">Free chess · Phone layout</div></div>${button("Install", { primary: true })}</div><div class="eyebrow" style="margin:16px 16px 6px">Go to</div><div class="lrow rich"><span class="kind" style="background:var(--raised)">${icon("globe", 20)}</span><div><div>lichess.org</div><div class="caption">Open in a tab</div></div></div><div class="eyebrow" style="margin:16px 16px 6px">Search the web</div><div class="lrow rich"><span class="kind" style="background:var(--raised)">${icon("search", 20)}</span><div><div>lich</div><div class="caption">Search the web</div></div></div><div style="flex:1"></div>${keyboard}${navbar({ keyboard: true })}</div>`, "Typing a name the phone doesn't have finds it in the store, above Go to and Search the web; Install opens the same sheet."),
      ] },
      { title: "Made apps", date: "Nov 27", note: "The native AI's first job is not a chat: it cooks apps. An app of yours is a Light app the system writes in the Workshop's VM and installs like the store's: a tile on Start, a card in the switcher, storage of its own. Three verbs. Make: in Start's field, say what you need; the plan is shown whole (the name, what it does, what it uses, its tile) and nothing is made until Make; the tile appears at once and says it is being made. Change: inside an app of yours, Ask in the command bar raises a sheet; say what should change and, with the sheet down to its field, tap anything in the app to mean this; the change lands with Undo, and the Workshop keeps every version. Launch: send it to a person as an app they install with a tap, or put it in the store, which opens a pull request to the catalogue. The system names what it read and claims nothing about where the thinking happens. No sparkle, no face: the assistant is content in the system's own type.", boards: [
        B("MakeAsk.dc.html", "Make: a request in the field, the plan shown whole", makeAsk, "The field reads a request as it reads an address or a task. Make comes first: the app's name, what it does, where it is made, its tile and what it will ask for. Nothing is made until Make; Change opens the plan with its parts editable. Search the web stays under it."),
        B("Suggested.dc.html", "Suggested: an app the system offers to make", startScreen().replace('<nav class="navbar"', suggestSheet + '<nav class="navbar"'), "Suggested, the assistant's tile on Start, opens its offer as a sheet: what the app would do, and what it was seen in, each source named. Make makes it as the field's Make does; Not now turns the tile to the next offer. One offer at a time, never a stack of them; an offer that runs nothing, as this one, still runs nothing until Make.", true),
        B("StartMaking.dc.html", "The tile appears at once, and says so", startScreen({ runs: "making" }), "Back on Start the tile is already there, in its colour, honest about its state: being made, a minute left. A tap opens what exists so far.", true),
        B("Runs.dc.html", "Runs: the app, with Ask in its command bar", runsScreen(), "A made app is an app like the others: the eyebrow, its places as pivots, its colour as its accent, the command bar. Ask is the one command every made app carries."),
        B("RunsAsk.dc.html", "Ask: say what should change, point at this", runsScreen({ pointed: true, overlay: askSheet }), "The sheet rises from the bottom with the field and the app's history under it. With the sheet down, a tap on anything in the app behind means this: here the list of runs, framed in the accent. Change applies it."),
        B("RunsChanged.dc.html", "The change lands, with Undo", runsScreen({ chart: true, overlay: changedBanner }), "The week as a chart under the total, the list kept. The banner says what changed and offers Undo; the Workshop keeps the version before. Nothing asks twice."),
        B("Workshop.dc.html", "Workshop: the apps you made", workshop, "Every app made here, with how many changes, when, and where it is (on Start, sent). Making shows what is being made now; Shared what was sent or put in the store. New app opens the field."),
        B("WorkshopApp.dc.html", "An app's page: its changes, who has it", workshopApp, "The app's colour fills the top, as the store's pages do. Its changes newest first, each with where it was asked; a tap on one goes back to it. Shared lists who has it. Open, Ask, Send and Store are its commands."),
        B("SendApp.dc.html", "Launch: send it to a person", sendAsk, "“send runs to ana” in the field: the plan says what she gets (an app she installs with a tap, no store, no account), what her phone will ask her, and that later changes are offered, never pushed. Send sends it in Messages."),
      ] },
      { title: "Edge to edge", date: "Dec 3", note: "An app runs to the bottom edge, and the navigation bar floats over it, as on Android: there is no strip under the bar to colour, so nothing samples what the app's bottom looks like. Content scrolls on behind the buttons, and a list ends with the bar's room so its last row can come up above them; an app's fixed controls (Files' command bar, Music's player) sit just above the bar. The buttons read over anything: the theme's ink on a soft scrim of the theme's ground over the shell's own apps, white on a neutral dark scrim over a site, whose colours carlOS cannot know. A site is given the same room at the end of its page, so nothing is left under the buttons, except a site's own fixed bar. The status bar keeps the app's top colour, now declared rather than read: a shell app's own token, a site's theme-color, else the theme's bar.", boards: [
        B("EdgeSettings.dc.html", "Settings, its list going on behind the bar", e2e(themed("cobalt", settingsScrolled())), "The rows run to the edge; the last ones pass behind the buttons under the scrim, and the list ends with the bar's room so about can scroll up above them. No band of another colour at the bottom."),
        B("EdgeFiles.dc.html", "Files: the command bar sits above the bar", e2e(themed("cobalt", filesAbove())), "A fixed bottom bar of commands moves up by the bar's room and keeps its own colour; under it the app's ground goes on to the edge behind the buttons."),
        B("EdgeMusic.dc.html", "Music: the player above the bar", e2e(themed("cobalt", musicAbove())), "The controls end above the bar; below them only the app's ground and the scrim, the buttons in the ink."),
        B("EdgeSite.dc.html", "A site, above a dark band", hnSite(), "A site is the one thing that does not run to the edge: its own bottom bar (Instagram's and X's tabs, WhatsApp's message field) would sit under the buttons and lose its taps. Hacker News ends above the navigation bar, whose buttons are white on a black band, as Android draws apps that are not edge to edge. The status bar is the site's own orange, its theme-color."),
      ] },
      { title: "Themes and layouts", date: "Dec 3", note: "Two choices make the whole look, both in Settings › Look and both switchable as it runs. A theme is one system-wide set of colours: a ground, an ink, an accent, light or dark, and optionally the apps' tile colours; every role (bars, panes, surfaces, fields, the three text steps, the accent's companions) is derived from those few by mixing the ink into the ground, and the text dims only as far as 4.5:1 allows. The lock, the home, the bars, the keypad, the boot layer and every app's page take it. Presets: Cobalt (a phone's default), Palette (the website's teal, espresso and frosted red, with the tiles recoloured), Night, Day, Forest, Crimson, Graphite, Plum. A layout is a lock screen and a home that belong together: Mustache (its lock, its home), Metro (Glance and the tiles), Android later; a lock or a home can still be picked apart from the layout. Packages adapt, they no longer bring colours: a look may suggest a theme, never impose one. One contrast rule decides how an app's mark is drawn: a colour too close to the ground to be told apart (ΔE under 30, hue counted) loses its square, its glyph drawn in the ink.", boards: [
        B("ThemeMustachePalette.dc.html", "Mustache in Palette: the home", themed("palette", mhHome("square", "", false, mhLines, "palette")), "The website's colours as a theme: teal ground, espresso ink and accent. The apps' squares take the theme's app palette (Files frosted red, Music and Settings deep teal); the Browser and the Store, teal on teal, lose their squares by the contrast rule and show their glyphs in espresso."),
        B("ThemeMustachePaletteLock.dc.html", "Mustache in Palette: the lock", themed("palette", muScreen()), "The same lock, no colour of its own: the clock and the lines in espresso on teal, the lock filled in the ink as the mustache reaches it."),
        B("ThemeSettingsPalette.dc.html", "Settings in Palette", themed("palette", settingsList()), "Every app's page takes the theme's ground and accent: Settings on teal, its rows a shade darker, its words espresso; each page's own icon squares keep the app palette."),
        B("ThemeMustacheDay.dc.html", "Mustache in Day: the home", themed("day", mhHome("square", "", false, mhLines, "day")), "A light theme: the hand-tuned Day roles, ink on pale grey; every square keeps its colour, since each stands clear of the ground."),
        B("ThemeSettingsCobalt.dc.html", "Settings in Cobalt", themed("cobalt", settingsList()), "Cobalt reaches the apps too: the pages on cobalt, the rows a step lighter, cream words; the cream accent marks the one thing that matters on a page."),
        B("ThemeMetroCobalt.dc.html", "Metro in Cobalt: the tiles on the theme's ground", themed("cobalt", metroOnGround()), "Metro is the tiles' layout: live tiles in the app palette, the doors and the dock a faint step of the ink over the ground instead of glass over a picture (Metro's background can still be a picture, its own setting)."),
        B("ThemeMetroPalette.dc.html", "Metro in Palette", themed("palette", metroOnGround()), "The tiles recoloured by the theme's app palette, as the website's look did: teal, deep teal, frosted red and espresso on teal."),
        B("ThemeMetroNight.dc.html", "Metro in Night", themed("night", metroOnGround()), "Night is the shell as it was: the tiles in their own colours on near black."),
        B("SettingsLook.dc.html", "Settings › Look: the layout, the theme, the layout's own settings", themed("cobalt", settingsLook("cobalt")), "One page for the whole look. Layout: each layout as a preview of its home, the chosen one framed in the accent; Android listed as coming. Theme: the presets as swatches of their ground and ink. Then the chosen layout's own settings (Mustache: its home's layout and how it marks the apps; Metro: the tiles' style and the background picture), and a way into picking a lock or a home apart from the layout. Lock screen keeps what the lock may show."),
        B("OnboardingLook.dc.html", "The first run: a layout and a theme", themed("palette", onboardingLook("palette")), "The onboarding's look step asks the same two things, with the same previews, so the first choice and the later one are the same screen."),
        { file: "WebsiteControls.dc.html", title: "The website: the phone and its controls", w: 1100, h: 900, note: "trycarlos.dev keeps its teal and espresso, and its live phone opens in the Palette theme with the Mustache layout, so the phone is part of the page. Under it, two controls in the site's own language (square, espresso on teal, the eyebrows in capitals): Theme, the presets as swatches, and Layout, Mustache · Metro · Android (soon). They change the running phone as it runs, in the tab, without reloading it; nothing is saved.", html: board({ title: "The website: the phone and its controls", tokensCss, body: websiteBoard, css }) },
      ] },
      { title: "Security", date: "Dec 4", note: "Security is one app for what protects the phone and the servers the person runs. On the phone, fail2zig, an open-source intrusion-prevention daemon, bans addresses that attack the phone's open doors, SSH and the hotspot; carlOS adds what fail2zig does not do: every outbound request apps and sites make, by app, with Allow, Block, Redirect or Fake (answer with an empty or made-up response), and what the radios report (an unknown Bluetooth device pairing, a Wi-Fi network imitating a saved one, the modem falling back to 2G). Servers are the person's own machines running fail2zig, read over SSH; carlOS shows their bans and jails and never needs a password on screen. Calm security: counts are said quietly, and nothing is red unless something needs the person. Drawn in Cobalt, the Mustache look's theme; on the Mustache home Security is a line among the others.", boards: [
        B("StartSecurityTile.dc.html", "Start: the Security tile among the usual tiles", themed("cobalt", securityStart()), "Security takes Suggested's place and shape on Start, 2×2 in the app's olive: what it did today, large and light, and under it the one thing that needs the person, if any; a tap opens the app.", true),
        B("Security.dc.html", "Security: the overview, a dashboard", themed("cobalt", secOverview()), "One figure leads, what was blocked today, over the day so far by hour (the current hour full, the hours to come a line). Then the four parts' states, the hosts blocked most, and each server's last 24 hours on one shared scale, so the office gateway's spike reads at once. Every part opens its pivot."),
        B("SecurityNetwork.dc.html", "Security: network, every app and site", themed("cobalt", secNetwork()), "The network pivot lists what has made requests today, each app or site in its own colour, with the count, what was blocked and the last host it reached. The field searches the apps and the hosts."),
        B("SecurityRequest.dc.html", "One app's hosts, and a host's rule", themed("cobalt", secRequest()), "Each host under the app, with its count and its current rule. The sheet changes one host: Allow, Block, Redirect to an address or Fake an empty answer, for this app only or for every app."),
        B("SecurityHotspot.dc.html", "Security: the hotspot", themed("cobalt", secHotspot()), "The hotspot's name and hidden password sit first, then who is connected and what each has used, with Block beside each device. fail2zig's bans for the hotspot are counted under them."),
        B("SecurityServers.dc.html", "Security: the servers", themed("cobalt", secServers()), "Every server the person runs, read over SSH: its host, fail2zig's version, its jails and bans, and a small square that says whether it is fine or needs the person. Add server is the command."),
        B("SecurityServer.dc.html", "One server: jails, last bans, health", themed("cobalt", secServer()), "The jails count their bans and failures, the last bans can be undone one at a time, and the health line says it was checked a moment ago over SSH."),
        B("SecurityRadios.dc.html", "Security: the radios", themed("cobalt", secRadios()), "The radios' events as notification rows: what happened and what carlOS did about it, quiet until something needs the person."),
        B("Profiles.dc.html", "Settings › Profile: a set of apps, a Start, a theme", themed("cobalt", secProfiles()), "Everyday, Creative and Security are three ways to use the same system; a profile is a set of apps, a Start, a theme and defaults, and switching keeps every file."),
        { file: "WebsiteProfiles.dc.html", title: "The website: a third control, Profile", w: 1100, h: 900, note: "The website's controls gain Profile beside Theme and Layout, in the same site language: Everyday · Creative · Security. The phone in the middle runs the Security profile's Start, with its theme, its apps and its outbound default; the page keeps the site's teal and espresso.", html: board({ title: "The website: a third control, Profile", tokensCss, body: websiteProfilesBoard, css }) },
      ] },
      { title: "The mustache home", date: "Dec 3", note: "Mustache on both sides of the lock: the home in the lock's ground, ink and type, following the look's preset (Night and Graphite make it dark), so the splash, the lock and the home read as one thing. Chosen: the lock opened. The lock's lines stay where they were and become doors, the greeting takes the clock's place, and under them the apps as words in blocks of ten, two columns each, side by side: the next block's first column shows at the screen's edge, a swipe brings it in and a swipe back returns; the first block is the person's own order, the next ones hold every other app by name, so this home has no All apps page apart from itself. The dock is four glyphs in the ink; the bar is the shell's. Three ways an app may show itself, to choose from: a square in its colour with its glyph (the system's icon), its glyph in the ink, the word alone. Two directions drawn and not taken stay at the end: poster words, and the grid recoloured. The classic Start stays as the home called Tiles; homes are chosen in Settings like lock screens and will be packages like them.", boards: [
        B("HomeMustache.dc.html", "The lock, opened: the lines as doors, the apps as words", mhHome("square"), "The date's eyebrow and the lines sit exactly where the lock had them; the clock has shrunk into the status bar's time and the greeting stands in its place at Headline. Every line is a door: Messages opens the hub, Next opens Tasks, Playing opens Music (its controls stay, as on the lock), Suggested opens the plan. Under them the first block of apps, each with a 24 px square in its colour and its white glyph, the icon rule, the one place colour appears; a live app says its state after its name. At the right edge the next block begins: a column of marks cut by the screen, the only hint that there is more. The dock is the four glyphs in the ink, no squares. Note the Browser's cobalt square on the cobalt ground: the mark vanishes and only the glyph is left, which argues for the glyph-in-ink variant."),
        B("HomeMustacheNext.dc.html", "Swiped: the next block of apps", mhHome("square", "", true), "The finger led the blocks left: the second block sits where the first was, the rest of the apps by name, each with its state; the first block waits off the left edge and a swipe back returns it. Nothing peeks at the right: there is no third block, and the edge says so honestly. The lines above do not move; they are the home's live part, the blocks are its doors."),
        B("HomeMustacheMusic.dc.html", "Playing: the song, how far it is, and its controls", mhHome("square", "", false, mhLinesMusic(true)), "While a song is loaded, playing or paused, its line grows into the lock's music block and comes last, under the other lines, nearest the apps and the thumb, in the same type: the song and the artist (a tap opens Music), a thin line of how far it is with the time left counting down, and previous, play or pause, next under it. The weather gives way so the apps keep their place; it comes back when nothing is loaded. On the lock the same block acts without unlocking; here it is simply the music, one tap from the home."),
        B("HomeMustacheSecurity.dc.html", "Security: its line, grown while something needs the person", mhHomeSecurity, "Security is a line like Messages and Next: on a calm day one line, the requests blocked today. While something needs the person it grows into a block and comes last, nearest the thumb, as music does: what needs them, the day's counts, and the day so far by hour as bars in the ink, the current hour full; a tap opens Security's dashboard. Everything else is HomeMustache as it is."),
        B("HomeMustacheGlyphs.dc.html", "Marks: the glyph in the ink", mhHome("glyph"), "The same home with each app's stroked glyph in the ink before its name, no colour square. Nothing on the screen but the ground and the ink, as on the lock, and the Browser's mark no longer vanishes; an app is told by its shape and its name. Sites with a letter for a mark (Hacker News) show the letter in the ink. The next block peeks as a column of glyphs."),
        B("HomeMustachePlain.dc.html", "Marks: the word alone", mhHome("plain"), "The same home with no marks at all: the names in the ink, two columns, the lines above them. The purest reading of the lock's rule that the words are the track, and the easiest to scan as a list; apps lose the identity the rest of the system gives them (their colour, their glyph), two columns of plain words can read as a settings page, and the next block peeks as the first letters of names, the weakest of the three hints."),
        B("HomeMustacheOpen.dc.html", "The unlock mid-way: nothing replaced", mhOpening, "The slide let go: the lock's face is becoming the home. The clock shrinks and joins into the status bar's time, the greeting fades in under the date, the lines do not move at all, the app blocks rise in from below in a cascade, and the foot's mustache glides from the slide to the middle of the bar, where it stays as Start's button: the mark that began on the splash ends on the bar. 350 ms, ease-in-out; with reduced motion the two cross-fade."),
        B("HomeMustacheWords.dc.html", "Not taken: poster words", mhPoster, "No lines: each pinned app is a word at the clock's weight, its live state as a caption, the way the lock's clock stacks. Bolder and quieter at once, but it carries fewer apps than the blocks and says less about each, and the words compete with the clock when the lock is this look too."),
        B("HomeMustacheTiles.dc.html", "Not taken: tiles recoloured", mhTiles, "Start's grid, untouched, on the look's ground: every tile in the ink at a sixth of its opacity, doors and the dock at a twelfth, the counts and marks in the ink; the photo and the album cover stay, since they are content. It keeps every live tile as it is and costs a stylesheet. But it keeps the mosaic too: the boxes Mustache does away with, now all one colour, and the apps lose their colours with nothing in return."),
      ] },
      { title: "The mustache lock", date: "Dec 2", note: "One of the lock screens, chosen in Settings. The boot splash's cobalt and cream carry on into the lock, so starting the phone, waiting on it and opening it read as one movement. The clock is the poster here, stacked, over three times Display; under it what waits, in labelled lines like the site's; at the foot, the mustache to slide into the lock. Square and solid like the rest: no track is drawn, the words are the track.", boards: [
        B("LockMustacheBoot.dc.html", "The boot splash, and the lock's first frame", `<div class="screen nobar mu"><div class="mu-boot">${mustache(130)}</div></div>`, "Plymouth draws the mustache centred on cobalt (#2457c5), a third of the width. The lock draws exactly this frame first, and sway's background is the same cobalt, so the handover from boot to the session has no cut. Then the mustache glides down to its place at the foot (350 ms, ease-in-out, on a slight curve, shrinking to 76 px) while the date, the clock and the lines come in from 24 px below, 20 ms apart."),
        B("LockMustache.dc.html", "Locked: the time, what waits, the mustache to slide", muScreen(), "The date as an eyebrow over the hours and the minutes, stacked, Light, 184 px; what waits sits low, by the hand, one labelled line each: messages (who, or how many), the next task, the weather, what's playing. A line is there only when it has something to say; the battery joins only when low or charging. The status bar leaves the time out, as on every lock. Cream is 5.4:1 on this cobalt; the labels are 90% cream, 4.7:1."),
        B("LockMustacheSlide.dc.html", "Sliding: the mustache follows the finger to the lock", muScreen({ foot: "sliding", cls: "leaving" }), "The finger leads: the words go as it lands, and the mustache moves with it along the foot, tilting into the slide. Near the lock, the lock turns solid, cream with the cobalt glyph, and pulls the mustache in over the last 24 px; let go before it and a spring brings the mustache home. The face dims as it goes. A tap on the mustache or Enter does what the slide does, for anyone who can't drag; to a screen reader the foot is one button, Unlock."),
        B("LockMustacheOpen.dc.html", "Open: the mustache in the lock, the face lifting away", muScreen({ foot: "docked", cls: "lifting" }), "In the lock, the mustache takes the glyph's place. With no PIN the cobalt lifts away upward at the finger's speed (smooth) and Start is underneath, as it was all along; with a PIN, the PIN comes first."),
        B("LockMustachePin.dc.html", "With a PIN: the mustache waits at the top", `<div class="screen nobar mu">${statusBar({ time: "" })}<div class="mu-pintop">${mustache(64)}<div class="mu-pintime">14:32</div><div class="mu-date">Enter PIN</div></div><div class="mu-dots"><i class="on"></i><i class="on"></i><i></i><i></i></div><div class="mu-pad">${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => `<div class="mu-key">${n}</div>`).join("")}<div class="mu-key"></div><div class="mu-key">0</div><div class="mu-key">${backspace}</div></div><div class="mu-cancel">Cancel</div></div>`, "The mustache rises from the lock to the top of the keypad and waits there over the time. The digits are numbers alone, Light, no keys drawn; each one typed fills a square. A wrong PIN shakes the mustache and clears the squares; five wrong dim the keypad for 30 s, as on the other lock. Cancel goes back to the face."),
        B("LockMustachePrivate.dc.html", "What it may show: counts only", muScreen({ rows: muRowsCounts }), "Each line follows Settings: messages show who or only how many, the next task its title or only how many are left, music its title or nothing. Counts only is the default for messages; names are a choice."),
        B("LockMustacheMusic.dc.html", "Playing: the song, how far it is, and its controls", muScreen({ rows: muRowsMusic(true) }), "While something plays (or sits paused), its line grows into a block on the same column: the song and the artist, a thin line of how far it is with the time left (it counts down as it plays), and previous, play or pause, next, in the cream, each a 44 px target (play a little larger). The controls act at once, with the phone still locked: playing needs no PIN. Weather gives way to keep the foot where it is. Paused, the label says Paused and the middle control is play. With Settings' What's playing off, none of this shows.", true),
        B("SettingsLock.dc.html", "Settings: the lock screen's look, and what it shows", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Settings</div><div class="title" style="font:300 34px/1.15 var(--font)">lock screen</div></div><div class="eyebrow" style="margin:14px 16px 0">Look</div><div class="lookpick">${[["Mustache", `<div class="scaled">${muScreen()}</div>`, true], ["Glance", `<div class="scaled" style="background:linear-gradient(rgba(4, 6, 14, 0.1), rgba(4, 6, 14, 0.3)), url(../assets/wallpaper-aurora.png) center / cover"><div class="screen nobar locked">${statusBar({ time: "" })}<div class="start" style="flex:1;display:flex;flex-direction:column"><div class="tiles">${meTile()}${timeTile()}${tasksStripLocked()}${hubStrip()}</div></div></div></div>`, false], ["Time", `<div class="scaled"><div class="look-time"><div class="t">14:32</div><div class="mu-date" style="color:#9ca3af">Wednesday · 2 December</div></div></div>`, false]].map(([name, preview, on]) => `<div class="look${on ? " on" : ""}"><div class="thumb">${preview}${on ? `<span class="check">${icon("check", 16)}</span>` : ""}</div>${name}</div>`).join("")}</div><div class="eyebrow" style="margin:20px 16px 8px">On the lock screen</div><div class="col" style="gap:4px">${[["Messages", "Who wrote, or only how many", '<span class="t2">How many</span>'], ["Next task", "Its title, or only how many are left", '<span class="t2">Title</span>'], ["Weather", "Here and now", toggle(true)], ["What's playing", "The song and the artist", toggle(true)]].map(([t, sub, end]) => `<div class="row" style="gap:14px;padding:14px 16px;background:var(--raised)"><div class="grow"><div>${t}</div><div class="caption">${sub}</div></div>${end}</div>`).join("")}</div></div>`, "Lock screens are looks over one lock: the same PIN, the same waking, the same lines of what waits, each drawing them its own way. Mustache, the splash's; Glance, Start locked over the wallpaper; Time, the clock alone on black, kind to the battery. Under them, what any of them may show."),
      ] },
      { title: "People, calls and messages", date: "Dec 11", note: "People is an app of its own, and Phone and Messages name people through it. A person is no longer a row: it is records from sources (this phone, a .vcf import, a CardDAV account, an app like WhatsApp) linked into one card, with handles in E.164 and a Me card for the owner. Phone keeps lime and Messages teal; People takes the system accent for its own marks, and every provider keeps a colour of its own: calls lime, SMS teal, WhatsApp green. A conversation belongs to one provider, so a person with both shows two conversations and a history that mixes them. The picker, composer and dialer confirm are the shell's sheets, the same over any app.", boards: [
        B("People.dc.html", "People: the hub, Me first, then everyone under their letter", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">People</div>${pivots(["all", "favourites", "recent"], 0)}</div><div class="rows" style="padding-top:2px"><div class="thread"><span class="avatar" style="background:var(--lime)">J</span><div class="grow"><div class="row" style="gap:6px"><span style="font:300 20px/1.2 var(--font)">Jane</span><span class="caption">Me</span></div><div class="msgline">+55 21 5550-0100</div></div>${icon("star", 18)}</div><div class="letter">a</div>${personRow(people[0], { line: "WhatsApp", marks: providerMark("whatsapp") })}<div class="letter">b</div>${personRow(people[1])}<div class="letter">c</div>${personRow(people[2])}<div class="letter">d</div>${personRow(people[3])}</div>${navbar()}</div>`, "The Me card leads, then every person under a lime letter: the jump list's letters in the list itself (the next board is the whole list). A row's second line is the number, or WhatsApp when that is where the person writes; the pivots are all, favourites and recent."),
        B("PeopleJump.dc.html", "People: the jump list, every letter", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">People</div><div style="font:300 34px/1.15 var(--font)">jump list</div></div><div class="jumpgrid">${[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((l) => `<span class="${"ABCDEJM".includes(l) ? "on" : "dim"}">${l}</span>`).join("")}</div><div class="caption" style="padding:10px var(--margin)">A, B, C, D, E, J and M have people; the other letters are dimmed, so a tap never lands on an empty letter.</div>${navbar()}</div>`, "The jump list as Windows Phone had it: a square per letter, the ones with people lime and the empty ones dimmed. A tap goes to that letter in the list; it is the quick way through a long address book."),
        B("Person.dc.html", "A person: every handle, and the history across providers", `<div class="screen contact">${statusBar()}<div class="head"><div class="eyebrow">People</div></div><div class="bigname">Ana Souza</div>${photoFor("Ana Souza").replace('style="', 'style="width:96px;height:96px;margin:10px var(--margin) 6px;font:200 44px/1 var(--font);')}<div class="lrow rich"><span class="kind" style="background:var(--lime)">${icon("phone", 20)}</span><div class="grow"><div>Call mobile</div><div class="caption">+55 21 5550-0142</div></div></div><div class="lrow rich"><span class="kind" style="background:var(--teal)">${icon("message", 20)}</span><div class="grow"><div>Text</div><div class="caption">SMS · in Messages</div></div></div><div class="lrow rich"><span class="kind" style="background:#128c4a">${glyph("whatsapp", 20)}</span><div class="grow"><div>WhatsApp</div><div class="caption">+55 21 5550-0142</div></div></div><div class="lrow rich"><span class="kind" style="background:var(--mauve)">${icon("mail", 20)}</span><div class="grow"><div>Mail</div><div class="caption">ana.souza@gmail.com</div></div></div><div class="eyebrow" style="margin:14px var(--margin) 2px">History</div>${historyRow({ mark: providerMark("tel"), title: "Missed call", sub: "mobile · Today", when: "12:02" })}${historyRow({ mark: providerMark("sms"), title: "Message · SMS", sub: "Are we still on for coffee at 4?", when: "14:26" })}${historyRow({ mark: providerMark("whatsapp"), title: "Message · WhatsApp", sub: "Sent the photo from the beach", when: "Yesterday" })}${commandBar([{ icon: "notes", text: "Edit" }, { icon: "star", text: "Favourite" }, { icon: "send", text: "Share" }, { icon: "more", text: "More" }], { touch: true })}${navbar()}</div>`, "One card for every way to reach Ana: call mobile, text, WhatsApp and mail, each with its handle. The history mixes calls and messages from every provider, each row marked with where it came from; Edit, Favourite, Share (a vCard) and More are the commands."),
        B("PersonSources.dc.html", "A person's linked records, and how to unlink one", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">People</div><div style="font:300 30px/1.1 var(--font)">Ana Souza</div><div class="caption" style="margin-top:4px">Linked records</div></div>${sourceRow({ i: "phone", color: "var(--lime)", title: "This phone", sub: "mobile · +55 21 5550-0142" })}${sourceRow({ i: "cloud", color: "var(--cobalt)", title: "Google", sub: "CardDAV · ana.souza@gmail.com" })}${sourceRow({ i: "download", color: "var(--violet)", title: "Contacts.vcf", sub: "vCard import · 12 Feb 2026" })}${sourceRow({ i: "whatsapp", glyph: true, color: "#128c4a", title: "WhatsApp", sub: "WhatsApp Web · +55 21 5550-0142" })}<div class="linked"><span class="kind" style="width:44px;height:44px;background:var(--raised);display:grid;place-items:center;color:var(--accent)">${icon("plus", 20)}</span><div class="grow"><div>Link another person</div><div class="caption">Join a record from another source</div></div></div><div class="note2">Unlinking keeps each source's record exactly as it came; it only stops this card being made of it.</div>${navbar()}</div>`, "The records this person is made of, each with its source and its Unlink. This phone's record is the one People writes; Google comes over CardDAV, the .vcf was imported once, and WhatsApp's record comes from its adapter. Link another person joins a record by hand; a later sync never undoes an unlink."),
        B("PersonEdit.dc.html", "Editing a person", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">People</div><div style="font:300 30px/1.1 var(--font)">Edit person</div></div><div class="form"><div class="fl">Name</div><div class="two">${field({ icon: null, value: "Ana", touch: true })}${field({ icon: null, value: "Souza", touch: true })}</div><div class="row" style="justify-content:space-between;align-items:center"><span class="fl">Numbers</span><span class="add">Add number</span></div><div class="fr"><span class="caption" style="width:52px">mobile</span><div class="grow">+55 21 5550-0142</div></div><div class="fr"><span class="caption" style="width:52px">home</span><div class="grow">+55 21 5550-0101</div></div><div class="fr"><span class="caption" style="width:52px">work</span><div class="grow">+55 21 5550-0190</div></div><div class="fl">Email</div>${field({ icon: "mail", value: "ana.souza@gmail.com", touch: true })}<div class="fl">Birthday</div>${field({ icon: "calendar", value: "14 March 1990", touch: true })}<div class="fl">Notes</div><div class="fr" style="min-height:70px;align-items:flex-start;padding-top:12px">Prefers WhatsApp; allergic to shellfish.</div></div>${commandBar([{ icon: "check", text: "Save" }, { icon: "x", text: "Cancel" }], { touch: true })}${navbar()}</div>`, "The person's own record, editable: first and last name, each number with its label (mobile, home, work) and Add number, the email, the birthday and the notes. Save is the command bar's first command; changes go into this phone's source, never into another source's record."),
        B("PeopleAccounts.dc.html", "People's accounts, imports and exports", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">People</div><div style="font:300 30px/1.1 var(--font)">accounts</div></div><div class="caption" style="padding:8px var(--margin) 4px">Where your people come from. A source keeps its own records; a person links them.</div><div class="eyebrow" style="margin:12px var(--margin) 2px">Accounts</div><div class="setrow"><span class="k2" style="background:var(--cobalt)">${icon("cloud", 20)}</span><div class="grow"><div style="font:300 20px/1.2 var(--font)">Google</div><div class="caption">CardDAV · 214 people · synced 14:20</div></div><span class="t2">Sync</span></div><div class="setrow"><span class="k2" style="background:var(--accent)">${icon("plus", 20)}</span><div class="grow"><div>Add account</div><div class="caption">CardDAV, or an app that provides contacts</div></div></div><div class="eyebrow" style="margin:16px var(--margin) 2px">Files</div><div class="setrow"><span class="k2" style="background:var(--violet)">${icon("download", 20)}</span><div class="grow"><div>Import a .vcf</div><div class="caption">From Google Contacts, or an old phone's export</div></div></div><div class="setrow"><span class="k2" style="background:var(--mauve)">${icon("send", 20)}</span><div class="grow"><div>Export all</div><div class="caption">Every person here, as one .vcf</div></div></div><div class="note2">The SIM's contacts can't be read: ModemManager has no phonebook. Export them from the old phone as a .vcf and import it here.</div>${navbar()}</div>`, "People's settings: the CardDAV account and when it last synced, Add account, Import a .vcf and Export all. The line at the foot is honest about the SIM: its phonebook is out of reach, so an old phone's contacts come in as a vCard."),
        B("PhoneRecents.dc.html", "Phone: recents grouped by person, with the provider", `<div class="screen">${statusBar()}${phoneHead(0)}<div class="grow" style="overflow:hidden">${groupedRecents.map(groupedRecentRow).join("")}</div><div class="caption" style="padding:0 var(--margin)">Calls from Phone and WhatsApp, one row per person; missed calls are crimson.</div>${navbar()}</div>`, "Recents are grouped by person, not by number: the count says how many calls, the small marks say which providers (calls in lime, WhatsApp in green), and a missed call is crimson. The phone on the right calls the person back; a tap opens their card."),
        B("PhoneKeypadMatch.dc.html", "Phone: the keypad finds people as you type", `<div class="screen">${statusBar()}${phoneHead(2)}<div class="dialnum">21 5550-01</div><div class="eyebrow" style="margin:2px var(--margin) 4px">Matching people</div><div class="rows">${[people[0], people[5]].map((p) => `<div class="thread">${avatar(p.name)}<div class="grow"><div style="font:300 20px/1.2 var(--font)">${p.name}</div><div class="msgline">${p.kind} · ${p.number}</div></div><span style="display:grid;place-items:center;width:44px;height:44px;color:var(--lime)">${icon("phone", 20)}</span></div>`).join("")}</div><div class="grow"></div><div class="dialpad">${[["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"], ["*", ""], ["0", "+"], ["#", ""]].map(([d, l]) => `<span>${d}<small>${l || "&nbsp;"}</small></span>`).join("")}</div><div class="dialgo"><span class="call">${icon("phone", 24)}</span><span class="back">${icon("left", 22)}</span></div><div style="height:12px"></div>${navbar()}</div>`, "The digits typed so far, and above the keys the people whose numbers or names match them (the keys' letters count too). The number is +55 E.164 underneath; the matches are people, so a tap opens the card rather than dialling a stranger."),
        B("MessagesProviders.dc.html", "Messages: SMS and WhatsApp in one list, each marked", `<div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Messages</div>${pivots(["conversations"], 0)}</div><div class="rows grow" style="overflow:hidden">${providerThreads.map(personThreadRow).join("")}</div>${commandBar([{ icon: "plus", text: "New message" }, { icon: "search", text: "Search" }], { touch: true })}${navbar()}</div>`, "One list over every provider: each conversation is marked SMS (teal) or WhatsApp (green), and a person with both shows two conversations, one per provider. The same people come from People, so the name is the person, not the number."),
        B("PickPerson.dc.html", "The people picker, a system sheet over Files", filesScreen({ overlay: pickerSheet, touchCmds: false }), "An app with no contact permission opens the system's picker: a sheet over the dimmed app with a search field and the people. Only the person picked is shared with the asking app, here Files, and only the field it asked for (a phone number); nothing else leaves People."),
        B("ComposeSheet.dc.html", "The system composer, from another app", filesScreen({ overlay: composeSheet, touchCmds: false }), "messages.compose from an app opens the shell's composer as a sheet: To is a person chip, the provider is a choice (SMS or WhatsApp) when both can reach them, the text is there, and Send is the person's, never the app's. SMS sends from this phone; WhatsApp goes through its adapter."),
        B("DialConfirm.dc.html", "A site's tel: link asks before it calls", `<div class="screen" style="background:#fff">${statusBar({ style: "background:#fff;color:#111" })}${wiki}<div class="scrim"></div><div class="sheet" style="padding:0 20px calc(var(--navbar-clear) + 12px)"><div class="grip"></div><div class="title">Call +55 21 5550-0142?</div><div class="caption" style="margin:6px 0 16px">Ana Souza · mobile. The site asks Phone to place the call.</div><div class="row" style="gap:8px">${button("Cancel", { touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}${button("Call", { primary: true, touch: true }).replace("<lc-button", '<lc-button style="flex:1;justify-content:center"')}</div></div>${navbar()}</div>`, "A tel: link from a site opens the shell's dialer confirm, a small sheet naming the number and, when the number is known, the person. Cancel is the same size as Call, because a link must never place a call on its own."),
      ] },
    ],
  };
};
