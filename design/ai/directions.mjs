// The AI canvas: Carlos, the assistant asked by holding the mustache. Drawn in carlOS's Mustache look
// (the Cobalt theme): the home's ground and cream ink, the date's eyebrow, a light headline, lines in
// the two-column grammar. Carlos is a face of its own that rises from the bar over whatever is in
// front, not a dark sheet. The Mustache home, lock and PIN of the mobile canvas sit underneath as
// whole boards.
import { icon, board as systemBoard } from "../system/board.mjs";
import { kitCss, toggle } from "../system/kit.mjs";
import { statusBar, navbar } from "../system/tags.mjs";

const W = 390;
const H = 844;

const css = `
.phone { position: absolute; inset: 0; overflow: hidden; background: var(--ground); color: var(--text); }
/* The real screen underneath: the mobile canvas's own board, whole, at this phone's size. */
.bg { position: absolute; inset: 0; }
.bg iframe { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; border: 0; pointer-events: none; }

/* The hold: a 3 px line in the ink along the top edge of the bar, grown out from the mustache. */
.holdline { position: absolute; left: 50%; bottom: 54px; transform: translateX(-50%); width: 156px; height: 3px; background: var(--text); z-index: 25; }
.finger { position: absolute; border-radius: 50%; background: color-mix(in srgb, var(--text) 20%, transparent); box-shadow: 0 0 0 1px color-mix(in srgb, var(--text) 30%, transparent); z-index: 26; }

/* The microphone's dot, in the status bar's right group before the signal. */
.micdot { position: absolute; top: 19px; right: 145px; z-index: 24; width: 7px; height: 7px; border-radius: 50%; background: var(--text); }

/* Carlos's face: the home's ground and ink above the bar, the status bar and the bar left alone. */
.cface { position: absolute; left: 0; right: 0; top: var(--statusbar); bottom: var(--navbar-clear); z-index: 20; display: flex; flex-direction: column; overflow: hidden; padding: 26px 24px 8px; background: var(--ground); color: var(--text); }
.cface.half { top: 300px; }
.cface.leaving { top: 380px; padding-top: 20px; }
/* Partly risen, the face floats over the home: its top edge carries the sheet's shadow. */
.cface.half, .cface.leaving { box-shadow: var(--shadow4); }
.cf-in { display: flex; flex-direction: column; min-height: 0; }
.cf-hi { margin: 10px 0 0 -1px; font: 300 34px/1.1 var(--font); letter-spacing: -0.01em; }

/* The lines: the home's two columns, a small uppercase label left, the text right. */
.cf-lines { display: grid; grid-template-columns: 88px 1fr; gap: 14px 12px; margin: 26px 0 0; align-items: baseline; }
.cf-lines dt { line-height: 1.5; }
.cf-lines dd { margin: 0; min-width: 0; font: 400 16px/1.4 var(--font); overflow-wrap: anywhere; }
.cf-lines dd.pending { color: var(--text2); }
.cf-thumb { display: inline-block; width: 28px; height: 28px; margin-left: 10px; vertical-align: middle; background: url(../assets/wallpaper-dawn.png) center / cover; }
.cf-note { margin: 18px 0 0; font: var(--type-caption); color: var(--text2); }

/* The voice while listening: short vertical ticks in the ink, heights varying. */
.cf-level { display: flex; align-items: center; gap: 3px; height: 48px; margin: 24px 0 0; }
.cf-level i { width: 4px; flex: none; background: var(--text); }

/* The actions at the foot, by the thumb: words in the ink; Send the one solid block. */
.cf-acts { display: flex; align-items: center; justify-content: flex-end; gap: 20px; margin-top: auto; padding: 0 0 6px; }
.cf-act { display: flex; align-items: center; min-height: 44px; padding: 0 10px; border: 0; background: none; color: var(--text); font: 400 17px/1 var(--font); }
.cf-act.commit { height: 48px; padding: 0 22px; background: var(--text); color: var(--ground); font-weight: 600; }
.cf-act.dim { opacity: 0.4; }

/* Behind the lock: Carlos's lines in the lock's own grammar, then the PIN's own. */
.locknote { position: absolute; left: 24px; right: 24px; top: 424px; z-index: 6; }
.pinmu { position: absolute; inset: 0; display: flex; flex-direction: column; background: var(--ground); color: var(--text); }
.mu-pintop { display: flex; flex-direction: column; align-items: center; gap: 16px; padding-top: 52px; }
.mu-pintime { font: 300 34px/1 var(--font); letter-spacing: -0.02em; }
.mu-pintop .mu-date { font: 600 11px/1 var(--font); letter-spacing: 0.14em; text-transform: uppercase; color: var(--text2); }
.pin-carlos { margin: 22px 24px 0; }
.pin-carlos .cf-lines { margin: 0; grid-template-columns: 76px 1fr; gap: 8px 12px; }
.pin-carlos .caption { margin-top: 6px; }
.mu-dots { display: flex; justify-content: center; gap: 18px; margin: 26px 0 0; }
.mu-dots i { width: 12px; height: 12px; box-shadow: inset 0 0 0 2px var(--text); }
.mu-dots i.on { background: var(--text); }
.mu-pad { display: grid; grid-template-columns: repeat(3, 1fr); margin: auto 24px 0; }
.mu-key { height: 78px; display: grid; place-items: center; font: 300 36px/1 var(--font); }
.mu-key svg { width: 28px; height: 28px; }
.mu-cancel { text-align: center; padding: 18px 0 40px; font: 400 15px/1 var(--font); }

/* Native screens: Settings › AI and its models, themed in Cobalt like every screen. */
.screen { position: absolute; inset: 0; display: flex; flex-direction: column; padding-bottom: var(--navbar-clear); }
.head { padding: 4px 16px 0; flex: none; }
.headtitle { margin-top: 2px; font: 300 34px/1.15 var(--font); letter-spacing: -0.01em; }
.setrow { display: flex; align-items: center; gap: 14px; min-height: 56px; padding: 0 16px; }
.setrow .k2 { display: grid; place-items: center; width: 40px; height: 40px; flex: none; color: var(--text); }
.setrow .grow { min-width: 0; }
.setrow .nm { font: 300 20px/1.2 var(--font); }
.val { display: flex; align-items: center; gap: 6px; margin-left: auto; flex: none; font: var(--type-caption); color: var(--text2); white-space: nowrap; }
.val b { font: 400 15px/1.2 var(--font); color: var(--text); }
.sect { margin: 18px 16px 4px; }
.reach { display: flex; align-items: center; gap: 6px; color: var(--text); }
.dot { width: 8px; height: 8px; flex: none; border-radius: 50%; background: var(--text); }

.mrow { display: flex; align-items: center; gap: 14px; min-height: 64px; padding: 0 16px; }
.mrow .grow { min-width: 0; }
.mrow .nm { font: var(--type-body); }
.mrow .meta { margin-top: 2px; font: var(--type-caption); color: var(--text2); }
.radio { width: 20px; height: 20px; flex: none; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--text2); }
.radio.on { box-shadow: inset 0 0 0 6px var(--text); }
.toggle.on { background: var(--text); }
.toggle.on::after { background: var(--ground); }
`;

