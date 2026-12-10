#!/usr/bin/env python3
"""Score the whisper.cpp phone benchmark.

    score.py results.tsv commands.tsv out.json

results.tsv comes from run.sh (tab separated, one row per run). WER is word
error rate after lowercasing and stripping punctuation but keeping accents.
The measured time for a combination is the second (warm) run.
"""
import json
import re
import statistics
import sys
import unicodedata

NAMES = ["ana", "bruno", "joão", "mãe"]


def deaccent(s):
    return "".join(c for c in unicodedata.normalize("NFD", s)
                   if unicodedata.category(c) != "Mn")


def norm(s):
    s = s.strip().lower()
    s = re.sub(r"[^\w\s]", " ", s, flags=re.UNICODE)
    s = re.sub(r"\s+", " ", s).strip()
    return s


# Number words read as the digits Whisper writes ("seven" and "7" are the same answer).
NUMBERS = {
    "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6",
    "seven": "7", "eight": "8", "nine": "9", "ten": "10", "twenty": "20", "thirty": "30",
    "um": "1", "uma": "1", "dois": "2", "duas": "2", "três": "3", "quatro": "4",
    "cinco": "5", "seis": "6", "sete": "7", "oito": "8", "nove": "9", "dez": "10",
    "vinte": "20", "trinta": "30", "meia": "30",
}


def words(s):
    return [NUMBERS.get(w, w) for w in norm(s).split()]


def edits(ref, hyp):
    """Word-level Levenshtein distance."""
    r, h = ref, hyp
    prev = list(range(len(h) + 1))
    for i, rw in enumerate(r, 1):
        cur = [i] + [0] * len(h)
        for j, hw in enumerate(h, 1):
            cur[j] = min(prev[j] + 1, cur[j - 1] + 1,
                         prev[j - 1] + (rw != hw))
        prev = cur
    return prev[-1]


def name_hits(ref_text, hyp_text):
    rt = set(deaccent(w) for w in norm(ref_text).split())
    ht = set(deaccent(w) for w in norm(hyp_text).split())
    present = [n for n in NAMES if deaccent(n) in rt]
    if not present:
        return 0, 0
    return len(present), sum(1 for n in present if deaccent(n) in ht)


def median(xs):
    return statistics.median(xs) if xs else None


