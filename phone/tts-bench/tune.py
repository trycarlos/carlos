import wave
from piper import PiperVoice, SynthesisConfig
LINES = ["Hi Alan. I set the brightness to forty percent.", "Text Ana Souza: I'm on my way. Should I send it?", "I can't set an alarm yet, there is no clock on this phone.", "The weather is nice today, thirty degrees and sunny.", "I'm playing Waters of March by Elis and Tom.", "Here are your three tasks: buy bread, call the dentist, and read for thirty minutes.", "Your brother wrote: thanks for the photo, see you at the party.", "Okay, I turned on dark glass. Anything else?"]
# English sounds a Portuguese voice never learned, as a Brazilian says them.
SWAP = [("oʊ", "o"), ("θ", "t"), ("ð", "d"), ("æ", "ɛ"), ("ɑ", "a"), ("ʌ", "a"), ("ə", "ɐ"), ("ɚɹ", "eɾ"), ("ɚ", "eɾ"), ("ɜːɹ", "ɛɾ"), ("ɜɹ", "ɛɾ"), ("ɜː", "ɛɾ"), ("ɜ", "ɛɾ"), ("ᵻ", "i"), ("j", "i"), ("h", "x")]
STOPS = set("tdkpbg")
VOWELS = set("aeiouɐɔɛɪʊ")
def brazilian(word, epenthesis):
    # American English flaps t and d between vowels (ɾ): a Brazilian says them as t and d.
    word = word.replace("ɾ", "t")
    if word.startswith("ɹ") or word.startswith("ˈɹ"):
        word = word.replace("ɹ", "x", 1)
    for a, b in SWAP:
        word = word.replace(a, b)
    word = word.replace("ɹ", "ɾ")
    if epenthesis:
        core = word.rstrip(".,?!:")
        tail = word[len(core):]
        if core and core[-1] in STOPS and len([c for c in core if c in VOWELS]) > 0:
            core = core + "i"
        core = core.replace("ti", "tʃi").replace("di", "dʒi")
        word = core + tail
    return word
def speak(name, epenthesis, out):
    voice = PiperVoice.load(f"/tmp/stt/voices/{name}.onnx")
    voice.config.espeak_voice = "en-us"
    config = SynthesisConfig(length_scale=1.12, noise_scale=0.45, noise_w_scale=0.6)
    with wave.open(out, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(voice.config.sample_rate)
        for line in LINES:
            for sentence in voice.phonemize(line):
                text = "".join(sentence)
                said = " ".join(brazilian(word, epenthesis) for word in text.split(" "))
                print(f"  {name} {'brasileiro' if epenthesis else 'clear'}: {said}")
                ids = voice.phonemes_to_ids(list(said))
                audio = voice.phoneme_ids_to_audio(ids, config)
                import numpy as np
                pcm = (np.clip(audio, -1, 1) * 32767).astype("int16").tobytes()
                w.writeframes(pcm)
                w.writeframes(b"\x00\x00" * int(voice.config.sample_rate * 0.25))
speak("pt_BR-cadu-medium", True, "/tmp/carlos-voices/carlos-v3.wav")
