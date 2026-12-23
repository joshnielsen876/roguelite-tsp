import type { Line } from './script';

/**
 * The first three days, scene by scene.
 *
 * Every scene states what the player is trying to do, how the game knows that it is done, and what has changed for the player afterwards.
 * Every line states why it is there. A line whose purpose cannot be written down does not go in.
 * `ask` and `answer` are a test: somebody who has played up to the end of the scene, and knows nothing else, should be able to answer.
 * `gives` lists the words of this world that the scene introduces. tests/core.test.ts fails if a word is used before its scene.
 */
export type Beat = [why: string, line: string] | { why: string; pick: { say: string; then: Beat[] }[] };
export interface StoryScene {
  id: string; when: string;
  /** What the player wants here, and what they do to get it. */
  goal: string; done: string;
  /** What is different for the player once it is over. */
  change: string;
  ask: string; answer: string; gives: string[]; beats: Beat[];
}
export const lines = (beats: Beat[]): Line[] => beats.map(b => Array.isArray(b) ? b[1] : { pick: b.pick.map(p => ({ say: p.say, then: lines(p.then) })) });
/** Every purpose in a scene next to its line, in reading order. */
export const beatsOf = (beats: Beat[]): [string, string][] => beats.flatMap(b => Array.isArray(b) ? [b] : b.pick.flatMap(p => [[b.why, 'me: ' + p.say] as [string, string], ...beatsOf(p.then)]));

export const KNOCK: StoryScene = {
  id: 'knock', when: 'A Tuesday in March, 1968. June is at home.',
  goal: 'Find out who is at the door, and then help him.', done: 'The player takes his map and his pencil.',
  change: 'The player likes Dutch, knows that June needs a job, and has a problem to solve for somebody else.',
  ask: 'Why does the man on the step need help?', answer: 'He has four houses left, and his way of choosing the next one makes him miss the last bus home.',
  gives: ['Dutch', 'brushes'],
  beats: [
    ['Says who he is and what he sells.', "dutch:1 Good afternoon! My name is Dutch Vandermeer, and I sell brushes."],
    ['Shows what kind of goods these are, and gives him a voice.', "dutch:0 I've got hairbrushes, and scrub brushes, and a little one that goes inside a bottle. Would you like to see them?"],
    ['Tells the player what June is missing. This is what she wants for the rest of the story.', "me: I'd like to see them, but I can't buy anything. The shoe store where I worked closed in January, and I haven't found another job."],
    ['Shows that he is kind.', "dutch:2 Oh, I'm sorry. That's a hard thing, and right after Christmas, too."],
    ['Gives him a reason to stay. It also shows that this work is done on foot, all day.', "dutch:0 Then I won't try to sell you anything. But would you mind if I sat down on your step for a minute? I've been walking since eight o'clock."],
    { why: 'The player decides how to treat a tired stranger. Being kind to people at a door is what the game is about.', pick: [
      { say: "Of course. I'll get you some water.", then: [
        ['Shows that he was thirsty and that the kindness mattered.', '(You bring him a glass of water, and he drinks all of it.)'],
        ['He thanks the player.', "dutch:1 Thank you. That's the nicest thing that anybody has done for me all day."],
      ] },
      { say: 'Go ahead. You look tired.', then: [
        ['He thanks the player and admits it.', "dutch:1 I am tired. Thank you. Most people would have closed the door by now."],
      ] },
    ] },
    ['Points at the thing that the player has already noticed in his portrait.', "me: Why do you have a pair of shoes around your neck?"],
    ['Answers it, and shows that he is an experienced walker.', "dutch:0 Those are my dry ones. If these get wet, I change. You can walk all day if your feet are dry."],
    ['Brings out the map, which is the thing the player will use for the rest of the game.', '(He takes a folded map out of his coat, and he sighs.)'],
    ['States his problem: how much is left, and the deadline.', "dutch:2 I've still got four houses to visit. The last bus home stops right here, in front of your house, at six o'clock."],
    ['Shows that this happens to him often, so there is something to fix.', "dutch:0 I missed it yesterday, and I had to walk home in the dark."],
    ['The player would ask this.', 'me: How do you decide which house to go to first?'],
    ['Describes the simplest way to choose. The player will see it fail in a moment.', "dutch:0 I go to the closest one. When I'm finished there, I go to the closest one from there. I've always done it that way."],
    ['Says plainly what goes wrong with it, so that the map can prove it.', "dutch:0 The trouble is that there's always one left at the end, and it's always a long way from everything else."],
    ['June offers to help. The player now has a goal.', 'me: Could I look at the map?'],
    ['Says what success would mean to him.', "dutch:1 Please do. Here's a pencil. If you can find a shorter way, I might even get home in time for supper."],
  ],
};