def main():
    if len(sys.argv) < 4:
        sys.exit("usage: score.py results.tsv commands.tsv out.json")
    results_path, commands_path, out_path = sys.argv[1:4]

    commands = {}
    with open(commands_path, encoding="utf-8") as f:
        next(f)
        for line in f:
            line = line.rstrip("\n")
            if not line:
                continue
            cid, lang, text = line.split("\t", 2)
            commands[cid] = {"lang": lang, "text": text}

    rows = []
    thermal = {"start_c": None, "end_c": None}
    with open(results_path, encoding="utf-8") as f:
        header = f.readline().rstrip("\n").split("\t")
        for line in f:
            line = line.rstrip("\n")
            if not line:
                continue
            vals = line.split("\t")
            rec = dict(zip(header, vals))
            rec["run"] = int(rec["run"])
            rec["wall_s"] = int(rec["wall_ms"]) / 1000.0
            rec["rss_mb"] = int(rec["rss_kb"]) / 1024.0
            rec["dur_s"] = float(rec["dur_s"])
            ref = commands[rec["clip"]]["text"]
            rec["ref"] = ref
            rec["wer"] = (edits(words(ref), words(rec["transcript"]))
                          / max(1, len(words(ref))))
            rec["rtf"] = rec["wall_s"] / rec["dur_s"]
            nt, nr = name_hits(ref, rec["transcript"])
            rec["names_total"], rec["names_right"] = nt, nr
            rows.append(rec)

    # thermal markers from the run log, if next to the results file
    try:
        with open(results_path.rsplit("/", 1)[0] + "/run.log", encoding="utf-8") as f:
            for line in f:
                m = re.search(r"(start|end) temp_c=([0-9.]+|na)", line)
                if m:
                    key = "start_c" if m.group(1) == "start" else "end_c"
                    thermal[key] = None if m.group(2) == "na" else float(m.group(2))
    except OSError:
        pass

    def aggregate(select, auto):
        sel = [r for r in rows if (r["langmode"] == "auto") == auto and select(r)]
        if not sel:
            return None
        warm = [r for r in sel if r["run"] == 2] or sel
        times = [r["wall_s"] for r in warm]
        rtfs = [r["rtf"] for r in warm]
        cold = [r["wall_s"] for r in sel if r["run"] == 1]
        out = {
            "n_clips": len(warm),
            "median_s": round(median(times), 3),
            "worst_s": round(max(times), 3),
            "cold_median_s": round(median(cold), 3) if cold else None,
            "median_rtf": round(median(rtfs), 4),
            "worst_rtf": round(max(rtfs), 4),
            "peak_mem_mb": round(max(r["rss_mb"] for r in sel), 1),
        }
        for lang in ("pt", "en"):
            lr = [r for r in warm if r["lang"] == lang]
            if lr:
                ref_words = sum(len(words(r["ref"])) for r in lr)
                err = sum(edits(words(r["ref"]), words(r["transcript"]))
                          for r in lr)
                out["wer_" + lang] = round(err / ref_words, 4) if ref_words else None
                out["median_s_" + lang] = round(median([r["wall_s"] for r in lr]), 3)
                out["worst_s_" + lang] = round(max(r["wall_s"] for r in lr), 3)
                out["rtf_" + lang] = round(
                    median([r["rtf"] for r in lr]), 4)
            else:
                out["wer_" + lang] = None
        out["names_right"] = sum(r["names_right"] for r in sel)
        out["names_total"] = sum(r["names_total"] for r in sel)
        return out

    summary = {}
    combos = sorted({(r["model"], r["threads"]) for r in rows
                     if r["langmode"] != "auto"})
    for model, threads in combos:
        key = f"{model}|{threads}"
        summary[key] = {
            "model": model,
            "threads": threads,
            **aggregate(lambda r, m=model, t=threads:
                        r["model"] == m and r["threads"] == t, False),
        }

    auto_summary = {}
    for model, threads in sorted({(r["model"], r["threads"]) for r in rows
                                  if r["langmode"] == "auto"}):
        key = f"{model}|{threads}"
        auto_summary[key] = {
            "model": model,
            "threads": threads,
            **aggregate(lambda r, m=model, t=threads:
                        r["model"] == m and r["threads"] == t, True),
        }

    doc = {
        "generated": __import__("datetime").datetime.now(
            ).astimezone().isoformat(timespec="seconds"),
        "device": {
            "name": "carlOS 0.4.0 on postmarketOS, aarch64",
            "cores": "6x Cortex-A55 1.8 GHz (cpu0-5), 2x Cortex-A76 2.3 GHz (cpu6,7)",
            "pinned_cores": [6, 7],
            "ram": "5.5 GB",
            "thermal_start_c": thermal["start_c"],
            "thermal_end_c": thermal["end_c"],
        },
        "config": {
            "whisper_cpp": "Alpine package whisper.cpp 1.9.3-r0, unpacked unprivileged",
            "backend": "libggml-cpu-armv8.2_2.so",
            "models": sorted({r["model"] for r in rows}),
            "thread_settings": {
                "2a76": "2 threads pinned to cpu6,7 (taskset -c 6,7)",
                "4u": "4 threads unpinned",
                "8u": "8 threads unpinned",
            },
            "prompt": "Ana, Bruno, João, Mãe, Carlos",
            "runs": "per model and setting, a warm-up on the first clip (run 1, the cold time), then every clip once (run 2, the measured time)",
            "audio": "Piper synthetic speech, 16 kHz mono 16-bit PCM; cleaner than a real voice, so accuracy is optimistic",
            "wer": "lowercase, punctuation stripped, accents kept, number words read as digits; aggregate over clips per language",
        },
        "summary": summary,
        "auto_summary": auto_summary,
        "raw": rows,
    }
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
    print(f"wrote {out_path}: {len(rows)} raw rows, "
          f"{len(summary)} explicit combos, {len(auto_summary)} auto combos")


if __name__ == "__main__":
    main()
