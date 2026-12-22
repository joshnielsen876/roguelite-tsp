# Door to Door

Door to Door is a roguelite about the travelling salesman problem. You are a door-to-door salesperson in the spring of 1968. Your job is to visit every door on the map by the shortest route and to come home within the allowance that head office pays for. The roads are getting longer, and short closed routes are what hold the world together.

![A planned route in Act 2](docs/screenshots/route.jpg)

| The Depot | A door |
| --- | --- |
| ![The Depot](docs/screenshots/depot.jpg) | ![Edna at her door](docs/screenshots/door.jpg) |
| **Gifts from the Principals** | **Act 4** |
| ![Three gifts](docs/screenshots/gifts.jpg) | ![The Expansion](docs/screenshots/expansion.jpg) |

## How to play

1. Click the doors in the order that you want to visit them. The route starts and ends at the Depot.
2. Keep the total in the expense report under the allowance, and choose "Set out".
3. After each territory, accept one product. Products change what each leg costs, and they act from left to right.
4. Pass the review at the end of each act to receive a vehicle and move on. You lose 1 Standing for every 10% that you run over an allowance. The run ends when you have none left.

| Action | Mouse | Keyboard |
| --- | --- | --- |
| Add a door | Click it | Left and right arrows, then E |
| Insert a door into a leg | Drag the thread onto the door | |
| Swap two doors | Click one, and then click the other | E on each door |
| Remove a door | Right-click it | |
| Undo, redo, clear | Buttons | Z, Y, C |
| Nearest Door | Dutch's button | N |
| Set out, pause | Buttons | Enter, Space |

## How to run it

You need Node.js 22 or later.

```
npm install
npm run dev             # play in a browser while you edit
npm test                # check the rules, the solver, the saves, and the script
npm run desktop         # play in the desktop window
npm run package:win     # write a Windows build to release/
npm run package:mac     # write a Mac build (run this on a Mac)
npm run build:page      # write a build for hosting as one web page
```

Two tools test the game without a person:

- `npm run sim -- 12 good june` plays 12 whole runs with simulated players and reports how often each act is passed. The second word sets the skill: `good`, `greedy`, `goodrandom`, or `greedyrandom`.
- `node tools/playbot.cjs http://localhost:5173/ /tmp/shots 50` plays the real game in a browser, takes pictures of every screen, and reports errors.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/core/` | The rules: territories, leg costs, the solver, runs, and saves. This code never touches the screen. |
| `src/data/` | Products, vehicles, favors, names, characters, and all dialogue |
| `src/ui/` | The map, the screens, and the stylesheet |
| `src/audio.ts` | Music and sound, which the game synthesizes as it plays |
| `public/art/` | Painted characters, places, and objects |
| `tools/art/` | The prompts, the painter with its spending limit, and the cost ledger |
| `desktop/` | The desktop window and the hook for Steam achievements |
| `docs/lms-decisions.md` | How each design decision was reached, and which ones are still provisional |
| `docs/design-brief.md` | The visual rules |
| `docs/steam/` | Draft store images and what a Steam release still needs |

The lore bible, the world history, and the full game design document are in pull request 1. The dialogue in this build follows their dates and names.

`docs/voice-guide.md` holds the rules for writing dialogue, and `docs/design-corrections.md` records the feedback that shaped the current version.
