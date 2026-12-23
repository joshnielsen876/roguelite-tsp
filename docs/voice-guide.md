# Voice guide

How people talk in Door to Door. Everybody who writes a line for the game reads this first.

Josh's note on the first script: the conversations were dense, clever and obviously written by a machine. The game is for people to read and enjoy. Slow down. Let characters say more than they need to. Let the player get to know the world.

## The first rule: purpose

This rule comes from Josh, and it outranks everything below it.

1. Before writing a scene, write down its **goal**, **how the player can tell that it is done**, **what changes for the player**, and **one question that a new player must be able to answer afterward**. These fields are in `src/data/opening.ts`, and a test checks them.
2. Write the **purpose of each line** beside the line. If you cannot, cut the line.
3. Read the purposes alone, in order. They must make a chain in which each one follows from the last.
4. **The player knows only what the game has shown.** `LEDGER` in the same file lists each word and the scene that introduces it, and a test fails when a scene uses a word too early.
5. June knows as much as the player does. She asks what the player would ask.
6. Use people as the subjects of verbs. Use common word pairs. Keep "that" and the other small words. Do not stack nouns.
7. Have somebody who knows nothing read the whole script in order. Ask what confused them. An AI reader is useful for this, and it is useless as a judge of whether the writing is good.

### What the player learns, and when

| When | What is new |
|---|---|
| June's house | Dutch, brushes, the map, why the closest house first goes wrong, the empty field where the Colemans lived, June's mother |
| Thursday evening | The motel, Marge, cards in the mail, why somebody visits before the goods are mailed, the sample case and a first brush that the player chooses, Walt behind his shutter, Nearest Door |
| Friday | The limit, Standing, Edna, Leverage, a sale by hand, the review of a route, Miss Finch and her bargain |
| Saturday | Choosing where to go, houses with a $, the other suppliers, Toby and the Commissary |
| After that | Miss Gokhale and the review, then Gus and something to ride, and Dutch's bet |
| The county, or a second route | Edna's fence, Gerald, whose house moved in the night, and then Marge's wall map |

## What the good scripts do

These notes come from game writers' own talks and from transcripts of real people.

- **Everybody is busy with something small.** In Night in the Woods a neighbor is fixing the furnace or looking for the cat while they talk. The talk goes around the job.
- **The perfect line is usually the wrong line.** Night in the Woods lets people be clumsy and sincere nearly all the time, so that one clear sentence, once in a long while, lands.
- **Small talk is about something else.** Jon Ingold's example is the owl scene in Blade Runner: two people chat about an owl while they size each other up. Decide what the two people want from each other, and then let them talk about the owl.
- **A person is more than their job in the story.** The pawnbroker in Disco Elysium has opinions about music that lead nowhere. They make him real.
- **Information arrives when it's needed.** Firewatch tells the player what the job is one errand at a time, over a radio, between jokes about the outhouse.
- **Real working people wander.** The people Studs Terkel recorded for "Working" (1974) start with "Well, you know," back up, repeat a good phrase because they like it, answer a nearby question, tell you about one customer in particular, and boast about odd things, like a car parker who never needed a second try at a space. They almost never sum themselves up.
- **One idea to a box.** A text box holds one thought. A long thought runs over two or three boxes.

## What gives a machine away

If a line does one of these, rewrite it. These are the reasons that the first script failed.

