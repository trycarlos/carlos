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
.start-panel { position: absolute; left: 0; bottom: 44px; width: 1000px; height: 760px; display: grid; grid-template-columns: 56px 290px 1fr; background: var(--chrome); box-shadow: var(--shadow3); z-index: 15; }
.start-panel .rail { display: flex; flex-direction: column; align-items: center; padding: 10px 0; color: var(--text2); }
.start-panel .rail span { display: grid; place-items: center; width: 56px; height: 46px; }
.start-panel .apps { padding: 22px 8px 22px 4px; overflow: hidden; }
.start-panel .apps .letter { margin: 14px 12px 4px; font: 300 15px/1 var(--font); }
.start-panel .apps .a { display: flex; align-items: center; gap: 12px; height: 40px; padding: 0 12px; font: var(--type-label); }
.start-panel .apps .a.hot { background: var(--hover); }
.start-panel .groups { padding: 22px 26px; display: flex; flex-direction: column; gap: 20px; }
.start-panel .groups h2 { margin: 0 0 10px; font: var(--type-label); color: var(--text); }
.start-panel .tiles { grid-template-columns: repeat(6, 92px); grid-auto-rows: 92px; }
.tabs { display: flex; align-items: stretch; height: var(--titlebar); background: var(--bar); flex: none; }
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
/* Studio and editor (Dec 13): the episode drives both tools. The chrome stays carlOS: square
   corners, the night theme's tokens, Metro type. The stage is the produced video, so it may use
   colour, radii, shadows and real images; crimson is the record light and nothing else. */
.st-head { display: flex; align-items: center; gap: 24px; height: 58px; padding: 0 22px; background: var(--surface); border-bottom: 1px solid var(--border-color); flex: none; }
.st-ep-head { flex: 1; min-width: 0; }
.st-ep-name { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--text); font: 300 18px/1.2 var(--font); }
.st-format { display: flex; gap: 2px; flex: none; padding: 2px; background: var(--pane); }
.st-format span { display: grid; place-items: center; min-width: 58px; height: 30px; color: var(--text2); font: 14px/1 var(--font); font-variant-numeric: tabular-nums; }
.st-format span.on { background: var(--chrome); color: var(--text); font-weight: 600; }

.st-main { display: grid; grid-template-columns: 300px 1fr 250px; flex: 1; min-height: 0; }
.st-rail { display: flex; flex-direction: column; min-height: 0; overflow: hidden; background: var(--pane); border-right: 1px solid var(--border-color); }
.st-rail-title { padding: 18px 20px 10px; color: var(--text); font: 600 15px/1.3 var(--font); }
.st-beat { display: grid; grid-template-columns: 16px 1fr auto; gap: 12px; align-items: start; min-height: 56px; padding: 11px 20px; color: var(--text2); }
.st-beat .mark { display: grid; place-items: center; width: 16px; height: 18px; color: var(--text2); }
.st-beat.on { background: var(--raised); box-shadow: inset 3px 0 0 var(--text); }
.st-beat.on .mark::after { content: ""; width: 5px; height: 5px; background: var(--text); }
.st-beat .nm { display: block; color: inherit; font: 15px/1.25 var(--font); }
.st-beat.on .nm { color: var(--text); font-weight: 600; }
.st-beat .sc { display: block; margin-top: 3px; color: var(--text2); font: 13px/1.3 var(--font); }
.st-beat .ln { color: var(--text2); font: 13px/1.3 var(--font); font-variant-numeric: tabular-nums; }
.st-beat.done .nm { color: var(--text); }
.st-prog { display: block; height: 3px; margin-top: 8px; background: rgba(238, 240, 244, 0.14); }
.st-prog i { display: block; height: 100%; background: var(--crimson); }
.st-cue { margin: 4px 20px 16px 48px; color: var(--text); font: 300 22px/1.3 var(--font); }
.st-addbeat { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 20px; color: var(--text2); font: 14px/1 var(--font); }
.st-keycap { margin: 4px 20px 0; color: var(--text2); font: 13px/1.4 var(--font); }

