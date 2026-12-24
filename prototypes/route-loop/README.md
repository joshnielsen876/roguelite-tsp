# Route-loop prototype

This is a separate test of one question: is Door to Door fun when the whole game is choosing routes, in the manner of Balatro? It shares no code with the main game, and it borrows 22 painted product pictures from it.

Open `index.html` in a browser. There is nothing to build.

- `core.js` holds the rules: the town, the deck, scoring, products, bosses, the shop, and the search for the best route.
- `game.js`, `style.css` and `index.html` hold the screen.
- `sim.mjs` plays whole runs without a screen, for setting the targets. `node sim.mjs 24 good` plays 24 runs with a player who finds about 80% of the best score.

## Scoring

Score = sales x multiplier. The multiplier is 1 + (100 - blocks walked) / 10. Products add to it or multiply the result. The earlier idea of 100 / blocks was dropped because one house beside the motel beat every longer route.

The best route is exact. The page tries every order of up to five of the eight cards, which is 8,800 routes.
