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
- **Dialogue:** The second script still reads as machine-written, and it mentions people, places and things that nobody has introduced. On 2026-12-23 Josh chose to try layered morphological search on Scene 1 first, with bad features mapped so that the solution sits far from them. The work is in `tools/lms/writing/`. If the result is still bad, he rewrites the scenes himself. The search failed (see below).

## 2026-12-23, after the search on Scene 1 and a round in Maple Hollow

- **The twelve searched versions of Scene 1:** He would not play a game with any of them. They read as "compressed information-relay scripts, not a STORY that is UNFOLDING." The search varied the voice, and the missing part was the objective of the scene.
- **Every scene** needs an objective, a goal, a way to know that the goal is met, and a change in the player.
- **Every line** needs a purpose that can be written down. A line without one is cut. The purposes must follow each other in a logical chain, and the chain must fit the larger pace of discovery.
- **The player knows nothing.** Explain a word, a person, or a rule before using it. Leverage, sales, the sample case, the suppliers, and the reason for these houses all failed this test.
- **Unfolding beats explaining.** Gerald's moved house made sense only to somebody who had read the design documents.
- **The route review must teach.** Show the player's route and the better one together, say which change matters, and say why.
- **Unlocks follow the story.** Nearest Door comes from talking with Dutch.
- **Small facts agree.** The diner has one supper for each day of the week.
- **Distances are believable.** A walker does not cover 70 miles in a day. In town the unit is the block.
- **Advice in dialogue** must be something that the player can use on the map.
- **Pop-ups at doors** are liked. They begin after the player has met the kind of person who is talking.
- **Kept, because he liked it:** Marge's line that people "will do you a good turn, if you've sat down with them."
- **The paper he sent** (Clark, Martin, and Mahowald, arXiv 2610.29162) finds that AI text is hard to read because it gives verbs of action to things, picks rare word pairs, separates related words, stacks nouns, and drops small connecting words.

## 2026-12-23, after the third version

He called it "an order of magnitude or two better." These are the rulings that last.

- **Liked:** helping Dutch as the first lesson, the way that the player gets introduced to things, Marge's lines, the second talk with Dutch and how it unlocks Nearest Door, and the review that shows a shorter route.
- **Everybody has a plain reason for what they do.** Dutch goes to four houses because those people are on his list. June leaves a home that she likes because it is time to have her own start. A sale has steps, and each step has a reason.
- **Get ahead of the player's doubts.** If two facts seem to disagree, a character says so and somebody answers.
- **The mystery** should intrigue without disorienting. The clue has to be exact, the people in it stay cheerful, and Dutch never looks sad about it. The first route is ordinary apart from one or two hints.
- **Each product is a pitch.** The player tries it, wants it, and chooses it. Offer a few at a time.
- **June's mother** is a character in her own right.
- **Walt** stays hidden, so every room has to agree with that. Whether he is somebody important is still open.
- **Rules need numbers.** Say what five Standing is, how it is lost, and how far over the limit costs one.
- **Advice respects appointments.** A shorter route that makes the player late is bad advice.
- **One unit.** Town and county are both counted in blocks. Miles begin at the bridge.
- **Every mechanic enters through the story,** the bet included.
- **Reply options** should be interesting to choose between. This can be polished over time.
- **The painted art** has a look that some people connect with ChatGPT. He is curious about art drawn in code and has not asked for a change. A sample is in `tools/art/code-scene/`.

## 2026-12-24, after the fourth version

- **Audience:** This is a passion project that Josh does not plan to sell. It is for industrial engineering students who are learning about optimal routing, so what the route review teaches matters as much as the story.
- **The first hour is wholly ordinary.** Hints that the ground is growing come only after the player has the hang of the game. The code waits for eight days of work (`ORDINARY_DAYS` in `src/ui/screens.ts`), and a test rejects early hints in the opening scenes. How the reveal should go is still open, and Josh may write some of it himself.
- **Dialogue takes its time.** Nobody is in a rush. Lines may be long and plain, and trimming comes later. Never add a second half to a line only to be witty, such as "there were three people on the bus, and one of them was asleep."
- **Nothing is implicit.** A speaker never assumes that the listener knows what they mean.
- **The company is introduced as an ordinary firm.** Harmon Household Supply takes the orders and pays the salespeople. Small family factories make the goods, drop off their stock at the motel, and stay for supper.
- **Standing is introduced when it starts to count.** The first day is practice. On the second morning Marge shows a real card and says what is lost, what is kept, and how to win a shoe back.
- **The best route is about more than distance.** The review accepts the houses, visits, and appointments that the player chose, finds the best way to do that, and then says whether another $ house would have fitted under the limit.
- **Units:** Blocks in town and in the county are fine. Consistency is what matters.
- **Art:** Painted art is better than art drawn in code, but the current style feels generic, and some hands are wrong. He likes Hades, classic superhero comics, Into the Spider-Verse, and well-done pixel art. He doubts that anime fits. The look should feel a little retro and older than computers, without being old-timey. He prefers to choose by comparing two pictures at a time. There is no budget for an illustrator.