.st-centre { display: flex; flex-direction: column; min-height: 0; background: #1c1d21; }
.st-stage-area { flex: 1; min-height: 0; display: grid; place-items: center; padding: 20px 16px 12px; }
.st-stage-wrap { position: relative; display: flex; max-height: 100%; }
.st-frame { position: relative; }
.st-frame.rec { outline: 2px solid var(--crimson); outline-offset: 0; }

.st-botbar { display: flex; align-items: center; justify-content: center; gap: 22px; height: 96px; padding: 0 14px; background: var(--surface); border-top: 1px solid var(--border-color); flex: none; }
.st-opt { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 66px; padding: 0; border: 0; background: none; color: var(--text2); font: 13px/1 var(--font); }
.st-opt .ic { position: relative; display: grid; place-items: center; width: 44px; height: 44px; background: var(--raised); color: var(--text); }
.st-opt .meter { position: absolute; left: 9px; right: 9px; bottom: 5px; display: flex; align-items: flex-end; gap: 2px; height: 9px; }
.st-opt .meter i { flex: 1; background: var(--text2); }
.st-timer { margin-left: 10px; color: var(--text); font: 300 34px/1 var(--font); font-variant-numeric: tabular-nums; }
.st-recbtn { display: flex; flex-direction: column; align-items: center; gap: 5px; }
.st-recbtn .hit { display: grid; place-items: center; width: 64px; height: 64px; }
.st-recbtn .dot { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 50%; background: var(--crimson); box-shadow: 0 2px 12px rgba(229, 72, 77, 0.4); }
.st-recbtn .stopsq { width: 18px; height: 18px; background: #fff; }
.st-recbtn .key { color: var(--text2); font: 13px/1 var(--font); }

/* The produced video (content, not chrome): its own colour, radii, shadows and images. Every size is
   a multiple of --u, one hundredth of the frame's width, so the same helper draws the stage, the
   scene miniatures and the export frames. */
.pv { position: relative; aspect-ratio: 9 / 16; overflow: hidden; background: radial-gradient(120% 70% at 15% 0%, #4c5be0 0%, transparent 60%), radial-gradient(110% 70% at 100% 100%, #c2367f 0%, transparent 58%), #191b3a; font-family: "Selawik", "Segoe UI", system-ui, sans-serif; color: #111827; }
.pv.r11 { aspect-ratio: 1 / 1; }
.pv.r169 { aspect-ratio: 16 / 9; }
.pv-win { position: absolute; left: calc(var(--u) * 6); right: calc(var(--u) * 6); top: calc(var(--u) * 8); bottom: calc(var(--u) * 8); display: flex; flex-direction: column; border-radius: calc(var(--u) * 3.6); background: #fff; overflow: hidden; box-shadow: 0 calc(var(--u) * 6) calc(var(--u) * 12) rgba(0, 0, 0, 0.35), 0 calc(var(--u) * 2) calc(var(--u) * 4) rgba(0, 0, 0, 0.22); }
.pv.scene-code .pv-win { bottom: calc(var(--u) * 64); }
.pv.scene-demo .pv-win, .pv.scene-democam .pv-win { bottom: calc(var(--u) * 44); }
.pv.r11 .pv-win { top: calc(var(--u) * 6); bottom: calc(var(--u) * 40); }
.pv.r169 .pv-win { left: calc(var(--u) * 4); right: calc(var(--u) * 44); top: calc(var(--u) * 4); bottom: calc(var(--u) * 4); }
.pv-bar { flex: none; height: calc(var(--u) * 5.6); display: flex; align-items: center; gap: calc(var(--u) * 1.2); padding: 0 calc(var(--u) * 2.6); background: #eef0f3; border-bottom: calc(var(--u) * 0.2) solid #dde1e7; }
.pv-dots { display: flex; gap: calc(var(--u) * 1.1); }
.pv-dots i { width: calc(var(--u) * 1.5); height: calc(var(--u) * 1.5); border-radius: 50%; background: #c9ccd2; }
.pv-dots i:nth-child(1) { background: #ff5f57; }
.pv-dots i:nth-child(2) { background: #febc2e; }
.pv-dots i:nth-child(3) { background: #28c840; }
.pv-url { flex: 1; height: calc(var(--u) * 2.6); margin-left: calc(var(--u) * 1.6); border-radius: calc(var(--u) * 1.3); background: #e3e6eb; }
.pv-page { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-between; gap: calc(var(--u) * 2.4); padding: calc(var(--u) * 3.2) calc(var(--u) * 3.4); background: linear-gradient(#fcfcfe, #f3f4f7); }
.pv.r11 .pv-page, .pv.r169 .pv-page { justify-content: flex-start; }
.pv-row { display: flex; align-items: flex-start; justify-content: space-between; gap: calc(var(--u) * 2); }
.pv-copy { margin-top: calc(var(--u) * 1.2); }
.pv-eyebrow { color: #111827; font: 700 calc(var(--u) * 4.6)/1.15 "Selawik", system-ui, sans-serif; letter-spacing: -0.01em; }
.pv-copy p { max-width: calc(var(--u) * 82); margin: calc(var(--u) * 1.4) 0 0; color: #4b5563; font: 400 calc(var(--u) * 2.9)/1.5 "Selawik", system-ui, sans-serif; }
.pv.r11 .pv-copy, .pv.r169 .pv-copy { display: none; }
.pv-sel { color: #6b7280; font: calc(var(--u) * 2.5)/1.2 "Noto Sans Mono", ui-monospace, monospace; letter-spacing: -0.01em; }
.pv-hud { padding: calc(var(--u) * 0.9) calc(var(--u) * 1.8); border: calc(var(--u) * 0.2) solid #dfe3ea; border-radius: calc(var(--u) * 1.2); background: #eef0f4; color: #111827; font: 600 calc(var(--u) * 2.4)/1.2 "Selawik", system-ui, sans-serif; white-space: nowrap; font-variant-numeric: tabular-nums; }
.pv-hud b { color: #0b0d12; }
.pv-nav { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--u) * 2.6); padding: calc(var(--u) * 2.6); border-radius: calc(var(--u) * 1.6); background: repeating-linear-gradient(45deg, #f5a524 0 calc(var(--u) * 0.9), #f7b84a calc(var(--u) * 0.9) calc(var(--u) * 2.2)); }
.pv-nav a { display: grid; place-items: center; height: calc(var(--u) * 10.5); border-radius: calc(var(--u) * 1.4); background: #fff; color: #111827; font: 600 calc(var(--u) * 4.4)/1 "Selawik", system-ui, sans-serif; text-decoration: none; box-shadow: 0 calc(var(--u) * 0.6) calc(var(--u) * 1.4) rgba(0, 0, 0, 0.10); }
.pv-measure { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 0.5); color: #3a2a05; font: 700 calc(var(--u) * 2)/1 "Noto Sans Mono", ui-monospace, monospace; }
.pv-measure i { position: relative; display: block; width: calc(var(--u) * 3.2); height: calc(var(--u) * 0.35); background: #3a2a05; }
.pv-measure i::before, .pv-measure i::after { content: ""; position: absolute; top: calc(var(--u) * -0.9); width: calc(var(--u) * 0.35); height: calc(var(--u) * 2.1); background: #3a2a05; }
.pv-measure i::before { left: 0; }
.pv-measure i::after { right: 0; }
.pv-code { position: absolute; left: calc(var(--u) * 6); right: calc(var(--u) * 6); bottom: calc(var(--u) * 6); height: calc(var(--u) * 54); overflow: hidden; padding: calc(var(--u) * 2.4) 0; border-radius: calc(var(--u) * 3.2); background: #14161c; box-shadow: 0 calc(var(--u) * 5) calc(var(--u) * 10) rgba(0, 0, 0, 0.42), inset 0 0 0 calc(var(--u) * 0.2) rgba(255, 255, 255, 0.07); font-family: "Noto Sans Mono", ui-monospace, monospace; }
.pv.r11 .pv-code { bottom: calc(var(--u) * 6); height: calc(var(--u) * 32); }
.pv.r169 .pv-code { left: auto; right: calc(var(--u) * 4); top: calc(var(--u) * 4); bottom: calc(var(--u) * 4); width: calc(var(--u) * 38); height: auto; }
.pv.r169 .pv-line { gap: calc(var(--u) * 1.4); padding: 0 calc(var(--u) * 2.2); font-size: calc(var(--u) * 2.2); }
.pv.r169 .pv-ln { width: calc(var(--u) * 2.6); }
.pv.r169 .pv-code-top { padding: 0 calc(var(--u) * 2.2); font-size: calc(var(--u) * 2); }
.pv-code-top { display: flex; align-items: center; gap: calc(var(--u) * 1); margin-bottom: calc(var(--u) * 1.4); padding: 0 calc(var(--u) * 3); color: #8b93a1; font-size: calc(var(--u) * 2.2); }
.pv-file { padding: calc(var(--u) * 0.3) calc(var(--u) * 1); border-radius: calc(var(--u) * 0.8); background: rgba(255, 255, 255, 0.06); }
.pv-line { display: flex; gap: calc(var(--u) * 2); padding: 0 calc(var(--u) * 3); white-space: pre; color: #c7ccd6; font-size: calc(var(--u) * 2.5); line-height: 1.8; }
.pv-line.hot { background: rgba(125, 211, 252, 0.10); box-shadow: inset calc(var(--u) * 0.6) 0 0 #7dd3fc; }
.pv-ln { width: calc(var(--u) * 3); flex: none; text-align: right; color: #4b5563; }
.tk-p { color: #6b7280; }
.tk-sel { color: #c4b5fd; }
.tk-prop { color: #7dd3fc; }
.tk-val { color: #fca5a5; }
.tk-tag { color: #7dd3fc; }
.tk-txt { color: #e5e7eb; }
.pv-cam { position: absolute; right: calc(var(--u) * 7); bottom: calc(var(--u) * 10); width: calc(var(--u) * 30); height: calc(var(--u) * 30); padding: calc(var(--u) * 0.8); border-radius: 28%; background: #fff; box-shadow: 0 calc(var(--u) * 4) calc(var(--u) * 8) rgba(0, 0, 0, 0.42); }
.pv.scene-code .pv-cam { bottom: calc(var(--u) * 66); }
.pv.r169 .pv-cam { display: none; }
.pv-face { display: block; width: 100%; height: 100%; border-radius: 24%; background: url(../demo-person/candidates/8.jpg) 38% 22% / cover; }
.pv-camfill { position: absolute; inset: 0; background: url(../demo-person/candidates/8.jpg) 40% 20% / cover; }
.pv-camfill::after { content: ""; position: absolute; inset: 0; background: linear-gradient(rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.18)); }
.pv-hook { position: absolute; left: calc(var(--u) * 8); right: calc(var(--u) * 8); top: 60%; transform: translateY(-50%); padding: calc(var(--u) * 2.4) calc(var(--u) * 2.4); border-radius: calc(var(--u) * 2.4); background: rgba(10, 12, 18, 0.72); box-shadow: 0 calc(var(--u) * 3) calc(var(--u) * 8) rgba(0, 0, 0, 0.32); color: #fff; text-align: center; font: 700 calc(var(--u) * 7.2)/1.14 "Selawik", system-ui, sans-serif; letter-spacing: -0.015em; text-shadow: 0 calc(var(--u) * 0.2) calc(var(--u) * 0.6) rgba(0, 0, 0, 0.5); }
.pv-cap { position: absolute; left: calc(var(--u) * 6); right: calc(var(--u) * 33); bottom: calc(var(--u) * 68); padding: calc(var(--u) * 1.6) calc(var(--u) * 1.8); border-radius: calc(var(--u) * 2); background: rgba(10, 12, 18, 0.72); color: #fff; text-align: center; font: 700 calc(var(--u) * 3.9)/1.25 "Selawik", system-ui, sans-serif; text-shadow: 0 calc(var(--u) * 0.2) calc(var(--u) * 0.6) rgba(0, 0, 0, 0.5); }

.st-insp { margin-top: auto; background: var(--chrome); box-shadow: var(--shadow2); }
.st-insp-head { display: flex; align-items: baseline; gap: 7px; padding: 13px 14px 9px; border-bottom: 1px solid var(--border-color); }
.st-insp-head .nm { color: var(--text); font: 300 18px/1.2 var(--font); }
.st-insp-head .sub { color: var(--text2); font: 13px/1 var(--font); }
.st-insp-sec { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 42px; padding: 0 14px; }
.st-insp-sec .k { color: var(--text2); font: 14px/1 var(--font); }
.st-insp-sec .v { color: var(--text); font: 14px/1 var(--font); font-variant-numeric: tabular-nums; }
.st-shapes { display: flex; gap: 6px; }
.st-shape { display: grid; place-items: center; width: 38px; height: 34px; padding: 0; border: 1px solid var(--border-color); background: var(--surface); }
.st-shape span { display: block; width: 15px; height: 15px; border: 1.5px solid var(--text2); }
.st-shape.on { border-color: var(--text); background: var(--raised); }
.st-shape.on span { border-color: var(--text); }
.st-insp-slider { padding: 0 14px 4px; }
.st-insp-slider lc-slider { width: 100%; }
.st-insp lc-switch { --lc-switch-checked-track-background: var(--text); --lc-switch-thumb-background: var(--pane); }
.st-backdrop { display: block; padding: 10px 14px 14px; }
.st-backdrop .k { display: block; margin-bottom: 8px; }
.st-swatches { display: flex; gap: 6px; }
.st-swatch { width: 38px; height: 38px; background-size: cover; background-position: center; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.4); }
.st-swatch.on { outline: 2px solid var(--text); outline-offset: 1px; }

.st-right { display: flex; flex-direction: column; gap: 12px; min-height: 0; padding: 14px 16px; background: var(--pane); border-left: 1px solid var(--border-color); overflow: hidden; }
.st-scenes-v { display: flex; flex-direction: column; gap: 8px; }
.st-scene { display: flex; gap: 11px; align-items: center; }
.st-scene .thumbwrap { width: 46px; height: 82px; flex: none; }
.st-thumb { display: block; width: 56px; overflow: hidden; box-shadow: inset 0 0 0 1px var(--border-color); }
.st-thumb.live { box-shadow: inset 0 0 0 2px var(--text); }
.st-scene-l { display: flex; align-items: baseline; gap: 8px; min-width: 0; }
.st-scene-l .key { color: var(--text2); font: 600 14px/1.2 var(--font); font-variant-numeric: tabular-nums; }
.st-scene-l .t { color: var(--text2); font: 14px/1.2 var(--font); }
.st-scene.live .key { color: var(--text); }
.st-scene.live .t { color: var(--text); font-weight: 600; }
.st-add { display: flex; align-items: center; gap: 7px; height: 34px; color: var(--text2); font: 14px/1 var(--font); }
.st-dim { opacity: 0.45; }

/* Editor */
.ed-head { display: flex; align-items: center; gap: 20px; height: 58px; padding: 0 22px; background: var(--surface); border-bottom: 1px solid var(--border-color); flex: none; }
.ed-title { flex: 1; min-width: 0; }
.ed-title .nm { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--text); font: 300 18px/1.2 var(--font); }
.ed-title .meta { margin-top: 3px; color: var(--text2); font: 13px/1.2 var(--font); font-variant-numeric: tabular-nums; }
.ed-main { display: grid; grid-template-columns: 560px 1fr; flex: 1; min-height: 0; }
.ed-transcriptcol { display: flex; flex-direction: column; min-height: 0; overflow: hidden; background: var(--pane); border-right: 1px solid var(--border-color); }
.ed-quick { display: flex; gap: 8px; padding: 13px 22px; border-bottom: 1px solid var(--border-color); flex: none; }
.ed-q { display: inline-flex; align-items: center; gap: 9px; height: 42px; padding: 0 14px; border: 1px solid var(--border-color); background: var(--raised); color: var(--text); font: 14px/1 var(--font); }
.ed-q svg { color: var(--text2); }
.ed-transcript { flex: 1; min-height: 0; overflow: hidden; padding: 18px 26px 8px; }
.ed-beat-h { display: flex; align-items: baseline; gap: 10px; margin: 15px 0 6px; }
.ed-beat-h:first-child { margin-top: 0; }
.ed-beat-h .h { color: var(--text2); font: 600 13px/1.2 var(--font); letter-spacing: 0.08em; text-transform: uppercase; }
.ed-beat-h .t { color: var(--text3); font: 13px/1.2 var(--font); font-variant-numeric: tabular-nums; }
.ed-words { margin: 0; color: var(--text); font: 400 16px/1.6 var(--font); }
.ed-words .filler { text-decoration: underline dotted var(--text3); text-underline-offset: 3px; }
.ed-words .cut { color: var(--text3); text-decoration: line-through; }
.ed-words .now { background: var(--raised); box-shadow: 0 0 0 2px var(--raised); color: var(--text); }
.ed-transcap { padding: 10px 26px 14px; border-top: 1px solid var(--border-color); color: var(--text2); font: 13px/1.3 var(--font); }
.ed-prevcol { display: flex; flex-direction: column; min-height: 0; background: var(--surface); }
.ed-prevwrap { flex: 1; min-height: 0; display: grid; place-items: center; padding: 14px; background: #1c1d21; overflow: hidden; }
.ed-transport { display: flex; align-items: center; justify-content: center; gap: 18px; height: 56px; border-top: 1px solid var(--border-color); flex: none; }
.ed-tbtn { display: grid; place-items: center; width: 40px; height: 40px; color: var(--text); }
.ed-play { display: grid; place-items: center; width: 44px; height: 44px; background: var(--text); color: var(--surface); }
.ed-tm { margin-left: 6px; color: var(--text); font: 14px/1 var(--font); font-variant-numeric: tabular-nums; }
.ed-tl { position: relative; height: 200px; padding: 12px 22px 14px; background: var(--pane); border-top: 1px solid var(--border-color); flex: none; display: flex; flex-direction: column; gap: 9px; }
.ed-ruler { display: flex; justify-content: space-between; color: var(--text3); font: 13px/1 var(--font); font-variant-numeric: tabular-nums; }
.ed-tl-body { position: relative; display: flex; flex-direction: column; gap: 9px; min-height: 0; }
.ed-blocks { display: flex; gap: 3px; height: 60px; }
.ed-block { position: relative; min-width: 0; overflow: hidden; border: 1px solid rgba(245, 165, 36, 0.42); background: rgba(245, 165, 36, 0.16); }
.ed-block.on { box-shadow: inset 0 0 0 1.5px rgba(245, 165, 36, 0.95); }
.ed-thumbs { position: absolute; left: 0; right: 0; top: 0; bottom: 0; display: flex; gap: 2px; }
.ed-thumbs span { position: relative; flex: 1; background: radial-gradient(120% 70% at 15% 0%, #4c5be0 0%, transparent 60%), radial-gradient(110% 70% at 100% 100%, #c2367f 0%, transparent 58%), #191b3a; }
.ed-thumbs span::after { content: ""; position: absolute; left: 20%; right: 20%; top: 22%; bottom: 36%; border-radius: 1px; background: #fff; opacity: 0.94; }
.ed-thumbs span::before { content: ""; position: absolute; right: 22%; bottom: 14%; width: 24%; height: 24%; border-radius: 2px; background: #1d2027; }
.ed-block::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 52%; background: linear-gradient(rgba(24, 16, 2, 0), rgba(24, 16, 2, 0.85)); }
.ed-block-l { position: absolute; left: 8px; bottom: 16px; z-index: 2; display: flex; align-items: baseline; gap: 8px; max-width: calc(100% - 16px); }
.ed-block .bn { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: #ffe6bd; font: 600 12px/1.1 var(--font); letter-spacing: 0.05em; text-transform: uppercase; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7); }
.ed-block .bl { flex: none; color: #f3d6a4; font: 13px/1.1 var(--font); font-variant-numeric: tabular-nums; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7); }
.ed-wave-in { position: absolute; left: 0; right: 0; bottom: 0; z-index: 1; display: flex; align-items: flex-end; gap: 1px; height: 16px; padding: 0 1px; }
.ed-wave-in i { flex: 1; min-width: 1px; background: rgba(255, 214, 150, 0.78); }
.ed-caps { display: flex; align-items: center; gap: 6px; height: 30px; overflow: hidden; }
.ed-cap { flex: none; padding: 6px 11px; border: 1px solid var(--border-color); border-radius: 999px; background: var(--raised); color: var(--text2); font: 13px/1 var(--font); white-space: nowrap; }
.ed-music { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; height: 30px; padding: 0 10px; background: rgba(139, 92, 246, 0.16); border: 1px solid rgba(139, 92, 246, 0.4); }
.ed-music .tr { color: #cbb8fa; font: 13px/1 var(--font); white-space: nowrap; }
.ed-music .cc { color: #cbb8fa; font: 13px/1 var(--font); white-space: nowrap; }
.ed-wave { display: flex; align-items: center; gap: 2px; height: 16px; }
.ed-wave i { flex: 1; min-width: 1px; background: rgba(167, 139, 250, 0.85); }
.ed-playhead { position: absolute; top: 26px; bottom: 14px; width: 2px; background: var(--text); z-index: 5; pointer-events: none; }
.ed-playhead::before { content: ""; position: absolute; top: -5px; left: -4px; width: 10px; height: 10px; border-radius: 50%; background: var(--text); }

/* Export */
.ex-scrim { position: absolute; inset: 0; background: var(--scrim); z-index: 40; }
.ex-dialog { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 1320px; max-height: 800px; display: flex; flex-direction: column; background: var(--chrome); box-shadow: var(--shadow3); z-index: 41; }
.ex-dhead { padding: 20px 26px 6px; }
.ex-dhead .nm { color: var(--text); font: 300 22px/1.2 var(--font); }
.ex-dhead .sub { margin-top: 3px; color: var(--text2); font: 13px/1 var(--font); }
.ex-body { padding: 8px 26px 0; }
.ex-prevs { display: flex; align-items: flex-start; justify-content: center; gap: 26px; }
.ex-prev { display: flex; flex-direction: column; gap: 9px; flex: none; }
.ex-frame { position: relative; height: 340px; overflow: hidden; background: #121316; box-shadow: inset 0 0 0 1px var(--border-color); }
.ex-frame .pv { position: absolute; top: 0; left: 0; }
.ex-safe { position: absolute; left: 0; right: 0; z-index: 3; background: rgba(0, 0, 0, 0.34); border-block: 1px dashed rgba(238, 240, 244, 0.55); }
.ex-check { display: flex; align-items: center; gap: 8px; color: var(--text); font: 14px/1 var(--font); }
.ex-cb { display: grid; place-items: center; width: 20px; height: 20px; border: 1.5px solid var(--text2); color: transparent; }
.ex-cb.on { border-color: var(--text); background: var(--text); color: var(--chrome); }
.ex-meta { color: var(--text2); font: 13px/1 var(--font); font-variant-numeric: tabular-nums; }
.ex-fields { display: flex; flex-direction: column; gap: 6px; margin-top: 18px; }
.ex-fl { display: grid; grid-template-columns: 96px 1fr; gap: 12px; align-items: center; }
.ex-fl .k { color: var(--text2); font: 14px/1 var(--font); }
.ex-input { display: flex; align-items: center; height: 40px; padding: 0 12px; background: var(--field); color: var(--text); font: var(--type-body); }
.ex-credit { margin-top: 10px; color: var(--text2); font: 13px/1.3 var(--font); }
.ex-actions { display: flex; justify-content: flex-end; gap: 8px; padding: 16px 26px 20px; }

/* Video and the media library (Dec 14): the system's picker sheet and Video's editor. Chrome stays
   carlOS (square, night tokens, Metro type); thumbnails, waveforms and the produced frame are
   content and keep their own image colours. Every class is prefixed vl-. */
.vl-sheet { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 980px; height: 640px; display: flex; flex-direction: column; background: var(--chrome); box-shadow: var(--shadow3); z-index: 41; }
.vl-mp-head { display: flex; align-items: flex-start; gap: 14px; padding: 20px 24px 12px; }
.vl-mp-title { color: var(--text); font: 300 22px/1.2 var(--font); }
.vl-mp-sub { margin-top: 4px; color: var(--text2); font: 13px/1.3 var(--font); }
.vl-mp-close { display: grid; place-items: center; width: 44px; height: 44px; margin: -8px -8px 0 auto; color: var(--text2); flex: none; }
.vl-mp-search { padding: 0 24px 8px; }
.vl-mp-search .fieldadd, .vl-mp-search lc-search { display: block; width: 100%; }
.vl-mp-match { display: flex; align-items: center; gap: 8px; padding: 2px 24px 12px; color: var(--text2); font: 13px/1.3 var(--font); }
.vl-mp-match svg { color: var(--accent-text); flex: none; }
.vl-mp-match b { color: var(--text); font-weight: 600; }
.vl-mp-body { flex: 1; min-height: 0; display: grid; grid-template-columns: 220px 1fr; border-top: 1px solid var(--border-color); }
.vl-mp-places { display: flex; flex-direction: column; padding: 10px 0; background: var(--pane); border-right: 1px solid var(--border-color); overflow: hidden; }
.vl-mp-place { display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 0 20px; color: var(--text2); font: 14px/1.2 var(--font); }
.vl-mp-place svg { color: var(--text3); flex: none; }
.vl-mp-place.on { background: var(--accent-soft); color: var(--text); }
.vl-mp-place.on svg { color: var(--accent-text); }
.vl-mp-disc { align-items: flex-start; padding-top: 12px; padding-bottom: 12px; }
.vl-mp-prov { margin-top: 4px; color: var(--text2); font: 13px/1.3 var(--font); }
.vl-mp-main { display: flex; flex-direction: column; min-height: 0; background: var(--surface); }
.vl-mp-chips { display: flex; gap: 6px; padding: 14px 20px 10px; flex: none; }
.vl-mp-chip { display: inline-flex; align-items: center; height: 32px; padding: 0 14px; border: 1px solid var(--border-color); background: var(--surface); color: var(--text2); font: 14px/1 var(--font); }
.vl-mp-chip.on { border-color: var(--text2); background: var(--raised); color: var(--text); }
.vl-mp-grid { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(3, 1fr); grid-auto-rows: 1fr; gap: 10px; padding: 2px 20px 16px; overflow: hidden; }
.vl-th { position: relative; min-height: 0; overflow: hidden; background: var(--pane); box-shadow: inset 0 0 0 1px var(--border-color); }
.vl-th.on { box-shadow: inset 0 0 0 2px var(--accent); }
.vl-img { position: absolute; inset: 0; background-size: cover; background-position: center; }
.vl-shade { position: absolute; inset: 0; background: linear-gradient(rgba(6, 8, 18, 0.18), rgba(6, 8, 18, 0) 40%, rgba(6, 8, 18, 0.78)); }
.vl-dur { position: absolute; right: 6px; bottom: 6px; z-index: 2; padding: 3px 6px; background: rgba(6, 8, 18, 0.72); color: #fff; font: 600 13px/1 var(--font); font-variant-numeric: tabular-nums; }
.vl-tn { position: absolute; left: 8px; right: 8px; bottom: 8px; z-index: 2; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: #fff; font: 13px/1.2 var(--font); }
.vl-tn.d { bottom: 34px; }
.vl-picked { position: absolute; left: 6px; top: 6px; z-index: 3; display: inline-flex; align-items: center; gap: 3px; height: 24px; padding: 0 7px 0 5px; background: var(--accent); color: #06111f; font: 600 13px/1 var(--font); font-variant-numeric: tabular-nums; }
.vl-vplay { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 2; display: grid; place-items: center; width: 44px; height: 44px; background: rgba(6, 8, 18, 0.55); color: #fff; }
.vl-wave { position: absolute; left: 10px; right: 10px; bottom: 9px; z-index: 2; display: flex; align-items: center; gap: 2px; height: 20px; }
.vl-wave i { flex: 1; min-width: 1px; background: rgba(255, 255, 255, 0.82); }
.vl-mp-foot { display: flex; align-items: center; gap: 12px; padding: 14px 24px; border-top: 1px solid var(--border-color); background: var(--chrome); flex: none; }
.vl-mp-count { color: var(--text); font: 14px/1 var(--font); font-variant-numeric: tabular-nums; }
.vl-mp-note { color: var(--text2); font: 13px/1 var(--font); }
.vl-mp-actions { display: flex; gap: 8px; margin-left: auto; }

.vl-head { display: flex; align-items: center; gap: 10px; height: 58px; padding: 0 14px; background: var(--surface); border-bottom: 1px solid var(--border-color); flex: none; }
.vl-back { display: grid; place-items: center; width: 40px; height: 40px; color: var(--text2); flex: none; }
.vl-title { flex: 1; min-width: 0; }
.vl-title .nm { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--text); font: 300 18px/1.2 var(--font); }
.vl-title .sub { margin-top: 2px; color: var(--text2); font: 13px/1.2 var(--font); font-variant-numeric: tabular-nums; }
.vl-hbtn { display: grid; place-items: center; width: 36px; height: 36px; color: var(--text2); }
.vl-actions { display: flex; align-items: center; gap: 8px; margin-left: 6px; }
.vl-main { flex: 1; min-height: 0; display: grid; grid-template-columns: 300px 1fr 340px; }
.vl-left { display: flex; flex-direction: column; min-height: 0; overflow: hidden; background: var(--pane); border-right: 1px solid var(--border-color); }
.vl-tabs { display: flex; flex: none; border-bottom: 1px solid var(--border-color); }
.vl-tab { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 10px 2px 9px; border: 0; border-bottom: 2px solid transparent; background: none; color: var(--text2); font: 13px/1 var(--font); }
.vl-tab.on { border-bottom-color: var(--accent); background: var(--surface); color: var(--text); }
.vl-leftbody { display: flex; flex-direction: column; gap: 10px; min-height: 0; padding: 14px 14px 12px; overflow: hidden; }
.vl-sec { color: var(--text2); font: 600 13px/1 var(--font); letter-spacing: 0.06em; text-transform: uppercase; }
.vl-libgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.vl-lib { position: relative; aspect-ratio: 16 / 10; overflow: hidden; background: var(--surface); box-shadow: inset 0 0 0 1px var(--border-color); }
.vl-lib::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 46%; background: linear-gradient(transparent, rgba(6, 8, 18, 0.72)); }
.vl-lib .vl-tn { left: 7px; right: 7px; bottom: 6px; z-index: 2; }
.vl-lib.add { display: grid; place-items: center; align-content: center; gap: 7px; border: 1px dashed var(--border-color); box-shadow: none; color: var(--text2); font: 13px/1.25 var(--font); text-align: center; }
.vl-browse { display: flex; align-items: center; justify-content: center; gap: 8px; height: 40px; border: 1px solid var(--border-color); background: var(--raised); color: var(--text); font: 14px/1 var(--font); }
.vl-centre { display: flex; flex-direction: column; min-height: 0; background: #1c1d21; }
.vl-toolrow { display: flex; align-items: center; gap: 6px; height: 48px; padding: 0 12px; background: var(--surface); border-bottom: 1px solid var(--border-color); flex: none; }
.vl-tool { display: grid; place-items: center; width: 38px; height: 38px; color: var(--text2); }
.vl-tool.on { background: var(--raised); color: var(--text); }
.vl-stagearea { flex: 1; min-height: 0; display: grid; place-items: center; padding: 12px 16px; }
.vl-transport { display: flex; align-items: center; justify-content: center; gap: 14px; height: 54px; background: var(--surface); border-top: 1px solid var(--border-color); flex: none; }
.vl-play { display: grid; place-items: center; width: 44px; height: 44px; background: var(--text); color: var(--surface); flex: none; }
.vl-time { color: var(--text); font: 14px/1 var(--font); font-variant-numeric: tabular-nums; }
.vl-tbtn { display: flex; align-items: center; gap: 6px; height: 36px; padding: 0 8px; color: var(--text2); font: 13px/1 var(--font); }
.vl-right { display: flex; flex-direction: column; min-height: 0; overflow: hidden; background: var(--pane); border-left: 1px solid var(--border-color); }
.vl-rightbody { display: flex; flex-direction: column; gap: 12px; min-height: 0; padding: 14px 16px; overflow: hidden; }
.vl-insp-head { display: flex; align-items: baseline; gap: 8px; }
.vl-name { color: var(--text); font: 300 18px/1.2 var(--font); }
.vl-sub { color: var(--text2); font: 13px/1 var(--font); }
.vl-nrow { display: flex; align-items: center; gap: 10px; }
.vl-nk { color: var(--text2); font: 13px/1 var(--font); flex: none; }
.vl-v { display: flex; align-items: center; flex: 1; min-width: 0; height: 38px; padding: 0 10px; background: var(--field); color: var(--text); font: 15px/1 var(--font); }
.vl-pos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.vl-f { display: flex; align-items: center; gap: 5px; height: 38px; padding: 0 8px; background: var(--field); color: var(--text); font: 15px/1 var(--font); font-variant-numeric: tabular-nums; }
.vl-f .vk { color: var(--text2); font: 13px/1 var(--font); }
.vl-shapes { display: flex; gap: 6px; }
.vl-shape { display: grid; place-items: center; width: 38px; height: 34px; border: 1px solid var(--border-color); background: var(--surface); }
.vl-shape span { display: block; width: 15px; height: 15px; border: 1.5px solid var(--text2); }
.vl-shape.on { border-color: var(--text); background: var(--raised); }
.vl-shape.on span { border-color: var(--text); }
.vl-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.vl-sels { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.vl-sel { display: flex; flex-direction: column; gap: 5px; }
.vl-sel .k { color: var(--text2); font: 13px/1 var(--font); }
.vl-sel .v { display: flex; align-items: center; justify-content: space-between; height: 38px; padding: 0 9px; background: var(--field); color: var(--text); font: 15px/1 var(--font); }
.vl-sel .v svg { color: var(--text2); }
.vl-filters { display: flex; gap: 6px; }
.vl-filter { flex: 1; aspect-ratio: 1; background-size: cover; background-position: center; box-shadow: inset 0 0 0 1px var(--border-color); }
.vl-filter.on { outline: 2px solid var(--text); outline-offset: 1px; }
.vl-tl { display: flex; height: 250px; background: var(--pane); border-top: 1px solid var(--border-color); flex: none; }
.vl-tl-layers { width: 300px; flex: none; padding-top: 30px; background: var(--pane); border-right: 1px solid var(--border-color); overflow: hidden; }
.vl-layer { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 12px; color: var(--text2); font: 14px/1 var(--font); }
.vl-layer.on { background: var(--raised); color: var(--text); }
.vl-layer .ic { display: grid; place-items: center; width: 24px; height: 24px; flex: none; color: var(--text3); }
.vl-layer .g { display: grid; place-items: center; width: 24px; height: 24px; flex: none; color: var(--text2); }
.vl-layer.on .g { color: #e88fa9; }
.vl-layer .nm { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.vl-tl-tracks { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; background: var(--surface); overflow: hidden; }
.vl-ruler { position: relative; height: 30px; flex: none; border-bottom: 1px solid var(--border-color); background: var(--pane); color: var(--text2); font: 13px/1 var(--font); font-variant-numeric: tabular-nums; }
.vl-tick { position: absolute; top: 15px; transform: translateX(-50%); }
.vl-flag { position: absolute; top: 2px; z-index: 2; transform: translateX(-50%); display: flex; align-items: center; gap: 4px; height: 15px; padding: 0 5px 0 4px; background: var(--raised); color: var(--text2); font: 13px/1 var(--font); white-space: nowrap; }
.vl-flag::before { content: ""; width: 0; height: 0; border-left: 3px solid var(--text3); border-top: 3px solid transparent; border-bottom: 3px solid transparent; }
.vl-track { position: relative; height: 44px; flex: none; border-bottom: 1px solid rgba(255, 255, 255, 0.04); }
.vl-clip { position: absolute; top: 0; bottom: 0; display: flex; align-items: flex-start; padding: 7px 8px; overflow: hidden; }
.vl-clip .cl { position: relative; z-index: 2; color: inherit; font: 600 12px/1 var(--font); letter-spacing: 0.04em; text-transform: uppercase; white-space: nowrap; }
.vl-clip.video { background: linear-gradient(180deg, #f5a524, #dd8410); color: #241400; }
.vl-clip.image { background: #177f7a; color: #eafcf9; }
.vl-clip.text { background: #6f52c9; color: #fff; }
.vl-clip.camera { background: rgba(226, 122, 173, 0.85); color: #2a0d19; }
.vl-clip.audio { background: #3c7450; color: #eafaef; }
.vl-clip .clw { position: absolute; left: 0; right: 0; bottom: 0; z-index: 1; display: flex; align-items: flex-end; gap: 1px; height: 18px; padding: 0 2px; opacity: 0.65; }
.vl-clip .clw i { flex: 1; min-width: 1px; background: currentColor; }
.vl-ph { position: absolute; top: 18px; bottom: 0; width: 2px; background: var(--text); z-index: 6; pointer-events: none; }
.vl-ph::before { content: ""; position: absolute; top: -5px; left: -5px; width: 12px; height: 12px; background: var(--text); }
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

const browserWindow = ({ active = 1, box = [0, 0, W, H - 44], max = true, flyout = "" } = {}) => window({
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
  return `<carlos-window data-props='${esc(JSON.stringify({ app, title: name }))}' focused style="--layout-titlebar:var(--titlebar);left:${x}px;top:${y}px;width:${w}px;height:${h}px"><div style="display:flex;flex-direction:column;min-height:0;flex:1">${body}</div></carlos-window>`;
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

// The produced video: the frame the audience sees, drawn once and reused at the stage's size, the
// scene miniatures', the Editor's preview and the three export frames. Every size is a multiple of
// --u, a hundredth of the frame's width, so it scales as a picture rather than a wireframe. This is
// content, not chrome: colour, radii, shadows and photographs belong here.
const pvNav = `<div class="pv-nav"><a>For you</a><a>Following</a><a>Popular</a><a>Saved</a><span class="pv-measure"><i></i><b>12 px</b></span></div>`;
const pvWindow = `<div class="pv-win"><div class="pv-bar"><span class="pv-dots"><i></i><i></i><i></i></span><span class="pv-url"></span></div><div class="pv-page"><div class="pv-row"><span class="pv-sel">li + li a::before</span><span class="pv-hud">Dead zones <b>0</b> / 272 px</span></div>${pvNav}<div class="pv-copy"></div></div></div>`;

const cssCode = [
  ["11", `<span class="tk-sel">li</span> <span class="tk-p">+</span> <span class="tk-sel">li</span> <span class="tk-sel">a</span><span class="tk-p">::before {</span>`, false],
  ["12", `  <span class="tk-prop">position</span><span class="tk-p">:</span> <span class="tk-val">absolute</span><span class="tk-p">;</span>`, false],
  ["13", `  <span class="tk-prop">inset-block</span><span class="tk-p">:</span> <span class="tk-val">0</span><span class="tk-p">;</span>`, true],
  ["14", `  <span class="tk-prop">inset-inline-end</span><span class="tk-p">:</span> <span class="tk-val">0</span><span class="tk-p">;</span>`, true],
  ["15", `  <span class="tk-prop">inline-size</span><span class="tk-p">:</span> <span class="tk-val">var(--gap)</span><span class="tk-p">;</span>`, false],
  ["16", `  <span class="tk-prop">content</span><span class="tk-p">:</span> <span class="tk-val">""</span><span class="tk-p">;</span>`, false],
];
const htmlCode = [
  ["1", `<span class="tk-p">&lt;</span><span class="tk-tag">nav</span><span class="tk-p">&gt;</span>`, false],
  ["2", `  <span class="tk-p">&lt;</span><span class="tk-tag">ul</span><span class="tk-p">&gt;</span>`, false],
  ["3", `    <span class="tk-p">&lt;</span><span class="tk-tag">li</span><span class="tk-p">&gt;&lt;</span><span class="tk-tag">a</span><span class="tk-p">&gt;</span><span class="tk-txt">For you</span><span class="tk-p">&lt;/</span><span class="tk-tag">a</span><span class="tk-p">&gt;&lt;/</span><span class="tk-tag">li</span><span class="tk-p">&gt;</span>`, true],
  ["4", `    <span class="tk-p">&lt;</span><span class="tk-tag">li</span><span class="tk-p">&gt;&lt;</span><span class="tk-tag">a</span><span class="tk-p">&gt;</span><span class="tk-txt">Following</span><span class="tk-p">&lt;/</span><span class="tk-tag">a</span><span class="tk-p">&gt;&lt;/</span><span class="tk-tag">li</span><span class="tk-p">&gt;</span>`, true],
  ["5", `    <span class="tk-p">&lt;</span><span class="tk-tag">li</span><span class="tk-p">&gt;&lt;</span><span class="tk-tag">a</span><span class="tk-p">&gt;</span><span class="tk-txt">Popular</span><span class="tk-p">&lt;/</span><span class="tk-tag">a</span><span class="tk-p">&gt;&lt;/</span><span class="tk-tag">li</span><span class="tk-p">&gt;</span>`, false],
  ["6", `    <span class="tk-p">&lt;</span><span class="tk-tag">li</span><span class="tk-p">&gt;&lt;</span><span class="tk-tag">a</span><span class="tk-p">&gt;</span><span class="tk-txt">Saved</span><span class="tk-p">&lt;/</span><span class="tk-tag">a</span><span class="tk-p">&gt;&lt;/</span><span class="tk-tag">li</span><span class="tk-p">&gt;</span>`, false],
  ["7", `  <span class="tk-p">&lt;/</span><span class="tk-tag">ul</span><span class="tk-p">&gt;</span>`, false],
  ["8", `<span class="tk-p">&lt;/</span><span class="tk-tag">nav</span><span class="tk-p">&gt;</span>`, false],
];

const pvCode = (kind) => {
  const lines = kind === "html" ? htmlCode : cssCode;
  return `<div class="pv-code"><div class="pv-code-top"><span class="pv-file">${kind === "html" ? "index.html" : "nav.css"}</span></div>${lines.map(([n, t, hot]) => `<div class="pv-line${hot ? " hot" : ""}"><span class="pv-ln">${n}</span><span class="pv-code-t">${t}</span></div>`).join("")}</div>`;
};

const produced = ({ w, ratio = "r916", scene = "code", code = "css", hook = false, caption = false }) => {
  const withWin = scene !== "camera";
  const withCard = scene === "code";
  const withCam = (scene === "democam" || scene === "code") && ratio !== "r11";
  return `<div class="pv ${ratio} scene-${scene}" style="width:${w}px;--u:${w / 100}px">
    ${scene === "camera" ? `<span class="pv-camfill"></span>` : ""}
    ${withWin ? pvWindow : ""}
    ${withCard ? pvCode(code) : ""}
    ${withCam ? `<div class="pv-cam"><span class="pv-face"></span></div>` : ""}
    ${hook ? `<div class="pv-hook">I can’t believe<br>CSS can do this.</div>` : ""}
    ${caption ? `<div class="pv-cap">the markup is plain:<br>a list with one link per item</div>` : ""}
  </div>`;
};

const stBeatsData = [
  { name: "Hook", scene: "Demo + camera", len: "0:05", real: "0:04" },
  { name: "Result", scene: "Demo", len: "0:07", real: "0:07" },
  { name: "HTML", scene: "Code + camera", len: "0:08", real: "0:08" },
  { name: "CSS", scene: "Code + camera", len: "0:22", real: "0:22" },
  { name: "Result", scene: "Demo + camera", len: "0:06", real: "0:07" },
];

const stBeatRows = ({ current = 0, recording = false } = {}) => stBeatsData.map((b, i) => {
  const done = recording && i < current;
  const on = i === current;
  return `<div class="st-beat${on ? " on" : ""}${done ? " done" : ""}${recording && !on ? " st-dim" : ""}">
    <span class="mark">${done ? icon("check", 13) : ""}</span>
    <span><span class="nm">${b.name}</span><span class="sc">${b.scene}</span>${recording && on ? `<span class="st-prog"><i style="width:55%"></i></span>` : ""}</span>
    <span class="ln">${done ? b.real : b.len}</span>
  </div>${on && !recording ? `<div class="st-cue">I can’t believe CSS can do this.</div>` : ""}`;
}).join("");

const stRail = ({ recording = false, current = 0 } = {}) => `<div class="st-rail">
  <div class="st-rail-title${recording ? " st-dim" : ""}">Run of show</div>
  ${stBeatRows({ current, recording })}
  <div class="st-addbeat${recording ? " st-dim" : ""}">${icon("plus", 15)}Beat</div>
  <div class="st-keycap${recording ? " st-dim" : ""}">Space · next beat${recording ? ": CSS" : ""}</div>
</div>`;

// The four scenes are the produced output drawn small, each arranged as its scene.
const stSceneList = (liveN = "2") => {
  const scenes = [[1, "Demo", "demo"], [2, "Demo + camera", "democam"], [3, "Code + camera", "code"], [4, "Camera", "camera"]];
  return scenes.map(([n, name, kind]) => {
    const live = String(n) === liveN;
    return `<div class="st-scene${live ? " live" : ""}">
      <span class="thumbwrap"><span class="st-thumb${live ? " live" : ""}">${produced({ w: 46, scene: kind })}</span></span>
      <span class="st-scene-l"><span class="key">${n}</span><span class="t">${name}</span></span>
    </div>`;
  }).join("") + `<div class="st-add">${icon("plus", 16)}Add scene</div>`;
};

const stInspector = () => `<div class="st-insp">
  <div class="st-insp-head"><span class="nm">Camera</span><span class="sub">Front</span></div>
  <div class="st-insp-sec"><span class="k">Shape</span><div class="st-shapes">
    <button class="st-shape on" aria-label="Circle"><span style="border-radius:50%"></span></button>
    <button class="st-shape" aria-label="Rounded"><span style="border-radius:5px"></span></button>
    <button class="st-shape" aria-label="Square"><span style="border-radius:1px"></span></button>
  </div></div>
  <div class="st-insp-sec"><span class="k">Size</span><span class="v">58%</span></div>
  <div class="st-insp-slider"><lc-slider value="58"></lc-slider></div>
  <div class="st-insp-sec"><span class="k">Border</span>${toggle(true)}</div>
  <div class="st-insp-sec st-backdrop"><span class="k">Backdrop</span><div class="st-swatches">
    ${[["", true], ["dunes-mist", false], ["golden-waves", false], ["cosmic-cliffs", false]].map(([n, on]) => `<span class="st-swatch${on ? " on" : ""}" style="background:${n ? `url(../assets/wallpapers/${n}.jpg) center / cover` : "radial-gradient(120% 70% at 15% 0%, #4c5be0 0%, transparent 60%), radial-gradient(110% 70% at 100% 100%, #c2367f 0%, transparent 58%), #191b3a"}"></span>`).join("")}
  </div></div>
</div>`;

const stBotbar = ({ recording = false } = {}) => `<div class="st-botbar">
  <button class="st-opt${recording ? " st-dim" : ""}"><span class="ic">${icon("mic", 20)}<span class="meter"><i style="height:38%"></i><i style="height:78%"></i><i style="height:52%"></i></span></span>Microphone</button>
  <button class="st-opt${recording ? " st-dim" : ""}"><span class="ic">${icon("camera", 20)}</span>Camera</button>
  <button class="st-opt${recording ? " st-dim" : ""}"><span class="ic">${icon("sidebar", 20)}</span>Screen</button>
  <span class="st-timer">${recording ? "00:23" : "00:00"}</span>
  <span class="st-recbtn">
    <span class="hit">${recording ? `<span class="dot"><span class="stopsq"></span></span>` : `<span class="dot"></span>`}</span>
    <span class="key">${recording ? "Stop · R" : "Record · R"}</span>
  </span>
</div>`;

const studioBody = ({ recording = false } = {}) => `<div class="st-head${recording ? " st-dim" : ""}">
  <div class="st-ep-head"><span class="st-ep-name">Episode 1 · Dead zones between nav links</span></div>
  <div class="st-format"><span class="on">9:16</span><span>1:1</span><span>16:9</span></div>
</div>
<div class="st-main${recording ? " is-rec" : ""}">
  ${stRail({ recording, current: recording ? 2 : 0 })}
  <div class="st-centre">
    <div class="st-stage-area"><div class="st-stage-wrap"><div class="st-frame${recording ? " rec" : ""}">${produced({ w: 336, scene: recording ? "code" : "democam", code: recording ? "html" : "css", hook: !recording })}</div></div></div>
    ${stBotbar({ recording })}
  </div>
  <div class="st-right">
    <div class="st-scenes-v${recording ? " st-dim" : ""}">${stSceneList(recording ? "3" : "2")}</div>
    ${recording ? "" : stInspector()}
  </div>
</div>`;

// Editor (Dec 13): the take as words and picture. The transcript is the edit; deleting a word cuts
// the take. The preview is the produced 9:16 frame; the beats, captions and music sit under it.
const edBeats = [
  { h: "Hook", t: "0:00–0:04", p: "I can’t believe CSS can do this." },
  { h: "Result", t: "0:04–0:11", p: "Here’s the finished nav. Every link sits in its own box, and the gaps between them are dead." },
  { h: "HTML", t: "0:11–0:19", p: `<span class="filler">um,</span> <span class="filler">so</span> the <span class="now">markup</span> is plain: a list with one link per item.` },
  { h: "CSS", t: "0:19–0:41", p: `We add a pseudo-element to every link after the first. inset-block: 0 makes it full height, inset-inline-end: 0 pushes it to the right edge, and inline-size: var(--gap) gives it the gap’s width. <span class="cut">The gaps are dead zones.</span>` },
  { h: "Result", t: "0:41–0:48", p: "Dead zones: zero of 272 pixels. Same markup, same gap, one pseudo-element." },
];

const edTranscript = edBeats.map((b) => `<div class="ed-beat-h"><span class="h">${b.h}</span><span class="t">${b.t}</span></div><p class="ed-words">${b.p}</p>`).join("");

const edBlocks = [
  { name: "Hook", len: "0:04", w: 4 },
  { name: "Result", len: "0:07", w: 7 },
  { name: "HTML", len: "0:08", w: 8, on: true },
  { name: "CSS", len: "0:22", w: 22 },
  { name: "Result", len: "0:07", w: 7 },
];

const edBars = (n, seed = 0) => Array.from({ length: n }, (_, i) => {
  const h = 16 + Math.round(Math.abs(Math.sin((i + seed) * 0.6) * 0.55 + Math.sin((i + seed) * 0.21) * 0.45) * 80);
  return `<i style="height:${h}%"></i>`;
}).join("");

const edCapsData = ["I can’t believe CSS can do this", "Here’s the finished nav", "Every link sits in its own box", "the markup is plain", "a list with one link per item", "We add a pseudo-element", "inset-block: 0", "the gaps are dead zones", "Dead zones: zero of 272 pixels"];

const editorBody = () => `<div class="ed-head">
  <div class="ed-title"><div class="nm">Episode 1 · Dead zones between nav links</div><div class="meta">0:48 · target 0:45–1:00</div></div>
  <div>${button("Export", { primary: true, icon: "download" })}</div>
</div>
<div class="ed-main">
  <div class="ed-transcriptcol">
    <div class="ed-quick">
      <button class="ed-q">${icon("message", 17)}Remove 2 filler words</button>
      <button class="ed-q">${icon("pause", 17)}Tighten 3 pauses</button>
    </div>
    <div class="ed-transcript">${edTranscript}</div>
    <div class="ed-transcap">Delete words to cut. The same text is the captions.</div>
  </div>
  <div class="ed-prevcol">
    <div class="ed-prevwrap">${produced({ w: 280, scene: "code", code: "html", caption: true })}</div>
    <div class="ed-transport">
      <span class="ed-tbtn">${icon("prev", 18)}</span>
      <span class="ed-play">${icon("play", 20)}</span>
      <span class="ed-tbtn">${icon("next", 18)}</span>
      <span class="ed-tm">0:12 / 0:48</span>
    </div>
  </div>
</div>
<div class="ed-tl">
  <div class="ed-ruler">${["0:00", "0:08", "0:16", "0:24", "0:32", "0:40", "0:48"].map((t) => `<span>${t}</span>`).join("")}</div>
  <div class="ed-tl-body">
    <div class="ed-blocks">${edBlocks.map((b) => `<div class="ed-block${b.on ? " on" : ""}" style="flex:${b.w}"><span class="ed-thumbs">${Array.from({ length: 5 }, () => "<span></span>").join("")}</span><span class="ed-block-l"><span class="bn">${b.name}</span><span class="bl">${b.len}</span></span><span class="ed-wave-in">${edBars(18, b.w)}</span></div>`).join("")}</div>
    <div class="ed-caps">${edCapsData.map((c) => `<span class="ed-cap">${c}</span>`).join("")}</div>
    <div class="ed-music"><span class="tr">Night Lines · The Static Field</span><span class="ed-wave">${edBars(150)}</span><span class="cc">CC BY 4.0</span></div>
  </div>
  <div class="ed-playhead" style="left:calc(22px + (100% - 44px) * 0.25)"></div>
</div>`;

const exportFrame = (ratio) => {
  const cfg = ratio === "r916" ? { w: 191, safe: [8, 13] } : ratio === "r11" ? { w: 340, safe: [6, 10] } : { w: 604, safe: [6, 8] };
  return `<div class="ex-frame" style="width:${cfg.w}px">
    ${produced({ w: cfg.w, ratio, scene: "code", code: ratio === "r169" ? "css" : "html", caption: ratio === "r916" })}
    <div class="ex-safe" style="top:0;height:${cfg.safe[0]}%"></div>
    <div class="ex-safe" style="bottom:0;height:${cfg.safe[1]}%"></div>
  </div>`;
};

const exportDialog = `<div class="ex-scrim"></div>
<section class="ex-dialog">
  <div class="ex-dhead"><div class="nm">Export the episode</div><div class="sub">Dead zones between nav links · 0:48</div></div>
  <div class="ex-body">
    <div class="ex-prevs">
      <div class="ex-prev">${exportFrame("r916")}<div class="ex-check"><span class="ex-cb on">${icon("check", 14)}</span>9:16</div><div class="ex-meta">1080 × 1920 · ~18 MB</div></div>
      <div class="ex-prev">${exportFrame("r11")}<div class="ex-check"><span class="ex-cb on">${icon("check", 14)}</span>1:1</div><div class="ex-meta">1080 × 1080 · ~12 MB</div></div>
      <div class="ex-prev">${exportFrame("r169")}<div class="ex-check"><span class="ex-cb"></span>16:9</div><div class="ex-meta">1920 × 1080 · ~15 MB</div></div>
    </div>
    <div class="ex-fields">
      <div class="ex-fl"><span class="k">File name</span><span class="ex-input">dead-zones-between-nav-links</span></div>
      <div class="ex-fl"><span class="k">Folder</span><span class="ex-input">Videos › Modern CSS</span></div>
    </div>
    <div class="ex-credit">Music credit added to the description: Night Lines, The Static Field, CC BY 4.0</div>
  </div>
  <div class="ex-actions">${button("Cancel")}${button("Export 2 videos", { primary: true })}</div>
</section>`;

// The library the picker and Video both read: real thumbnails, the picked order, a video that
// matched on its transcript, and an audio tile with its waveform.
const vlLibrary = [
  { k: "image", name: "Fluted glass", img: "../assets/wallpapers/fluted-glass.jpg", pick: 2 },
  { k: "video", name: "Nav gaps · Hook", img: "../assets/wallpapers/aurora-peak.jpg", dur: "0:34", pick: 1, on: true },
  { k: "audio", name: "Night Lines", img: "../assets/covers/night-lines.jpg", dur: "3:48", pick: 3 },
  { k: "video", name: "Talking head", img: "../demo-person/candidates/3.jpg", dur: "1:12" },
  { k: "image", name: "Dune ridge", img: "../assets/wallpapers/dunes-mist.jpg" },
  { k: "image", name: "Golden waves", img: "../assets/wallpapers/golden-waves.jpg" },
];

const vlThumb = (m) => `<div class="vl-th${m.on ? " on" : ""}">
  <span class="vl-img" style="background-image:url(${m.img})"></span>
  <span class="vl-shade"></span>
  ${m.k === "video" ? `<span class="vl-vplay">${icon("play", 18)}</span>` : ""}
  ${m.k === "audio" ? `<span class="vl-wave">${edBars(26, 3)}</span>` : ""}
  ${m.pick ? `<span class="vl-picked">${icon("check", 11)}${m.pick}</span>` : ""}
  <span class="vl-tn${m.dur ? " d" : ""}">${m.name}</span>
  ${m.dur && m.k !== "audio" ? `<span class="vl-dur">${m.dur}</span>` : ""}
</div>`;

const vlLibTile = (m) => `<div class="vl-lib">
  <span class="vl-img" style="background-image:url(${m.img})"></span>
  <span class="vl-tn">${m.name}</span>
</div>`;

const vlPlace = (i, text, on = false, prov = "") => `<div class="vl-mp-place${on ? " on" : ""}${prov ? " vl-mp-disc" : ""}">${icon(i, 18)}<div><div>${text}</div>${prov}</div></div>`;

const vlPickerSheet = () => `<section class="vl-sheet" aria-label="Pick media for Video">
  <div class="vl-mp-head"><div><div class="vl-mp-title">Video wants photos or videos</div><div class="vl-mp-sub">Only what you pick is shared with Video.</div></div><span class="vl-mp-close">${icon("x", 18)}</span></div>
  <div class="vl-mp-search">${field({ text: "Search titles, tags and transcripts" })}</div>
  <div class="vl-mp-match">${icon("message", 14)}<span><b>Transcript match</b> · Nav gaps, 0:34 — “shadow links, and the dead zones between links…”</span></div>
  <div class="vl-mp-body">
    <nav class="vl-mp-places">
      ${vlPlace("clock", "Recent", true)}
      ${vlPlace("image", "Photos")}
      ${vlPlace("play", "Videos")}
      ${vlPlace("music", "Music")}
      ${vlPlace("sidebar", "Screen recordings")}
      ${vlPlace("download", "Imported")}
      ${vlPlace("star", "Discover", false, `<div class="vl-mp-prov">Pexels · Giphy · Jamendo</div>`)}
    </nav>
    <div class="vl-mp-main">
      <div class="vl-mp-chips">${["All", "Images", "Videos", "Audio"].map((c, i) => `<span class="vl-mp-chip${i === 0 ? " on" : ""}">${c}</span>`).join("")}</div>
      <div class="vl-mp-grid">${vlLibrary.map(vlThumb).join("")}</div>
    </div>
  </div>
  <div class="vl-mp-foot"><span class="vl-mp-count">3 picked</span><span class="vl-mp-note">Recent · 248 items</span><div class="vl-mp-actions">${button("Cancel")}${button("Add 3", { primary: true })}</div></div>
</section>`;

const vlEye = `<span class="ic"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.4"/></svg></span>`;

const vlClip = (kind, label, left, width, wave = false) => `<div class="vl-clip ${kind}" style="left:${left}%;width:${width}%"><span class="cl">${label}</span>${wave ? `<span class="clw">${edBars(kind === "video" ? 46 : 70, left)}</span>` : ""}</div>`;

const vlLayersData = [
  { k: "video", g: "play", name: "Screen · Hook" },
  { k: "image", g: "image", name: "Browser window" },
  { k: "text", g: "doc", name: "Hook & captions" },
  { k: "camera", g: "camera", name: "Camera", on: true },
  { k: "audio", g: "music", name: "Night Lines" },
];

const vlVideoTimeline = `<div class="vl-tl">
  <div class="vl-tl-layers">${vlLayersData.map((l) => `<div class="vl-layer${l.on ? " on" : ""}">${vlEye}<span class="ic">${icon("lock", 14)}</span><span class="g">${icon(l.g, 15)}</span><span class="nm">${l.name}</span></div>`).join("")}</div>
  <div class="vl-tl-tracks">
    <div class="vl-ruler">
      ${["0:00", "0:06", "0:12", "0:18", "0:24", "0:30", "0:36", "0:42", "0:48"].map((t, i) => `<span class="vl-tick" style="left:${2 + (i / 8) * 96}%">${t}</span>`).join("")}
      ${[["Hook", 2], ["Result", 9.5], ["HTML", 23], ["CSS", 40], ["Result", 85]].map(([n, p]) => `<span class="vl-flag" style="left:${p}%">${n}</span>`).join("")}
    </div>
    <div class="vl-track">${vlClip("video", "Screen · Hook", 0, 62, true)}${vlClip("video", "B-roll", 64, 36, true)}</div>
    <div class="vl-track">${vlClip("image", "Browser window", 0, 100)}</div>
    <div class="vl-track">${vlClip("text", "Hook", 0, 9)}${vlClip("text", "Captions", 10, 90)}</div>
    <div class="vl-track">${vlClip("camera", "Camera · front", 0, 100)}</div>
    <div class="vl-track">${vlClip("audio", "Night Lines · CC BY 4.0", 0, 100, true)}</div>
    <div class="vl-ph" style="left:25%"></div>
  </div>
</div>`;

const vlVideoBody = () => `<div class="vl-head">
  <span class="vl-back">${icon("left", 20)}</span>
  <div class="vl-title"><div class="nm">Dead zones between nav links</div><div class="sub">Video · 0:48 · saved just now</div></div>
  <span class="vl-hbtn">${icon("reload", 18)}</span>
  <span class="vl-hbtn" style="transform:scaleX(-1)">${icon("reload", 18)}</span>
  <div class="vl-actions">${button("Share", { icon: "send" })}${button("Export", { primary: true, icon: "download" })}</div>
</div>
<div class="vl-main">
  <div class="vl-left">
    <div class="vl-tabs">${[["image", "Media", true], ["doc", "Text"], ["square", "Shapes"], ["star", "Effects"], ["music", "Audio"]].map(([i, t, on]) => `<button class="vl-tab${on ? " on" : ""}">${icon(i, 19)}${t}</button>`).join("")}</div>
    <div class="vl-leftbody">
      <div class="vl-sec">Recent</div>
      <div class="vl-libgrid">${vlLibrary.slice(0, 4).map(vlLibTile).join("")}<div class="vl-lib add">${icon("camera", 20)}Record screen</div></div>
      <button class="vl-browse">${icon("grid", 16)}Browse library</button>
    </div>
  </div>
  <div class="vl-centre">
    <div class="vl-toolrow">
      <span class="vl-tool on"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3l14 8-6 1.6L10 19z"/></svg></span>
      <span class="vl-tool">${icon("plus", 18)}</span>
    </div>
    <div class="vl-stagearea"><div class="vl-frame">${produced({ w: 208, scene: "code", code: "html", caption: true })}</div></div>
    <div class="vl-transport">
      <span style="flex:1"></span>
      <span class="vl-tbtn">${icon("prev", 16)}</span>
      <span class="vl-play">${icon("play", 20)}</span>
      <span class="vl-tbtn">${icon("next", 16)}</span>
      <span class="vl-time">0:12.0 / 0:48.0</span>
      <span style="flex:1"></span>
      <span class="vl-tbtn">${icon("apps", 15)}Fit</span>
      <span class="vl-tbtn">${icon("search", 15)}100%</span>
      <span class="vl-tbtn">${icon("square", 15)}</span>
    </div>
  </div>
  <div class="vl-right">
    <div class="vl-rightbody">
      <div class="vl-insp-head"><span class="vl-name">Camera</span><span class="vl-sub">Layer · front</span></div>
      <div class="vl-nrow"><span class="vl-nk">Name</span><span class="vl-v">Camera · front</span></div>
      <div class="vl-sec">Position and size</div>
      <div class="vl-pos">
        ${[["x", "214"], ["y", "612"], ["w", "268"], ["h", "268"]].map(([k, v]) => `<span class="vl-f"><span class="vk">${k}</span>${v}</span>`).join("")}
      </div>
      <div class="vl-sec">Shape</div>
      <div class="vl-shapes">
        <button class="vl-shape on" aria-label="Circle"><span style="border-radius:50%"></span></button>
        <button class="vl-shape" aria-label="Rounded"><span style="border-radius:5px"></span></button>
        <button class="vl-shape" aria-label="Square"><span style="border-radius:1px"></span></button>
      </div>
      <div class="vl-row"><span class="vl-sec">Border</span>${toggle(true)}</div>
      <div class="vl-sec">Animation</div>
      <div class="vl-sels">
        <div class="vl-sel"><span class="k">In</span><span class="v">Scale${icon("down", 15)}</span></div>
        <div class="vl-sel"><span class="k">Out</span><span class="v">Fade${icon("down", 15)}</span></div>
      </div>
      <div class="vl-sec">Filters</div>
      <div class="vl-filters">${["fluted-glass", "dunes-mist", "golden-waves", "cosmic-cliffs"].map((n, i) => `<span class="vl-filter${i === 0 ? " on" : ""}" style="background-image:url(../assets/wallpapers/${n}.jpg)"></span>`).join("")}</div>
    </div>
  </div>
</div>
${vlVideoTimeline}`;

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
        Bw("PeopleDesktop.dc.html", "People: the list by letter, the person on the right", `${appWindow({ id: "people", name: "People", color: "#6a00ff", iconName: "app-people", box: [0, 0, 1440, 856], body: dPeopleBody("detail") })}${taskbar({})}`, "The list keeps the phone's letters, now in People's violet; the selected person's page takes the right pane with every handle, the history across providers and the records it is made of."),
        Bw("PeopleEditDesktop.dc.html", "Editing a person in the right pane", `${appWindow({ id: "people", name: "People", color: "#6a00ff", iconName: "app-people", box: [0, 0, 1440, 856], body: dPeopleBody("edit") })}${taskbar({})}`, "Editing a person changes this phone's own record only; every other source keeps its record as it came. Save and Cancel sit in the command bar."),
        Bw("PeopleAccountsDesktop.dc.html", "Accounts: the CardDAV account, and Add account open beside it", `${appWindow({ id: "people", name: "People", color: "#6a00ff", iconName: "app-people", box: [0, 0, 1440, 856], body: dPeopleBody("add") })}${taskbar({})}`, "A CardDAV account and when it last synced; Add account's form open in the right pane; import from a .vcf or the SIM; export all. The SIM line is honest: not every modem exposes a phonebook."),
        Bw("PhoneDesktop.dc.html", "Phone: recents grouped by person, the keypad beside", `${appWindow({ id: "phone", name: "Phone", color: "#60a917", iconName: "app-phone", box: [0, 0, 1440, 856], body: `${commandBar([{ icon: "phone", text: "Call back", primary: true }, { icon: "message", text: "Message" }, { icon: "trash", text: "Remove" }])}<div class="grow" style="display:grid;grid-template-columns:230px 1fr 380px;min-height:0">${dPhoneNav}<div style="display:flex;flex-direction:column;min-height:0"><div class="headline" style="font-size:30px;padding:16px 20px 4px">recents</div><div class="grow" style="overflow:hidden">${dGroupedRecents.map(dCallRow).join("")}</div><div class="caption" style="padding:0 20px 12px">Calls from Phone and WhatsApp, one row per person; missed calls are crimson.</div></div><aside style="background:var(--pane);display:flex;flex-direction:column;min-height:0;padding:18px 20px">${dKeypad}</aside></div>` })}${taskbar({})}`, "The phone's recents, grouped by person and marked by provider, with the keypad beside instead of behind a pivot. Missed calls stay crimson."),
        Bw("MessagesDesktop.dc.html", "Messages: the conversations, and one open beside them", `${window({ app: "messages", title: "Messages", box: [0, 0, 1440, 856], body: `${commandBar([{ icon: "plus", text: "New message", primary: true }, { icon: "search", text: "Search" }, { icon: "trash", text: "Delete" }])}<div class="grow" style="display:grid;grid-template-columns:220px 340px 1fr;min-height:0">${dMessagesNav}<div style="display:flex;flex-direction:column;min-height:0;background:var(--pane)"><div style="padding:14px 14px 8px">${field({ text: "Search conversations" })}</div><div class="grow" style="overflow:hidden">${dProviderThreads.map(dThreadRow).join("")}</div></div>${dConversation}</div>` })}${taskbar({})}`, "The conversation list keeps SMS and WhatsApp apart, one conversation per provider, and the unread count as a square in Messages' teal. The bubbles are square: theirs raised, mine teal; the composer sits at the foot."),
        Bw("PickPersonDesktop.dc.html", "The people picker: a dialog over the app that asked", `${filesWindow({ box: [0, 0, 1440, 856] })}${dPickDialog}${taskbar({ running: ["files"], on: "files" })}`, "The system's picker is a dialog over the dimmed app that asked; it names the asking app and says only the person picked, and only the field asked for, is shared."),
        Bw("DialConfirmDesktop.dc.html", "A site's tel: link asks before it calls", `${browserWindow({ box: [0, 0, 1440, 856] })}${dCallDialog}${taskbar({ running: ["browser"], on: "browser" })}`, "A site's tel: link never places a call on its own: the shell's confirm names the number and the person, with Cancel the same size as Call."),
      ] },
      { title: "Studio and editor", date: "Dec 13", note: "A solo creator makes 45–60 s vertical videos about modern CSS. Each episode has a run of show, its beats: Hook, Result, HTML, CSS, Result. Studio records beat by beat: Space switches to the next beat's scene and drops a marker, so the take reaches the Editor already split. The chrome stays carlOS — square corners, the night tokens, Metro type — but the stage is the produced video, not a wireframe: a wallpaper backdrop, a light browser window with the nav's dead zones hatched in amber, the hook on a caption pill, the camera a real face in a rounded square, and the code as a real dark editor card with syntax colour. Scenes are the same produced output drawn small, one per scene; the recorder sits under the stage and the camera's inspector beside the scenes. Red is recording and nothing else. The Editor edits the picture and the words: the transcript is the cut and the captions, the timeline is chunky beats, caption pills and the music bed, and Export reframes the same produced episode for 9:16, 1:1 and 16:9.", boards: [
        Bw("Studio.dc.html", "Studio: the episode's beats, the stage in 9:16, scenes as thumbnails", `${appWindow({ id: "studio", name: "Studio", color: palette.crimson, iconName: "camera", box: [0, 0, 1440, 856], body: studioBody() })}${taskbar({ pinned: ["browser", "studio", "files", "settings"], running: ["studio"], on: "studio" })}`, "The header holds only the episode's title and the output's format. The run of show makes the current beat and its cue the loudest thing on the rail, one 56 px row each with its scene and planned length. The tall 9:16 stage is the Hook's Demo + camera scene as the audience will see it: the fluted-glass backdrop, the lab page as a light browser window with its amber-hatched dead zones, the hook on a white-on-dark pill, and the creator's face in a rounded square above where the code card will sit. Four produced scenes stack on the right with their 1–4 keys, the live one inked; below them the camera's inspector offers shape, size, border and a row of wallpaper backdrops. Under the stage the recorder: Microphone with a level meter, Camera, Screen, the timer and a round crimson Record."),
        Bw("StudioRecording.dc.html", "Studio: recording, the beat and the stage all that matter", `${appWindow({ id: "studio", name: "Studio", color: palette.crimson, iconName: "camera", box: [0, 0, 1440, 856], body: studioBody({ recording: true }) })}${taskbar({ pinned: ["browser", "studio", "files", "settings"], running: ["studio"], on: "studio" })}`, "Recording dims everything but the stage, the current beat, the timer and Stop. The frame takes the 2 px crimson edge and the REC mark; the finished beats keep their real lengths, the current one carries a progress line, and the stage is the HTML beat's scene, Code + camera, the dark editor card taking the lower third with the plain markup and the face above it. That scene is the live one in the column; the column dims, and the recorder's options dim while the timer and the square Stop glyph on the crimson stay bright. No inspector: nothing is being adjusted while the take runs."),
        Bw("Editor.dc.html", "Editor: the take as text, split into beats", `${appWindow({ id: "editor", name: "Editor", color: palette.violet, iconName: "play", box: [0, 0, 1440, 856], body: editorBody() })}${taskbar({ pinned: ["browser", "editor", "files", "settings"], running: ["editor"], on: "editor" })}`, "The transcript is the edit: each beat's words under a small-caps heading and its time, filler words dotted-underlined, cut words struck and muted, and the word under the playhead on a raised block. Two quick actions above it remove filler and tighten pauses, as Screen Studio offers. Delete a word and the take cuts; the same text becomes the captions. The 9:16 preview is the produced Code + camera scene at the playhead, the caption pill clear of the camera. Below, the chunky timeline: a ruler, amber beat blocks carrying thumbnail strips and waveforms, a row of caption pills, the violet music bed, and an ink playhead with a round handle."),
        Bw("EditorExport.dc.html", "Export: the three frames side by side", `${appWindow({ id: "editor", name: "Editor", color: palette.violet, iconName: "play", box: [0, 0, 1440, 856], body: editorBody() })}${exportDialog}${taskbar({ pinned: ["browser", "editor", "files", "settings"], running: ["editor"], on: "editor" })}`, "The export reframes the one produced episode at one height: 9:16 whole with the caption, 1:1 cropped to the nav and code, 16:9 with the code card beside the browser window. Each frame keeps its platform safe area dimmed under a dashed edge, its resolution and size in tabular figures, and only the checked frames are made. The file name, folder and music credit are confirmed before Export 2 videos. Taken away: the old wireframe mini-scenes, replaced by the same produced helper at three sizes."),
      ] },
      { title: "Video and the media library", date: "Dec 14", note: "The media library is the phone's, not an app's: every image, video and sound the person keeps, identified by its hash, with a title, tags, a poster and a transcript, so Photos, Music, Video and everything else are views over one set of files. Video is Studio's project editor for video, in carlOS, with the library in its Insert panel and its project a folder in ~/Videos/Projects. The picker is the system's because every app asks the same way, media.pick({ kinds, multiple }), and gets back only what the person picked: no permission is asked, as people.pick asks none, because nothing but the picked items is ever shared.", boards: [
        Bw("MediaPicker.dc.html", "The media picker: any app asks, the person picks", `${appWindow({ id: "editor", name: "Video", color: palette.violet, iconName: "play", box: [0, 0, 1440, 856], body: vlVideoBody() })}<div class="scrim"></div>${vlPickerSheet()}${taskbar({ pinned: ["browser", "editor", "files", "settings"], running: ["editor"], on: "editor" })}`, "The sheet is the system's, drawn over the dimmed app that asked: a square 980 × 640 dialog naming Video and the kinds it asked for. Places on the left (Recent, Photos, Videos, Music, Screen recordings, Imported, and Discover with Pexels, Giphy and Jamendo named small); one search over titles, tags and what was said; kinds as chips; and the library's real thumbnails, videos carrying their length bottom-right in tabular figures and audio its waveform. Three items are picked, each numbered in the theme's primary in the order they will arrive; the hovered video shows why a search for the words in it matched, a transcript line under the search. No permission is asked because only the picked items are shared, as people.pick does."),
        Bw("VideoEditor.dc.html", "Video: Studio's editor in carlOS", `${appWindow({ id: "editor", name: "Video", color: palette.violet, iconName: "play", box: [0, 0, 1440, 856], body: vlVideoBody() })}${taskbar({ pinned: ["browser", "editor", "files", "settings"], running: ["editor"], on: "editor" })}`, "Studio's editor, redrawn as Video: the header is back, the project's title, undo and redo, and Share and Export; Insert holds the library the picker shows (Browse library opens the picker, Record screen is one tile); the canvas is the produced 9:16 frame under a select and an add tool, with the transport beneath it; the inspector is the selected camera layer's position, size, shape, border, animation and filters; the timeline is Screen Studio's and Tella's, a layers column with eyes, locks and glyphs beside a ruler with the beats flagged, chunky 44 px clips coloured by kind, and the playhead. Taken away: the spike's output-format chips and its separate Projects tab — the episode is 9:16, and Share and Export already sit where that decision is made."),
      ] }
    ],
  };
};
