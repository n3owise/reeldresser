# Planning an edit

One format for all styles:

```json
{
  "style": "neon",
  "scenes": [
    { "layout": "ribbon", "words": [0, 4], "big": [3] },
    { "layout": "tunnel", "words": [5, 9], "big": [], "trans": "headlights", "options": {} }
  ]
}
```

- `words`: first and last word of the scene (numbers from `words.json`). Scenes follow each other without gaps, and every word belongs to one scene.
- `big`: the words set large. Each layout says how many it takes and how long they may be.
- `trans`: how this scene arrives. Leave it out for an automatic choice.
- `options`: extras of a layout, listed in [styles.md](styles.md).

Times are worked out from the speech. A scene changes in the pause after its last word where there is one.

## Good edits

- **Cut on meaning.** One thought per scene, 0.8 to 2.2 seconds, up to 7 words. End scenes on pauses and punctuation.
- **Choose the word that carries the point**: a number, a name, the surprising word, the "not". Never an article or a filler. If a sentence says "not X", keep "not" in the same scene as X, or make it big.
- **One big word is stronger than two.** Use two for a contrast or a pair.
- **Contrast between neighbours**: near then far, quiet then loud, left then right. Do not repeat a layout back to back.
- **Save the loudest layout** for the most important line and give the last scene a strong, simple picture.
- **Quiet scenes help.** A layout without a big word lets the next one hit.
- Long word? Pick a layout whose length limit fits; condensed or vertical layouts take 15 letters.
- Very fast speech: merge scenes instead of cutting faster than 0.8 seconds.