/** The words around the first map. `{his}` and `{yours}` are lengths in blocks. */
export const FIRST_MAP = {
  title: 'Find Dutch a shorter way',
  text: "The red line is the way that Dutch would go. It is {his} blocks long. Click on the houses in the order that you would visit them. He has to end up back here at the bus stop.",
  same: "That's {yours} blocks, the same as Dutch's way. Click on a house to take it off, or press Clear, and try a different order.",
  longer: "That's {yours} blocks. Dutch's way is {his}, so his is still shorter. Press Clear, and try starting with a different house.",
  shorter: "That's {yours} blocks. It's shorter than Dutch's way by {saved}.",
};

export const OFFER: StoryScene = {
  id: 'offer', when: 'The same afternoon, a few minutes later.',
  goal: 'Give the map back and see what it was worth.', done: 'June has the address of the motel.',
  change: 'The player has been told that they are good at something and has been offered a job for it. They have also seen the first sign that something is wrong with the distances.',
  ask: 'What was strange about the Colemans?', answer: 'Their house used to be next door. Now it is far away, and they never moved.',
  gives: ['Marge', 'the Depot'],
  beats: [
    ['Tells the player how well they did, in the units they just used.', "dutch:1 Let me see that. You saved me {saved} blocks! I'm going to make my bus!"],
    ['He is curious, so the player can put the trick into words.', 'dutch:0 How did you do that?'],
    { why: 'The player says aloud what they just learned.', pick: [
      { say: 'I looked at all of the houses before I picked the first one.', then: [['Repeats the lesson and connects it to his own habit.', "dutch:0 All of them, before you even start. I've been doing this since 1934, and I just start walking."]] },
      { say: "I tried to go around in a circle, so you wouldn't have to double back.", then: [['Repeats the lesson and connects it to his own habit.', "dutch:0 In a circle. I've been doing this since 1934, and I've been going back and forth the whole time."]] },
    ] },
    ['June notices something on the map. This starts the mystery.', "me: There's something wrong with your map, though. It says that the Colemans live all the way over here."],
    ['He has been there, so the map is right.', "dutch:0 That's right. I was at their house last week."],
    ['Says exactly what is strange.', "me: But the Colemans live next door to us. In the summer I could hear their radio from this step."],
    ['The player can see this in the picture.', '(You both look up the street. The next house is a long way off.)'],
    ['Rules out the ordinary explanation.', "dutch:0 They must have moved."],
    ['Rules it out completely.', "me: We never saw a truck. Does the house still have a green roof, and a big white porch?"],
    ['Shows that Dutch does not know either. The question stays open.', "dutch:2 That's the one. Hm. Mrs. Coleman told me that they've never lived anywhere else."],
    ['Shows that June missed it too. Nobody notices while it is happening, and Marge explains that later.', "me: I walk past there every day. How did I not see that?"],
    ['Ends the subject the way that people do, and brings back the deadline.', "(Neither of you knows what to say about that. He folds up the map and gets to his feet.)"],
    ['Offers the job, and says why June would be good at it.', "dutch:0 Listen. You need a job, and you're better at this than I am. The woman who runs our office is named Marge, and she's looking for somebody."],
    ['June has a doubt that the player would share.', "me: I've never sold anything except shoes."],
    ['Answers the doubt.', "dutch:1 I'd never sold anything at all when I started. You'll meet nice people, and you get to be outdoors."],
    ['The obvious question. Nobody takes a job without asking it.', 'me: What does it pay?'],
    ['Says how the player earns money in this game.', "dutch:0 You get part of the price of every brush that you sell. It's not a fortune. But they give you a room, and the room is free."],
    ['Asks what the player would ask.', 'me: What kind of a room?'],
    ['Introduces the home base, its name, and what it is for.', "dutch:0 The company bought an old motel out on the county road for its salespeople. We call it the Depot. I've lived there for years."],
    { why: 'The player accepts in their own way.', pick: [
      { say: 'I would have to talk to my mother first.', then: [['He respects that, and gives the next step.', "dutch:0 Of course you would. Here's the address. I'll tell Marge that you might come."]] },
      { say: 'When could I start?', then: [['He is pleased, and gives the next step.', "dutch:1 As soon as you've packed a bag! Here's the address. I'll tell Marge that you're coming."]] },
    ] },
    ['Shows that June leaves somebody behind. The last scene of the game comes back to this house.', '(On Thursday your mother makes you two sandwiches for the trip. She stands on the step and waves until the bus turns the corner.)'],
  ],
};

export const ARRIVE: StoryScene = {
  id: 'arrive', when: 'Thursday evening.', goal: 'Get to the office.', done: 'The player walks through the office door.',
  change: 'The player has moved around for the first time and has seen the whole home base.',
  ask: 'Where are you supposed to go?', answer: 'To the office, where the light is on.', gives: [],
  beats: [
    ['Says where this is, using the name that the player already knows.', '(The bus lets you off in the rain. This is the motel that Dutch told you about.)'],
    ['Says what to do next.', '(There is a light on in the office, at the left end. Marge should be in there.)'],
  ],
};