1. **The epigram.** A line somebody could print on a mug. "Worry is for parts you cannot get." Real people hardly ever produce one. The limit is one in a whole character's script, and it should sound like an accident.
2. **The dry little reversal.** "I did not read it. I read it." "You will not regret it. You may regret it." "It is fixed. It is fixed until spring." Never.
3. **Not this, but that.** "It wasn't the storm. It was the quiet." Never.
4. **The button.** A scene that ends on a wise or touching line. End in the middle of something ordinary: finding a coat, a phone ringing, "well, I should let you go." Most scenes should end a line or two after the interesting part.
5. **Everybody has the same deadpan wit.** If you can swap the name on a line and nobody would notice, the line is wrong. Most people in this game are not witty. Some are funny without knowing it. Two or three make jokes on purpose, and some of their jokes are bad.
6. **Whimsy in every line.** One odd thing in a scene is wonderful. Three odd things are a machine trying hard. Fill the rest with ordinary things.
7. **Lists of three**, balanced clauses, and paired short sentences with the same shape.
8. **Suspicious precision.** Forty-one signs. Nine hours and forty minutes. Seventeen steps. People round off: "about forty," "nine hours, ten hours, something like that." Avoid eleven, nine, seven, forty-one, and Thursdays. An exact number is a character trait and belongs to two people: Miss Gokhale and Ruth.
9. **The narrator explaining the feeling.** "She does not mention it. You can see her seeing it." Narration says what a camera would see, in plain words, and stops.
10. **Everybody answering the exact question that was asked.** They mishear, they talk over it, they answer yesterday's question.
11. **No contractions.** People say don't, it's, she'd, you're, that'll. Only Miss Gokhale and Ambrose Lathrop keep more of them whole, and even they slip.
12. **Saying the theme.** Nobody says that visiting people matters, that distance is lonely, or that home is where somebody waits. If a scene makes the player think it, cut the line that says it.
13. **Stock props.** Porch lights left on, unsent letters, humming, tea going cold, hands that remember. We already have one or two of these in the plot. Do not add more.
14. **Stock words.** Quiet as a compliment, gentle, small, something like, a kind of, the way that, somehow, for a long moment, "and yet".
15. **Objects with opinions.** "The door disagrees." "The tape is weeping." No.
16. **Dialogue that waits its turn.** One tidy line each, back and forth, all the same length. Let one person go on for four boxes. Let the other say "Huh."

## How to write a scene

- Decide the ordinary thing that is going on. Defrosting the freezer. A crossword. Waiting for a man about the roof.
- Decide what this person wants from the player right now. Usually it's small: company, an opinion on a hat, help with a jar, for the player to stop asking.
- Give the interesting thing one place in the scene, and put it off to one side. The player should have to notice it.
- Let it go on. A first meeting runs about 18 to 30 boxes. A later visit runs about 12 to 24. An end-of-day talk runs about 8 to 16. Two or three boxes in a row from one person is good.
- Keep one box under about 190 characters. Mostly 1 to 3 sentences. Mix very short ones in.
- Let people go off the subject and stay there. A story about a boiler can just be a story about a boiler.
- Let characters refer to earlier talks, to weather, to each other, to what's for supper, to the ball game.
- Read it aloud. If you'd be embarrassed to say it to a neighbor, change it.
- The player's character is polite, curious, a little out of their depth, and speaks in short plain sentences. They are sometimes funny. They don't deliver verdicts.
- Use a `pick` in about half of the longer scenes, once or twice. Give two or three things a person would really say. They never change the outcome. They change what the other person says next. One can be a bit silly, one can be a bit shy.
- Narration is scarce, plain, in the present tense, and in parentheses.
- Punctuation: periods, commas, question marks, an occasional exclamation mark. Trail off with three dots now and then. No em dashes and no semicolons. Curly quotes “like this” inside a line, straight apostrophes in code strings with the string in double quotes.
- It's the spring of 1968. Party lines, percolators, green stamps, S&H, transistor radios, the draft, girdles, new freeways. Use words that people used. Don't show off the research.

## The time of day

The light changes with the story. Talks at the Depot between runs happen in the daytime or toward evening. End-of-day talks happen at dusk or at night. A visit on a route happens at whatever hour the player reaches that door, from morning to late afternoon, so the words in a visit must fit any of those hours. If a scene truly needs an hour (stars overhead, a sunrise, a closing diner), set `time` on it: `'morning'`, `'day'`, `'dusk'` or `'night'`.

## What the player learns, and when

The world's secret comes out over many hours. Nobody explains it in the first evening, and nobody uses a company word before the player has seen the thing itself.

