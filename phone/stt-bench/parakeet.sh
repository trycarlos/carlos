#!/bin/sh
# Parakeet TDT 0.6B v3 (whisper.cpp 1.9's parakeet-cli) on the 12 clips: the time from start to text, model load included.
W=$HOME/stt-bench
cd "$W" || exit 1
export LD_LIBRARY_PATH="$W/root/usr/lib:$W/root/usr/lib/whisper.cpp:$W/root/lib"
export GGML_BACKEND_PATH="$W/root/usr/lib/libggml-cpu-armv8.2_2.so"
for q in q4_0 q8_0; do
  f="models/ggml-parakeet-tdt-0.6b-v3-$q.bin"
  [ -s "$f" ] || wget -q -O "$f" "https://huggingface.co/ggml-org/parakeet-GGUF/resolve/main/ggml-parakeet-tdt-0.6b-v3-$q.bin"
  ls -la "$f"
done
ms() { awk '{printf "%.0f", $1 * 1000}' /proc/uptime; }
for q in q4_0 q8_0; do
  for t in 8 4; do
    root/usr/bin/parakeet-cli -m "models/ggml-parakeet-tdt-0.6b-v3-$q.bin" -t $t -np -f /tmp/en01.wav > /dev/null 2>&1
    for c in en01 en02 en03 en04 en05 en06 pt01 pt02 pt03 pt04 pt05 pt06; do
      t0=$(ms)
      text=$( /usr/bin/time -v root/usr/bin/parakeet-cli -m "models/ggml-parakeet-tdt-0.6b-v3-$q.bin" -t $t -np -f /tmp/$c.wav 2>/tmp/pk.err | tr '\n' ' ')
      t1=$(ms)
      echo "$q t$t $c $((t1 - t0))ms $(awk '/Maximum resident/{print $NF}' /tmp/pk.err)kB | $text"
    done
  done
done
echo PARAKEET-DONE