const board = (title, tokensCss, body) =>
  systemBoard({ title, tokensCss, body, css: `${kitCss}\n${css}` }).replace('<html lang="en">', '<html lang="en" data-size="compact">');

// The real screen underneath, from the mobile canvas.
const bg = (file) => `<div class="bg"><iframe src="../mobile/${file}.dc.html" scrolling="no" tabindex="-1"></iframe></div>`;
const homeBg = () => bg("HomeMustache");
const lockBg = () => bg("LockMustache");
const appBg = () => bg("Conversation");

const micDot = `<span class="micdot"></span>`;
const fingerAt = (style) => `<span class="finger" style="${style}"></span>`;
const thumb = `<span class="cf-thumb"></span>`;

const level = () => `<div class="cf-level">${[10, 20, 30, 44, 32, 20, 38, 48, 36, 22, 30, 42, 26, 14, 34, 46, 28, 16, 24, 36, 22, 12].map((h) => `<i style="height:${h}px"></i>`).join("")}</div>`;

// A line in the home's grammar: the label in the eyebrow, the text in the ink; `pending` dims it.
const cfLine = ([k, v, opt = {}]) => `<dt class="eyebrow">${k}</dt><dd${opt.pending ? ' class="pending"' : ""}>${v}${opt.thumb ? thumb : ""}</dd>`;
const cfLines = (rows) => `<dl class="cf-lines">${rows.map(cfLine).join("")}</dl>`;
const note = (text) => `<div class="cf-note">${text}</div>`;

