#!/bin/sh
# Generate the benchmark clips from commands.tsv with Piper, then resample to
# 16 kHz mono signed-16-bit WAV. Needs a Piper venv (see README) and ffmpeg.
#
#   gen_clips.sh <commands.tsv> <out-dir> <piper-bin> <voice-dir>
#
set -eu

CMDS=${1:-$(dirname "$0")/commands.tsv}
OUT=${2:-/tmp/stt/wav}
PIPER=${3:-/tmp/piper-venv/bin/piper}
VOICES=${4:-/tmp/stt/voices}

mkdir -p "$OUT" "$VOICES"

dl_voice() {
  name=$1 path=$2
  [ -f "$VOICES/$name.onnx" ] || curl -fL --retry 3 -o "$VOICES/$name.onnx" \
    "https://huggingface.co/rhasspy/piper-voices/resolve/main/$path/$name.onnx"
  [ -f "$VOICES/$name.onnx.json" ] || curl -fL --retry 3 -o "$VOICES/$name.onnx.json" \
    "https://huggingface.co/rhasspy/piper-voices/resolve/main/$path/$name.onnx.json"
}
dl_voice pt_BR-faber-medium pt/pt_BR/faber/medium
dl_voice en_US-lessac-medium en/en_US/lessac/medium

: > "$OUT/durations.tsv"
tail -n +2 "$CMDS" | while IFS="$(printf '\t')" read -r id lang text; do
  [ -n "$id" ] || continue
  case "$lang" in
    pt) voice=pt_BR-faber-medium ;;
    en) voice=en_US-lessac-medium ;;
    *) echo "unknown lang $lang" >&2; exit 1 ;;
  esac
  raw="$OUT/$id.raw.wav"
  printf '%s' "$text" | "$PIPER" -m "$VOICES/$voice.onnx" -c "$VOICES/$voice.onnx.json" \
    --length-scale 1.2 -f "$raw"
  ffmpeg -nostdin -loglevel error -y -i "$raw" -af "apad=whole_dur=2.2" \
    -ar 16000 -ac 1 -c:a pcm_s16le "$OUT/$id.wav"
  rm -f "$raw"
  if command -v ffprobe >/dev/null 2>&1; then
    ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$id.wav" \
      | awk -v id="$id" '{printf "%s\t%.6f\n", id, $1}' >> "$OUT/durations.tsv"
  fi
done