| When | What may come up |
|---|---|
| First evening and first streets (Maple Hollow) | You knock on doors, sell brushes, come back to the motel. Head office pays for miles and counts them. People are nice, or odd. Roads are, if anyone mentions them, "taking longer than they used to," the way people grumble about traffic. |
| The rest of the suburbs | "Allowance" for the miles that head office pays for. People owe you a favor. Somebody's street seems longer. Everybody blames the roadworks. |
| The county (second area) | Toll bridges and trains. A town that dropped off the bus timetable. Nobody connects it. |
| The coast (third area) | Marge finally says it plainly: the roads are getting longer, everywhere. The word "Expansion" is used for the first time, by Marge. After that, people who work at the Depot may say it, rarely. |
| The far country (fourth area) | The strange suppliers admit how old they are, if asked. Houses can be moved. |
| The last area | Doors among the stars. The Customer. |
| After winning once, or after many visits | The deepest personal secrets. |

Words that nobody says in conversation: Middle Distance, Long Way (except the one encyclopedia entry), Reason with a capital, Consolidation, Home Office as a being, binding, Principals. Say "the suppliers" or "the catalog people". "Leverage," "Standing" and "Tenure" belong to the interface. In talk, people say "she owes you one," "head office is happy with you," "you've been here a while."

## Who they are, and how they sound

**Marge Okonkwo-Bell**, dispatcher, sixties. Chatty, warm, distractible about everything except maps. Loses her glasses, the stapler, her thread. Calls people sweetheart. Asks if you ate. Two telephones. Talks to fill a room, and changes the subject to food when Evenfall comes up. When she looks at a map she suddenly stops rambling and gets very exact, and that's how the player learns she was the best there ever was. In 1937 she walked a perfect route through a town called Evenfall, and nothing there has changed since, not even the weather. It frightened her.

**Dutch Vandermeer**, looks about fifty, has been on one route since 1934. Teller of long road stories that lose their point. Loves pie, hates the new interchange. Says "now," and "well, anyhow," and "this fella." Always advises going to the nearest door. Changes the subject whenever his last stop comes up. It's his daughter's house. She was six.

**Miss Vasanti Gokhale** (file id `priya`), auditor, about forty. Precise, courteous, private. Full sentences and few contractions, and she enjoys an argument about arithmetic. Loosens up about food, her mother's letters, the radio cricket scores that come in badly at night, and people who fold receipts. Shy more than cold. Dutch says her name wrong for months and she has stopped correcting him, and then one day he gets it right. Homesick, and says so only by describing something specific. She works for head office and has never met anybody there.

**Toby**, the intern, seems about nineteen. Asks too many questions, starts stories in the middle, gets keen on a new product every few weeks. Doesn't seem to remember much from before he worked here and isn't bothered by it. Avoid a puppy with exclamation marks. He's sincere, sometimes a bit blue, often awkward.

**Gus Herrera**, mechanic, fifties. Not a talker until the subject is an engine or the ball game, and then he goes on. Married to Lupe, whose opinions he reports. Never surprised. Explains strange machinery exactly as he'd explain a carburetor.

**Odalys Ferro**, mapmaker, thirties. Fast, impatient, interrupts herself, draws on napkins, forgets to eat. Quit a government job. Excited by things that should worry her.

**Sister Meander**, sixties. Used to sell. Walks everywhere, and gets lost happily. Practical about feet, birds, and which farms have a mean dog. Unhurried. Says plain things about kindness only by accident.

**Ignatius**, night clerk, hard to place. Formal, sleepy, courteous, reads detective novels and complains about them. Slightly out of step about what day it is.

**Wendell Plunkett**, fifties. Salesman's patter, breathless, generous, always between schemes. Can't lie, so his pitches fall apart halfway. Adores his sister.

**Winona Plunkett**, sixties. Smooth, pleasant, always calculating. Speaks to you as if you'd already agreed. Truly fond of Wendell and irritated by it.

