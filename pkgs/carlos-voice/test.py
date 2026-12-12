#!/usr/bin/env python3
"""Runs carlos-voice on the phone and checks it against voice-golden.json.

Started by test.sh, which has already copied the binary and its libraries to the phone. Sends the
fixture's texts to `phonemes` and each case's ids to `speak` over one long-running ssh process,
then reports. Audio lengths are checked to be non-silent and of sensible duration; the fixture's
recorded Python-bench total (35.8 s of speech) is compared to the total we get.
"""

import json
import os
import struct
import subprocess
import sys
import time

HOST = os.environ.get("CARLOS_VOICE_PHONE", "pmos-wifi")
REMOTE = os.environ.get("CARLOS_VOICE_REMOTE", "voice-test")
FIXTURE = os.environ.get(
    "CARLOS_VOICE_FIXTURE",
    os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "..",
        "..",
        "packages",
        "carlos-ai",
        "test",
        "fixtures",
        "voice-golden.json",
    ),
)
MODEL = os.environ.get(
    "CARLOS_VOICE_MODEL", "$HOME/tts-bench/voices/pt_BR-cadu-medium.onnx"
)
THREADS = os.environ.get("CARLOS_VOICE_THREADS", "2")
BENCH_TOTAL_SECONDS = 35.8

remote_command = (
    f"env LD_LIBRARY_PATH=$HOME/{REMOTE}/lib $HOME/{REMOTE}/bin/carlos-voice "
    f"--model {MODEL} --espeak-data $HOME/{REMOTE}/lib/espeak-ng-data --threads {THREADS}"
)
process = subprocess.Popen(
    ["ssh", "-o", "BatchMode=yes", HOST, remote_command],
    stdin=subprocess.PIPE,
    stdout=subprocess.PIPE,
    stderr=subprocess.DEVNULL,
)


def send(command: str) -> None:
    process.stdin.write(command.encode() + b"\n")
    process.stdin.flush()


def read_line() -> str:
    line = process.stdout.readline()
    if not line:
        raise RuntimeError("carlos-voice ended without an answer")
    return line.decode().rstrip("\n")


try:
    cases = json.load(open(FIXTURE, encoding="utf-8"))

    groups = {}
    order = []
    for case in cases:
        if case["text"] not in groups:
            groups[case["text"]] = []
            order.append(case["text"])
        groups[case["text"]].append(case["american"])

    print("phonemes (Piper's espeak-ng en-us, one answer per sentence):")
    phoneme_failures = 0
    for text in order:
        send("phonemes " + text)
        answer = read_line()
        if answer.startswith("error "):
            print(f"  ERROR {answer[6:]}  {text!r}")
            phoneme_failures += len(groups[text])
            continue
        got = answer.split(" | ")
        expected = groups[text]
        if got == expected:
            print(f"  equal          {text!r}")
        else:
            phoneme_failures += 1
            print(f"  DIFFERENT      {text!r}")
            for i in range(max(len(got), len(expected))):
                g = got[i] if i < len(got) else "<missing>"
                e = expected[i] if i < len(expected) else "<missing>"
                if g != e:
                    print(f"    sentence {i}: piper {e!r}")
                    print(f"               ours  {g!r}")

    print("\nspeak (scales 0.45 1.12 0.6):")
    total_audio = 0.0
    total_time = 0.0
    speak_failures = 0
    for case in cases:
        command = (
            "speak 0.45 1.12 0.6 " + " ".join(str(i) for i in case["ids"])
        )
        started = time.monotonic()
        send(command)
        header = read_line().split()
        if not header or header[0] != "audio" or len(header) != 3:
            print(f"  ERROR {' '.join(header)}  {case['text']!r}")
            speak_failures += 1
            continue
        byte_count = int(header[1])
        rate = int(header[2])
        data = b""
        while len(data) < byte_count:
            chunk = process.stdout.read(byte_count - len(data))
            if not chunk:
                raise RuntimeError("carlos-voice ended in the middle of audio")
            data += chunk
        took = time.monotonic() - started

        samples = byte_count // 2
        seconds = samples / rate
        samples_array = struct.unpack(f"<{samples}h", data) if samples else ()
        peak = max((abs(s) for s in samples_array), default=0)
        total_audio += seconds
        total_time += took

        sensible = 0.2 <= seconds <= 60.0 and peak > 300
        if not sensible:
            speak_failures += 1
        print(
            f"  {'ok ' if sensible else 'BAD'} {seconds:6.3f} s  "
            f"{byte_count:7d} bytes  peak {peak:5d}  took {took:6.3f} s  "
            f"{case['text'][:44]!r}"
        )

    send("quit")
    process.wait(timeout=30)

    print("\nsummary:")
    print(f"  phoneme differences: {phoneme_failures}")
    print(f"  speak problems:      {speak_failures}")
    print(
        f"  audio: {total_audio:.2f} s over {len(cases)} cases "
        f"(Python bench: {BENCH_TOTAL_SECONDS:.1f} s, "
        f"{100.0 * (total_audio - BENCH_TOTAL_SECONDS) / BENCH_TOTAL_SECONDS:+.1f}%)"
    )
    print(
        f"  synthesis: {total_time:.2f} s, real-time factor "
        f"{total_time / total_audio:.2f} (including the model's first run)"
    )

    sys.exit(0 if phoneme_failures == 0 and speak_failures == 0 else 1)
finally:
    try:
        process.stdin.close()
    except Exception:
        pass
    if process.poll() is None:
        process.kill()
