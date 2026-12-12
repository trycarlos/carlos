// A stand-in for carlos-voice: canned phonemes, and an `audio` answer per `speak` whose four PCM
// bytes say how many ids came and which spoke. FAKE_VOICE_DELAY ms slows every answer, so a test
// can start a second say while the first is still being synthesized.
const delay = Number(process.env.FAKE_VOICE_DELAY ?? "0");
const phonemes = process.env.FAKE_VOICE_PHONEMES ?? "hˈaɪ ˈælən. | mˈɪstɚ tˈɛst.";
let speakCount = 0;
let buffered = "";

/** @param {string} text */
const answer = (text) => {
  setTimeout(() => process.stdout.write(text + "\n"), delay);
};

process.stdin.on("data", (chunk) => {
  buffered += chunk.toString("utf8");
  for (;;) {
    const newline = buffered.indexOf("\n");
    if (newline < 0) break;
    const line = buffered.slice(0, newline).replace(/\r$/, "");
    buffered = buffered.slice(newline + 1);
    if (line === "quit") {
      process.exit(0);
    } else if (line.startsWith("phonemes")) {
      answer(phonemes);
    } else if (line.startsWith("speak")) {
      const ids = line.slice("speak".length).trim().split(/\s+/).slice(3).map(Number).filter((id) => Number.isFinite(id));
      speakCount += 1;
      const pcm = Buffer.from([
        ids.length & 0xff,
        (ids[0] ?? 0) & 0xff,
        (ids[ids.length - 1] ?? 0) & 0xff,
        speakCount & 0xff,
      ]);
      setTimeout(() => {
        process.stdout.write(Buffer.concat([Buffer.from("audio 4 22050\n"), pcm]));
      }, delay);
    }
  }
});
process.stdin.on("end", () => process.exit(0));