export const OFFICE: StoryScene = {
  id: 'office', when: 'Thursday evening, in the office.', goal: 'Find out what the job is.', done: 'June has a sample case and a room key.',
  change: 'The player understands why the houses are on the map, what happens at a door, and what is in the case.',
  ask: 'Why do you visit these houses and no others?', answer: 'The people there mailed in a card and asked for somebody to come.',
  gives: ['order card', 'sample case', 'room four'],
  beats: [
    ['Welcomes the player and shows that she already knows who they are.', "marge:1 Come in out of the rain! You must be {name}. Dutch has been talking about you for two days."],
    ['Says who she is.', "marge:0 I'm Marge. I run the office. He says that you looked at his map for five minutes, and he got home in time for supper."],
    { why: 'The player answers a compliment.', pick: [
      { say: 'He looked like he needed some help.', then: [['Agrees, and says why that matters to her.', "marge:0 He does. He's a good salesman, but he walks twice as far as he needs to. I could use somebody who doesn't."]] },
      { say: 'It was only four houses.', then: [['Tells the player what is coming next.', "marge:1 Then you won't mind five. That's what I've got for you tomorrow."]] },
    ] },
    ['Asks what the player wants to know.', 'me: What exactly would I be doing?'],
    ['She shows instead of only telling.', '(She opens a drawer. It is full of small white cards, and every one has been filled out by hand.)'],
    ['Explains why these houses are on the map and no others.', "marge:0 We put an advertisement in the magazines. If people want a brush, they fill out a card and mail it to us. It says, please send somebody to my house."],
    ['Checks the idea, so that nobody can miss it.', "me: So everybody that I visit has already asked for us?"],
    ['Confirms it, and connects the cards to the map.', "marge:0 Every one of them. Dutch still knocks on doors to find new people, but you won't have to do that. I mark their houses on a map, and you visit all of them in one day."],
    ['Explains what happens at the door.', "marge:0 You find out what they need, and you show them the right brush. If they like it, they sign an order, and we mail them a new one the next day."],
    ['The player would wonder whether she has to carry everything that she sells.', "me: So I don't have to carry all of the brushes with me?"],
    ['Answers it, and hands over the case.', "marge:0 No, just one of each, so that people can try them. That's what this is for."],
    ['Shows the object that the player will fill during the game.', '(She puts a brown leather case on the desk. There are three brushes in it, and six empty pockets.)'],
    ['Names it, and gives the empty pockets a future.', "marge:0 This is your sample case. Don't worry about the empty pockets. You'll be filling those soon enough."],
    ['Gives the player a home.', "marge:0 And this is your key. You're in room four. It's the last red door before the diner."],
    ['Gives the next goal.', "marge:1 But go to the diner first. Dutch is saving you a seat. I think that he wants to say thank you."],
  ],
};

export const SUPPER: StoryScene = {
  id: 'supper', when: 'Thursday evening, in the diner.', goal: 'Have supper with Dutch.', done: 'Dutch hands over the napkin, and the Nearest Door button appears on the map from then on.',
  change: 'The player has a friend here, sees what their help did for him, and gets a first tool from him along with a warning about it.',
  ask: 'What does the Nearest Door button do, and why should you be careful with it?', answer: 'It always goes to the closest house. It gives you a start, but it often leaves a far house for the end.',
  gives: ['Walt', 'Nearest Door'],
  beats: [
    ['He is glad to see the player.', "dutch:1 You came! I told Marge that you would. Sit down, sit down."],
    ['Follows up on the first map.', 'me: Did you catch your bus?'],
    ['Shows the player what their work did for a person.', "dutch:1 I did, with four minutes to spare! I had a hot supper, and I had my shoes off by seven."],
    ['Offers food, says what it is, and names the cook.', "dutch:0 Are you hungry? It's Thursday, so it's meatloaf. Walt! Could we have one more, please?"],
    ['Shows where Walt is, and why the player cannot see him.', '(A hand comes out through the window to the kitchen. It puts down a plate of meatloaf, and then it goes away again.)'],
    ['The player would ask this.', "me: Who's Walt?"],
    ['Explains the hand.', "dutch:0 He's the cook. He's shy, so he stays in the kitchen. I've lived here for years, and I've mostly just seen his hands."],
    ['June wants help with tomorrow.', "me: I start tomorrow. Do you have any advice for me?"],
    ['He is honest about it.', "dutch:0 You've already seen the only trick I know. I go to the closest house, and then I go to the closest one from there."],
    ['Says the catch again, as a joke between them.', "me: But that's how you missed the bus."],
    ['Says how to use it well.', "dutch:1 It is! But it's a place to start. If you don't know what to do, draw my way first, and then look for what's wrong with it. You're good at that part."],
    ['Turns the advice into an object.', '(He writes “Go to the closest one” on a napkin, signs it, and gives it to you.)'],
    ['Gives the next goal.', "dutch:0 There. Now go to bed. You'll be walking all day tomorrow."],
  ],
};

