# Design decisions by layered morphological search

This record applies Josh's method, layered morphological search (LMS), to the whole game. LMS works in five parts: a charter, elicitation, a representation of the options, a search, and commitment. Layers are settled one at a time, and wide exploration comes before detail.

**Status: every decision below is provisional.** Josh is the judge named in the charter, and he has not yet judged this build. Simulated players measured the objectives that can be counted. Claude made the choices that depend on taste, and those choices carry the least evidence.

## Charter

- **Goal.** A roguelite about the travelling salesman problem that feels finished enough to sell on Steam. The player always looks for the shortest route to every door.
- **Fixed by Josh.** The lore and its dates, crisp and saturated comic ink, people as the heart of the game, 2D portraits, a figure that follows the real roads, the name "the Expansion", and Leverage that pays only for things outside the player's control.
- **Measured objectives.** A careful player should usually finish a circuit. A player who routes carelessly or picks products carelessly should lose. Both skills should matter.
- **Judged objectives.** The game should be understandable, attractive, funny, and worth another run.
- **Well-being rule.** The game uses no timers, streaks, or daily rewards that punish absence. The daily route is optional and pays nothing extra.

## Elicitation

Josh's earlier judgments supplied the evidence: 35 pairwise choices of images, his notes on the Act 1 route page, and his comments in the project chat. They produced four strong rules. New ideas arrive one at a time. Route editing is free. A vehicle is earned reach. Haze, grain, and sepia are excluded.

## Representation and choices

Each row is one layer of the morphological box. The chosen option is in bold.

| Layer | Options considered |
| --- | --- |
| Core tension | Time limit; fuel tank; **a mileage allowance as a share of par**; score attack |
| Power | Statistics that rise; skills; **products that change leg costs and act from left to right**; a deck of cards |
| Commitment | Leg by leg; **whole route, with a pause at any door**; locked plan |
| Transport | Chosen for each leg by hand; **automatic, whichever is cheaper**; one mode for each map |
| Changing the map | None; **favors bought with Leverage**; free terrain editing |
| Failure | Instant loss; **Standing lost for each 10% over**; debt |
| Bosses | A larger map; **one changed billing rule for each audit**; a combat screen |
| Map of the run | A straight line; **a branching chart with five steps before each audit**; an open world |
| Escalation | More doors; a smaller allowance; new conditions; **all three, with vehicles and cosmic favors to answer them** |
| People | Shopkeepers only; **Regulars who cost miles and remember earlier visits**; branching romance |
| Endlessness | One ending; **circuits that shrink the allowance**; difficulty clauses alone |
| Progress between runs | Statistics; **new products, helpers, and people, so that variety grows and power does not** |

## Combinations that were ruled out

- Hand-chosen transport with many doors asks for a decision on every leg and hides the route puzzle.
- A locked plan with surprise phone calls punishes the player for something that they could not know.
- Leverage that pays for route edits contradicts Josh's rule about favors.
- Products that add flat savings, joined with a vehicle that is already cheap, drove costs to zero. Now no product can push a leg below 10% of its length.

## Search: what the simulator measured

Four simulated players played June Albright's first circuit, ten runs each. A strong router looks for the shortest route with its products. A greedy router always walks to the nearest door. A careful picker tests every offered product on a map, and a random picker takes anything.

| Router | Picks | Circuits finished | Where the others ended |
| --- | --- | --- | --- |
| Strong | Careful | 10 of 10 | |
| Greedy | Careful | 3 of 10 | Acts 4 and 5 |
| Strong | Random | 0 of 10 | Acts 3 and 4 |
| Greedy | Random | 0 of 10 | Acts 1 to 3 |

Both skills matter, and careful picks matter more. The careful picker sees more than any person could, so a real player's results should fall between the first two rows. With the best player, Dolores finished 5 of 6 runs, and Calvin, Arthur, and Ingrid finished 6 of 6. In endless play, three runs by the best player ended in Act 5 of the first circuit and twice in Act 1 of the fifth circuit. These samples are small, so treat each number as a rough guide.

Findings that changed the design:

1. Early products were about twice as strong as they should have been, so their percentages were cut.
2. The Act 3 audit stopped 92% of random pickers. Its allowance was raised.
3. Circuit 2 first gave more room than Act 5 did. Its allowance now continues from where Act 5 ended.
4. Early maps had many dead ends, so doors that looked close were often far apart by road. The generator no longer creates dead ends when it removes roads.
5. Players had money and nothing to buy by Act 3. Prices now rise with each act, and the Commissary offers a tune-up.

## Commitment

The code keeps these decisions easy to reverse. The allowance curve is one line in `src/core/run.ts`, and the products, conditions, and dialogue are data.

**Questions for Josh, in order of how much they would change:**

1. Is planning the whole route and pausing when needed better than choosing one leg at a time?
2. Does the walk after planning feel like a reward, or does it feel like waiting?
3. Do visits with Regulars feel worth their miles?
4. Is Act 1 too gentle? Its allowance starts at 125% of par on purpose.
5. Which characters should have longer stories next?
