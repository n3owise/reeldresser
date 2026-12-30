#!/usr/bin/env python3
"""Turn a talking-head video into the material for an edit: clip.json, words.json, colour/ (cutout), src/ (frames), subject.json.

  prepare.py VIDEO WORK [--start S --end S] [--lang auto] [--model small|turbo] [--box x,y,w,h] [--words words.json]
"""
import argparse, json, shutil, subprocess, sys, time
from pathlib import Path

import matte
import transcribe


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("video")
    p.add_argument("work")
    p.add_argument("--start", type=float, help="use the video from this second")
    p.add_argument("--end", type=float, help="use the video up to this second")
    p.add_argument("--words", help="reuse this words.json (times must match the trimmed clip) instead of transcribing")
    p.add_argument("--skip-matte", action="store_true", help="keep the existing cutout")
    transcribe.add_args(p)
    matte.add_args(p)
    a = p.parse_args()
    t0 = time.time()
    for tool in ("ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            sys.exit(f"{tool} is not installed")
    video, work = Path(a.video).expanduser().resolve(), Path(a.work).expanduser().resolve()
    if not video.is_file():
        sys.exit(f"No such file: {video}")
    work.mkdir(parents=True, exist_ok=True)

    info = matte.probe(video)
    if a.start is not None or a.end is not None:
        s, e = a.start or 0, min(a.end or info["duration"], info["duration"])
        if not 0 <= s < e:
            sys.exit("--start must be before --end and inside the video")
        cut = work / "clip.mp4"
        if cut == video:
            sys.exit("The trimmed clip would overwrite the input: choose another WORK folder")
        subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-ss", str(s), "-i", str(video), "-t", str(e - s),
                        "-map", "0:v:0", "-map", "0:a:0?", "-vf", f"fps={info['fps']}", "-c:v", "libx264", "-crf", "12",
                        "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", str(cut)], check=True)
        video, info = cut, matte.probe(cut)

    out = work / "words.json"
    if a.words:
        src = Path(a.words).expanduser().resolve()
        json.loads(src.read_text())
        if src != out:
            shutil.copyfile(src, out)
        print("1/2 words reused")
    else:
        print("1/2 transcribing", flush=True)
        # Own process: OpenCV and PyAV each bring their own copy of the FFmpeg libraries.
        cmd = [sys.executable, str(Path(transcribe.__file__)), str(video), str(out), "--lang", a.lang,
               "--model", a.model, "--backend", a.backend] + (["--prompt", a.prompt] if a.prompt else [])
        if subprocess.run(cmd).returncode:
            sys.exit("Transcription failed (see above)")

    if a.skip_matte:
        n = len(list((work / "colour").glob("*.webp")))
        if not n or not (work / "subject.json").exists():
            sys.exit("--skip-matte needs an existing cutout in WORK")
    else:
        print("2/2 cutting out the speaker", flush=True)
        matte.run(video, work, a.engine, a.box, a.props, workers=a.workers, info=info)
        src = work / "src"                                 # full frames, for styles that show the real room
        shutil.rmtree(src, ignore_errors=True)
        src.mkdir()
        s = json.loads((work / "subject.json").read_text())
        subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-i", str(video), "-map", "0:v:0", "-vf",
                        f"fps={info['fps']},scale={s['frameW']}:{s['frameH']}", "-q:v", "3", str(src / "%04d.jpg")], check=True)
    s = json.loads((work / "subject.json").read_text())
    n = s["count"]
    (work / "clip.json").write_text(json.dumps(dict(src=str(video), fps=info["fps"], width=s["frameW"], height=s["frameH"],
                                                    duration=round(n / info["fps"], 3), frames=n, offset=s["offset"]), indent=1))
    print(f"Done in {time.time() - t0:.0f}s: {work}")


if __name__ == "__main__":
    main()
