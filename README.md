<p align="center">
  <a href="https://n3owise.github.io/reeldresser/"><img src="docs/media/demo.webp" width="100%" alt="One clip of a man speaking, shown in five styles at once: Big word, Neon, Paper craft, Gold and Collage"></a>
</p>

# Reeldresser

**Turn a talking video into a designed reel.** Drop in a clip of one person speaking, choose from eleven looks, and get a finished 1080x1920 MP4 with the original voice. Free, on your own computer, with whichever AI agent you use.

**[Try all eleven looks on the website](https://n3owise.github.io/reeldresser/)**, with your own words.

<img src="docs/media/studio.webp" width="100%" alt="Reeldresser Studio in a browser: the scenes of an edit planned by Codex, a button to make the video and a box to ask for changes">

## Get started

Installing gives you **Studio**, a small app that opens in your browser. Add your video, pick a look, press Make. There are no commands to learn, and it sets itself up on the first run.

**Claude Code**

```text
/plugin marketplace add n3owise/reeldresser
/plugin install reeldresser@reeldresser
```

**Codex**

```bash
codex plugin marketplace add n3owise/reeldresser
codex plugin add reeldresser@reeldresser
```

**Antigravity, Cursor, Gemini CLI, OpenCode and other agents that read skills**

```bash
npx skills add n3owise/reeldresser
```

Then say **"Open Reeldresser"**.

**No agent**

```bash
npx github:n3owise/reeldresser
```

## Any agent, or none

Studio does the video work itself. It asks an agent for one thing: a short plan of the scenes and the words that go big. You choose who writes it:

| Planner | What it needs |
| :- | :- |
| This chat | The agent you opened Studio from |
| Claude Code, Codex, Antigravity, Gemini CLI, OpenCode | Installed and signed in |
| Ollama or LM Studio | A local model running; nothing leaves your computer |
| No agent | Nothing. A quick automatic plan |
| Your own | `REELDRESSER_AGENT="command"` for any program that reads a prompt and prints an answer, or `REELDRESSER_MODEL_URL` for any OpenAI-compatible server |

If a plan does not fit the style, Studio sends it back with the reason. If the agent fails, you still get the automatic edit.

Tested end to end with Codex and with the chat option. The other connections use each tool's documented options but have had less testing, so please [report](https://github.com/n3owise/reeldresser/issues) anything odd.

## The styles

<table>
<tr><td width="25%" valign="top"><img src="docs/media/headline.webp" alt="Big word style"><br><b>Big word</b> <code>headline</code><br>Giant condensed words behind the head, on a warm, softly lit wall.</td><td width="25%" valign="top"><img src="docs/media/neon.webp" alt="Neon style"><br><b>Neon</b> <code>neon</code><br>Glowing tubes and shop signs on a wet street at night.</td><td width="25%" valign="top"><img src="docs/media/papercraft.webp" alt="Paper craft style"><br><b>Paper craft</b> <code>papercraft</code><br>A layered world of cut paper that folds up around the speaker.</td><td width="25%" valign="top"><img src="docs/media/gala.webp" alt="Gold style"><br><b>Gold</b> <code>gala</code><br>A golden theatre stage with velvet curtains and footlights.</td></tr>
<tr><td width="25%" valign="top"><img src="docs/media/scrapbook.webp" alt="Collage style"><br><b>Collage</b> <code>scrapbook</code><br>Torn paper, halftone photocopies and letters cut from magazines.</td><td width="25%" valign="top"><img src="docs/media/chrome.webp" alt="Chrome style"><br><b>Chrome</b> <code>chrome</code><br>Metal letters in a dark studio, with glass plates and light sweeps.</td><td width="25%" valign="top"><img src="docs/media/retroposter.webp" alt="Retro poster style"><br><b>Retro poster</b> <code>retroposter</code><br>Every scene is a mid-century printed poster with its own drawing.</td><td width="25%" valign="top"><img src="docs/media/aurora.webp" alt="Glass style"><br><b>Glass</b> <code>aurora</code><br>Ribbons of light, frosted bars and lenses around the speaker.</td></tr>
<tr><td width="25%" valign="top"><img src="docs/media/backdrop.webp" alt="Studio style"><br><b>Studio</b> <code>backdrop</code><br>A 3D photo studio with coloured lamps, paper rolls and foam letters.</td><td width="25%" valign="top"><img src="docs/media/darkroom.webp" alt="Photo prints style"><br><b>Photo prints</b> <code>darkroom</code><br>Contact sheets, grease pencil and prints in a red-lit darkroom.</td><td width="25%" valign="top"><img src="docs/media/grid.webp" alt="Swiss style"><br><b>Swiss</b> <code>grid</code><br>Flat colour, strict geometry and black-and-white halftone portraits.</td><td width="25%"></td></tr>
</table>

Together they hold 101 scene layouts and 71 transitions. The [style guide](skills/reeldresser/references/styles.md) lists all of them.

## What it does

1. **Listens.** Whisper writes the transcript with a time for every word.
2. **Cuts out the speaker** in every frame, in full colour, so words and scenery can sit behind, around and in front of them.
3. **Plans.** The agent picks the words that carry the point and a layout for each thought. Everything on screen comes from what was said.
4. **Shows you every scene**, so you can ask for changes before the video is made.
5. **Renders** every frame with canvas and WebGL in a headless browser. ffmpeg adds your original sound.

Transcription, cutout and rendering run on your own computer. Your video is never uploaded. In Studio, a cloud agent receives only the words of the speech and your wishes. If you edit from the chat instead, the agent also looks at a few still images.

## Change it by asking

> Make the fourth scene calmer

> Put "long-term" behind the head

> Show me this in Neon and in Swiss

Every edit is one short file you can also change by hand:

```json
{
  "style": "neon",
  "scenes": [
    { "layout": "ribbon", "words": [0, 4], "big": [3] },
    { "layout": "tunnel", "words": [5, 9], "big": [], "trans": "headlights" }
  ]
}
```

How to plan a good edit: [planning.md](skills/reeldresser/references/planning.md).

## Requirements

- macOS or Linux (Windows through [WSL](https://learn.microsoft.com/windows/wsl/install))
- ffmpeg, Node.js 18 or later, Python 3.10 or later, and about 1.5 GB of disk space
- A graphics chip helps: Neon, Chrome, Glass, Studio and Gold draw with WebGL. A 20-second reel took 3 to 7 minutes on an M2 MacBook

On macOS: `brew install ffmpeg node python@3.12`

## Limits

- One speaker in one continuous shot, facing the camera, clear of the background
- Pauses and mistakes stay in, so trim the clip first
- No music or sound effects are added
- The fonts cover Latin letters; for other scripts, ask for a transliteration
- Automatic transcripts contain errors: check names and numbers

Stuck? See [troubleshooting](skills/reeldresser/references/troubleshooting.md) or [open an issue](https://github.com/n3owise/reeldresser/issues).

## Install by hand

```bash
git clone --depth 1 https://github.com/n3owise/reeldresser.git
node reeldresser/skills/reeldresser/studio/server.mjs      # open Studio
cp -R reeldresser/skills/reeldresser ~/.claude/skills/     # or your agent's skills folder
```

## Make your own style

A style is one folder in [`skills/reeldresser/styles`](skills/reeldresser/styles) with a `style.js` that exports its fonts, layouts, transitions and a draw function. Copy the one closest to your idea and start there. New styles are welcome as pull requests, as long as the design is your own.

## Licence

[MIT](LICENSE) for the code. Fonts, tools and models are listed in [THIRD_PARTY.md](THIRD_PARTY.md). The demo footage is not covered by the licence. An independent project, not affiliated with Anthropic, OpenAI or Google.
