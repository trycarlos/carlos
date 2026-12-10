#!/bin/sh
# whisper-server with base resident: the time from posting a clip to its text, over raw HTTP with nc.
W=$HOME/stt-bench
export LD_LIBRARY_PATH="$W/root/usr/lib:$W/root/usr/lib/whisper.cpp:$W/root/lib"
export GGML_BACKEND_PATH="$W/root/usr/lib/libggml-cpu-armv8.2_2.so"
pkill -x whisper-server; sleep 1
"$W/root/usr/bin/whisper-server" -m "$W/models/ggml-base.bin" -t "${THREADS:-8}" --host 127.0.0.1 --port 8178 -nt > /tmp/stt-server.log 2>&1 &
SERVER=$!
sleep 5
ms() { awk '{printf "%.0f", $1 * 1000}' /proc/uptime; }
post() {
  B=carlosboundary
  { printf -- "--$B\r\nContent-Disposition: form-data; name=\"file\"; filename=\"c.wav\"\r\nContent-Type: audio/wav\r\n\r\n"; cat "$1"; printf "\r\n--$B\r\nContent-Disposition: form-data; name=\"language\"\r\n\r\n$2\r\n--$B\r\nContent-Disposition: form-data; name=\"prompt\"\r\n\r\nAna, Bruno, João, Mãe, Carlos\r\n--$B\r\nContent-Disposition: form-data; name=\"response_format\"\r\n\r\ntext\r\n--$B--\r\n"; } > /tmp/stt-body
  n=$(wc -c < /tmp/stt-body)
  rm -f /tmp/stt-resp
  { printf "POST /inference HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Type: multipart/form-data; boundary=$B\r\nContent-Length: $n\r\nConnection: close\r\n\r\n"; cat /tmp/stt-body; sleep 60; } | nc 127.0.0.1 8178 > /tmp/stt-resp &
  while ! sed '1,/^\r$/d' /tmp/stt-resp 2>/dev/null | grep -q .; do sleep 0.05; done
  END=$(ms)
  pkill -f "sleep 60"
  sed '1,/^\r$/d' /tmp/stt-resp
}
post /tmp/en01.wav en > /dev/null
for c in en01 en02 en03 en04 en05 en06 pt01 pt02 pt03 pt04 pt05 pt06; do
  l=${c%%[0-9]*}
  t0=$(ms); post /tmp/$c.wav $l > /tmp/stt-text
  echo "$c $((END - t0))ms $(tr '\r\n' '  ' < /tmp/stt-text)"
done
grep VmHWM /proc/$SERVER/status
kill $SERVER