export const MORNING: StoryScene = {
  id: 'morning', when: 'Friday morning, in the office.', goal: 'Get the first map.', done: 'The map opens.',
  change: 'The player knows the two things that every day asks for, and knows what it costs to fail.',
  ask: 'What happens if you walk too far?', answer: 'You lose Standing. When it is gone, the company lets you go.',
  gives: ['Maple Hollow', 'limit', 'Standing', 'Edna'],
  beats: [
    ['Starts the first day.', "marge:1 Good morning! Here's your map. This part of town is called Maple Hollow."],
    ['States the goal of every map.', "marge:0 Five people have sent us cards. You start here, you visit all five of them, and you come back here at the end."],
    ['Says which part is up to the player.', "marge:0 You choose the order. That's the part that you're good at."],
    ['States the limit, and why there is one.', "marge:0 The company pays for your time, so it sets a limit on how many blocks you can walk in a day. You'll see it next to your map."],
    ['The player would ask this.', 'me: What happens if I walk farther than that?'],
    ['Names Standing, and says what happens when it runs out.', "marge:0 You lose some of your Standing. That's how patient the company is with you. You have five, and if you run out, they make me let you go."],
    ['Takes the fear out of it, and explains why the player can start again.', "marge:1 Don't be too afraid of it. They've let Dutch go four times. I always wait until the next morning, and I hire him back."],
    ['Introduces the one house that is different.', "marge:0 One more thing. One of the five is Edna Kowalczyk, on Larch Lane. She sends us a card every month, but she never buys anything."],
    ['The player would ask this.', 'me: Then why do we go?'],
    ['Tells the player that there is a choice to make, and what it costs.', "marge:0 Because she asked us to. She'll offer you coffee. If you stay, it takes a little time, and the company will count that as a few extra blocks."],
    ['Gives a reason to be curious.', "marge:1 I would stay, if I were you."],
  ],
};

export const SALE: StoryScene = {
  id: 'sale', when: 'Friday, at the first house.', goal: 'Sell a brush.', done: 'She signs the order.',
  change: 'The player has done the job once with their own hands. Every “Signed” after this means the same thing.',
  ask: 'How does a sale work?', answer: 'You find out what the person needs, you let them try the right brush, they sign an order, and it comes in the mail.',
  gives: ['order'],
  beats: [
    ['She sent a card, and she has been waiting.', "buyer:0 Are you from the brush company? Thank goodness. You got my card!"],
    ['Shows the problem that has to be solved.', '(She is holding a big soup pot. The bottom of it is burned black.)'],
    ['Says what she needs.', "buyer:0 I burned the rice on Sunday. I've scrubbed this thing every day since then, and it won't come off."],
    ['Points the player at the case.', '(You put your sample case on the step and open it. Which brush will you show her?)'],
    { why: 'The player makes the sale by matching a brush to the problem.', pick: [
      { say: 'The long, thin brush', then: [
        ['Says why it is wrong.', "buyer:0 That one is for bottles, isn't it? It bends when I push on it."],
        { why: 'The player tries again.', pick: [
          { say: 'The short, stiff brush', then: [] },
          { say: 'The big, soft brush', then: [['Says why it is wrong, and the player reaches for the last one.', "buyer:0 Oh, that's lovely and soft. It isn't doing anything to the pot, though. What about that short one?"]] },
        ] },
      ] },
      { say: 'The short, stiff brush', then: [] },
      { say: 'The big, soft brush', then: [
        ['Says why it is wrong.', "buyer:0 Oh, that's lovely and soft. It isn't doing anything to the pot, though."],
        { why: 'The player tries again.', pick: [
          { say: 'The short, stiff brush', then: [] },
          { say: 'The long, thin brush', then: [['Says why it is wrong, and the player reaches for the last one.', "buyer:0 That one bends when I push on it. What about that short one?"]] },
        ] },
      ] },
    ] },
    ['Shows that the right brush works.', '(She scrubs for a minute. A clean, shiny spot comes up in the middle of the black.)'],
    ['Shows how it feels to help somebody.', "buyer:1 Look at that! I can see my face in it!"],
    ['June closes the sale in her own words.', "me: If you'd like one of your own, you can sign here, and it will come in the mail."],
    ['She buys, and she is a person with a sister.', "buyer:1 I'd like two. My sister burns everything."],
    ['Says what was earned, and when the player will see it.', '(She signs the order form. Part of the price is yours, and you will get it when you are back at the Depot.)'],
  ],
};

