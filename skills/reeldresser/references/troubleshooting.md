# Troubleshooting

Start with `bash "$SKILL/scripts/setup.sh" --check`. It names what is missing and how to install it.

## Setup

| Problem | Fix |
| :- | :- |
| `venv failed` on Debian or Ubuntu | `sudo apt install python3-venv`, then run setup.sh again |
| A Python package has no version for your Python | Very new Python releases lag behind. Install Python 3.12, delete `$SKILL/.venv`, run setup.sh again |
| Chromium does not start on Linux | In the skill folder: `sudo npx playwright install-deps chromium` |
| ffmpeg has no libx264 | Install a full ffmpeg build |
| Swift helper does not compile (macOS) | Not required. `xcode-select --install` provides the compiler; without it, the slower rembg cutout is used |
| Everything is missing after a plugin update | Updates use a new folder. Run setup.sh again |
| Windows | Use WSL (`wsl --install`), work inside it, and keep the video in the WSL file system for speed |

## Transcript

- Wrong words: use `--model turbo`, or set the language, for example `--lang hi`. List names and terms with `--prompt`. Fix single words in `words.json` (`"w"`), keep the times.
- No words: check that the video has an audio track: `ffprobe -v error -select_streams a -show_entries stream=codec_name "$VIDEO"`.
- A first run downloads the speech model and needs internet.

## Cutout

- A second person or object is included: pass `--box x,y,w,h` (pixels in the source video) around the speaker.
- A microphone or object is kept, or cut badly: try `--props drop`.
- Only the cutout must be redone: add `--words "$WORK/words.json"`. Only the transcript: add `--skip-matte`. Use the same `--start` and `--end` as before.
- Apple Vision gives a poor result: try `--engine rembg` (slower).
- Ragged hair or missing shoulders: usually low light, motion blur or a background of similar brightness. Pick another part of the video, or use scenes with a dark background to hide it.
- Hands vanish at the edge: they leave the box. Use a wider `--box`.
- The head jumps between frames: the video contains cuts. Prepare a part without cuts.

## Plan and render

- "Plan problems": the message names the scene and what it accepts. Fix the first line first.
- The head hides the big word: pick another layout, or a longer word.
- Slow or out of memory: `--workers 1`. Three renders at most run at the same time; others wait.
- Neon, chrome, aurora and gala draw with WebGL. With a graphics chip they are fast; without one (some servers and WSL) they still work, but much slower.
- No sound: the source has none, or the wrong part was prepared. Check the source with ffprobe.
- Stopping and rendering again is safe.