const actions = (items) => `<div class="cf-acts">${items.map(([label, opt = {}]) => `<button type="button" class="cf-act${opt.commit ? " commit" : ""}${opt.dim ? " dim" : ""}">${label}</button>`).join("")}</div>`;

// Carlos's face over whatever is in front. The status bar and the bar are the screen's own.
const face = ({ title, body = "", foot = "", cls = "" }) =>
  `<div class="cface${cls ? ` ${cls}` : ""}"><div class="cf-in"><div class="eyebrow">Carlos</div><div class="cf-hi">${title}</div>${body}</div>${foot}</div>`;

// Asking.
const holdBoard = `${homeBg()}<div class="holdline"></div>${fingerAt("left:calc(50% - 40px);bottom:18px;width:44px;height:44px")}`;
const listeningBoard = `${homeBg()}${micDot}${face({ title: "Listening", body: `${level()}${cfLines([["Let go", "to send"], ["Slide away", "to cancel"]])}` })}${fingerAt("left:calc(50% - 40px);bottom:18px;width:44px;height:44px")}`;
const cancelBoard = `${homeBg()}${face({ title: "Cancelled", cls: "leaving", body: cfLines([["Nothing", "was sent"]]) })}${fingerAt("left:316px;top:336px;width:44px;height:44px")}`;
const overAppBoard = `${appBg()}${face({ title: "Listening", cls: "half", body: level() })}`;

// Doing.
const heardBoard = `${homeBg()}${face({ title: "Setting the alarm", body: cfLines([["You said", "“set an alarm for seven tomorrow”"], ["Alarm", "7:00 · tomorrow", { pending: true }]]) })}`;
const doneBoard = `${homeBg()}${face({ title: "Alarm set for 7:00 tomorrow", body: cfLines([["You said", "“set an alarm for seven tomorrow”"], ["Alarm", "7:00 · tomorrow"]]), foot: actions([["Undo"]]) })}`;
const confirmBoard = `${homeBg()}${face({ title: "Text Ana?", body: `${cfLines([["You said", "“text Ana I'm running late”"], ["To", "Ana"], ["Message", "I'm running late"]])}${note("Nothing is sent until you tap Send.")}`, foot: actions([["Change"], ["Send", { commit: true }]]) })}`;
const stepsBoard = `${homeBg()}${face({ title: "Send Ana the photo", body: cfLines([["You said", "“send Ana the photo from Sunday's run”"], ["Found", "the photo · Sunday 09:12", { thumb: true }], ["To", "Ana"], ["Message", "“from Sunday”"], ["Send", "waiting for you", { pending: true }]]), foot: actions([["Cancel"], ["Send", { commit: true }]]) })}`;
const sentBoard = `${homeBg()}${face({ title: "Message sent to Ana", body: cfLines([["To", "Ana"], ["Message", "I'm running late"]]) })}`;

// Where it answered.
const fromMacBoard = `${homeBg()}${face({ title: "Casa do Feijão, two streets away", body: cfLines([["You asked", "“where can I eat vegetarian near here tonight”"], ["Found", "Vegetarian · open until 23:00 · 6 min walk"], ["Answered by", "Claude on Studio, your Mac"]]) })}`;
const cantHereBoard = `${homeBg()}${face({ title: "I can't do that on the phone", body: cfLines([["You said", "“book a table at the Italian place for two”"], ["On the phone", "The site's booking needs a browser it doesn't have."]]), foot: actions([["Ask on your Mac"]]) })}`;
const nothingBoard = `${homeBg()}${face({ title: "Studio isn't reachable", body: cfLines([["You said", "“book a table at the Italian place for two”"], ["Your Mac", "Studio · not reachable"]]) })}`;

