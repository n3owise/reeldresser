# Third-party software, fonts and models

Reeldresser's own code is under the [MIT licence](LICENSE). It uses the works below, each under its own licence.

## Included in this repository

All fonts are under the SIL Open Font License 1.1. Copyright lines and the licence text are in [skills/reeldresser/fonts/OFL.txt](skills/reeldresser/fonts/OFL.txt); the website keeps its own copy.

| Font | Files |
| :- | :- |
| [Anton](https://github.com/googlefonts/AntonFont) | `anton-400.ttf` |
| [Archivo](https://github.com/Omnibus-Type/Archivo) | `archivo-800.ttf` |
| [DM Sans](https://github.com/googlefonts/dm-fonts) | `dm-sans-700.ttf` |
| [Fraunces](https://github.com/undercasetype/Fraunces) | `fraunces-700.ttf` |
| [Fredoka](https://github.com/hafontia/Fredoka-One) | `fredoka-700.ttf` |
| [Inter Tight](https://github.com/rsms/inter-tight) | `inter-tight-800.ttf`, `inter-tight-var.ttf` |
| [Kalam](https://github.com/itfoundry/kalam) | `kalam-700.ttf` |
| [Familjen Grotesk](https://github.com/Familjen-Sthlm/Familjen-Grotesk) | website only, on the `gh-pages` branch |

Single-weight files were made from the original fonts and carry changed internal names.

The demo videos and images in `docs/media` and on the website show a real person and are here only to demonstrate the styles. They are not covered by the MIT licence.

## Installed by you (not included)

| Work | Used for | Licence |
| :- | :- | :- |
| [FFmpeg](https://ffmpeg.org/legal.html) | reading and writing video | LGPL 2.1 or later; GPL for builds with x264, which this skill needs |
| [Node.js](https://github.com/nodejs/node) | running the renderer | MIT, plus bundled works |
| [Python](https://docs.python.org/3/license.html) | transcription and cutout | PSF License |

## Downloaded by setup.sh

| Work | Used for | Licence |
| :- | :- | :- |
| [Playwright](https://github.com/microsoft/playwright) | running the headless browser | Apache 2.0 |
| [Chromium](https://www.chromium.org/) | drawing the frames | BSD 3-Clause, plus bundled works |
| [faster-whisper](https://github.com/SYSTRAN/faster-whisper) | transcription | MIT |
| [rembg](https://github.com/danielgatis/rembg) | cutout | MIT |
| [OpenCV](https://github.com/opencv/opencv) and [opencv-python](https://github.com/opencv/opencv-python) | cutout | Apache 2.0 and MIT |
| [NumPy](https://github.com/numpy/numpy) | cutout | BSD 3-Clause |
| [Pillow](https://github.com/python-pillow/Pillow) | images | MIT-CMU |

These packages install further dependencies with their own licences.

## Models, downloaded on first use

| Model | Used for | Licence |
| :- | :- | :- |
| [Whisper](https://github.com/openai/whisper) (converted for faster-whisper) | transcription | MIT |
| [U-2-Net](https://github.com/xuebinqin/U-2-Net), human segmentation | cutout without Apple Vision | Apache 2.0 |
| [IS-Net / DIS](https://github.com/xuebinqin/DIS), general use | cutout without Apple Vision | Apache 2.0 |

On macOS the cutout can use Apple's Vision framework, which is part of the system.

If you plan commercial use, check the current licence of each model at its source.
