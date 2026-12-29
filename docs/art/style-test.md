# Art style test: instructions for Codex

You are painting a style test for **Door to Door**, a game about finding the best route to every house. The players are mostly industrial engineering students. Josh owns the project. He will compare your pictures two at a time and choose the look of the whole game from them.

Your job in this task is **16 pictures**: two subjects, each painted in eight looks. Do not change the game.

## Rules

1. **Use only the image generation that is built into Codex** (`$imagegen`). It is covered by Josh's ChatGPT plan. Do not call the OpenAI API, do not read or use `OPENAI_API_KEY`, and do not run `tools/art/paint.py`, because those cost extra money. If the built-in tool is not available, stop and tell Josh.
2. **Branch.** Start from `claude/project-thread-4u6sek`, and work on a new branch named `art/style-test`. Push only to that branch. Do not open a pull request.
3. **Files.** Write only inside `docs/art/style-test/`. Leave everything else as it is.
4. **Do not use the pictures in `public/art/` as references.** They are the look that we want to leave behind, and they would pull every new picture toward it.
5. **Generate each picture separately.** Never put several pictures or poses on one sheet. Small figures are what caused the bad hands in the current art.
6. **Paint at most 32 pictures in total**, repaints included.
7. **Everything is original.** No characters, logos, or lettering from existing games, films, or comics.

## The people

Use these descriptions in every prompt that shows the person. The two of them must have clearly different outlines, so that you could tell them apart as black shapes.

**Dutch Vandermeer**, looks about 60, a door-to-door brush salesman. Tall and thin, with a long neck, sloping shoulders, and a slight stoop, like a friendly heron. Long narrow face, big ears, a large hooked nose, a bushy white mustache, and tired, kind eyes. Flat brown cap. A baggy brown corduroy jacket that is too short in the sleeves, a teal knitted scarf, and gray trousers. Worn walking shoes on his feet, and a second pair of old shoes hanging around his neck by the laces. He is warm, chatty, and a little shabby.

**June Albright**, 24, who used to sell shoes and needs a job. Short and sturdy, with a round face, full cheeks, a small wide nose, warm brown skin, and dark curly hair tied up loosely, with strands coming out. Thick straight eyebrows and lively, curious eyes. A mustard cardigan with the sleeves pushed up, a cream blouse with a collar, a dark green skirt, and flat shoes. She looks like somebody who notices things. She is an ordinary person, not a fashion model.

## The two subjects

**Subject 1, the scene (landscape, 1536 x 1024).** A sunny afternoon in March, 1968, in a small American town. Dutch sits on the front step of a modest teal wooden house with a red door. A folded paper map is open on his knees. June is beside him, leaning in, and she is pointing at a place on the map with one finger and holding a pencil in her other hand. A quiet street with other small houses goes off into the distance, with a bus stop sign at the curb. The mood is friendly and ordinary. Nothing magical is happening.

**Subject 2, Dutch alone (portrait, 1024 x 1536).** Dutch stands facing us, shown from the knees up, on a plain, single-color background. He is in the middle of telling a story and he is delighted by it. Both of his hands are raised, open, and fully visible, and every finger can be seen.

## The eight looks

Keep the people, the place, and the moment the same in every look. Change only how it is drawn. The time is before computers, so the pictures should feel a little retro without feeling antique. Make the looks as different from each other as you can. If two of them could be mistaken for each other, repaint one.

| File name | Look |
|---|---|
| `ink-shadow` | Bold graphic ink drawing. Large areas of solid black shadow with sharp angular edges, thick and thin brush lines, exaggerated shapes, and a few intense colors with bright light along the edges of the figures. |
| `four-color` | A classic superhero comic book from the 1960s. Confident black outlines, heroic staging, simple flat colors from a small set, and aged paper. The heroism is in the drawing. The people stay ordinary. |
| `loose-print` | An energetic modern comic that looks printed. Visible dots, hatching, colors printed slightly out of line with the drawing, broken outlines, clashing bright colors, and different textures in different parts of the picture. |
| `pixel` | Detailed pixel art. A strict grid of large square pixels, about 320 pixels wide for the scene and about 200 wide for the portrait, a limited palette of about 32 colors, crisp edges, no blur, and no half pixels. |
| `travel-poster` | A mid-century travel poster. Large simplified shapes, no outlines, light and shadow drawn as flat areas, slightly faded warm colors, and a fine paper grain. |
| `magazine` | A painted illustration from a 1960s magazine. Loose visible gouache brushwork, soft natural light, lively expressions, and some edges left unfinished. |
| `cut-paper` | A stylish 1960s cartoon made of cut paper. Very simple geometric bodies, playful proportions, thin scratchy details, patterned paper, and small shadows between the layers. |
| `screen-print` | A hand-pulled screen print in only four inks: deep navy, tomato red, mustard, and cream. Overlapping inks make extra tones. Rough edges, and strong shapes against empty space. |

## Check every picture before you keep it

Open each finished picture and look at it closely. Repaint it, up to two times, if any answer is no.

- Does each visible hand have one thumb and four fingers, joined to the wrist in a natural way, with the thumb on the correct side?
- Are there the right number of people, arms, and legs?
- Does Dutch have one cap on his head, and one spare pair of shoes around his neck?
- Do Dutch and June match their descriptions, with clearly different faces and bodies?
- Does the picture follow its look, and is it different from the other seven?
- Is it free of lettering, signatures, and watermarks? A bus stop sign may have a simple bus symbol.

If a picture still has a fault after two repaints, keep the best one and write down what is wrong. Do not hide a fault.

## What to hand over

```
docs/art/style-test/
  scene/ink-shadow.png       and seven more, one for each look
  dutch/ink-shadow.png       and seven more, one for each look
  results.md
```

Keep the pictures at their full size, as PNG files. In `results.md`, list for each picture the exact prompt that made it, how many tries it took, and any fault that is left. Do not rank the looks, because Josh chooses.

The task is finished when all 16 files exist, each one has been checked, `results.md` is complete, and the branch is pushed. Then stop.