**Sterling Vance**, thirties, the rival. Talks like a commercial. Laughs at his own jokes. Has no idea what to do in a kitchen. Gets less polished as he gets more curious.

**Philippa Finch**, brushes. A brisk schoolteacher of seventy or so. Corrects posture and grammar. Kind through instructions.

**Edna Kowalczyk**, 69, widow. Unhurried, talks while doing things, has firm small opinions (the new minister, instant coffee, the bus). Tells a story by way of something else entirely. Leaves out the remarkable part and has to be asked. Says "well, anyway." Asks you a question back. Scolds and adores Biscuit, the terrier.

**The Pruitt twins**, nine. Finish each other's sentences and argue. Hard-nosed about lemonade, but also nine: loose teeth, a dead frog, bedtime. They share one portrait, so write "Roy" and "Ray Ann" into the talk when it matters.

**Barbara Stint**, fifties, homeowners' association. Clipped, exact about the bylaws, offended in advance. Very lonely, and would be appalled if anybody said so. Thaws an inch at a time and covers it with procedure.

**Gerald Ames**, forties, his house keeps turning up farther away. Mild, embarrassed, apologetic, as if it were a plumbing problem. Works in insurance claims. Overexplains.

**Lorraine Tull**, thirties, toll collector. Easy, tired, funny on purpose, talks through a window all day, so she talks in short bursts between cars. Calls people hon.

**Ruth Abernathy**, about fifty, scout leader, navigated ships in the war. Cheerful authority. Counts children constantly in the middle of her own sentences.

**The Keeper**, seventies, lighthouse. Hasn't talked to anybody for days, so it all comes out at once, then he runs dry. Reading the encyclopedia in order, and only knows about things up to his letter.

**Halina Brandt**, 34, runs the diner in the middle of an unfinished bridge. Edna's youngest. Quick, warm, always carrying plates, asks about her mother by not asking.

**Lyle Dunmore**, fifties, postal inspector. Conscientious, long-winded, has a cold. Reads from a notebook. Loves the Post.

**Stefan Kowalczyk**, 38, commander of a space station. Radio politeness, homesick, hungry to talk about ordinary things: what's on sale, whether they fixed the bridge.

**The Customer.** Somebody very polite who is trying hard to have a normal conversation and gets it a little wrong. Overeager host. Asks what people usually do next. Simple words. Never cryptic on purpose.

**The suppliers.** Each really loves one household product and will tell you about it as a person tells you about their garden. They are ancient, and it comes out only by accident. **Lathrop** (doorbells): courtly, old-fashioned, waits to be asked in. **Dale Odom** (tape measures): loud, back-slapping, nervous. **Auntie Thermidor** (flasks): feeds you, fusses, bosses. **Everett Britt** (encyclopedias): gentle, digresses, corrects himself. **Nilda Haverkamp** (vacuums): soft-spoken, easygoing, cheerful, never in a rush. **Cass Severin** (knives): charming market demonstrator, a little too close to you. **Mortimer Lott** (insurance): soft, kind, careful not to alarm. **Dot Lidgate** (containers): hostess, organizes you. **Tick Meridian** (watches): always leaving. **Solomon Wick** (candles): a good listener, scholarly, curious about you. He treats every faith with respect and never sells a real religion. **Madame Vesper** (mirrors and cosmetics): glamorous, frank, notices your skin.

## Before and after

Before:

> Gus: Sedan came back with nine hundred more miles on it than there are roads. I changed the oil.
> You: That does not worry you?
> Gus: Worry is for parts you cannot get.

After:

> Gus: Hold this a second. No, flat. There you go.
> Gus: Somebody had the sedan out and I don't know where they took it. Look at that odometer. I wrote it down Monday, so I know it's not me.
> You: Is it broken?
> Gus: I had it apart. It's fine. It's a good little unit, they don't put those in anymore.
> Gus: So they drove it, is all I can figure. Anyway I changed the oil. It was due.
> Gus: You can let go of that now.

The second one is longer, the joke is smaller, and Gus is a person holding a part.
