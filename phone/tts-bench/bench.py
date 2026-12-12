# Carlos's voice on the phone: the time from a sentence's ids to its audio, at 1, 2 (the A76 cores) and 4 threads.
import json, time, os, sys, wave
import numpy as np
import onnxruntime as ort
here = os.path.expanduser("~/tts-bench/voices")
cases = json.load(open(f"{here}/voice-golden.json"))
config = json.load(open(f"{here}/pt_BR-cadu-medium.onnx.json"))
rate = config["audio"]["sample_rate"]
for threads in (2, 4):
    options = ort.SessionOptions(); options.intra_op_num_threads = threads; options.inter_op_num_threads = 1
    t0 = time.time()
    session = ort.InferenceSession(f"{here}/pt_BR-cadu-medium.onnx", options, providers=["CPUExecutionProvider"])
    load = time.time() - t0
    names = [i.name for i in session.get_inputs()]
    total_audio = total_time = 0.0
    rows = []
    for case in cases:
        ids = np.array([case["ids"]], dtype=np.int64)
        feeds = {"input": ids, "input_lengths": np.array([ids.shape[1]], dtype=np.int64), "scales": np.array([0.45, 1.12, 0.6], dtype=np.float32)}
        t = time.time()
        audio = session.run(None, {k: v for k, v in feeds.items() if k in names})[0].squeeze()
        took = time.time() - t
        seconds = len(audio) / rate
        total_audio += seconds; total_time += took
        rows.append((case["text"][:38], took, seconds))
    print(f"threads={threads} load={load:.2f}s total synth={total_time:.2f}s for {total_audio:.1f}s of speech, RTF={total_time/total_audio:.2f}")
    for text, took, seconds in rows[:4]: print(f"   {took:.2f}s for {seconds:.1f}s  {text}")
with wave.open("/tmp/carlos-voice.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
    w.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
print("last sentence written to /tmp/carlos-voice.wav")
