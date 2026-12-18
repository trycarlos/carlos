import { whenCarlos } from "@carlos/host";

const get = selector => document.querySelector(selector);
const video = get("video");
const choose = get("#open");
const convert = get("#convert");
const tell = message => { get("p").textContent = message; };
let selected;
let generation = 0;

async function open(item, explicit = false) {
  const ticket = ++generation;
  const url = new URL(item.url, location.href);
  if (url.origin !== location.origin || !/^\/\.carlos\/media\/[0-9a-f]{24}$/.test(url.pathname)) throw Error();
  selected = item;
  convert.hidden = video.hidden = true;
  get("#art").hidden = false;
  video.pause();
  video.removeAttribute("src");
  video.load();
  get("h1").textContent = item.name || item.title || "Selected media";
  tell("Opening…");
  const response = await fetch(url.pathname, { method: "POST", headers: { "X-Carlos-Player": "open" } });
  if (!response.ok) throw Error();
  const { mode } = await response.json();
  if (ticket !== generation) return;
  if (mode === "starting") return tell("Opening in the native player…");
  if (mode === "busy") return tell("Close the native player before opening another file.");
  if (mode === "missing") return tell("Install carlos-media or turn off native playback in Settings.");
  if (mode !== "browser") throw Error();
  for (let i = 0; ticket === generation && i < 1800; i++) {
    const answer = await fetch(url.pathname + (explicit && !i ? "?convert" : "?status"));
    if (!answer.ok) throw Error();
    const status = await answer.json();
    if (ticket !== generation) return;
    if (status.state === "idle") {
      convert.hidden = false;
      return tell("This format needs conversion in browser mode.");
    }
    if (status.state === "failed") return tell("Conversion failed. Try native playback.");
    if (status.state === "ready" || status.state === "native" || status.streamable) {
      get("#art").hidden = true;
      video.hidden = false;
      video.src = url.pathname;
      tell("Browser playback");
      await video.play().catch(() => { if (ticket === generation && !video.error) tell("Press play to start."); });
      return;
    }
    tell("Preparing playback · " + Math.round(status.progress * 100) + "%");
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  if (ticket === generation) tell("Still preparing. Open this file again later.");
}

function start(item, explicit) {
  const ticket = generation + 1;
  open(item, explicit).catch(() => {
    if (ticket === generation) tell("Could not open this file. Check the carlOS media service.");
  });
}

video.onerror = () => { if (!video.hidden) tell("Browser playback failed. Try native playback."); };
convert.onclick = () => start(selected, true);
whenCarlos().then(host => {
  if (!host) return tell("Open Player inside carlOS to access your library.");
  choose.disabled = false;
  choose.onclick = async () => {
    choose.disabled = true;
    try {
      const answer = await host.request("media.pick", [{ kinds: ["audio", "video"] }]);
      if (answer?.items?.length) start(answer.items[0], false);
    } catch {
      tell("Could not open the media picker.");
    } finally {
      choose.disabled = false;
    }
  };
});