// Behind the lock.
const lockAlarmBoard = `${lockBg()}<div class="locknote"><div class="cf-hi" style="font-size:24px">Timer for 10 minutes</div>${cfLines([["Started", "without unlocking"], ["Timer", "9:58 left"]])}</div>`;
const lockOtherVoiceBoard = `${lockBg()}<div class="locknote"><div class="cf-hi" style="font-size:24px">Unlock to ask</div>${cfLines([["Voice", "not yours"]])}</div>`;

const mustache = (w) => `<svg class="mu-mark" viewBox="6 76 244 102" width="${w}" aria-hidden="true" style="display:block;fill:currentColor"><path d="M128 114 C136 104 146 101 156 102 C170 104 182 116 195 127 C205 135 217 133 223 124 C229 114 228 99 217 93 C209 89 199 90 192 96 C199 84 214 79 228 83 C242 88 247 106 243 124 C239 146 224 161 200 168 C180 174 160 175 146 172 C138 170 132 165 128 158 Z M 128 114 C 120 104 110 101 100 102 C 86 104 74 116 61 127 C 51 135 39 133 33 124 C 27 114 28 99 39 93 C 47 89 57 90 64 96 C 57 84 42 79 28 83 C 14 88 9 106 13 124 C 17 146 32 161 56 168 C 76 174 96 175 110 172 C 118 170 124 165 128 158 Z"/></svg>`;
const backspace = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 6H9l-6 6 6 6h12z"/><path d="M13 9.5l5 5M18 9.5l-5 5"/></svg>`;
const lockPinBoard = `<div class="phone"><div class="pinmu">${statusBar({ time: "" })}<div class="mu-pintop">${mustache(64)}<div class="mu-pintime">14:32</div><div class="mu-date">Enter PIN</div></div><div class="pin-carlos">${cfLines([["Text Ana", "I'm running late"]])}<div class="caption">Unlock to send.</div></div><div class="mu-dots"><i class="on"></i><i class="on"></i><i></i><i></i></div><div class="mu-pad">${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => `<div class="mu-key">${n}</div>`).join("")}<div class="mu-key"></div><div class="mu-key">0</div><div class="mu-key">${backspace}</div></div><div class="mu-cancel">Cancel</div></div></div>`;

// Settings › AI.
const settingsRow = (i, color, name, sub, end = "") => `<div class="setrow"><span class="k2" style="background:var(--${color})">${icon(i, 20)}</span><div class="grow"><div class="nm">${name}</div><div class="caption">${sub}</div></div>${end}</div>`;
const chev = `<span class="val">${icon("chevron", 18)}</span>`;
const settingsBoard = `<div class="phone"><div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Settings</div><div class="headtitle">AI</div></div><div style="padding-top:8px">${settingsRow("mic", "teal", "Carlos", "Hold the mustache to ask. Off, no model runs.", `<span class="val">${toggle(true)}</span>`)}${settingsRow("command", "violet", "Answers with", "Claude, on your Mac", chev)}${settingsRow("cloud", "cyan", "Your Mac", `<span class="reach"><span class="dot"></span>Studio · reachable</span>`, chev)}${settingsRow("globe", "amber", "Language", "What Carlos listens for", `<span class="val"><b>Português</b>${icon("chevron", 18)}</span>`)}${settingsRow("lock", "magenta", "Behind the lock", "Alarms, timers and music", `<span class="val"><b>Only my voice</b>${icon("chevron", 18)}</span>`)}${settingsRow("clock", "steel", "History", "23 requests", chev)}</div><div class="grow"></div>${navbar()}</div></div>`;