export const EDNA: StoryScene = {
  id: 'edna', when: 'Friday, at Larch Lane.', goal: 'Have coffee with Edna.', done: 'Edna offers to help, and the player gets their first Leverage.',
  change: 'The player has seen proof that the distances are growing, and has learned that time spent with people is worth something.',
  ask: 'What happened to the fence?', answer: 'It used to cross the whole yard. The yard got wider, so now there is a gap.',
  gives: ['Biscuit', 'Leverage'],
  beats: [
    ['Introduces the dog, who will be here every time.', '(A small dog runs out from under the kitchen table and barks at your shoes.)'],
    ['Says who he is, and gives a reason to come back.', "edna:0 That's Biscuit. He barks at everybody who comes to sell something. He'll stop if you visit often enough."],
    ['Asks about the player.', "edna:0 Sit down, sit down. Marge says that you're new. How do you like it so far?"],
    { why: 'The player says how the first day feels.', pick: [
      { say: 'My feet hurt.', then: [['She takes care of them.', "edna:1 Then you're doing it right. Put them up on that other chair. Nobody will see."]] },
      { say: 'I like meeting people.', then: [['She agrees, which leads to why she writes.', "edna:1 So do I. That's the whole trouble with a quiet street."]] },
    ] },
    ['Asks what Marge left open.', "me: Can I ask you something? Marge says that you send us a card every month, but you never buy a brush."],
    ['Answers it.', "edna:0 I've got plenty of brushes, dear. I don't get many visitors."],
    ['Connects her loneliness to the distances.', "edna:0 My friend Rose used to come through the back gate every morning. It took her one minute. Now it takes her twenty, and she can't manage it."],
    ['Rules out the ordinary explanation.', 'me: Did she move?'],
    ['Says that nobody moved.', "edna:2 No. She's in the same house. Come here, and I'll show you something."],
    ['Shows the evidence.', '(She takes you to the window. There is a wooden fence across the back of the yard. In the middle of it there is a gap as wide as a car.)'],
    ['Says what it used to be.', "edna:0 Mr. Petrie next door built that fence in the fall. It went all the way across. I watched him put in the last board."],
    ['The player would guess this.', 'me: Did some of the boards fall down?'],
    ['Says plainly what happened.', "edna:2 No. He counted them. They're all there. It's the yard. The yard got wider."],
    ['June connects it to the first strange thing.', "me: Something like that happened to my neighbors. They used to be next door, and now they're on the other side of town. Nobody moved them, either."],
    ['The two clues become one question.', "edna:2 Then it isn't only here."],
    ['Lets it sink in, and lets Biscuit decide about the player.', "(Neither of you says anything for a while. Biscuit puts his chin down on your shoe.)"],
    ['Ends warmly, and invites the player back.', "edna:1 Well, look at that. He's made up his mind about you. You'll have to come back now."],
    ['Explains why a friend is useful.', "edna:0 And if you ever need help around here, tell people that you're a friend of mine. I know everybody."],
  ],
};
/** Shown on a card the first time that somebody owes the player a good turn. */
export const LEVERAGE_CARD = { name: 'You have 1 Leverage', text: 'Leverage is how many good turns people would do for you. When somebody likes you, or you do right by them, you gain 1. Later on you can spend it to ask for help, and that help will change the map.' };

export const FINCH: StoryScene = {
  id: 'finch', when: 'Friday evening, in the diner.', goal: 'Hear what Miss Finch wants.', done: 'The player chooses a brush for the case.',
  change: 'The player knows who gives them things, why, and what the things do.',
  ask: 'Why does Miss Finch pay for part of your walking?', answer: 'You show her new brush to people, and she has no time to visit them herself.',
  gives: ['Miss Finch', 'supplier'],
  beats: [
    ['Brings the player back and asks about the day.', "marge:1 You're back! Come and sit with us. There's somebody here who wants to meet you."],
    ['Says who she is, and connects her to the brushes that the player has just sold.', "marge:0 This is Philippa Finch. She makes the brushes that you sold today."],
    ['Says what she needs from the player.', "finch:0 Good evening, dear. You met more customers today than I meet in a year. I am always at the factory."],
    ['Makes the offer.', "finch:0 I have some new brushes, and nobody has seen them yet. I would like you to carry one in your case and show it to people."],
    ['The player would ask this.', 'me: What do I get for carrying it?'],
    ['Explains what every item in the case does.', "finch:1 A sensible question. I will pay for part of your walking. The company will not count that part, so your walk costs you fewer blocks."],
    ['Tells the player how to choose.', "finch:0 Each brush pays for a different part. Read the cards, and choose the one that suits the way you walk."],
  ],
};

