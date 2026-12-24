# Route-loop prototype, round 2

One town, one route a day, and one verb. Customers, new customers, supplier vans and work crews are all stops on the same loop. The round 1 prototype, which followed Balatro closely, is in `../route-loop`.

Open `index.html` in a browser. There is nothing to build.

- `core.js` holds the rules, the search for a better order, and the numbers (`BILLS`, `PRODUCTS`, `CREWS`, `EVENTS`).
- `draw.js` draws the town, the houses and the thread as SVG.
- `game.js`, `style.css` and `index.html` hold the screen.
- `sim.mjs` plays whole runs. `node sim.mjs 14 strong` plays 14 runs.

How the rules were chosen is in `tools/lms/route-loop-2/README.md`.

`art/porch.webp`, `art/dutch.webp` and `art/dutch-face.webp` are cut from the "graphic cartoon" pair on the branch `art/style-test`. The product pictures come from the main game.
