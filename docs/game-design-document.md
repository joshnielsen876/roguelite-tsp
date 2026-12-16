# Last Mile: Game Design Document

**Status:** first draft for review. "Last Mile" is a working title.

## Contents

1. [Vision](#1-vision)
2. [Glossary](#2-glossary)
3. [Core loop](#3-core-loop)
4. [Pseudocode and diagram](#4-pseudocode-and-diagram)
5. [Run structure and escalating maps](#5-run-structure-and-escalating-maps)
6. [Progression: transport, techniques, and powers](#6-progression-transport-techniques-and-powers)
7. [The Syndicate, its factions, and its people](#7-the-syndicate-its-factions-and-its-people)
8. [Strategic trade-offs](#8-strategic-trade-offs)
9. [Replayability](#9-replayability)
10. [Tonal arc: from brushes to the end of the world](#10-tonal-arc-from-brushes-to-the-end-of-the-world)
11. [Design principles](#11-design-principles)
12. [The physical device: the Thread Table](#12-the-physical-device-the-thread-table)
13. [First playable version and open questions](#13-first-playable-version-and-open-questions)

---

## 1. Vision

Last Mile is a roguelite puzzle game built on the traveling salesman problem. The traveling salesman problem asks for the cheapest route that leaves a starting point, visits every destination once, and returns to the starting point. A roguelite is a game played as a series of runs, where each run is generated fresh, each run ends when the player fails or retires, and a portion of the player's progress carries over to later runs.

The player is the newest member of a syndicate of door-to-door salespeople. Every map gives the player the same job, which is to visit every stop and come home for the lowest possible cost. That job stays the same for the entire game. Everything around the job escalates. The first map is eight houses in a suburb, covered on foot with a case of household brushes. A late map is forty cities on a continent that is stretching apart, and the player responds by folding the continent in half.

### Design pillars

1. **One goal forever.** Every map in the game is won the same way, by finding the cheapest route through all required stops. A player who understands the first map understands the objective of the ten-thousandth map.
2. **The player draws the route.** The route is the player's own work, drawn stop by stop. The game offers help only through tools that the player has earned, and each tool is a real idea from the study of routing.
3. **Every shortcut has a price.** Better transport, extra profit, and reality-bending powers all lower cost in one place and raise cost or risk in another place.
4. **A mundane surface over a cosmic depth.** The game keeps the dry language of sales territories and expense reports even after the player learns to relocate cities. The comedy and the dread both come from that steady tone.
5. **Always one more territory.** A single map takes two to five minutes. A full run takes 30 to 45 minutes. The game has no final level.

### Audience and platform

The digital game targets desktop computers and tablets, because drawing a route with a mouse or a finger is the central action. The intended audience enjoys puzzle games and deck-building roguelites and likes to compare scores on a shared daily challenge. Section 12 describes a separate physical device for the same game.

---

## 2. Glossary

| Term | Meaning |
|---|---|
| Stop | A destination on a map. A required stop must be visited. An optional stop may be skipped. |
| Depot | The point where every route starts and ends on a map. The Depot is also the name of the roadside motel that serves as the player's home base between runs. |
| Territory | One map, which is one routing puzzle. |
| Leg | The trip from one stop to the next stop. |
| Mile | The game's single unit of travel cost. A mile combines distance, fuel, tolls, and time into one number. |
| Cost | The total miles that the player's finished route consumed on one territory. |
| Par | A reference cost for a territory. The game computes par by solving the territory as generated, using the player's main vehicle and no powers. |
| Allowance | The largest cost that head office will reimburse on a territory. Allowance equals par multiplied by slack. |
| Slack | The multiplier that turns par into allowance. Slack starts at 1.30 and shrinks as a run goes deeper. |
| Standing | The player's health for a run. A run begins with 5 Standing and ends when Standing reaches zero. |
| Commission | The currency of a single run. The player earns Commission from sales and spends it in shops during that run. |
| Pull | The energy that pays for techniques and powers during a run. The player earns Pull from signed orders. |
| Drift | A measure of the damage that the player's powers have done to reality during a run. Higher Drift makes later maps less stable. |
| Tenure | The permanent currency. The player earns Tenure at the end of every run and spends it at the Depot on lasting unlocks. |
| Circuit | One full pass through the five acts of a run. A run continues into a second circuit and beyond for as long as the player survives. |
| Clause | An optional rule that makes a run harder and raises the Tenure that the run pays. |
| Sample | A passive item carried in the player's sample case. A sample changes a rule for the rest of the run. |

---

## 3. Core loop

### 3.1 One territory

A territory shows the Depot, a set of stops, and the connections between them. The player draws a route that starts at the Depot, reaches every required stop, and returns to the Depot. A live counter shows the projected cost of the drawn route next to the allowance, so the player always knows where the current plan stands before committing to it.

The player commits the route one leg at a time. After each leg, the stop is marked as visited, the sale at that stop is collected, and the map may change. A traffic jam may raise the cost of a road, a new order may add a stop, and in later acts a city may move. The player may redraw the unvisited portion of the route after every leg. Early territories rarely change, so the player's first plan usually survives. Late territories change often, so the player's ability to adapt a plan becomes as valuable as the ability to make one.

### 3.2 What a leg costs

A leg follows the roads. The Rookie's figure travels along the actual streets between two stops, and the length of a leg is the length of that path, measured precisely. Travel in a straight line exists only where the fiction provides it, such as a cargo flight or a ley line.

The cost of a leg is its length multiplied by the rate of the transport used on it, plus any fees on that leg. Walking costs 1.0 mile for each mile of length. A sedan costs 0.4 miles for each mile of road. A toll bridge adds a flat fee. The game shows every one of these numbers before the player commits, and the cost of a leg contains no hidden randomness. Uncertainty in the game comes from events that are visible on the map as they arrive.

### 3.3 Par, allowance, and settlement

When a territory is generated, the game solves it to produce par. The solver finds the best possible route for territories with 12 or fewer stops, and it uses strong approximation methods for larger territories. Par is computed for the player's main vehicle with no powers, so a player can finish below par by routing better than the approximation, by combining several kinds of transport, and by using powers.

Allowance equals par multiplied by slack. A slack of 1.30 means that the player may spend up to 30 percent more than par without penalty. When the player returns to the Depot, the game settles the territory in one of two ways.

- **Cost at or below allowance.** The player keeps every sale as Commission and earns a bonus that grows with the efficiency rating. The efficiency rating is par divided by cost, so a rating of 1.00 matches par and a rating above 1.00 beats par.
- **Cost above allowance.** Head office rejects the expense report. The player loses 1 Standing for every 10 percent of overrun, rounded up, and earns no efficiency bonus.

Slack shrinks with each act. In the fifth act, slack falls below 1.00, which means that the allowance is lower than the cost of a good ordinary route. From that point on, routing skill alone is insufficient and the player must bend the map to stay within the allowance. This single number carries the escalation of the whole game.

### 3.4 Profit and power

The player minimizes cost and maximizes two rewards at the same time.

- **Commission** comes from sales. Required stops pay a standard sale. Optional stops pay a larger sale and sit in inconvenient places, so every optional stop asks whether the extra Commission is worth the extra miles.
- **Pull** comes from signed orders. Each stop grants 1 Pull, and certain optional stops called key accounts grant 3 Pull. The player spends Pull on techniques and powers, so a detour to a key account early in a route can pay for a power that saves more miles later in the same route.

Before the first leg, the player may place a **wager**. A wager lowers the player's own allowance by a chosen amount in exchange for a multiplier on the Commission from that territory. The wager lets a confident player convert skill into profit and gives every easy map a way to become tense.

---

## 4. Pseudocode and diagram

The pseudocode below describes the whole game at a very high level. It has three nested loops. The outer loop is the meta-progression, which is the progress that persists across runs. The middle loop is one run. The inner loop is one territory.

```text
function play_game():
    profile = load_profile()                  # permanent unlocks, Tenure, faction standing
    loop forever:
        visit_depot(profile)                  # spend Tenure, talk to characters,
                                              # pick salesperson, starting kit, and clauses
        result = play_run(profile)
        profile.tenure += result.tenure_earned
        apply_unlocks(profile, result)        # new transport, powers, story, clauses
        save_profile(profile)

function play_run(profile):
    run = start_run(seed, salesperson, kit, clauses)     # Standing = 5, depth = 1
    while run.standing > 0:
        node = choose_next_node(run.circuit_map)
        if node is a territory or an audit:
            territory = generate_territory(run.depth, run.drift)
            play_territory(run, territory)
            choose_reward(run)                # one of three: transport, power, or sample
            run.depth += 1
            if run.depth starts a new act:
                reveal_story_beat(run)
                raise_complexity_tier(run)
        else:
            resolve_node(run, node)           # shop, event, or rest stop
    return summarize(run)                     # depth reached, records, Tenure earned

function play_territory(run, territory):
    par = solve(territory)                    # reference cost, main vehicle, no powers
    allowance = par * slack(run.depth, run.clauses)
    offer_wager(run, allowance)
    cost = 0
    while required stops remain unvisited:
        plan = player_plans_route(territory, run.kit)    # draw, assign transport, use powers
        leg = commit_next_leg(plan)
        cost += leg.length * leg.transport_rate + leg.fees
        collect_sale(run, leg.destination)    # Commission and Pull
        apply_events(territory, run.drift)    # traffic, new orders, the map stretching
    cost += return_to_depot(plan)
    if cost <= allowance:
        run.commission += sales + efficiency_bonus(par / cost)
    else:
        run.standing -= overrun_penalty(cost, allowance)
    run.drift += drift_from_powers_used
```

The flowchart below shows the same three loops. Each box corresponds to one line or one small group of lines in the pseudocode.

```mermaid
flowchart TD
    subgraph META["Meta-progression: play_game"]
        A["Load profile"] --> B["Visit the Depot: spend Tenure, pick salesperson, kit, and clauses"]
        Z["Bank Tenure, apply unlocks, save profile"] --> B
    end

    subgraph RUN["One run: play_run"]
        C["Start run with 5 Standing at depth 1"] --> D{"Is Standing above zero?"}
        D -- "yes" --> E["Choose the next node on the circuit map"]
        E --> F{"What kind of node?"}
        F -- "shop, event, or rest stop" --> H["Resolve the node"]
        H --> D
        R["Choose one of three rewards, then add 1 to depth"] --> S{"Does a new act start?"}
        S -- "yes" --> T["Reveal a story beat and raise the complexity tier"]
        S -- "no" --> D
        T --> D
    end

    subgraph TERR["One territory: play_territory"]
        G["Generate the territory from depth and Drift"] --> I["Compute par and allowance, then offer a wager"]
        I --> J["Player plans the route, assigns transport, and uses powers"]
        J --> K["Commit the next leg: add its cost, collect the sale"]
        K --> L["Apply events: traffic, new orders, stretching"]
        L --> M{"Are required stops left?"}
        M -- "yes" --> J
        M -- "no" --> N["Return to the depot"]
        N --> O{"Is cost within allowance?"}
        O -- "yes" --> P["Earn Commission and the efficiency bonus"]
        O -- "no" --> Q["Lose Standing"]
        P --> U["Add Drift from the powers used"]
        Q --> U
    end

    B --> C
    F -- "territory or audit" --> G
    U --> R
    D -- "no" --> Z
```

---

## 5. Run structure and escalating maps

### 5.1 The circuit map

A run is a journey across a branching chart called the circuit map. Each point on the chart is a node, and the player chooses a path from node to node. The player can see the type of every upcoming node, so the choice of path is itself a small routing decision.

| Node | What happens there |
|---|---|
| Territory | The player plays one routing puzzle and then chooses one of three rewards. |
| Audit | The player plays a harder territory with a signature rule. An audit closes each act. |
| Shop | The player spends Commission on transport, samples, and repairs to Standing. Each shop belongs to one faction. |
| Event | The player meets a character and makes a choice with a lasting effect on the run. |
| Rest stop | The player chooses between recovering 1 Standing and upgrading one item. |

### 5.2 Acts and escalation

A circuit has five acts. Each act raises the number of stops, introduces new rules, and tightens slack. The table shows the intended progression for the first circuit.

| Act | Name | Setting | Stops | Rules introduced | Slack |
|---|---|---|---|---|---|
| 1 | The Route | A suburb and a small town | 6 to 10 | Footpaths, then road networks, then parking the car | 1.30 |
| 2 | The Region | A county and a state | 10 to 16 | One-way roads, tolls, rail lines, optional stops, appointment times | 1.20 |
| 3 | The Discrepancy | A country whose measurements disagree | 14 to 24 | Hidden stops, pickups that must precede deliveries, roads that lengthen | 1.10 |
| 4 | The Expansion | Continents that are drifting apart | 20 to 40 | The whole map expands after every leg, and stops move | 1.00 |
| 5 | The Last Mile | Orbit, the stars, and stranger places | 30 to 60 | Curved space, distances that differ by direction, allowance below par | 0.90 |

Each rule in the table corresponds to a known variant of the traveling salesman problem. Appointment times are known as time windows. Optional stops with rewards form the prize-collecting variant. Pickups and deliveries form the precedence variant. The game teaches each variant through play and never names it on screen.

### 5.3 Audits

An audit is the closing test of an act. Each audit has one memorable rule and one character behind it.

- **The Quarterly Review** closes Act 1. A rival salesperson works the same territory at the same time, and each stop pays only the first visitor.
- **The Toll Authority** closes Act 2. Every road charges a toll that rises each time the player uses any road.
- **The Recount** closes Act 3. The distances shown on the map are wrong by a hidden amount, and each completed leg reveals the true numbers nearby.
- **The Stretch** closes Act 4. The map expands quickly, and the stops farthest from the Depot recede the fastest.
- **The Closing** ends Act 5. The player routes through a map with slack of 0.80 while the entity described in section 10 edits the map in response to every leg.

### 5.4 A game with no end

Finishing Act 5 completes one circuit and begins the next. The second circuit returns to a suburb that has visibly changed, with larger maps, lower slack, and one mandatory clause added. Every further circuit adds another clause and reduces slack by 0.05. The fiction supports this structure directly, because a salesperson's tour always returns to its starting point. A run therefore ends only when Standing reaches zero or when the player chooses to retire and bank the Tenure earned so far.

### 5.5 Keeping large maps playable

A map with 40 stops would overwhelm a player who has only a pencil. The game answers that problem by giving the player stronger planning tools at the same pace as the maps grow. Stops arrive in visible clusters, the player can plan at the level of clusters and then zoom in, and the techniques in section 6.2 automate the tedious portions of a large route. The player's attention moves from placing individual stops toward directing strategies, which matches the fiction of a rookie becoming a regional power.

---

## 6. Progression: transport, techniques, and powers

Progress inside a run comes from four kinds of item. Transport changes the cost of legs. Techniques help the player plan. Powers change the map itself. Samples bend individual rules.

### 6.1 Transport

Each kind of transport has a rate, which is the cost in miles for each mile of length, and a restriction that creates a puzzle of its own.

| Transport | Arrives in | Rate and rule | Restriction |
|---|---|---|---|
| On foot | Start | 1.0 anywhere | None |
| Bicycle | Act 1 | 0.7 on streets and paths | It is barred from highways. |
| Company sedan | Act 1 | 0.4 on roads | The player must walk back to wherever the sedan is parked. |
| Rail pass | Act 2 | 0.15 along rail lines | Boarding costs a flat 2 miles, and trains stop only at stations. |
| Cargo flight | Act 2 | A flat 10 miles between any two airports | The player arrives without the sedan. |
| Pneumatic post | Act 3 | A stop within reach of a tube station can be served by mail for 1 mile | Each station holds three canisters for the whole territory. |
| Ley line | Act 3 | Travel is free along a straight line through three or more stops | The stops must line up within a small tolerance. |
| Door pair | Act 4 | The player places two doors, and travel between them costs zero | Each door placed adds 1 Drift. |
| Bilocation | Act 5 | The player visits two stops with a single leg | The cost of the longer leg is charged twice. |

The sedan shows how a restriction creates depth. Driving is cheap, and the car stays where the player leaves it. The best plan for a dense neighborhood is often to park once, walk a small loop, and return to the car, which places a small routing puzzle inside the large one.

### 6.2 Techniques

A technique is a planning aid that costs Pull. Each technique is a real routing method under a salesperson's nickname, so a player who masters the game also learns how professionals approach the problem.

| Technique | What it does | The routing idea behind it |
|---|---|---|
| Nearest Door | It completes the rest of the route by always going to the closest unvisited stop. | The nearest-neighbor method, which is fast and often wasteful. |
| Uncross | It removes one place where the route crosses itself. | The 2-opt improvement step. |
| Slip | It moves one stop to the cheapest position in the route. | The Or-opt improvement step. |
| Cluster Call | It groups stops into neighborhoods that the player can order as units. | Solving in clusters first and in detail second. |
| Delegate | It hands one cluster to the Intern, who covers it with Nearest Door. | Splitting work among several travelers, known as vehicle routing. |
| Second Opinion | It shows how far the current plan sits above the best route that the game knows. | A bound on the remaining improvement. |

### 6.3 Godlike powers

Powers arrive from Act 3 onward. A power edits the map instead of the route. Each power costs Pull and adds Drift, and section 8 explains why Drift matters.

| Power | Effect | Drift added |
|---|---|---|
| Relocation Order | The player picks up one city and sets it down anywhere within a limited radius. | 1 |
| Redefine the Mile | The player changes how the territory measures distance, for example from straight lines to city blocks. | 1 |
| Recall the Morning | The player rewinds the last three legs and recovers their cost. | 1 |
| Fold | The player folds the map along a chosen line, and places that touch across the fold become neighbors. | 2 |
| Annexation | The player merges two nearby cities into a single stop. | 2 |
| Move the Depot | The player chooses a new start and end point for the territory. | 2 |
| Repeal Distance | One leg of the player's choice costs zero. | 3 |
| Continental Shelf | The player drags an entire cluster of cities across the map as a single piece. | 4 |

Powers stay tied to the core goal. Each one is a new answer to the unchanged question of how to make the route shorter. The Relocation Order is the clearest example, because the player solves a hard map by first making it a different map.

### 6.4 Samples

A sample is a passive item, and the sample case holds six of them. Samples create the combinations that make each run feel distinct.

- **Worn Loafers.** Walking legs shorter than 1 mile cost half.
- **Thermos.** The first leg of every territory is free.
- **Loyalty Card.** Every third toll is waived.
- **Carbon Paper.** The sale at the stop farthest from the Depot counts twice.
- **Bent Compass.** Each crossing in the finished route grants 2 Pull.
- **Unsigned Contract.** Each optional stop that the player skips raises the wager multiplier.

The Bent Compass shows the intended style. It rewards a route shape that is normally a mistake, which invites the player to build an entire strategy around deliberate crossings paid back through powers.

### 6.5 Meta-progression

Meta-progression is the progress that survives the end of a run. The player earns Tenure for depth reached, audits passed, and personal records, and spends Tenure at the Depot.

- **Wider pools.** Most purchases add new transport, techniques, powers, and samples to the set that future runs can offer. The player gains more options and the numbers stay honest, so skill remains the main reason that a player improves.
- **Salespeople.** The player unlocks additional playable characters, each with a different starting kit and one unique rule.
- **Membership cards.** Lasting standing with a faction opens that faction's deeper shop inventory and story.
- **Clauses.** Each completed circuit unlocks new clauses, which are voluntary difficulty rules that raise the Tenure a run pays.
- **The casebook.** Story discoveries, character conversations, and solved mysteries accumulate in a permanent record.

---

## 7. The Syndicate, its factions, and its people

### 7.1 The Amalgamated Syndicate of Itinerant Salespeople

The Syndicate presents itself as a trade association for door-to-door salespeople. It operates from the Depot, which is a roadside motel with a diner, a motor pool, and a back office. Its members sell household brushes for a company called Halloway and Finch. The Syndicate is far older than the company, and its real purpose is revealed across the acts and described in section 10.

Between runs, the player walks the Depot, talks with characters, spends Tenure, and chooses a kit. The Depot grows as the player unlocks things. New doors open along the motel corridor, and the vending machine begins to stock items that a vending machine has no reason to hold.

### 7.2 Factions

The Syndicate contains six factions. Each faction holds a belief about the right way to shorten a route, and each belief is a distinct play style. A faction's shops sell that faction's tools, and favors done for one faction cool relations with its rival.

| Faction | Belief | Play style | Rival |
|---|---|---|---|
| The Old Road | A true salesperson needs only good shoes and a good plan. | Routing skill and techniques, with bonuses for finishing a territory without powers | The Cartographers |
| The Motor Pool | Every problem is a vehicle problem. | Transport collection, mixed-mode routes, and upgrades to rates | The Punctual |
| The Ledger | A mile saved and a mile reimbursed are the same mile. | Commission, wagers, tolls, and profit from optional stops | The Detourists |
| The Cartographers | A map is a draft. | Powers that move, merge, and fold the map, with high Drift | The Old Road |
| The Punctual | Distance is only time wearing a disguise. | Appointment bonuses, rewinds, and control over events | The Motor Pool |
| The Detourists | The long way has something to teach. | Rewards for deliberate inefficiency, including Pull from crossings and from overruns | The Ledger |

The Detourists are the heretics of the Syndicate. Their tools pay the player for routes that are longer than necessary, and their story leads toward the entity that the rest of the Syndicate fears.

### 7.3 Characters

| Character | Role | Personality and function |
|---|---|---|
| Marge Okonkwo-Bell | Dispatcher at the Depot | Marge assigns territories in a flat voice and has clearly seen everything before. She delivers the tutorial and most of the major revelations. |
| Dutch Vandermeer | Veteran of the Old Road | Dutch gives confident advice that is the nearest-neighbor method in folksy words. His advice works on small maps and fails instructively on large maps. |
| Priya Raman | Auditor for the Ledger | Priya settles every expense report and admires elegant routes more than she will admit. She runs the wager system. |
| Odalys Ferro | Chief of the Cartographers | Odalys treats geography as a matter of opinion. She sells powers and is cheerfully vague about what Drift does. |
| Toby | The Intern | Toby follows the player with enormous enthusiasm and one technique. He can be trained across runs and becomes the engine of the Delegate strategy. |
| Sterling Vance | Rival from a competing firm | Sterling is polished, smug, and extremely good. He appears in race audits and gradually becomes an ally. |
| Gus | Mechanic of the Motor Pool | Gus speaks almost entirely in fuel economy figures. He upgrades transport. |
| Sister Meander | Voice of the Detourists | Sister Meander is serene and never arrives anywhere directly. She offers bargains that trade Standing for Pull. |
| The Customer | A presence at certain doors | The Customer signs every order form with the same signature in towns hundreds of miles apart. The Customer is the first sign that something is wrong. |

---

## 8. Strategic trade-offs

Each system in the game is built around a tension that has no permanent right answer.

- **Miles against money.** Optional stops and key accounts pay well and sit far from the efficient route. The right number of detours depends on the player's kit and on how much slack remains.
- **Safety against profit.** A wager converts spare allowance into Commission. A player who wagers too boldly loses Standing on a map that should have been safe.
- **Power now against stability later.** Every power adds Drift, and Drift raises the chance that later territories change after the player has planned. Stops move, roads lengthen, and new orders appear at bad moments. A player who leans on powers early will face maps that require even more powers.
- **Specialized transport against flexible transport.** A kit built around rail is superb on a map with rail lines and weak elsewhere. The circuit map shows upcoming terrain, so the player can steer toward maps that suit the kit at the price of skipping shops or rest stops.
- **Planning aids against raw power.** Pull pays for both techniques and powers. Pull spent on Uncross is unavailable for a Fold.
- **Faction loyalty against breadth.** Deep standing with one faction opens its strongest tools and closes the best stock of its rival.
- **Standing as a currency.** Several events and Detourist bargains let the player spend Standing for a strong item. A player with 5 Standing has a resource to invest, and a player with 1 Standing has a problem.
- **Retiring against continuing.** A player who retires banks all Tenure earned. A player who continues and fails banks a reduced share, so every act break is a real decision.

---

## 9. Replayability

- **An inexhaustible puzzle.** The traveling salesman problem has no known efficient exact solution, and every generated map is new. A player can always improve and can never memorize the answers.
- **Layered generation.** The game generates the stops, the connections, the terrain, the rules, the events, the circuit map, the shop stock, and the reward offers separately. Their combinations produce maps that feel authored.
- **Builds that change the question.** A rail kit, a walking kit, a folding kit, and a crossing kit each turn the same map into a different puzzle.
- **Seeds and the Daily Territory.** Every run comes from a seed, which is a code that reproduces the same generated content. The Daily Territory gives all players one shared seed per day and ranks them by efficiency rating.
- **Ghost routes.** After settling a territory, the player can view the routes of friends and of the best-known solution drawn over the same map. Seeing a better route is the most effective teacher that the game has.
- **Clauses.** Voluntary difficulty rules stack without limit. Examples include a territory with hidden distances, a sample case with four slots, and a ban on walking.
- **Endless circuits.** Depth has no cap, and each player's deepest circuit is a permanent personal record.
- **Several salespeople.** Each playable character changes the opening of a run and favors different factions.

---

## 10. Tonal arc: from brushes to the end of the world

The game reveals its true subject slowly. The objective on screen stays identical throughout, and the meaning of that objective changes underneath the player.

**Act 1, The Route.** The world is entirely ordinary. The player sells brushes in a suburb, learns to park the car, and receives petty memos about mileage claims. The humor is office humor.

**Act 2, The Region.** Small things are wrong. The odometer disagrees with the map by a few tenths of a mile. A road that took 12 miles yesterday takes 13 miles today. The Customer signs for brushes in two towns on the same morning. Marge tells the player to round up and keep moving.

**Act 3, The Discrepancy.** The Syndicate admits the truth. Distance itself is increasing. An entity that the Syndicate calls the Long Way is slowly widening the space between all places, and if the Long Way succeeds then every place will end up infinitely far from every other place. The Syndicate has held this off for centuries with a ritual. A tight closed route through a set of places, with a signature collected at each one, binds those places together like a drawstring. The brushes were always a pretext, and the order forms were always the point. Wasted miles are slack in the drawstring, which is why head office has always been so strict about expenses.

**Act 4, The Expansion.** The stakes become global. Continents drift visibly during a route, and the player holds powers that move cities. The tone remains bureaucratic. A Relocation Order still requires a form, and Priya still audits the mileage for a trip across a folded ocean.

**Act 5, The Last Mile.** The stops are observatories, satellites, stars, and finally ideas such as Tuesday and the Concept of Home. The player bargains with the Long Way directly. The Long Way turns out to be patient and reasonable, and it makes a fair point that the Detourists have been making all along, which is that a world with no distance in it would have nowhere to go.

**The next circuit.** Closing the final route binds the world for one more season. The player wakes in the suburb with a case of brushes, a little more allowance trimmed from the budget, and a neighborhood that remembers slightly more than it should. The world is saved in the same way that a sales quota is met, which is temporarily and with the expectation of doing better next quarter.

This arc keeps the promise of the first pillar. A new player and a veteran in a tenth circuit are doing the same thing, and only the veteran knows why it matters.

---

## 11. Design principles

The design follows a short list of established principles.

1. **Rules are easy to learn and results are hard to perfect.** The objective fits in one sentence, and the difference between a good route and the best route can occupy a player for years.
2. **Every choice is informed.** The game shows projected cost, allowance, and upcoming node types before the player commits. A loss should always trace back to a decision that the player remembers making.
3. **Feedback is immediate and readable.** The cost counter updates as the route is drawn, crossings are highlighted, and settlement shows exactly where miles were lost.
4. **Failure teaches.** The end of each territory offers the ghost of a better route, and the end of each run names the single most expensive mistake.
5. **Permanent progress widens the game and skill deepens it.** Unlocks add options. They avoid flat numerical bonuses, so a veteran's advantage comes from knowledge.
6. **New ideas arrive one at a time.** Each new rule appears first on a small map in isolation and is combined with older rules only afterward.
7. **Theme and mechanics say the same thing.** The enemy is distance, the weapon is a short route, and the health bar is an expense account. Nothing in the fiction asks the player to care about anything other than the route.
8. **Sessions respect the player's time.** A territory fits in a few minutes, and a run can be suspended at any node.

---

## 12. The physical device: the Thread Table

This section describes a speculative device for playing Last Mile with the hands. The concept is deliberately ambitious, and portions of it are beyond what a small team could build today.

### 12.1 The central idea

The Thread Table is a round table on which the player strings a real thread around physical city pegs. The table measures how much thread leaves the spool, and that length is the cost of the route. The player therefore wins by using the least thread, and can feel the score as tension in the fingers. The device also matches the story exactly, because the Syndicate's ritual binds places together with a closed loop.

![Top view of the Thread Table](images/thread-table.svg)

### 12.2 Components

| Component | Description | What it does in play |
|---|---|---|
| The surface | A stretchable fabric membrane, 1.2 meters across, printed with light from below | It displays roads, rail lines, and events for the current territory. |
| The expanding frame | A ring of sliding segments that widens the table from 1.2 meters to 1.8 meters | It performs the Expansion. The frame stretches the membrane during play, and the stretch pulls real thread off the spool. |
| City pegs | Up to 60 brass pegs on small magnetic carriages that travel beneath the membrane | They mark the stops. The table positions them for each new territory and moves them during events. |
| The spool | A spool of conductive, light-emitting thread at the table's edge, with a sensor that measures thread to the millimeter and a small motor | It is the depot. The sensor reads cost, and the motor tugs gently when the Long Way acts. |
| The terrain bed | A grid of motorized pins under the membrane | It raises hills and mountains. Thread that climbs over a ridge is longer, so terrain cost is physically real. |
| The bell | A brass desk bell | The player rings it to commit a leg. |
| The receipt printer | A small thermal printer in the table's rim | It prints the dispatch slip for each territory and the settlement receipt at the end, which the player keeps. |
| The tool roll | A set of brass tools, one for each power | Each tool performs a power through a physical action. |

### 12.3 How a territory plays

1. The printer issues a dispatch slip that names the territory, the allowance, and the day's memo from head office. The pegs glide into position and the terrain rises.
2. The player draws thread from the spool and wraps it once around each peg in the chosen order. The thread conducts a small current, so each peg senses the moment of contact and the table knows the order of the route.
3. The player rings the bell to commit a leg. The committed length of thread glows in a steady color, and the uncommitted length stays dim and can be restrung freely.
4. Events happen physically. A peg slides to a new place and drags the thread with it. A ridge rises under a planned leg. The frame widens by a few centimeters and the spool gives up thread that the player did not choose to spend.
5. The player returns the thread to the spool to close the loop. The printer issues the settlement receipt with par, cost, efficiency rating, and Priya's remarks.

### 12.4 Powers as physical actions

| Power | Tool | Physical action |
|---|---|---|
| Relocation Order | A rubber stamp | The player stamps a peg, which releases its magnetic lock, and then lifts the city and sets it down in a new place. |
| Fold | A brass clip | The player pinches the fabric membrane between two regions and clips the pinch shut, which draws distant pegs together. |
| Annexation | A coupling ring | The player drops the ring over two neighboring pegs, and one wrap of thread then visits both. |
| Uncross | Long tweezers | The player lifts one crossing and the table lights the corrected path to follow. |
| Recall the Morning | A crank on the spool | The player winds back the last three legs, and the glow recedes along the thread. |
| Repeal Distance | Scissors and a splice clasp | The player cuts the thread at one peg and rejoins it at the next peg, and the table charges nothing for the gap. |

Transport uses the surface instead of tools. Thread that is laid along a lit rail line or road is recognized by the table and charged at the reduced rate for that transport, and the glow of the thread changes color to show which rate applies.

### 12.5 Play for more than one person

Two spools with thread of different colors support both forms of shared play. In a race, two players string the same territory at once and each peg pays only the first thread to reach it. In cooperation, two players divide the map between them, which is the Delegate technique performed by people.

### 12.6 What is realistic and what is a stretch

| Element | Feasibility |
|---|---|
| Measuring thread length at a spool | This is achievable with ordinary parts. |
| Pegs that detect contact with a conductive thread | This is achievable with ordinary parts. |
| Projected or lit map imagery on the surface | This is achievable with ordinary parts. |
| Pegs that reposition themselves beneath the surface | This is demonstrated in research devices and is expensive and delicate at this density. |
| A motorized terrain bed of pins | This is demonstrated in research devices at small sizes and is costly at table size. |
| A frame that widens while a membrane stays evenly taut and lit | This is the most speculative element and would need new engineering. |
| Fabric that tolerates repeated pinching and clipping while carrying pegs | This is speculative and would need new materials. |

A modest first model could use fixed peg holes in a wooden board, hand-placed pegs, one measured spool, and a tablet beside the board for maps and settlement. That model would already deliver the main sensation of the device, which is feeling a shorter route as a looser hand.

---

## 13. First playable version and open questions

### 13.1 Scope of a first playable version

A first playable version should prove that drawing routes against an allowance is enjoyable before any other system is added. Its scope would be the following.

- Acts 1 and 2 only, with straight-line maps, road maps, tolls, optional stops, and the parked sedan.
- Three kinds of transport, three techniques, and ten samples.
- Par, allowance, settlement, Standing, Commission, and the wager.
- A circuit map with territories, shops, and one audit.
- The Depot with Marge, Dutch, and Priya, and a small set of Tenure unlocks.
- The Daily Territory with a ranked efficiency rating.

### 13.2 Open questions for review

1. **Commitment.** This draft commits routes one leg at a time so that events can interrupt a plan. An alternative commits the whole route at once, which is purer as a puzzle and leaves less room for events and Drift.
2. **The meaning of par.** Par currently uses the player's main vehicle and no powers. An alternative fixes par to walking alone, which makes par easier to explain and makes early vehicles feel stronger.
3. **Time pressure.** This draft has no clock during planning. An optional timed mode could suit the Daily Territory.
4. **Tone of the Long Way.** This draft treats the Long Way as a reasonable opponent with a point. A more menacing treatment is possible and would change the fifth act.
5. **The title.** "Last Mile" names both a term from the delivery trade and the final act. Other candidates are welcome.
