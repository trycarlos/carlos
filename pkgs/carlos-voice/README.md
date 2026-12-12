# carlos-voice

Carlos's voice on the phone. A small C helper that

- turns text into American English phonemes exactly as [Piper](https://github.com/OHF-Voice/piper1-gpl)
  makes them — espeak-ng's `en-us`, clause by clause in IPA, punctuation put back, clauses joined per
  sentence — and
- turns a Piper voice's phoneme ids into 16-bit PCM with onnxruntime.

It loads the ONNX voice once and initialises espeak-ng once, then answers requests from stdin until
`quit` or EOF. It is meant to be driven by Carlos's shell: `phonemes` for the text, then the accent
in `packages/carlos-ai/voice.ts` per sentence, then `speak` with the Brazilian voice's ids.

## Usage

```
carlos-voice --model <voice.onnx> [--threads 2] [--espeak-data <dir>] [--sample-rate <hz>]
```

- `--model`: the Piper voice's `.onnx` file. Its `.onnx.json` is read for `sample_rate`
  (22050 for Carlos's voice); `--sample-rate` overrides it.
- `--threads`: intra-op threads, 2 by default (the phone's A76 cores).
- `--espeak-data`: the espeak-ng data directory, `/usr/share/espeak-ng-data` by default.

The model must have the inputs Piper's voices have: `input` (int64 `[1, n]`), `input_lengths`
(int64 `[1]`), `scales` (float32 `[3]`: noise, length, noise width), and an optional `sid`.

## Protocol

One request per line on stdin; one answer per line on stdout, except `speak`, whose header line is
followed by raw PCM.

### `phonemes <text>`

Answers the text's phonemes as Piper gives them, one answer per sentence. The sentences are parted by
` | ` (space, vertical bar, space), so the caller can apply Carlos's accent sentence by sentence;
the fixture's `american` values are per sentence. For example:

```
phonemes Hi Alan. I set the brightness to forty percent.
hˈaɪ ˈælən. | aɪ sˈɛt ðə bɹˈaɪtnəs tə fˈɔːɹɾi pɚsˈɛnt.
```

The port mirrors Piper's `EspeakPhonemizer.phonemize`: `espeak_TextToPhonemesWithTerminator` in
`espeakPHONEMES_IPA`, `(lang)` switches dropped, the clause terminator appended (`. ! ? , : ;`),
`,` `:` and `;` also followed by a space and not ending the sentence, and a sentence's clauses
joined.

### `speak <noise_scale> <length_scale> <noise_w> <id> <id> ...`

Runs the voice and answers:

```
audio <byte count> <sample rate>
```

then exactly `<byte count>` bytes of 16-bit little-endian mono PCM, clipped from the model's float
output exactly as Piper does (`clip(audio * 32767, -32767, 32767)`). For Carlos's voice the rate is 22050.

### `quit`, EOF

Ends the process. An error answers `error <message>` and the helper keeps running; a bad model or
espeak-ng initialisation at start answers one `error` line and exits.

## Build

```
pkgs/carlos-voice/build.sh
```

uses `zig cc -target aarch64-linux-musl` to link `voice.c` dynamically against onnxruntime's C API
and espeak-ng. The sysroot is made from the Alpine v3.24 community packages the phone runs
(`onnxruntime` 1.24.4-r1, `onnxruntime-dev`, `espeak-ng` 1.52.0-r1, `espeak-ng-dev`), fetched from
`https://dl-cdn.alpinelinux.org/alpine/v3.24/community/aarch64/` into `.cache/` and unpacked into
`.sysroot/` if missing. `CARLOS_VOICE_SYSROOT` points it at a sysroot fetched on the phone instead.

The output, `pkgs/carlos-voice/carlos-voice`, has rpath `$ORIGIN/../lib`, so a development build can
carry its libraries beside it (`bin/carlos-voice`, `lib/…`).

## Runtime dependencies

On the phone (Alpine, musl, aarch64):

- `onnxruntime` and the libraries it needs (`apk fetch -R onnxruntime` gives them all);
- `espeak-ng` and its libraries;
- espeak-ng's data directory, passed as `--espeak-data` (the voice's config says `pt-br`, but phonemes
  are always made with `en-us`);
- the voice's `.onnx` and `.onnx.json`.

`test.sh` shows the unprivileged layout: `~/voice-test/bin` for the binary, `~/voice-test/lib` for the
libraries and `~/voice-test/lib/espeak-ng-data` for the data.
