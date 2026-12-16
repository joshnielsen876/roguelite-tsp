# Last Mile: Visual Directions, First Pass

**Status:** four candidate directions for review. The four images in section 2 were written directly as code and cost nothing to produce. Section 4 shows the results of the paid run with GPT-6.3 Astra, which cost 3.28 dollars. Section 5 shows a second round in the chosen mid-century style.

Every direction shows the same moment so that the directions can be compared fairly. The moment is the territory of Maple Hollow in Act 1, with four stops committed, four stops planned, one optional key account, and an offer from Philippa Finch, who is the Principal of brushes in the [lore bible](lore-bible.md).

## 1. What the research found

The research covered material published up to 16 December 2026, with attention to the week after GPT-6.3 Astra was released on 11 December.

1. **Astra produces visuals by writing code.** GPT-6.3 Astra has no direct image or video output. The films and games shown since its release were made by the model writing Blender Python scripts, Three.js scenes, and in one case a complete C++ program that renders a film. The model can look at its own rendered output and revise it. The API model name is `gpt-6.3-astra`, and the price is 8 dollars for each million input tokens and 40 dollars for each million output tokens.
2. **Published demos are selected results.** Reviewers note that most "single prompt" demos are the best of several attempts and include follow-up prompts. The recommended practice for an animation is to request a shot list first, approve it, and then generate about 30 seconds of footage.
3. **The dependable Blender workflow is staged and cheap to preview.** Current agent workflows for Blender run it without a window, build everything from Python, and review still frames at low quality before any long render. They approve key poses before animating, check collisions with measurements, and reserve a single final render for the end. This document's diorama followed that pattern with a 12 second preview before a 2 minute final render.
4. **Painted images come from a separate model.** OpenAI's image models are `gpt-image-2.6-flare`, which favors speed, and `gpt-image-2.6-sunburst`, which favors consistency. A square image costs roughly 3 to 5 cents at low to high quality. These models can return editable vector files, and testers report that the vector results look polished at a glance and show broken joins when enlarged.
5. **Consistency across a cast is still manual.** No current tool locks a character's appearance across many images. The working practice is to describe a character by concrete shapes, pass an approved image as a reference, and check each result against it.

The practical conclusion for this project is a split. Maps, interface, and motion suit code, where every result is exact and repeatable. Character portraits suit an image model, because the cast is the heart of the game and geometric portraits written as code reach a ceiling quickly.

## 2. The four directions

### A. Atlas Offset

![Direction A, Atlas Offset](visual-directions/a-atlas-offset.png)

The game looks like a mid-century road atlas and sales brochure, printed in three inks on cream paper. The supernatural arrives as printing errors. Ink plates slip out of alignment, halftone dots swell, and by Act 4 the colors have left their outlines entirely. This direction gives Drift a visible form at no extra cost, and it suits bold, flat character portraits in the manner of travel posters.

### B. Triplicate

![Direction B, Triplicate](visual-directions/b-triplicate.png)

The whole interface is paperwork on a desk. The map is drawn in ballpoint pen on a mileage claim form, the statistics are form fields, and the result of a territory is a rubber stamp. Characters arrive as file cards clipped to the form. The supernatural arrives as ink that moves, handwriting that was not there before, and pink copies that go somewhere. This direction has the driest humor and the strongest link to the three-copy order form in the lore.

### C. Vacancy

![Direction C, Vacancy](visual-directions/c-vacancy.png)

The game takes place at night under motel neon. The route is a glowing thread, visited houses have a light in the window, and the sky behind the map already contains more stars than a suburb should have. This direction carries the cosmic acts most naturally and suits dramatic, rim-lit character portraits. It gives up some of the mundane comedy of the opening.

### D. Thread Table

![Direction D, Thread Table](visual-directions/d-thread-table.png)

The game is a miniature on a felt table, with brass pegs, paper houses, and a real thread drawn from a spool. This direction makes the digital game and the physical device in the design document look like the same object. It was built and rendered in Blender entirely from a Python script. It would need a separate two-dimensional style for portraits and conversations.

### Combinations

The directions can be combined. Triplicate could serve as the interface and the Depot while Atlas Offset serves as the map. Vacancy could arrive as a change of palette when night falls in Act 3.

## 3. How the images were made

