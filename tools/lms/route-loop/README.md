# Route loop search

A single-page pilot of layered morphological search (LMS) on the mechanics of the mid-game route screen of Last Mile.

- `index.html` holds everything: the charter, a gray-box territory engine (map generator, leg costs, solver for par, map events, powers, techniques), the pairwise judging flow, a Bayesian Bradley-Terry model with a Laplace approximation, Thompson sampling for new rounds, and the stopping rules.
- The box has seven mechanics with three values each. Round 0 is a 13-row covering array of strength 2 plus one extra row, so that the plays fall into pairs that share a map.
- Data stays in the browser (localStorage). The Log tab copies it out as JSON and loads it back.
- Open the file in a browser to run it. No build step and no API calls.
