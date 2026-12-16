# Last Mile: Visual Directions, First Pass

**Status:** four candidate directions for review. All four images in this document were written directly as code and cost nothing to produce. The paid run with GPT-6.3 Astra is planned in section 4 and has not started, because this workspace cannot yet reach the OpenAI service.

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

## 4. Plan for the paid run with GPT-6.3 Astra

The run needs two things that only the owner of the workspace can provide, which are network access to `api.openai.com` and an OpenAI API key stored in the environment. The spending limit is 5 dollars, and the plan below targets about 3 dollars so that a retry is affordable.

| Step | Model | Work | Estimated cost |
|---|---|---|---|
| 1 | `gpt-6.3-astra` | For each of the four directions, write one animated scene as a single web page: the route being drawn, a stop lighting up, and the direction's signature supernatural effect. | About 0.35 dollars each, 1.40 dollars in total |
| 2 | `gpt-image-2.6-flare` | For each direction, paint two Principals as portraits at medium quality: Philippa Finch and Nilda Voss. | About 0.05 dollars each, 0.40 dollars in total |
| 3 | `gpt-6.3-astra` | For the favorite direction only, write a Blender script for a five second animated shot, and render it here. | About 0.60 dollars |
| Reserve | | One retry of the weakest result. | Up to 0.60 dollars |

The script for the run will add up the cost reported by each response and will stop before the total reaches 4.50 dollars.

## 5. Sources

- [Introducing GPT-6.3 Astra, OpenAI Developer Community](https://community.openai.com/t/introducing-gpt-6-3-astra-with-stronger-coding-native-audio-and-video-understanding-and-persistent-mode/1429732)
- [GPT-6.3 Astra Demos: Games and 3D Films Made With Code, Mayhemcode](https://www.mayhemcode.com/2026/12/gpt-63-astra-demos-games-and-3d-films.html)
- [Blender procedural animation skill, GitHub](https://github.com/remi-kailli/blender-procedural-animation-skill)
- [3D animation without knowing Blender: a code-driven pipeline](https://quantum.or.id/en/articles/3d-animation-without-knowing-blender-a-code-driven-pipeline-with-claude-code-fro)
- [OpenAI API pricing](https://developers.openai.com/api/docs/pricing?latest-pricing-expanded=true)
- [OpenAI GPT Image API Pricing Calculator, CostGoat](https://costgoat.com/pricing/openai-images)
- [GPT Image 2.6 Guide: Flare, Sunburst, GIFs, and API Features, Hugging Face](https://huggingface.co/blog/ai-shu/image-2-6-explained)
- [GPT Image 2.6 SVG Generation: How Good Is It?, Zorse](https://zorse.io/blog/generating-svg-game-art-with-gpt-image-2-6)