| File | Method |
|---|---|
| `tools/visual-directions/render.js` | A script that writes directions A, B, and C as vector drawings and captures them with a headless browser. The fonts are open-source typefaces from the Fontsource project. |
| `tools/visual-directions/thread_table.py` | A script that builds direction D with Blender 5.3 as a Python module and renders it with the Cycles renderer on a processor. |

## 4. Results of the paid run with GPT-6.3 Astra

The run cost 3.28 dollars against the limit of 5 dollars.

### 4.1 Animated scenes written by Astra

Astra received the same brief for each direction and wrote one self-contained web page for each, with a ten second loop in which the route is drawn and the direction's supernatural effect arrives and recedes. The image below shows one frame from each scene at the moment of the supernatural effect. The videos and the playable pages are in [`visual-directions/astra/`](visual-directions/astra/).

![One frame from each Astra scene](visual-directions/astra/scenes-sheet.jpg)

| Direction | Video | Playable page |
|---|---|---|
| A, Atlas Offset | [a-atlas-offset.mp4](visual-directions/astra/a-atlas-offset.mp4) | [a-atlas-offset.html](visual-directions/astra/a-atlas-offset.html) |
| B, Triplicate | [b-triplicate.mp4](visual-directions/astra/b-triplicate.mp4) | [b-triplicate.html](visual-directions/astra/b-triplicate.html) |
| C, Vacancy | [c-vacancy.mp4](visual-directions/astra/c-vacancy.mp4) | [c-vacancy.html](visual-directions/astra/c-vacancy.html) |
| D, Thread Table | [d-thread-table.mp4](visual-directions/astra/d-thread-table.mp4) | [d-thread-table.html](visual-directions/astra/d-thread-table.html) |

Astra chose an eye as the supernatural motif in three of the four scenes without being asked for one. The lore describes the Long Way as a polite customer, so a final style would replace the eye with something closer to that character.

### 4.2 Portraits painted by the image model

The model `gpt-image-2.6-flare` painted Philippa Finch in the top row and Nilda Voss in the bottom row, once for each direction, in the order A, B, C, D from left to right.

![Eight portraits, two Principals in four directions](visual-directions/astra/portraits-sheet.jpg)

The portraits kept each character recognizable across all four styles from a text description alone. The Triplicate portrait of Nilda Voss contains a real brand name in its handwriting, which a final asset would need to avoid.

### 4.3 What the run cost

| Item | Model | Cost |
|---|---|---|
| Eight portraits at medium quality | `gpt-image-2.6-flare` | 0.36 dollars |
| Four animated scenes, first request | `gpt-6.3-astra` | 2.25 dollars |
| Four requests to finish the scenes | `gpt-6.3-astra` | 0.67 dollars |
| Total | | 3.28 dollars |

Each scene reached the limit of 14,000 output tokens before it was complete, and a second request finished each one. A future run should allow about 18,000 output tokens for a scene of this ambition, at about 0.72 dollars each. The script for the run is `tools/visual-directions/astra_run.py`.

### 4.4 Next step

The remaining plan is one short Blender shot written by Astra for the favorite direction, which fits in the 1.72 dollars that remain under the limit.

## 5. Second round: the mid-century style and the player character

Josh chose the leftmost column of the portrait sheet, which is the printed mid-century style of Atlas Offset, and compared it to the retro-futurist look of a recent superhero film set in the 1960s. He asked for variations on that style, and he asked that the work focus on the character the player controls and on that character's meetings with the world. He set the Thread Table aside for now and asked that the Rookie's figure follow the roads precisely. This round used image generation only and cost 0.55 dollars, which brings the total to 3.82 dollars.

### 5.1 One encounter in four palettes

The same scene appears in four sets of inks. The scene is the Rookie at Edna Kowalczyk's door, with Biscuit the dog behind her.

![The door encounter in four palettes](visual-directions/round2/sheet-doors.jpg)

| Position | Palette | Character |
|---|---|---|
| Top left | Teal, vermilion, and mustard | The original Atlas Offset inks, warm and saturated |
| Top right | Powder blue, tangerine, and warm white | A space-age palette, the closest to the retro-futurist comparison |
| Bottom left | Avocado, burnt orange, and dusty rose | A softer palette from later in the decade |
| Bottom right | Indigo, coral, and pale gold | A twilight version for night scenes and the later acts |

### 5.2 The Rookie and the world

