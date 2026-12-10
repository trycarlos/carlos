#!/bin/sh
# Run the whisper.cpp benchmark on the phone, unprivileged.
#   run.sh [workdir]
# Reads commands.tsv and clips/<id>.wav, writes results.tsv and out/.
# Every model x thread setting: a warm-up (cold) run, then every clip once;
# the `auto` language pass on base and small at the two A76 cores. Resumable.
set -u

W=${1:-$HOME/stt-bench}
cd "$W" || exit 1

export LD_LIBRARY_PATH="$W/root/usr/lib:$W/root/usr/lib/whisper.cpp:$W/root/lib"
# The plain libggml-cpu.so is not in the package; pick the A76-compatible variant.
export GGML_BACKEND_PATH="$W/root/usr/lib/libggml-cpu-armv8.2_2.so"

CLI="$W/root/usr/bin/whisper-cli"
OUT="$W/out"
RESULTS="$W/results.tsv"
LOG="$W/run.log"
PROMPT="Ana, Bruno, João, Mãe, Carlos"
MODELS="ggml-tiny.bin ggml-base.bin ggml-small.bin ggml-base-q5_1.bin ggml-small-q5_1.bin"

ROWS="$W/rows"
mkdir -p "$OUT" "$ROWS"

thermal() {
  for z in /sys/class/thermal/thermal_zone*/temp; do
    [ -r "$z" ] && cat "$z"
  done | awk '{s+=$1; n++} END {if(n) printf "%.1f", s/n/1000; else print "na"}'
}
log() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*" | tee -a "$LOG"; }

# duration lookup from clips/durations.tsv, else from WAV size (16k mono s16)
duration() {
  d=$(awk -v id="$1" '$1==id{print $2; exit}' clips/durations.tsv 2>/dev/null)
  [ -n "$d" ] || d=$(awk -v b="$(stat -c%s "clips/$1.wav")" 'BEGIN{printf "%.4f",(b-44)/32000}')
  echo "$d"
}

log "start temp_c=$(thermal) found=$(thermal | head -1)"

# One run: its row goes to rows/<tag>.tsv, so a run interrupted by a reboot resumes where it was.
run_one() {
  model=$1 setting=$2 langmode=$3 clip=$4 lang=$5 nrun=$6 nt=$7
  tag="${model%.bin}.${setting}.${langmode}.${clip}.r${nrun}"
  [ -s "$ROWS/$tag.tsv" ] && return 0
  dur=$(duration "$clip")
  if [ "$langmode" = auto ]; then l=auto; else l=$lang; fi
  set -- -m "models/$model" -f "clips/$clip.wav" -t "$nt" -nt -np -otxt -of "$OUT/$tag" --prompt "$PROMPT" -l "$l"
  start_ms=$(awk '{printf "%.0f", $1 * 1000}' /proc/uptime)
  if [ "$setting" = 2a76 ]; then
    /usr/bin/time -v taskset -c 6,7 "$CLI" "$@" >/dev/null 2>"$OUT/$tag.err"
  else
    /usr/bin/time -v "$CLI" "$@" >/dev/null 2>"$OUT/$tag.err"
  fi
  rc=$?
  end_ms=$(awk '{printf "%.0f", $1 * 1000}' /proc/uptime)
  wall_ms=$(( end_ms - start_ms ))
  rss=$(awk '/Maximum resident set size/{print $NF; exit}' "$OUT/$tag.err")
  [ -n "$rss" ] || rss=-1
  txt=$(tr '\t\r\n' '   ' < "$OUT/$tag.txt" 2>/dev/null | sed 's/  */ /g; s/^ //; s/ $//')
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' \
    "$model" "$setting" "$langmode" "$clip" "$lang" "$nrun" "$wall_ms" "$rss" "$dur" "$txt" > "$ROWS/$tag.tsv"
  log "done $tag rc=$rc wall=${wall_ms}ms rss=${rss}kB"
}

threads_of() { case $1 in 2a76) echo 2 ;; 4u) echo 4 ;; 8u) echo 8 ;; esac; }

# Each model and setting: one warm-up on the first clip (run 1, the cold time), then every clip once (run 2).
for model in $MODELS; do
  for setting in 2a76 4u 8u; do
    nt=$(threads_of "$setting")
    first=$(awk -F '\t' 'NR==2{print $1"\t"$2}' commands.tsv)
    run_one "$model" "$setting" "$(echo "$first" | cut -f2)" "$(echo "$first" | cut -f1)" "$(echo "$first" | cut -f2)" 1 "$nt"
    tail -n +2 commands.tsv | while IFS="$(printf '\t')" read -r id lang text; do
      [ -n "$id" ] || continue
      run_one "$model" "$setting" "$lang" "$id" "$lang" 2 "$nt"
    done
  done
done

# Language detected rather than named, on base and small, at the two A76 cores.
for model in ggml-base.bin ggml-small.bin; do
  tail -n +2 commands.tsv | while IFS="$(printf '\t')" read -r id lang text; do
    [ -n "$id" ] || continue
    run_one "$model" 2a76 auto "$id" "$lang" 2 2
  done
done

{ printf 'model\tthreads\tlangmode\tclip\tlang\trun\twall_ms\trss_kb\tdur_s\ttranscript\n'; cat "$ROWS"/*.tsv; } > "$RESULTS"
log "end temp_c=$(thermal)"
touch "$W/RUN_COMPLETE"
