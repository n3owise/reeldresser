---
name: reeldresser
description: Turn a talking-head video into a finished vertical reel (1080x1920 MP4) in one of eleven motion-design styles - headline (giant words behind the head), papercraft, chrome, aurora (glass), scrapbook (collage), neon, darkroom (photo prints), backdrop (studio sets), gala (gold), retroposter and grid (Swiss). Cuts out the speaker, times captions to every word, designs scenes and transitions, keeps the original voice. Use when the user gives a video of one person speaking and wants it edited, made into a Reel, Short or TikTok, given motion graphics, animated captions or words behind the head, asks for one of these styles, or wants to compare styles or change an edit made with this skill.
license: MIT
compatibility: macOS or Linux (Windows through WSL). Needs ffmpeg, Node 18+ and Python 3.10+; internet for the first setup and model downloads.
---

# Reeldresser

Video of one speaker in, finished vertical MP4 out. The scripts transcribe, cut out the speaker and draw every frame. You are the editor: you pick the style, the scenes and the words that go big, in one short `plan` file.

## Rules

- **Only the speaker's own words.** Everything on screen comes from `words.json`. Correct misheard spellings there; never add words, names, numbers or claims, and never drop a "not".
- The user must have the right to use the footage and the person's likeness. If that is doubtful, ask before editing.
- Never alter the face or body.
- Never overwrite or move the source video. Footage stays on this computer.

## 1. Set up

```bash
SKILL="${CLAUDE_SKILL_DIR}"
```

If that still shows a variable, use the folder that contains this file. Set `SKILL` and `WORK` again in every command and quote them.

```bash
bash "$SKILL/scripts/setup.sh" --check    # changes nothing
bash "$SKILL/scripts/setup.sh"            # only if it says NOT READY; run in the background
```

Setup never installs system packages. If ffmpeg, Node or Python is missing, show the user the command it prints and ask first. A plugin update uses a new folder, so setup may be needed again.

## 2. Ask only what is missing

1. The video, and which part if it is long (15 to 40 seconds with one clear point works best).
2. The style. If the user has no preference, read [references/styles.md](references/styles.md), suggest the two or three that suit the subject and tone, and recommend one. To compare, render stills of several styles in step 5; the preparation is shared.

## 3. Prepare

Use a job folder next to the user's work, not inside the skill or a git repo.

```bash
WORK="/path/to/reeldresser-work/my-clip"
"$SKILL/.venv/bin/python" "$SKILL/scripts/prepare.py" "/path/to/video.mp4" "$WORK" --lang auto --start 0 --end 30
```

Takes minutes; run it in the background. Options: `--model turbo` (better transcript), `--prompt "names and terms"`, `--box x,y,w,h` (look for the speaker only there), `--props drop` (leave out a microphone).

Then check:
- `words.json`: fix misheard words in `"w"`, keep the times.
- 3 or 4 images from `colour/`: clean hair, shoulders and hands, no second person. If not, see [references/troubleshooting.md](references/troubleshooting.md).

## 4. Plan the edit

Start from the automatic plan, then make it yours:

```bash
node "$SKILL/core/render.mjs" STYLE "$WORK" --plan "$WORK/plan-STYLE.json"
```

Read [references/planning.md](references/planning.md) and the style's section in `references/styles.md`, then edit `plan-STYLE.json`. The renderer checks it and names every mistake.

## 5. Look, fix

```bash
node "$SKILL/core/render.mjs" STYLE "$WORK" --sheet 12         # contact sheet over the clip
node "$SKILL/core/render.mjs" STYLE "$WORK" --still 1.2,3.4    # full-size moments
```

Images go to `$WORK/out-STYLE/`. Open them. Every big word must read around the head, the face must stay clear, text must not be cut off, and neighbouring scenes must look different. Change the layout, the big word or the split between scenes until that is true. Do not render the video before.

## 6. Render and check

```bash
node "$SKILL/core/render.mjs" STYLE "$WORK" --out "$WORK/STYLE.mp4"    # background; --workers 1 on small machines
ffprobe -v error -show_entries stream=codec_type,width,height:format=duration -of default=nw=1 "$WORK/STYLE.mp4"
```

Confirm 1080x1920, picture and sound, and the duration from `clip.json`. Look at a few frames of the MP4, some of them mid-transition.

## 7. Deliver

Give the full path, the length and any doubts (unclear words, rough edges). Say that no music or sound effects were added.

## Changes later

Keep the job folder. Words, scenes, timing: edit the plan, repeat steps 5 and 6. Another style: steps 4 to 6 only. Another part of the video: step 3 with a new folder.

## Limits

Say so early if the footage does not fit: one speaker in one continuous shot, head and shoulders visible, clearly separate from the background. The clip is not shortened, so trim pauses and mistakes first. The bundled fonts cover Latin letters (Kalam also Devanagari); for other scripts offer a transliteration.
