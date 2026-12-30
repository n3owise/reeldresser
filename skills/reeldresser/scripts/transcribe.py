#!/usr/bin/env python3
"""Word timings for a video or audio file -> words.json  [{"i":0,"w":"Hello","s":0.0,"e":0.4}, ...]

  transcribe.py MEDIA OUT.json [--lang auto|en|hi|...] [--model small|turbo] [--backend auto|faster|mlx] [--prompt "Names, terms"]

faster-whisper runs on any CPU. On Apple Silicon mlx-whisper is used when it is installed.
"""
import argparse, importlib.util, json, platform, re, subprocess, sys, tempfile, wave
from pathlib import Path

MLX = {"small": "mlx-community/whisper-small-mlx", "turbo": "mlx-community/whisper-large-v3-turbo"}


def to_wav(media, wav):
    r = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-i", str(media), "-map", "0:a:0", "-ac", "1",
                        "-ar", "16000", str(wav)], capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"No usable audio track in {media}\n{r.stderr.strip()}")


def silences(wav, min_len=0.15):
    """[(start, end)] of pauses, relative to the clip's own speech level."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-i", str(wav), "-af", "volumedetect", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    m = re.search(r"mean_volume: (-?[\d.]+) dB", r)
    level = (float(m.group(1)) if m else -20) - 14
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostdin", "-i", str(wav), "-af",
                        f"silencedetect=n={level}dB:d={min_len}", "-f", "null", "-"], capture_output=True, text=True).stderr
    s = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", r)]
    e = [float(x) for x in re.findall(r"silence_end: (-?[\d.]+)", r)]
    return list(zip(s, e + [1e9] * (len(s) - len(e))))


def tidy(raw, pauses, min_word=0.06):
    """raw: [(text with leading space, start, end)]. Joins split tokens and moves edges out of pauses."""
    words = []
    for t, s, e in raw:
        if not t.strip():
            continue
        glue = words and not t.startswith(" ") and re.match(r"^[-%‐‑,.?!:;'’)]", t)
        if glue:
            words[-1][0] += t.strip()
            words[-1][2] = float(e)
        else:
            words.append([t.strip(), float(s), float(e)])
    for w in words:
        for a, b in pauses:
            if a - .02 <= w[1] < b and w[2] > b:         # starts inside a pause
                w[1] = b
            elif w[1] < a < w[2] <= b + .02:             # runs on into a pause
                w[2] = max(a, w[1] + min_word)
            elif w[1] < a and b < w[2]:                  # stretched over a pause: starts are the usual error
                if b - a >= .25:
                    if a - w[1] >= 2 * (w[2] - b):
                        w[2] = a
                    else:
                        w[1] = b
    for a, b in zip(words, words[1:]):
        b[1] = max(b[1], a[1] + min_word)
        a[2] = max(min(a[2], b[1]), a[1] + min_word / 2)
    return [dict(i=i, w=t, s=round(s, 2), e=round(max(e, s + min_word), 2)) for i, (t, s, e) in enumerate(words)]


def recognise(wav, lang, model, backend, prompt):
    lang = None if lang in (None, "auto") else lang
    if backend == "auto":
        mac = sys.platform == "darwin" and platform.machine() == "arm64"
        backend = "mlx" if mac and importlib.util.find_spec("mlx_whisper") else "faster"
    if backend == "mlx":
        import mlx_whisper
        r = mlx_whisper.transcribe(str(wav), path_or_hf_repo=MLX.get(model, model), language=lang, word_timestamps=True,
                                   initial_prompt=prompt, condition_on_previous_text=False)
        return [(w["word"], w["start"], w["end"]) for s in r["segments"] for w in s["words"]], r["language"]
    import numpy as np
    from faster_whisper import WhisperModel
    with wave.open(str(wav)) as f:                       # samples, not a path: independent of the PyAV version
        audio = np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(np.float32) / 32768
    m = WhisperModel(model, device="cpu", compute_type="int8")
    seg, inf = m.transcribe(audio, language=lang, word_timestamps=True, initial_prompt=prompt, beam_size=5,
                            condition_on_previous_text=False)
    return [(w.word, w.start, w.end) for s in seg for w in s.words], inf.language


def run(media, out, lang="auto", model="small", backend="auto", prompt=None):
    with tempfile.TemporaryDirectory() as d:
        wav = Path(d) / "a.wav"
        to_wav(media, wav)
        raw, found = recognise(wav, lang, model, backend, prompt)
        words = tidy(raw, silences(wav))
    if not words:
        sys.exit("No speech found")
    for w in words:                                        # a clip that ends mid-sentence leaves a dash behind
        w["w"] = re.sub(r"(?<=\w|%)[-‐‑–—]+$", "", w["w"])
    Path(out).write_text(json.dumps(words, ensure_ascii=False, indent=1))
    print(f"  {len(words)} words ({found}). Check names and numbers in {out}")
    return words


def add_args(p):
    p.add_argument("--lang", default="auto", help="language code, default: detect")
    p.add_argument("--model", default="small", help="small (default), turbo (better, about 1.6 GB) or any model name")
    p.add_argument("--backend", choices=["auto", "faster", "mlx"], default="auto")
    p.add_argument("--prompt", help="names and terms that occur, for correct spelling")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("media")
    p.add_argument("out")
    add_args(p)
    a = p.parse_args()
    run(a.media, a.out, a.lang, a.model, a.backend, a.prompt)