const modelRow = ({ name, meta, end }) => `<div class="mrow"><div class="grow"><div class="nm">${name}</div><div class="meta">${meta}</div></div>${end}</div>`;
const modelsBoard = `<div class="phone"><div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Settings · AI</div><div class="headtitle">Models</div></div><div class="sect eyebrow">Answers</div>${modelRow({ name: "Qwen 0.6B", meta: "0.5 GB · Português, English · on this phone", end: `<span class="radio"></span>` })}${modelRow({ name: "Gemma 1B", meta: "0.7 GB · Português, English · on this phone · Download", end: `<span class="radio"></span>` })}${modelRow({ name: "Claude", meta: "on Studio, your Mac", end: `<span class="radio on"></span>` })}${modelRow({ name: "DeepSeek", meta: "on Studio, your Mac", end: `<span class="radio"></span>` })}<div class="sect eyebrow">Listening</div>${modelRow({ name: "Whisper base", meta: "150 MB · Português, English", end: `<span class="radio on"></span>` })}${modelRow({ name: "Whisper small", meta: "490 MB · Português, English · slower, fewer mistakes", end: `<span class="radio"></span>` })}<div class="caption" style="padding:16px 16px 0">A model loads when you ask and unloads after; one runs at a time.</div><div class="grow"></div>${navbar()}</div></div>`;

const behindLockBoard = `<div class="phone"><div class="screen">${statusBar()}<div class="head"><div class="eyebrow">Settings · AI</div><div class="headtitle">Behind the lock</div></div><div style="padding-top:10px">${modelRow({ name: "Off", meta: "Carlos waits for the PIN", end: `<span class="radio"></span>` })}${modelRow({ name: "Alarms, timers and music", meta: "What anyone holding the phone could do", end: `<span class="radio"></span>` })}${modelRow({ name: "Only for my voice", meta: "The same, for your voice alone", end: `<span class="radio on"></span>` })}</div><div style="padding-top:6px">${settingsRow("mic", "teal", "Your voice", "Set up · 3 phrases · on this phone only", chev)}</div><div class="caption" style="padding:14px 16px 0">Your voice is a convenience, not a lock. A recording can pass it, so nothing personal is ever said or done before the PIN.</div><div class="grow"></div>${navbar()}</div></div>`;

const voiceSetupBoard = `${homeBg()}${face({ title: "Say it three times", body: `${cfLines([["Phrase", "“Hey Carlos, it's me”"], ["Take 1", "done"], ["Take 2", "done"], ["Take 3", "listening"]])}${level()}${note("Kept on this phone only. Delete it in Settings › AI.")}`, foot: actions([["Start over"], ["Done", { commit: true, dim: true }]]) })}`;

