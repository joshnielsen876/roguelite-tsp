# Route loop search (Act 1)

A single-page pilot of layered morphological search (LMS) on the mechanics of the route screen of Last Mile, scoped to Act 1.

- `index.html` holds everything: the charter, a gray-box territory engine (map generator, leg costs with a parked-car model, a solver for par, new-order events, techniques, best-route review), the judging flow, a Bayesian Bradley-Terry model with a Laplace approximation, Thompson sampling for later rounds, and the stopping rules.
- The box has six mechanics with two or three values: commitment, new orders, optional customers, transport, planning aid, and review.
- Round 0 is an introduction ladder: the plain loop twice, then one mechanic value at a time. After each play the judge says whether each mechanic was understood, and comparisons are weighted by that.
- Version history: the first version searched seven mid-game mechanics with a covering array. Josh's first five plays showed that too much changed at once and that several mechanics were not legible, so the search moved to Act 1 with the ladder. Those five plays are kept in the page as practice and are left out of the model.
- Data stays in the browser (localStorage). The Log tab copies it out as JSON and loads it back.
