# Design corrections

Josh's own rulings on taste. They outrank any default.

## 2026-12-22, after the first scenes of the first build

- **Art:** He loves the comic ink style. Keep it crisp and saturated.
- **Dialogue:** The first script read as machine-written and dense. Write for people to enjoy. Let characters say more than they need to, and introduce unfamiliar words slowly. `voice-guide.md` holds the full rules.
- **Pace:** Reaching play quickly was good. Being immersed in the world matters more, so slow down.
- **Music:** He was unsure about it. The random melodies have been replaced with written tunes, and he has not judged those yet.
- **Names:** "Priya" was a stock name. She is now Vasanti Gokhale. The code still uses `priya` as her id.
- **Light:** The time of day must follow the story. It must never be fixed at night.
- **Freedom:** Players should be able to walk around the home base and talk to the people who work there.
- **Teaching:** Show, don't tell. Players should understand through action, with as few words as possible.
- **Every feature:** Consider how it is introduced, used, and experienced, and make sure that every choice serves the player.
- **More names:** Josh agreed to drop three surnames that AI overuses. Nilda Voss is now Nilda Haverkamp, Ambrose Halloway is now Ambrose Lathrop, and Arthur Pell is now Arthur Sprague. The code ids `voss` and `halloway` stay the same.

## 2026-12-22, after the second version

- **The name of the game** is Door to Door. It was Last Mile. The final act is still called The Last Mile, and saved games keep their old internal keys.
- **Dialogue:** The second script still reads as machine-written, and it mentions people, places and things that nobody has introduced. On 2026-12-23 Josh chose to try layered morphological search on Scene 1 first, with bad features mapped so that the solution sits far from them. The work is in `tools/lms/writing/`. If the result is still bad, he rewrites the scenes himself. Do not change dialogue in the game until one of the two has settled the voice.