export default (tokensCss) => {
  const B = (file, title, body, note) => ({ file, title, w: W, h: H, note, html: board(title, tokensCss, body) });
  return {
    title: "carlOS · Carlos, the assistant",
    bands: [
      { title: "Asking", date: "Dec 10", note: "Carlos is asked, never listening. The mustache keeps its tap (Start) and its double tap (the switcher); a hold past 450 ms gives the short vibration, puts the microphone's dot in the status bar and raises Carlos's face from the bar. Recording starts at the hold, so a tap never touches the microphone, and there is no wake word: a model listening on the CPU keeps the phone out of suspend. The face is the Mustache home's ground and ink, not a dark sheet: the eyebrow, the light headline, the lines in two columns, the actions at the foot by the thumb. It rises over whatever is in front, the home or an app, and covers the screen above the bar. Letting go is the end of speech, so nothing has to guess when a sentence ended. The words heard come next, before anything happens.", boards: [
        B("Hold.dc.html", "Hold: the finger on the mustache, the hold filling", holdBoard, "The finger lands on the mustache and stays; a 3 px line in the ink grows from it along the top edge of the bar, two thirds grown. Nothing else moves until the hold is full: a short tap is still Start, two taps still the switcher. The moment it fills, the phone vibrates briefly and the face begins to rise."),
        B("Listening.dc.html", "Listening: Carlos's face up over the home", listeningBoard, "The face has risen from the bar and covers the screen above it; the status bar and the bar are the screen's own. The microphone's dot is in the status bar. Under the headline the voice is a row of short ticks in the ink, so the person can see the phone hears them. The hint says both ways out in the home's two columns: LET GO to send, SLIDE AWAY to cancel. Nothing is transcribed until the finger lifts."),
        B("Cancel.dc.html", "Cancel: the finger slid off, the face going away", cancelBoard, "The finger moved off the mustache and let go, so the request is dropped: the face says Cancelled and slides back down into the bar, half gone. The finger is up and away, clear of the words. The words are discarded with it, not kept in History."),
        B("OverApp.dc.html", "Over an app: the face halfway risen", overAppBoard, "Carlos is not only for the home. Held over a conversation, the face comes up from the bar over the app, the same ground and ink, and the app shows above it until the face is full. The app underneath keeps running; the face covers only what it covers."),
      ] },
      { title: "Doing", date: "Dec 10", note: "The face shows what was heard before it shows what happened: the words as heard, then the action, all in the home's lines. A command the phone can do itself finishes at once and offers Undo where it can. Anything that cannot be undone waits for a tap: the face states the action and its content, and Send is the one solid block on the screen, the ink with the ground's colour as its text. Undo, Change, Cancel and Ask on your Mac are words. A request that takes several steps shows each one as a line, a done step in the ink and the pending one dimmer, then the same Send at the end. Sending a message cannot be undone, so the sent state offers no Undo.", boards: [
        B("Heard.dc.html", "Heard: the words as heard, and Carlos working", heardBoard, "The face repeats the request in the person's own words, so a misheard name is caught before it acts, and the headline says what it is doing. The decoded line is already there; the model is choosing the tool. The phone's own loop runs it and checks its risk, so what Carlos may do does not change with the model."),
        B("Done.dc.html", "Done: the alarm set, with Undo", doneBoard, "An alarm is undone as easily as set, so it finishes at once and offers Undo. The lines say the request and the alarm itself, as Tasks and the clock show it, so the face and the apps agree. Undo removes it again; the action is in History either way."),
        B("Confirm.dc.html", "Confirm: a message waits for the tap", confirmBoard, "Sending cannot be undone, so the phone stops here: the recipient, the exact words, and a line saying nothing is sent yet. Send is the one solid block, at the thumb; Change goes back to the words. The risk rule is the phone's, from the tool, never the model's judgement."),
        B("Steps.dc.html", "Steps: a request that takes several calls", stepsBoard, "“Send Ana the photo from Sunday's run” needs several calls: find the photo, open the conversation, then send. Each step is a line as it lands, a done step in the ink and the photo's small square where it was found, the pending send dimmer. The last step still waits for Send, because the send itself cannot be undone."),
        B("Sent.dc.html", "Sent: the message is away", sentBoard, "After Send the face says what happened and to whom, with the words that went. There is no Undo: a sent message cannot be taken back, and the face does not pretend otherwise."),
      ] },
      { title: "Where it answered", date: "Dec 10", note: "An answer may come from the phone or from the person's own computer. When it came from the AI host, the face says so in a line of its own, so the person knows what left the phone: only to their own Mac, never to a service of ours. When the phone cannot do the thing, the face says so plainly and offers the Mac when it is reachable; when nothing is reachable it says that, and offers nothing to tap.", boards: [
        B("FromMac.dc.html", "From the Mac: an answer, and who gave it", fromMacBoard, "The request needed a large model or a web page the phone cannot open, so it went to Claude on the person's Mac over their own login. The answer is the headline and the found line; the line under it says who answered: Answered by Claude on Studio, your Mac. It is a statement, not a badge, and it is there every time the host answered."),
        B("CantHere.dc.html", "Can't here: offer the Mac", cantHereBoard, "The phone has no tool for booking a table on a site. The face says so in the person's words and offers the one thing that can: Ask on your Mac, a word at the thumb, because the host is reachable. A tap sends the same request there; the answer will carry the host's line."),
        B("NothingReachable.dc.html", "Nothing reachable: say so, offer nothing", nothingBoard, "With the Mac unreachable there is no second place to run the request, so the face says Studio isn't reachable and stops. The Mac's state is a line, not a button: nothing here can be tapped to make it work, so nothing invites a tap."),
      ] },
      { title: "Behind the lock", date: "Dec 10", note: "On the Mustache lock Carlos is asked with the lock's own mustache at the foot, the slide-to-unlock handle. Held still for 450 ms it asks Carlos without unlocking; moved before that it slides to unlock as it does today. Once Carlos listens, a move cancels the request and never unlocks, so a request is not lost by a gesture meant for the door. Behind the lock Carlos does nothing a stranger holding the phone could not already do: alarms, timers and music, done without unlocking, and the face says it was. Anything personal waits for the PIN, reading included: a message, a call, the next appointment. Voice match is optional and only a convenience: with it on, only the person's voice is answered and anyone else gets Unlock to ask; with it off, the same harmless request would be done. It is never what protects the data, since a recording or a cloned voice passes it. The rule is the phone's, from the tool's risk, so it holds whatever model answered.", boards: [
        B("LockAlarm.dc.html", "Locked: a timer, done without unlocking", lockAlarmBoard, "A timer reads nothing personal, so Carlos starts it over the lock screen and the lock's lines say what happened: Timer for 10 minutes, started without unlocking, and the timer's own line, TIMER 9:58 left. The mustache is back at its foot, exactly where it waits to unlock; nothing here needs the PIN."),
        B("LockOtherVoice.dc.html", "Locked: someone else's voice, told to unlock", lockOtherVoiceBoard, "Someone who is not the person held the lock's mustache and asked for an alarm at five in the morning. The lock's lines say why nothing happened: Unlock to ask, and VOICE not yours. The mustache is back at its foot, still waiting to slide. Voice match is on, so this is what anyone else gets; it is a convenience, and with it off the same request would set the alarm, because an alarm is harmless and reads nothing personal."),
        B("LockPin.dc.html", "Locked: a message meets the PIN", lockPinBoard, "A message is personal, so the phone asks for the PIN first. The Mustache PIN keeps its mustache at the top, the time, ENTER PIN, the square dots and the keypad. Above the dots, one line keeps the words heard, TEXT ANA I'm running late, and the caption says why it is waiting: Unlock to send. The send still shows its confirm after the PIN, so unlocking is not the same as sending."),
      ] },
      { title: "Settings › AI", date: "Dec 10", note: "One page for the whole of it, in Cobalt like every screen: a switch that turns Carlos off so a phone without it pays nothing; which model answers; the AI host, paired and whether it is reachable; Carlos's language; what may run behind the lock; and the history. Behind the lock is one choice: Off, Alarms, timers and music, or the same for the person's voice alone. The voice is recorded once as three short phrases and kept on the phone only; it is a convenience, not what protects the data. The head is Settings' own: the eyebrow, then AI in the light 34 px face; the rows are the system's settings rows. Models are packages like homes and keyboards, each with its size and languages; the host runs Claude or DeepSeek on the person's own login, and the keys never live on the phone.", boards: [
        B("SettingsAI.dc.html", "Settings › AI: the page", settingsBoard, "The order is the order of the questions: is Carlos on, who answers, is the Mac here, in which language, what may it do locked, and what has it done. Answers with shows the chosen model and its place; Your Mac shows Studio reachable, the same state the faces read. Behind the lock shows what is chosen, Only my voice. The Carlos switch is the only off switch: its second line says what off means, so nothing runs and the phone pays nothing."),
        B("BehindLock.dc.html", "Settings › AI: behind the lock", behindLockBoard, "The choice behind the lock is one radio group in the ink: Off, which waits for the PIN; Alarms, timers and music, what anyone holding the phone could do; and the same for the person's voice alone, selected here. Your voice is a line below, saying it is set up with three phrases, on this phone only. The caption carries the rule: voice is a convenience, not a lock, because a recording can pass it, so nothing personal is said or done before the PIN."),
        B("VoiceSetup.dc.html", "Settings › AI: the voice, three phrases", voiceSetupBoard, "The voice is recorded once, as three short phrases, in Carlos's own face: the phrase to say, each take a line, the first two done and the third listening with the ticks. Done is the ink block, dimmed until the third take ends; Start over is a word. The caption says where it lives: on this phone only, deletable in Settings › AI."),
        B("Models.dc.html", "Settings › AI: the models", modelsBoard, "One set of choices for what answers, because exactly one model answers: two on this phone (Qwen 0.6B, and Gemma 1B which is downloaded first) and two on the Mac (Claude selected, and DeepSeek). Listening is its own set, since the speech model runs beside the one that answers: Whisper base is selected, Whisper small is there for fewer mistakes. The radios and the switch are in the ink. The foot says the rule: a model loads when asked and unloads after, one at a time."),
      ] },
    ],
  };
};
