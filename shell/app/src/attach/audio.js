/**
 * @file The system's one hidden <audio>, kept by the page for as long as the shell runs
 * (carlos-root attaches it), so a song plays on with Music's window closed or with no app open:
 * its events go to the player, and a press of play is announced as `carlos:play` for the
 * screen-capture tools (shell/tools/capture.ts).
 */

/**
 * @param {import("../controllers/player.js").default} player
 * @returns {() => void} the teardown
 */
export const attachAudio = (player) => {
  const audio = new Audio();
  audio.preload = "metadata";
  audio.hidden = true;
  const time = () => player.audioTime();
  const metadata = () => player.audioMetadata();
  const play = () => player.audioPlaying(true);
  const pause = () => player.audioPlaying(false);
  const ended = () => player.audioEnded();
  const error = () => player.audioFailed(audio.error === null ? "" : audio.error.code + " " + audio.error.message);
  audio.addEventListener("timeupdate", time);
  audio.addEventListener("loadedmetadata", metadata);
  audio.addEventListener("play", play);
  audio.addEventListener("pause", pause);
  audio.addEventListener("ended", ended);
  audio.addEventListener("error", error);
  const pressed = player.pressedPlay.on((at) => window.dispatchEvent(new CustomEvent("carlos:play", { detail: { at } })));
  player.useAudio(audio);
  return () => {
    pressed();
    player.useAudio(null);
    audio.removeEventListener("timeupdate", time);
    audio.removeEventListener("loadedmetadata", metadata);
    audio.removeEventListener("play", play);
    audio.removeEventListener("pause", pause);
    audio.removeEventListener("ended", ended);
    audio.removeEventListener("error", error);
  };
};