export const GOODTURN: StoryScene = {
  id: 'goodturn', when: 'Friday night, in the office. The player had coffee with Edna.', goal: 'Say good night to Marge.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows that visiting pays off later, and that Marge knows something about the fence.',
  ask: 'Why is it worth sitting down with people?', answer: 'They will do you a good turn later.', gives: [],
  beats: [
    ['Shows that what the player did today reached other people.', "marge:1 Edna Kowalczyk called me. She talked about you for ten minutes."],
    ['The player would ask this.', 'me: What did she say?'],
    ['Pays off the dog.', "marge:1 She says that Biscuit likes you. Biscuit doesn't like anybody. He still barks at me."],
    ['Says why visits matter, which is the clue that friends pay off later.', "marge:0 I'm glad that you stayed. People like that will do you a good turn, if you've sat down with them. They'll ring up a neighbor for you, or somebody's nephew runs you across town."],
    ['June brings up what she saw.', "me: She showed me a fence. She says that the yard got wider."],
    ['Shows that Marge is not surprised.', "marge:2 Mr. Petrie's fence. Yes. I know about the fence."],
    ['The player would ask this.', 'me: How can a yard get wider?'],
    ['Promises an answer, so that the player looks forward to it.', "marge:0 It's late, and that's a long talk. Keep your eyes open for a couple of days. Then come and tell me what you've seen, and I'll show you what I've seen."],
    ['Gives the next step.', "marge:0 Go and get some sleep, sweetheart. That was a long first day."],
  ],
};
export const GOODTURN2: StoryScene = {
  id: 'goodturn2', when: 'Friday night, in the office. The player did not stop at Edna’s.', goal: 'Say good night to Marge.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows that the visit was worth more than it cost, and that there will be another chance.',
  ask: 'Why is it worth sitting down with people?', answer: 'They will do you a good turn later.', gives: [],
  beats: [
    ['Shows that what the player did today reached other people.', "marge:0 Edna Kowalczyk called me. She says that you were in a hurry."],
    ['June explains.', "me: I was worried about the limit."],
    ['Forgives it.', "marge:0 I know, and she isn't cross. She'll send another card. But I'll tell you why I would have stayed."],
    ['Says why visits matter, which is the clue that friends pay off later.', "marge:0 People like that will do you a good turn, if you've sat down with them. They'll ring up a neighbor for you, or somebody's nephew runs you across town."],
    ['Gives a reason to look forward.', "marge:0 And they notice things. There's something odd going on with the streets around here. Keep your eyes open for a couple of days, and then come and tell me what you've seen."],
    ['Gives the next step.', "marge:0 Go and get some sleep, sweetheart. That was a long first day."],
  ],
};

export const CHOOSE: StoryScene = {
  id: 'choose', when: 'Saturday morning, in the office.', goal: 'Pick the next day’s work.', done: 'The player clicks on a place on the plan.',
  change: 'The player can see where the week is going and what is at the end of it.',
  ask: 'Who is waiting at the end of the plan?', answer: 'Miss Gokhale, who checks the work and decides whether the player gets a bigger area.',
  gives: ['Miss Gokhale', 'review'],
  beats: [
    ['Rewards the first day with a choice.', "marge:1 Good morning! You got to every house yesterday, so from now on you get to choose where you go."],
    ['Explains the screen.', "marge:0 This is the plan for the next few days. You go from left to right, and you can only go where there's a line."],
    ['Tells the player how to compare.', "marge:0 Point at a place, and it will tell you what's different about it. Some days are harder, and some of them pay better."],
    ['Gives the area an ending.', "marge:0 At the far end is Miss Gokhale. She comes from the company to look over your work. We call that your review."],
    ['The player would ask this.', 'me: What happens if she likes it?'],
    ['Gives the larger goal.', "marge:0 Then they give you the whole county, and something with wheels to get around it. She's stricter than I am, so try to have a few things in your sample case before you meet her."],
  ],
};

export const SUPPLIERS: StoryScene = {
  id: 'suppliers', when: 'Saturday evening, in the diner.', goal: 'Meet the other suppliers.', done: 'The player chooses a second item.',
  change: 'The player knows that everybody who offers something at supper wants the same thing that Miss Finch wanted.',
  ask: 'Who are the people at supper?', answer: 'They make other things, and they want the player to show them to customers.',
  gives: [],
  beats: [
    ['Explains why there are more people tonight.', "marge:1 You're popular! Miss Finch told her friends about you, and they've all come to supper."],
    ['Says who they are, and that it is the same bargain.', "marge:0 They make all kinds of things, not only brushes. But it's the same bargain. You carry something of theirs, and they pay for part of your walking."],
    ['Tells the player what to do with six pockets.', "marge:0 You've got six pockets in that case, so you can take one every night. Try to pick things that help each other."],
  ],
};

