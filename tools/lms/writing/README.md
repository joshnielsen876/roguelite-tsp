# Layered morphological search on the writing: Scene 1

Josh asked for this on 2026-12-23, after he rejected two scripts. He also asked that bad features be mapped, and that the solution sit far from them.

## Charter

- **Goal.** One scene, the player's first minute with Marge, that Josh would keep. Its winning options then guide the other scenes.
- **Target experience.** A player follows every step without effort, believes that two real people are talking, and wants to go on.
- **Judge.** Josh. AI readers only measure bad features and check that each version shows its options. They never rank.
- **Fixed.** The setting, Marge, June, brushes, the motel, the length (26 to 36 boxes), and the six facts a player must learn. See `brief.md`.
- **Budget.** Two rounds. Round 1 is 13 pairs. Round 2 is at most 6 new versions and 10 pairs.
- **Stopping rule.** Stop after round 1 if one version clearly leads and beats the old scene, and Josh would keep it. Otherwise run round 2 and stop. If Josh still wants none of them, the search has failed, and he rewrites the scenes himself.

## Steps

1. `box.json` holds six features with three options each. `bad.json` holds ten bad features in five groups.
2. `design.py` picks twelve versions so that every pair of options from two features appears together at least once (a strength-2 covering array of the smallest possible size). Two writing models take six versions each.
3. Each version is written by a separate writer that sees only `brief.md`, `bad.json`, and its own card in `cards/`.
4. `packet.py` shuffles the versions with the two rejected scripts (`anchors/X.txt`, `anchors/Y.txt`). Two blind readers mark lines, and a third answers the basics quiz and names the options that it sees.
5. `distance.py` scores badness from 0 to 1. A version must score at most 70% of the better rejected script.
6. `page/build.py` makes the comparison page. The last pair sets the leader against the scene that is in the game.

## Round 0 results

- The rejected scripts scored 0.80 and 0.47. The new versions scored between 0.18 and 0.29, under the cutoff of 0.33, so all twelve went on to Josh.
- The blind reader matched 67 of 72 assigned options (93%).
- Both readers guessed that the second rejected script was among the most human (5 of 7, against an average of 4.0 for the new versions). Josh says the opposite. An AI's sense of what sounds human is therefore unsafe to use as a judge.
- The weakest trait of the new batch is that Marge and June often sound alike (average 1.4 on a scale from 0 to 3). Both rejected scripts did better on this.
- The bad features were chosen with the rejected scripts in view, so the gap between old and new is partly built in. Only Josh's choices can test the method.

The comparison page is private to Josh: https://claude.ai/artifact/7LDnvJqzeTAcAncUrhYHa4. His choices are stored in its database under `runs/scene1-round1`.

## Verdict, 2026-12-23

Josh compared two pairs and stopped. He would not play a game with any of these versions. The search varied how people talk, and it held fixed a scene that had no objective and assumed too much. Round 2 was not run. The replacement is the purpose rule at the top of `docs/voice-guide.md`.
