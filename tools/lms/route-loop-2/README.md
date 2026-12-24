# Route loop, round 2, by layered morphological search

Josh played round 1 on 2026-12-24. He liked choosing routes, and he found the rest too close to Balatro. This is the search for a version that belongs to Door to Door.

**What this search can and cannot show.** Simulated players measured difficulty and balance. They say nothing about fun or beauty. Josh is the only judge of those, and he has not yet played this version. Claude chose the weights in round 1 and made the taste choices marked below.

## Charter

- **Goal.** A fast roguelite whose whole play is choosing the shortest good route, for industrial engineering students.
- **Fixed by Josh.** Keep the route mechanic. Move away from Balatro. Go beyond five stops. Plan on the map, without cards. Improve the look.
- **Kept from his earlier notes.** The figure follows the streets. Town distances are whole blocks. Ideas arrive one at a time. Two stops can be traded directly. The review teaches. Color is crisp and saturated.
- **Bad region.** A hand of cards, three plays a round, discards, a chips-times-multiplier score, a row of jokers, a shop screen between rounds, and a rising target with a boss every third round.

## Representation

The chosen option is in bold. "Measured" layers were simulated. "Chosen" layers were settled by the charter and by judgment.

| Layer | Options | Basis |
| --- | --- | --- |
| Ground | Straight lines; **streets** | Measured as a tie, then chosen from Josh's note about roads |
| Score | Sales x multiplier; **sales - $1 for each block**; pay that fades | Measured |
| Length | 5 of 8; **10 of 12**; **14 of 16** | Measured. The game grows through all three |
| Products | A shelf of rules for the whole route; **a rule that belongs to one house** | Measured |
| How things are bought | A shop screen; **vans and crews that are stops on the route** | Chosen |
| How a run ends | A target; **the motel bill, paid from the same purse** | Chosen |
| What changes daily | A shuffled hand; **who is at home, who is new, and what is going on in town** | Chosen |

## Search round 1: 36 rule sets

`node search1.mjs 16` builds 16 mid-run days for each combination. It rewards days that are hard for a player who always walks to the closest door, days on which products change the best route, and days on which some doors are best left out. It subtracts for each option shared with Balatro.

| Rule set | Always-closest player earns | Best route that ignores products earns | Rank of 36 |
| --- | --- | --- | --- |
| Streets, profit, 10 of 12, house products | 52% of best | 62% of best | 3 |
| Streets, profit, 14 of 16, house products | 61% | 69% | 6 |
| Straight, multiplier, 5 of 8, shelf (round 1) | 66% | 68% | 34 |

The ranking depends on the penalty for resemblance. Averaged over the box, profit scored above both other scores, and house products scored above the shelf.

## Search round 2: whole runs

`prototypes/route-loop-2/sim.mjs` plays 15-day runs, 14 for each player.

| Player | Runs finished | Where the others ended |
| --- | --- | --- |
| Strong: searches hard for the best order | 5 of 14 | Mostly days 13 to 15 |
| Steady: searches briefly | 6 of 14 | Mostly days 12 to 15 |
| Greedy: always the closest door | 0 of 14 | Days 5 to 15 |
| Careless: closest door, buys everything | 1 of 14 | Mostly days 11 to 14 |

Routes grow from 5 stops on day 1 to about 17 on day 10. The samples are small, so read these as a rough guide.

Changes that came from this round:

1. The first bills were far too low, and every player finished every run. The bills now rise from $6 to $295.
2. Counting Beads paid $3 for each repeated block, which cost only $1, so walking in circles made unlimited money. It now pays $1, up to $30, because Push Broom doubled it into the same trick.
3. Hearth Brush asked for a route with no repeated block. That never happened with 14 stops, so it now asks for 45 blocks or fewer.
4. Welcome Mat, Tartan Thermos and Upright Vacuum were too weak and were raised.

## Refinement of the screen: three passes

1. **Reading the route.** Lines that ran both ways on a street merged into one. They now run side by side with arrows.
2. **Reading the money.** The sum left out the purse, so it did not add up. The purse is now the first number.
3. **Teaching.** Dutch explained the bill before the player had drawn a route, and his notes overflowed. Each day now teaches one thing, and the review names the change that matters.

## Waiting for Josh

- The look is the "graphic cartoon" pair that he asked Codex to add. He has not chosen a look for the game yet.
- Is a route of 17 stops satisfying or tiring?
- Does one route a day feel fast enough?