export const TOBY: StoryScene = {
  id: 'toby', when: 'Saturday night, in the office.', goal: 'Meet the young man on the floor.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows what money is for, and wonders about Toby.',
  ask: 'What can you do at the Commissary?', answer: 'Spend money on things for the case, or have something in the case improved.',
  gives: ['Toby', 'Commissary'],
  beats: [
    ['Shows a new person in the middle of something.', '(A young man is sitting on the office floor. There are brushes all around him, in rows.)'],
    ['Says who he is and what he does here.', "toby:1 Hi! You're {name}! I'm Toby. I look after the supply room."],
    ['Asks about what the player can see.', 'me: What are you doing with those?'],
    ['Shows what he is like: eager, and new at everything.', "toby:0 Counting them. I've counted them four times, and I've gotten four different numbers. I think I'm sitting on one."],
    ['Names the shop, and says what money is for.', "toby:0 We have a little store here. Marge calls it the Commissary. You can spend your money there, if it's on your way."],
    ['The player would ask this.', 'me: What do you sell?'],
    ['Says what the shop does.', "toby:0 Things for your sample case, mostly. And if you've already got something good, I can work on it and make it better."],
    ['June asks about him.', 'me: Have you worked here long?'],
    ['Opens a question about Toby that the game comes back to.', "toby:2 I don't know. That's a funny thing. I remember starting here, but I don't remember where I was before that."],
    { why: 'The player chooses how to take it.', pick: [
      { say: 'Does that bother you?', then: [['Shows how he feels about it.', "toby:0 Sometimes, at night. In the daytime I'm pretty busy."]] },
      { say: 'I think you are sitting on one.', then: [['Pays off the joke.', "toby:1 I am! Forty-one! That's the right number! Thank you!"]] },
    ] },
  ],
};

export const GERALD: StoryScene = {
  id: 'gerald', when: 'The third day of visits.', goal: 'Help a man find out where he is.', done: 'June writes his new address on the map.',
  change: 'The player has seen the strange thing happen to somebody overnight, and has done the first useful thing about it.',
  ask: 'What happened to Gerald Ames?', answer: 'His house moved about two miles during the night, with him in it, and nobody moved it.',
  gives: ['Gerald Ames'],
  beats: [
    ['He starts with something ordinary, and it is the wrong answer.', "me: This is Orchard Road."],
    ['Says why that is a problem.', "gerald:2 Orchard Road. Oh, dear. I live on Cutler Street."],
    ['The player would guess this.', 'me: Are you visiting somebody?'],
    ['Proves that this is his own house.', "gerald:0 No, this is my house. I'm Gerald Ames. That's my number by the door, twenty-two. That's my chair in the window."],
    ['Says exactly what happened, in order.', "gerald:2 Last night I went to bed on Cutler Street, across from the school. This morning I came out to get the newspaper, and there wasn't any school. There was all this."],
    ['Puts a distance on it.', "(You find Cutler Street on your map. It's on the other side of town, almost two miles away.)"],
    ['Says it out loud, so that nobody can miss it.', "me: Your whole house moved two miles while you were asleep?"],
    ['Shows how strange it is, through small ordinary things.', "gerald:0 I know how it sounds. But nothing fell off the shelves. There was still ice in my glass."],
    { why: 'The player asks the question that they have.', pick: [
      { say: 'Did you feel anything?', then: [['Nothing happened that anybody could notice.', "gerald:0 Nothing at all. I slept very well."]] },
      { say: 'Have you told anybody?', then: [['Shows that the ordinary world has no answer.', "gerald:0 I telephoned the city. The woman told me to look at my mail and check my address."]] },
    ] },
    ['June connects it to what she has already seen.', "me: Something like this happened to my neighbors. They used to be next door, and now they're across town."],
    ['Shows what it means to him to be believed.', "gerald:1 Then I'm not losing my mind?"],
    ['June believes him.', "me: I don't think so. I think that something is wrong with the town."],
    ['Says what is at stake for a person like him.', "gerald:2 The trouble is that nobody knows where I am. My office doesn't, and my mother doesn't. How would anybody find me?"],
    ['June does something about it. This is what the job turns out to be.', "me: I'll put you on our map. Then somebody will always know where to look."],
    ['He is grateful.', "gerald:1 Would you do that? That's very kind of you. Thank you."],
  ],
};