![Three Rookie candidates, the Rookie on the road, Nilda Voss at work, and the Depot](visual-directions/round2/sheet-world.jpg)

The top left image offers three candidate designs for the Rookie. The top right image shows the Rookie following a curving street, which is the view that route-following play would use. The bottom left image shows Nilda Voss demonstrating a vacuum cleaner over a patch of starless space. The bottom right image shows the Depot at dusk in the twilight palette.

### 5.3 The cast

![Nilda Voss in two palettes, Solomon Wick, Wendell Plunkett, Winona Plunkett, and Robert Frost](visual-directions/round2/sheet-cast.jpg)

The top row shows Nilda Voss in the space-age palette and in the softer palette, followed by Solomon Wick, who sells faith fitted to the customer. The bottom row shows Wendell Plunkett, his sister Winona Plunkett, and Robert Frost as a guest at the diner.

### 5.4 Observations

1. The style holds across portraits, encounters, and environments from a text description alone, which makes it practical for a large cast.
2. The door encounters came out more detailed and painterly than the portraits. A final style guide should choose one level of detail and state it.
3. The twilight palette keeps the printed look at night, so the later acts can change inks instead of changing styles.
4. The image of Solomon Wick's sample case shows symbols of real religions, although the prompt asked for invented faiths. A final asset should correct that.
5. The script for this round is `tools/visual-directions/paint.py`.

### 5.5 Third round: richer color and more Rookies

Josh asked for the same styles with less of the faded look, and for all of the Rookie candidates to become options for a future character customization screen. This round describes a freshly printed page with saturated inks on bright white paper, and it removes the aged paper. It cost 0.34 dollars, which brings the total to 4.16 dollars.

![The door encounter in four palettes with richer color](visual-directions/round3/sheet-doors.jpg)

The palettes are in the same positions as in section 5.1.

![Six more Rookie options and the Rookie on the road](visual-directions/round3/sheet-rookies.jpg)

![Nilda Voss: the earlier faded version, then two versions with richer color](visual-directions/round3/sheet-voss.jpg)

The richer versions drift toward full-color painting in the door scenes, and the limited set of inks is less evident there than in the portraits. The portraits of Nilda Voss keep the flat printed look best, so they are the better reference for a style guide.

### 5.6 Nilda Voss in 3D

Josh asked for a three second 3D rendering of Nilda Voss presenting her vacuum cleaner. GPT-6.3 Astra received the approved portrait and wrote a Blender script that builds the character from code. The script rendered three preview frames, Astra looked at those frames and revised the script once, and the revised script rendered the final 72 frames here on a processor in about 20 minutes. The two requests cost 2.14 dollars, which brings the total to 6.30 dollars.

![Three frames from the animation](visual-directions/voss-3d/nilda-voss-3d-frames.jpg)

The video is [nilda-voss-3d.mp4](visual-directions/voss-3d/nilda-voss-3d.mp4), and the script is `tools/visual-directions/nilda_voss_3d.py`. The revision improved the curls of the hair, the neck, and the earrings. The stars in the dress are present and faint, and a later pass could strengthen them.

## 6. Sources

- [Introducing GPT-6.3 Astra, OpenAI Developer Community](https://community.openai.com/t/introducing-gpt-6-3-astra-with-stronger-coding-native-audio-and-video-understanding-and-persistent-mode/1429732)
- [GPT-6.3 Astra Demos: Games and 3D Films Made With Code, Mayhemcode](https://www.mayhemcode.com/2026/12/gpt-63-astra-demos-games-and-3d-films.html)
- [Blender procedural animation skill, GitHub](https://github.com/remi-kailli/blender-procedural-animation-skill)
- [3D animation without knowing Blender: a code-driven pipeline](https://quantum.or.id/en/articles/3d-animation-without-knowing-blender-a-code-driven-pipeline-with-claude-code-fro)
- [OpenAI API pricing](https://developers.openai.com/api/docs/pricing?latest-pricing-expanded=true)
- [OpenAI GPT Image API Pricing Calculator, CostGoat](https://costgoat.com/pricing/openai-images)
- [GPT Image 2.6 Guide: Flare, Sunburst, GIFs, and API Features, Hugging Face](https://huggingface.co/blog/ai-shu/image-2-6-explained)
- [GPT Image 2.6 SVG Generation: How Good Is It?, Zorse](https://zorse.io/blog/generating-svg-game-art-with-gpt-image-2-6)
