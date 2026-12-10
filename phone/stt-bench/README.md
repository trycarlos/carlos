# Speech-to-text on the phone

Measures how fast and how accurate `whisper.cpp` is on carlOS's phone
(postmarketOS, aarch64: 6× Cortex-A55 at 1.8 GHz, 2× Cortex-A76 at 2.3 GHz)
for short spoken commands in Portuguese and English. The shell (Chromium) keeps
running while the benchmark runs, which is the real condition.

Results from 2026-12-10 are in `measurements/stt-phone-20261210.json`; the
summary and the caveats are in that file's `config` and `device` sections.

## Rerun

1. **Clips.** `commands.tsv` holds 24 commands (`id`, `language`, `text`), 12
   per language. Put a Piper venv and ffmpeg on any machine and run

   ```sh
   gen_clips.sh commands.tsv /tmp/stt/wav /tmp/piper-venv/bin/piper /tmp/stt/voices
   ```

   It downloads the `pt_BR-faber-medium` and `en_US-lessac-medium` voices,
   synthesises each line and writes 16 kHz mono 16-bit WAVs as
   `clips/<id>.wav` (speech slowed slightly and padded to at least 2.2 s), plus
   `durations.tsv`. The audio is synthesised, so it is cleaner than a real
   voice: accuracy is optimistic, the timing is what this measures.

2. **whisper.cpp, without root.** On the phone (a user home on disk, not
   `/tmp`, which is RAM):

   ```sh
   cd ~/stt-bench
   apk fetch --recursive -o apk whisper.cpp whisper.cpp-libs
   mkdir -p root
   for f in apk/*.apk; do tar -xzf "$f" -C root; done
   ```

   The binary is `root/usr/bin/whisper-cli`. The packages do not ship a plain
   `libggml-cpu.so`; the CPU backend must be named explicitly, e.g.
   `GGML_BACKEND_PATH=root/usr/lib/libggml-cpu-armv8.2_2.so` (the A76 supports
   that variant; `armv8.2_3` and newer need instructions it lacks).

3. **Models.** Download the multilingual models from
   `huggingface.co/ggerganov/whisper.cpp` into `~/stt-bench/models`:
   `ggml-tiny.bin`, `ggml-base.bin`, `ggml-small.bin`, `ggml-base-q5_1.bin`,
   `ggml-small-q5_1.bin`.

4. **Run.** Copy `run.sh`, `commands.tsv`, `clips/` to `~/stt-bench` and run
   `nohup setsid sh run.sh &` there. For every model × thread setting it runs a
   warm-up on the first clip (the cold time), then every clip once, each run's
   row in `rows/` so a run cut by a reboot resumes where it stopped; at the end
   `results.tsv` gathers the rows. It also runs one `-l auto` pass for base and
   small on the two A76 cores. Thread settings: `2a76` is two
   threads pinned with `taskset -c 6,7`, `4u` four threads, `8u` eight threads,
   the latter two unpinned. Each run passes `-nt` (no timestamps), `--prompt
   "Ana, Bruno, João, Mãe, Carlos"`, `-otxt`, and the clip's language.

5. **Score.** `score.py results.tsv commands.tsv out.json` computes word error
   rate against the command text (lowercase, punctuation stripped, accents
   kept, number words read as digits), names found, and times from the runs
   after the warm-up.

## What the numbers mean

- **median s / worst s** — wall time for the warm run, model load included,
  across the 24 clips: the middle and the slowest clip.
- **RTF** — wall time divided by clip length. Below 1 is faster than real time.
- **peak MB** — the highest peak resident set size (`getrusage`, via
  `/usr/bin/time -v`) over the runs of that combination.
- **WER pt / en** — total word edits divided by total reference words for that
  language. Lower is better; synthetic speech makes it optimistic.
- **names right** — command clips whose every name (Ana, Bruno, João, Mãe) came
  out intact, over the clips that contain a name.

The cold time is the warm-up's, the first run of a model and setting; the
measured values are the runs after it. Peak memory and worst time include what the system took.