export const WALLMAP: StoryScene = {
  id: 'wallmap', when: 'The evening of the third day of visits, in the office.', goal: 'Get the answer that Marge promised.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows what is wrong with the world and why their skill matters. They do not know the cause, and neither does anybody else.',
  ask: 'Why does it matter that somebody finds the short way?', answer: 'Places are getting farther apart, people stop visiting, and a place that nobody visits can be lost.',
  gives: ['getting farther apart'],
  beats: [
    ['Keeps the promise from the first night.', "marge:0 It's been a few days. Tell me what you've seen."],
    ['June puts the clues in a row.', "me: {clues}"],
    ['Shows that she believes it.', "marge:2 Come over here, sweetheart. I want you to read something to me."],
    ['Shows the evidence that she has collected.', '(She turns on the lamp by the wall map. There are small numbers next to every street. Most of them have been crossed out, and new ones have been written beside them.)'],
    ['Explains what the numbers are.', "marge:0 I measure them again every January. Read me the numbers for Larch Lane."],
    ['The player hears the street growing.', "me: Nine blocks. Then ten. Then twelve. Then fifteen."],
    ['Says it plainly.', "marge:0 It's all of them. Every street on this map is getting longer, and everybody on it is getting farther apart."],
    { why: 'The player asks the question that they have.', pick: [
      { say: 'Why is it happening?', then: [['Keeps the cause a mystery, honestly.', "marge:2 I don't know. I've asked everybody that I can think of, and nobody knows."]] },
      { say: "Why doesn't anybody notice?", then: [['Explains why the world looks normal.', "marge:0 It happens slowly, most of the time. The walk to the store takes longer, and people think that they're getting old."]] },
    ] },
    ['Says what is at stake.', "marge:0 When a friend gets too far away, you stop visiting. And if nobody visits a place for long enough, you can't find it anymore."],
    ['Makes that real.', "(She puts her finger on an empty space in the corner of the map. A street name has been erased there.)"],
    ['Makes that real.', "marge:2 That was Pell Street. Nobody went there for two years. I had a friend on Pell Street."],
    ['June understands the job for the first time.', "me: So it isn't really about the brushes."],
    ['Says why the player is needed. This is the point of the whole game.', "marge:0 The brushes are how you get in the door. Somebody has to keep going to see these people. And it has to be somebody who can find the short way, because there is more ground to cover every year."],
    ['Ends the day and gives the player a reason to go on.', "marge:1 That's you. Now go to bed. There are more houses tomorrow, and I'd like to keep them."],
  ],
};

/** What June has seen by then. It depends on whose door the player stayed at. */
export const clues = (fence: boolean, gerald: boolean) => `My neighbors' house used to be next door, and now it's across town. ${fence ? "There's a fence that doesn't reach across the yard anymore. " : ''}${gerald ? 'And I met a man whose house moved while he was asleep.' : 'And I saw a man standing outside his own house, asking what street he was on.'}`;

export const GUS: StoryScene = {
  id: 'gus', when: 'The evening of the fifth day of visits, behind the motel.', goal: 'Meet the mechanic.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows where a vehicle will come from after the review.',
  ask: 'When do you get something to drive?', answer: 'After the review, from Gus.', gives: ['Gus'],
  beats: [
    ['Shows a new person at work.', '(There is a man behind the motel with his head under the hood of a car. He holds out one hand without looking up.)'],
    ['Shows what he is like: busy, and short with words.', "gus:0 Wrench. The small one."],
    ['The player helps before they are introduced.', '(You find the small wrench and put it in his hand.)'],
    ['He looks up and introduces himself.', "gus:0 Thanks. Oh. You're not Toby. I'm Gus. I fix the cars."],
    ['June introduces herself.', "me: I'm {name}. I don't have a car."],
    ['Connects the review to a vehicle.', "gus:0 Not yet. When you pass your review, you come and see me. I'll have two things with wheels, and you can take one."],
    { why: 'The player asks what they want to know.', pick: [
      { say: 'What kind of things?', then: [['Gives something to look forward to.', "gus:0 Maybe a bicycle. Maybe a moped. It depends on what's running that day."]] },
      { say: 'Can you fix the ice machine, too?', then: [['Explains the broken machine that the player can see out front.', "gus:0 I could fix it in ten minutes. But the ice company says that nobody is allowed to touch it except their man, and he never comes."]] },
    ] },
    ['Shows that he has noticed the streets as well.', "gus:0 You'll want the wheels. It used to be six miles to the hardware store. Now it's nine. I check it every time I go."],
  ],
};

/** In the order that a player meets them. */
export const STORY: StoryScene[] = [KNOCK, OFFER, ARRIVE, OFFICE, SUPPER, MORNING, SALE, EDNA, FINCH, GOODTURN, GOODTURN2, CHOOSE, SUPPLIERS, TOBY, GERALD, WALLMAP, GUS];

/** Words that belong to this world. Each one has to be introduced by the scene that is named here before anybody uses it. */
export const LEDGER: [RegExp, string][] = [
  [/Dutch|Vandermeer/, 'knock'], [/\bbrush/i, 'knock'], [/\bMarge\b/, 'offer'], [/Depot/, 'offer'], [/Coleman/, 'offer'], [/sample case/, 'office'], [/pocket/, 'office'], [/\bcards?\b/, 'office'], [/room four/, 'office'],
  [/Walt\b/, 'supper'], [/meatloaf/, 'supper'], [/\blimit\b/, 'morning'], [/Standing/, 'morning'], [/Maple Hollow/, 'morning'], [/Edna|Kowalczyk|Larch Lane/, 'morning'], [/Biscuit/, 'edna'], [/Petrie|\bfence\b/, 'edna'], [/Leverage/, 'edna'],
  [/Finch/, 'finch'], [/Gokhale/, 'choose'], [/\breview\b/, 'choose'], [/Commissary/, 'toby'], [/Toby/, 'toby'], [/Gerald|Ames/, 'gerald'], [/Pell Street/, 'wallmap'], [/\bGus\b/, 'gus'],
];
