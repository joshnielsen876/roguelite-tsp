import type { Line } from './script';

/**
 * The first days, scene by scene.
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
  change: 'The player likes Dutch, knows that June lives with her mother and needs a job, and has a problem to solve for somebody else.',
  ask: 'Why does the man on the step need help?', answer: 'He has four old customers left to see, and his way of choosing the next one makes him miss the last bus home.',
  gives: ['Dutch', 'brushes'],
  beats: [
    ['Says who he is and what he sells.', "dutch:1 Good afternoon! My name is Dutch Vandermeer, and I sell brushes."],
    ['Shows what kind of goods these are, and gives him a voice.', "dutch:0 I've got hairbrushes, and scrub brushes, and a little one that goes inside a bottle. Would you like to see them?"],
    ['Tells the player what June is missing. This is what she wants for the rest of the story.', "me:2 I'd like to see them, but I can't buy anything. The shoe store where I worked closed in January, and I'm still looking for another job."],
    ['Shows that he is kind.', "dutch:0 Oh, I'm sorry to hear that. Then I won't try to sell you anything."],
    ['Gives him a reason to stay. It also shows that this work is done on foot, all day.', "dutch:0 But would you mind if I sat down on your step for a minute? I've been walking since eight o'clock."],
    { why: 'The player decides how to treat a tired stranger. Being kind to people at a door is what the game is about.', pick: [
      { say: "Of course. I'll get you some water.", then: [
        ['Shows that he was thirsty and that the kindness mattered.', '(You bring him a glass of water, and he drinks all of it.)'],
        ['He thanks the player.', "dutch:1 Thank you. That's the nicest thing that anybody has done for me all day."],
      ] },
      { say: 'Is this how you get people to buy a brush?', then: [
        ['He enjoys being teased, so the player may do it again.', "dutch:1 It would be a good trick, wouldn't it? No, this is only how I rest my feet."],
      ] },
      { say: 'Stay as long as you like. I sold shoes, so I know tired feet.', then: [
        ['Uses what June is good at, and lets the two of them become friends.', "dutch:0 Then you can tell me the truth. How bad are these?"],
        ['Shows that she knows her work and that she is honest.', "me: They're good shoes. They were better about five hundred miles ago."],
      ] },
    ] },
    ['Points at the thing that the player has already noticed in his portrait.', "me: Why do you have a pair of shoes around your neck?"],
    ['Answers it, and shows that he is an experienced walker.', "dutch:0 Those are my dry ones. If these get wet, I change. You can walk all day if your feet are dry."],
    ['Brings out the map, which is the thing the player will use for the rest of the game.', '(He takes a folded map out of his coat, and he sighs.)'],
    ['States his problem: how much is left, and the deadline.', "dutch:0 I've still got four houses to visit today, and the last bus goes at six o'clock. It stops right here, in front of your house."],
    ['Tells the player who June lives with, and makes the deadline personal.', "me: I know. My mother drives it. I live here with her."],
    ['He sees a chance.', "dutch:1 Your mother drives the six o'clock? Do you think that she would wait for me?"],
    ['Shows what her mother is like before the player meets her.', "me: She doesn't wait for anybody. She hasn't been late in nineteen years."],
    ['Shows that this happens to him often, so there is something to fix.', "dutch:0 No, she didn't wait for me yesterday. I had to walk home in the dark."],
    ['The player would ask why he goes to these houses and passes all of the others.', "me:2 Couldn't you skip a few houses? There must be a hundred on this side of town."],
    ['Explains why it has to be these four.', "dutch:0 I only go to the ones on my list. These four people each bought a brush from us two years ago. A brush wears out in about two years, so I go back and ask if they'd like a new one."],
    ['Explains why he knocked on a door that is not on the list.', "dutch:1 You're not on my list at all. I just liked the look of your step."],
    ['The player would ask this.', 'me: So how do you decide which of the four to visit first?'],
    ['Describes the simplest way to choose. The player will see it fail in a moment.', "dutch:0 I go to the closest one. When I'm finished there, I go to the closest one from there. I've always done it that way."],
    ['Says plainly what goes wrong with it, so that the map can prove it.', "dutch:0 The trouble is that there's always one left at the end, and it's always a long way from everything else."],
    ['June offers to help. The player now has a goal.', 'me: Could I look at the map?'],
    ['Says what success would mean to him.', "dutch:1 Please do. Here's a pencil. If you can find a shorter way, I might even be standing here when your mother comes."],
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
  change: 'The player has been told that they are good at something and has been offered a job for it. They have also seen one small thing that does not add up.',
  ask: 'What was odd about the Colemans?', answer: 'June remembers them living next door, and now there is an empty field beside her house and the Colemans are on the far side of the map.',
  gives: ['Marge', 'the Depot'],
  beats: [
    ['Tells the player how well they did, in the units they just used.', "dutch:1 Let me see that. You saved me {saved} blocks! I'm going to make that bus!"],
    ['He is curious, so the player can put the trick into words.', 'dutch:0 How did you do that?'],
    { why: 'The player says aloud what they just learned.', pick: [
      { say: 'I looked at all of the houses before I picked the first one.', then: [['Repeats the lesson and connects it to his own habit.', "dutch:0 All of them, before you even start. I've been doing this since 1934, and I just start walking."]] },
      { say: "I tried to go around in a circle, so you wouldn't have to double back.", then: [['Repeats the lesson and connects it to his own habit.', "dutch:0 In a circle. I've been doing this since 1934, and I've been going back and forth the whole time."]] },
      { say: "I live with a bus driver. It's all that we talk about.", then: [['Rewards the joke, and explains where June got the talent.', "dutch:1 Then I should have knocked on this door thirty years ago!"]] },
    ] },
    ['June notices something on the map.', "me:2 There's a mistake here, though. You've got the Colemans all the way over on this side."],
    ['He is sure of it, and he is cheerful about it.', "dutch:0 That's where they live. Twelve Alder Road, with the green roof."],
    ['Says exactly what does not add up.', "me:2 The green roof is right. But they live next door to us. I used to hear their radio from this step."],
    ['Shows the player something that they can puzzle over.', "(You both look. There is a wide, grassy field beside your house. You try to remember how long it has been there.)"],
    ['Explains how June missed it. She has not had a reason to go that way.', "me:2 I suppose that I haven't been over there since the summer."],
    ['He finds an ordinary reason, the way that everybody does. The player may not be so sure.', "dutch:1 I do that all the time! I look up, and I could swear that somebody has moved the street."],
    ['Ends the subject and turns to the thing that he cares about.', "(He folds up the map and gets to his feet. Then he stops and looks at you.)"],
    ['Offers the job, and says why June would be good at it.', "dutch:0 You need a job, and you're better at this than I am. The woman who runs our office is named Marge, and she's looking for somebody."],
    ['June has a doubt that the player would share.', "me:2 I've never sold anything except shoes."],
    ['Answers the doubt.', "dutch:1 I'd never sold anything at all when I started. You'll meet nice people, and you get to be outdoors."],
    ['The obvious question. Nobody takes a job without asking it.', 'me: What does it pay?'],
    ['Says how the player earns money in this game.', "dutch:0 You get a share of whatever you sell. If somebody buys a thing for five dollars, one of those dollars is yours. And they give you a room, for free."],
    ['Says what the player is thinking: June already has a home.', "me: I've got a room. I've had the same one since I was five."],
    ['Gives June a reason to go that has nothing to do with money.', "dutch:0 That's a good long time to have a room."],
    ['Introduces the home base, its name, and what it is for.', "dutch:0 The company has an old motel out on the county road, and all of us live there. We call it the Depot. There's a diner, and there's somebody to talk to when you get home."],
    { why: 'The player answers in their own way. Every answer leads to a talk with June’s mother.', pick: [
      { say: 'I would have to talk to my mother first.', then: [['He respects that.', "dutch:0 Of course you would. I'd better talk to her myself. I'm about to get on her bus."]] },
      { say: 'When could I start?', then: [['He is pleased, and points at the person who has to hear it first.', "dutch:1 On Friday! But tell your mother before I do. I'm about to get on her bus."]] },
      { say: 'Do I have to wear shoes around my neck?', then: [['Rewards the joke.', "dutch:1 Not for the first year. Talk it over with your mother. I'm about to get on her bus."]] },
    ] },
    ['Gives the next step.', "(He writes the address of the motel on the back of an envelope, and he hurries off down the street with your map.)"],
  ],
};

export const MOTHER: StoryScene = {
  id: 'mother', when: 'That evening, on the front step.',
  goal: 'Tell June’s mother about the job.', done: 'Her mother says that she will drive June there.',
  change: 'The player knows who June is leaving behind, why she is allowed to go, and that somebody at home will miss her.',
  ask: 'Why does June take the job?', answer: 'She has been stuck at home since January, she is good at finding the way, and her mother wants her to have her own start.',
  gives: ['June’s mother'],
  beats: [
    ['Shows who she is, and that she has been to work.', '(Your mother comes up the walk at a quarter to eight. She still has her cap on.)'],
    ['Shows that the player’s route worked, from the other side.', "mother:0 A man got on my bus tonight with a pair of shoes around his neck. He was four minutes early."],
    ['June is proud of it.', "me: That's Dutch! I helped him with his map."],
    ['Shows what Dutch is like when the player is not there.', "mother:1 I know you did. He told the whole bus. There were three people on it, and one of them was asleep."],
    ['Says what June has to talk about.', "me: He says that there's a job."],
    ['Shows that she has already heard everything, and has not made up June’s mind for her.', "mother:0 He told me that, too. He told me about the job, and the motel, and what they have for supper on Thursdays. What do you think?"],
    { why: 'The player says what is holding June back, or what is not.', pick: [
      { say: 'I think that I could be good at it.', then: [['Agrees, and shows how well she knows June.', "mother:1 When you were six, you told me that I was driving the Elm Street loop backwards. You were right, too. It saved me four minutes."]] },
      { say: "I don't know anything about brushes.", then: [['Answers it with something true about her daughter.', "mother:0 You didn't know anything about shoes, either. You just liked the people who came in."]] },
      { say: 'Who would make your supper?', then: [['Lets her tease June, so the goodbye is not too heavy.', "mother:1 I would! I've been eating your cooking since January. I could use the rest."]] },
    ] },
    ['June asks what she is really worried about.', "me:2 Would you be all right here, by yourself?"],
    ['Tells the player that she did this herself once.', "mother:2 I was thirty-three when I asked for that bus. You were five. Everybody told me that a woman couldn't do it, and that I'd be home again in a week."],
    ['June wants to know how she managed.', 'me: What did you do?'],
    ['Gives advice that is true of her job, of this one, and of the game.', "mother:0 I learned the way around. After that, it was just people."],
    ['June remembers the thing that did not add up.', "me:2 Mom, do the Colemans still ride with you?"],
    ['Adds one detail to the puzzle, and she has an ordinary reason for it, too.', "mother:0 Every Friday. They get on six stops after ours. I suppose that they like the walk."],
    ['June does not say anything, and neither does the game.', "(You look at the field beside the house. Your mother is looking at her watch.)"],
    ['Settles it, and gives the player the next step.', "mother:0 My bus goes right past that motel. I'll take you on Thursday. Pack your good shoes, and I'll make you two sandwiches."],
    ['June asks what the player would ask.', 'me: Why two?'],
    ['Shows that she liked Dutch, and sends something along for him.', "mother:1 One of them is for that man. He looked hungry."],
  ],
};

/** The bus ride, told without a picture of it. */
export const RIDE: StoryScene = {
  id: 'ride', when: 'Thursday, on the bus.', goal: 'Say goodbye.', done: 'The bus drives away.',
  change: 'The player has seen the one time that June’s mother ran late.',
  ask: 'What was unusual about the goodbye?', answer: 'Her mother is never late, and she was late for this.', gives: [],
  beats: [
    ['Shows how June travels, and keeps her mother’s promise.', '(On Thursday you sit in the seat right behind your mother, with your suitcase on your knees. It rains the whole way.)'],
    ['Sets up what she does next.', "mother:0 Here we are. You've got one minute. I have a schedule."],
    ['Shows what she would never say.', '(She gets out of her seat and hugs you, and she holds on for three.)'],
    ['Leaves the door open.', "mother:2 Now I'm late. Go on. You know where to find me."],
  ],
};

export const ARRIVE: StoryScene = {
  id: 'arrive', when: 'Thursday evening.', goal: 'Get to the office.', done: 'The player walks through the office door.',
  change: 'The player has moved around for the first time and has seen the whole home base.',
  ask: 'Where are you supposed to go?', answer: 'To the office, where the light is on.', gives: [],
  beats: [
    ['Says where this is, using the name that the player already knows.', '(The bus drives off. This is the motel that Dutch told you about.)'],
    ['Says what to do next.', '(There is a light on in the office, at the left end. Marge should be in there.)'],
  ],
};

export const OFFICE: StoryScene = {
  id: 'office', when: 'Thursday evening, in the office.', goal: 'Find out what the job is.', done: 'Marge puts the empty sample case on the desk.',
  change: 'The player understands why the houses are on the map, why somebody has to go there in person, and why the goods come by mail.',
  ask: 'If people already want a brush, why does somebody visit them?', answer: 'They have only seen a picture. They want to try it before they pay. If they like it, they sign an order and get a new one in the mail.',
  gives: ['order card', 'sample case'],
  beats: [
    ['Welcomes the player and shows that she already knows who they are.', "marge:1 Come in out of the rain! You must be {name}. Dutch has been talking about you for two days."],
    ['Says who she is.', "marge:0 I'm Marge. I run the office. He says that you looked at his map for five minutes, and he was early for his bus."],
    { why: 'The player answers a compliment.', pick: [
      { say: 'He looked like he needed some help.', then: [['Agrees, and says why that matters to her.', "marge:0 He does. He's a good salesman, but he walks twice as far as he needs to. I could use somebody who doesn't."]] },
      { say: 'He told a whole bus about it, too.', then: [['Shows that everybody here is fond of him.', "marge:1 He would. He told the mailman, and he told the man who came to read the meter."]] },
      { say: "I'm soaking wet. Is there a towel?", then: [['Shows how she looks after people.', "marge:0 There's one on the hook behind you. Look at you! Sit down by the heater, and I'll talk while you drip."]] },
    ] },
    ['Asks what the player wants to know.', 'me: What exactly would I be doing?'],
    ['She shows instead of only telling.', '(She opens a drawer. It is full of small white cards, and every one has been filled out by hand.)'],
    ['Explains where the houses on the map come from.', "marge:0 We put advertisements in the magazines. There's a picture, and under it, it says, “Would you like to try one? Mail us this card.” These are the people who would."],
    ['The player would ask this.', "me: If they want one, why don't they just buy it?"],
    ['Explains why somebody has to go in person.', "marge:0 They've only seen a picture. Would you pay five dollars for something that you've never held? People want to try it on their own dirty pan first."],
    ['June works out the job in her own words.', 'me: So I bring one to them, and they try it.'],
    ['Explains the rest of the sale.', "marge:0 That's it. It doesn't cost them anything to try. If they like it, they sign an order, and the factory mails them a new one."],
    ['The player would wonder about this.', "me: Why don't I just sell them the one that I brought?"],
    ['Answers it, so that the case makes sense.', "marge:1 Then you'd have nothing to show at the next house!"],
    ['Connects this to Dutch’s list, so that both ways of finding customers fit together.', "marge:0 Dutch looks after our old customers. You'll have the new ones. I mark the cards on a map every morning, and you visit all of them in one day."],
    ['Shows the object that the player will fill during the game.', '(She lifts a brown leather case onto the desk and turns it around to face you.)'],
  ],
};

/** The first look at the sample case. The player hears about each brush and tries it, and then chooses the one that they would like to sell. */
export const CASE: StoryScene = {
  id: 'case', when: 'Thursday evening, at Marge’s desk.', goal: 'Choose the first thing to sell.', done: 'One pocket of the case is filled.',
  change: 'The player has tried the goods, believes in one of them, and owns a case with room for more.',
  ask: 'What is the sample case for?', answer: 'It holds one of each thing that you sell, so that people can try it. It has six pockets, and you begin with one.',
  gives: ['pocket'],
  beats: [
    ['Names the thing on the desk.', "marge:0 This is your sample case. One of everything that you sell goes in here."],
    ['Says what the player sees.', "me: There isn't anything in it."],
    ['Explains the empty pockets and starts the choice.', "marge:0 Not yet. You start with one thing, and you get good at it. I've got three brushes here. Try them, and pick the one that you'd buy yourself."],
  ],
};
/** What Marge does with each brush. `took` is what she says when the player chooses it. */
export const FIRST_THREE: { id: string; line: string; try: Beat[]; took: Beat[] }[] = [
  { id: 'hearth', line: 'For ashes, soot, and burned pots.',
    try: [
      ['Makes a mess that the brush will have to fix.', '(Marge picks up a full ashtray and tips it out on her own desk.)'],
      ['Says what the player is thinking.', 'me: You just did that to your own papers!'],
      ['Shows that she trusts it.', "marge:1 I do it for everybody. Now watch."],
      ['Shows the brush working.', '(She makes one slow pass. The ashes roll up ahead of the bristles, and there is no smear behind them.)'],
      ['Says why it works, and what else it is for.', "marge:0 That's horsehair. It's stiff enough for a burned pot, and it won't leave a scratch. I've had this one for eleven years."],
    ],
    took: [['Agrees with the choice.', "marge:1 Everybody burns something sooner or later. You'll do well with that."]] },
  { id: 'bottle', line: 'For anything that your hand does not fit into.',
    try: [
      ['Shows a problem that everybody has had.', '(Marge takes a milk bottle off the windowsill. There is a gray ring around the bottom of it.)'],
      ['Makes the player imagine it.', "marge:0 That's been there since Sunday. Smell it."],
      ['Says what the player is thinking.', "me: I'd rather not."],
      ['Shows the brush working.', '(She pushes the brush down the neck and twists it twice. The glass squeaks.)'],
      ['Gives the player a way to remember it.', "marge:1 Hear that? If it squeaks, it's clean. There's a baby in every third house, and every one of them drinks out of a bottle."],
    ],
    took: [['Agrees with the choice.', "marge:1 The mothers will love you. Let them do the squeak themselves."]] },
  { id: 'lint', line: 'For coats, sofas, and people with a cat.',
    try: [
      ['Shows a problem that the player can see.', '(Marge holds up a navy blue coat. It is covered in white hair.)'],
      ['Connects it to somebody that the player knows.', "marge:0 This is Dutch's good coat. He sat next to a dog on the bus."],
      ['Shows the roller working.', '(She rolls it once down the sleeve. It leaves a clean blue stripe.)'],
      ['The player wants to do it, too.', 'me: Can I do the other sleeve?'],
      ['Explains why it sells.', "marge:1 You see? Everybody wants to do the other sleeve. You hardly have to say a word."],
    ],
    took: [['Agrees with the choice.', "marge:1 Take Dutch's coat with you, too. You can finish the back."]] },
];
export const KEY: StoryScene = {
  id: 'key', when: 'Thursday evening, in the office.', goal: 'Get a room.', done: 'June has a key.',
  change: 'The player has a home here, and somebody is waiting for them.', ask: 'Where do you go next?', answer: 'To the diner, where Dutch is saving a seat.', gives: ['room four'],
  beats: [
    ['Gives the empty pockets a future.', "marge:0 That leaves you five more pockets. You'll be filling those soon enough."],
    ['Gives the player a home.', "marge:0 And this is your key. You're in room four. It's the last red door before the diner."],
    ['Gives the next goal.', "marge:1 But go to the diner first. Dutch is saving you a seat."],
  ],
};

export const SUPPER: StoryScene = {
  id: 'supper', when: 'Thursday evening, in the diner.', goal: 'Have supper with Dutch.', done: 'Dutch hands over the napkin, and the Nearest Door button appears on the map from then on.',
  change: 'The player has a friend here, sees what their help did for him, and gets a first tool from him along with a warning about it.',
  ask: 'What does the Nearest Door button do, and why should you be careful with it?', answer: 'It always goes to the closest house. It gives you a start, but it often leaves a far house for the end.',
  gives: ['Walt', 'Nearest Door'],
  beats: [
    ['He is glad to see the player.', "dutch:1 You came! I told Marge that you would. Sit down, sit down."],
    ['Keeps her mother’s promise.', "me: My mother sent you a sandwich."],
    ['Shows how he felt about being early, and that he remembers her.', "dutch:1 She did? She wouldn't even let me finish my story! What kind is it?"],
    ['Answers him.', 'me: Egg.'],
    ['Shows that he is won over.', "dutch:1 Then she can drive off without me any time that she likes."],
    ['Offers food, says what it is, and names the cook.', "dutch:0 I'll save it for tomorrow. It's Thursday, so tonight it's meatloaf. Walt! Could we have one more, please?"],
    ['Shows where Walt is, and why the player cannot see him.', '(The metal shutter over the counter goes up, about as high as a plate. A hand slides out some meatloaf, and the shutter comes down again.)'],
    ['The player would ask this.', "me: Who's Walt?"],
    ['Makes Walt a small mystery that everybody here has gotten used to.', "dutch:0 He's the cook. He never comes out, and he never puts that shutter all the way up. I've lived here for years, and I've only ever seen his hands."],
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
  change: 'The player knows the two things that every day asks for, and knows exactly what it costs to fail.',
  ask: 'What happens if you walk too far?', answer: 'You lose Standing, one shoe at a time. When all five are gone, the company lets you go.',
  gives: ['Maple Hollow', 'limit', 'Standing', 'Edna'],
  beats: [
    ['Starts the first day.', "marge:1 Good morning! Here's your map. This part of town is called Maple Hollow."],
    ['States the goal of every map.', "marge:0 Five people have sent us cards. You start here, you visit all five of them, and you come back here at the end."],
    ['Says which part is up to the player.', "marge:0 You choose the order. That's the part that you're good at."],
    ['Explains who pays for the walking, and connects it to the free room.', "marge:0 Now, the company pays for your walking. It pays by the block, the way that it would pay a truck driver for gas. That's what takes care of your room and your suppers."],
    ['The player would think of this.', "me: Then I should walk as far as I can!"],
    ['Explains the limit.', "marge:1 That's what Dutch said. No, they'll only pay for a sensible walk. I work out how many blocks that is, and that's your limit for the day. It's written next to your map."],
    ['The player would ask this.', "me: What if I go over it?"],
    ['Shows Standing as an object.', "(She takes a card out of a box. It has your name on it, and under your name there are five little red shoes.)"],
    ['Names Standing, and says how it is lost.', "marge:0 This is your Standing. Everybody starts with five shoes. If you go a little bit over, I have to cross out one. If you go a long way over, I cross out two, or even three."],
    ['The player would ask this.', "me: What happens when they're all crossed out?"],
    ['Says what it costs to fail, and why the player can start again.', "marge:0 The company makes me let you go. They've let Dutch go four times. I always wait until the next morning, and then I hire him back."],
    ['Introduces the one house that is different.', "marge:0 One more thing. One of the five is Edna Kowalczyk, on Larch Lane. She sends us a card every month, but she never buys anything."],
    ['The player would ask this.', 'me: Then why do we go?'],
    ['Tells the player that there is a choice to make, and what it costs.', "marge:0 Because she asked us to. She'll offer you coffee. If you stay, you'll be there a while, and I have to put the time down as a couple of extra blocks."],
    ['Gives a reason to be curious.', "marge:1 I would stay, if I were you."],
  ],
};

/** The scene that goes with the brush that the player chose. */
const sale = (id: string, problem: Beat[], proof: Beat[]): StoryScene => ({
  id: 'sale', when: `Friday, at the first sale. The player chose the ${id === 'hearth' ? 'Hearth Brush' : id === 'bottle' ? 'Bottle Brush' : 'Lint Roller'}.`, goal: 'Sell something.', done: 'She signs the order.',
  change: 'The player has done the job once with their own hands. Every “Signed” after this means the same thing.',
  ask: 'How does a sale work?', answer: 'Somebody has a problem, you let them try what is in the case, they sign an order, and it comes in the mail.',
  gives: ['order'],
  beats: [
    ['She sent a card, and she has been waiting.', "buyer:0 Are you from the company? Thank goodness. You got my card!"],
    ...problem,
    { why: 'The player finds out what works on a real person. No answer loses the sale, because the point is to learn what to do.', pick: [
      { say: '“May I show you how it works?”', then: [['She would rather do it herself, which is how these things sell.', "buyer:0 No, give it here. If it only works when you do it, it's no good to me."]] },
      { say: 'Hand it to her, and say nothing.', then: [['The player has remembered what Marge did.', "buyer:0 Oh! You're just going to let me try it? The last fellow talked for an hour."]] },
      { say: '“It costs five dollars.”', then: [['Shows why the price comes last.', "buyer:0 Honey, it could cost five cents. I don't know if it works yet. Let me see it."]] },
    ] },
    ...proof,
    ['June closes the sale in her own words.', "me: If you'd like one of your own, you can sign here, and it will come in the mail."],
    ['She buys, and she is a person with a sister.', "buyer:1 I'd like two. My sister needs one even more than I do."],
    ['Says what was earned, and when the player will see it.', '(She signs the order form. Part of the price is yours, and you will get it when you are back at the Depot.)'],
  ],
});
export const SALES: Record<string, StoryScene> = {
  hearth: sale('hearth', [
    ['Shows the problem that has to be solved.', '(She is holding a big soup pot. The bottom of it is burned black.)'],
    ['Says what she needs.', "buyer:0 I burned the rice on Sunday. I've scrubbed this thing every day since then, and it won't come off."],
  ], [
    ['Shows that the brush works.', '(She scrubs for a minute. A clean, shiny spot comes up in the middle of the black.)'],
    ['Shows how it feels to help somebody.', "buyer:1 Look at that! I can see my face in it!"],
  ]),
  bottle: sale('bottle', [
    ['Shows the problem that has to be solved.', '(There are nine baby bottles lined up on the rail behind her. Every one of them is cloudy.)'],
    ['Says what she needs.', "buyer:0 My sister is bringing the twins at noon, and these have been in the attic since I don't know when. I can't get my hand in them."],
  ], [
    ['Shows that the brush works.', '(She gives the first one two twists. It squeaks. She holds it up, and the sun comes straight through it.)'],
    ['Shows how it feels to help somebody.', "buyer:1 Did you hear that? It squeaked! Hand me another one."],
  ]),
  lint: sale('lint', [
    ['Shows the problem that has to be solved.', '(She is holding a black dress at arm’s length. A cat has been asleep on it, for a long time.)'],
    ['Says what she needs.', "buyer:0 There's a wedding at two o'clock. I've got one good dress, and he's got the whole house to lie down in, and look!"],
  ], [
    ['Shows that the roller works.', '(She rolls it from the shoulder to the hem. It leaves a clean black stripe, and she does the next one without stopping.)'],
    ['Shows how it feels to help somebody.', "buyer:1 It looks new! I might make it to that wedding after all."],
  ]),
};

export const EDNA: StoryScene = {
  id: 'edna', when: 'Friday, at Larch Lane.', goal: 'Have coffee with Edna.', done: 'Edna offers to help, and the player gets their first Leverage.',
  change: 'The player has made a friend, and has learned that time spent with people is worth something.',
  ask: 'Why does Edna send a card every month?', answer: 'She would like some company. Her friend Rose says that the walk is too far for her now.',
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
    ['Gives her loneliness a name.', "edna:0 My friend Rose used to come over every morning, and we'd do the crossword. I hardly ever see her now."],
    ['The player would guess this.', 'me: Did the two of you have a fight?'],
    ['Rules it out, and gives an ordinary reason.', "edna:1 With Rose? You couldn't fight with Rose if you tried. No, she says that it's too far to walk. It's her knees, she says."],
    ['The player would ask this.', 'me: Where does she live?'],
    ['Leaves a small thing that does not add up. Edna has not noticed it.', "edna:0 Right behind me, on Birch. I used to be able to see her kitchen light."],
    ['Lets Biscuit decide about the player.', "(Biscuit has stopped barking. He puts his chin down on your shoe.)"],
    ['Ends warmly, and invites the player back.', "edna:1 Well, look at that. He's made up his mind about you. You'll have to come back now."],
    ['Explains why a friend is useful.', "edna:0 And if you ever need help around here, tell people that you're a friend of mine. I know everybody."],
  ],
};
/** Shown on a card the first time that somebody owes the player a good turn. */
export const LEVERAGE_CARD = { name: 'You have 1 Leverage', text: 'Leverage is how many good turns people would do for you. When somebody likes you, or you do right by them, you gain 1. Later on you can spend it to ask for help, and that help will change the map.' };

export const FINCH: StoryScene = {
  id: 'finch', when: 'Friday evening, in the diner.', goal: 'Meet the woman who makes the brush.', done: 'The brush in the case begins to shorten the walk.',
  change: 'The player knows who makes the things in the case, why those people help, and what each thing does on the map.',
  ask: 'Why does Miss Finch pay for part of your walking?', answer: 'You show her brush to people, and that is how she gets new customers.',
  gives: ['Miss Finch', 'supplier'],
  beats: [
    ['Brings the player back and asks about the day.', "marge:1 You're back! Come and sit with us. There's somebody here who wants to meet you."],
    ['Says who she is, and connects her to the thing that the player has just sold.', "marge:0 This is Philippa Finch. She makes the {first} that you sold today."],
    ['She looks at the player the way that a teacher would.', "finch:0 Good evening, dear. I understand that you let the customer hold it. Good. Most people talk."],
    ['Says what she needs from the player.', "finch:0 I am always at the factory. I never see who buys my things. You do. So I would like you to keep it in your case, and show it at every house."],
    ['The player would ask this.', 'me: I was going to do that anyway. Is there something in it for me?'],
    ['Explains what every item in the case does.', "finch:1 A sensible question. The company pays for your walking. If you carry my {first}, I will pay for some of it. Marge won't count that part against your limit."],
    ['Checks the idea, so that nobody can miss it.', "me: So I could walk the same way, and it would count as fewer blocks?"],
    ['Confirms it.', "finch:0 Just so. Have a look at the label. It says which part I pay for."],
  ],
};

export const GOODTURN: StoryScene = {
  id: 'goodturn', when: 'Friday night, in the office. The player had coffee with Edna.', goal: 'Say good night to Marge.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows that visiting pays off later.',
  ask: 'Why is it worth sitting down with people?', answer: 'They will do you a good turn later.', gives: [],
  beats: [
    ['Shows that what the player did today reached other people.', "marge:1 Edna Kowalczyk called me. She talked about you for ten minutes."],
    ['The player would ask this.', 'me: What did she say?'],
    ['Pays off the dog.', "marge:1 She says that Biscuit likes you. Biscuit doesn't like anybody. He still barks at me."],
    ['Says why visits matter, which is the clue that friends pay off later.', "marge:0 I'm glad that you stayed. People like that will do you a good turn, if you've sat down with them. They'll ring up a neighbor for you, or somebody's nephew runs you across town."],
    ['June thinks about what she heard.', "me: She misses her friend Rose."],
    ['Keeps it ordinary, and gives the player a reason to visit again.', "marge:0 I know she does. So you go and have some coffee when you can. It's worth a couple of blocks."],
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
    ['Tells the player what to do with the empty pockets.', "marge:0 You've still got five pockets, so you can take one tonight. Let them show you what they've brought. If you wouldn't buy it yourself, don't carry it."],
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
  id: 'gerald', when: 'The second route, or later.', goal: 'Help a man find out where he is.', done: 'June writes his new address on the map.',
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
    ['June connects it to the first thing that did not add up.', "me: I had neighbors who used to be next door. Now there's a field there, and they're across town."],
    ['Shows what it means to him to be believed.', "gerald:1 Then I'm not losing my mind?"],
    ['June believes him.', "me: I don't think so. I think that something is wrong with the town."],
    ['Says what is at stake for a person like him.', "gerald:2 The trouble is that nobody knows where I am. My office doesn't, and my mother doesn't. How would anybody find me?"],
    ['June does something about it. This is what the job turns out to be.', "me: I'll put you on our map. Then somebody will always know where to look."],
    ['He is grateful.', "gerald:1 Would you do that? That's very kind of you. Thank you."],
  ],
};

export const WALLMAP: StoryScene = {
  id: 'wallmap', when: 'An evening after the player has met Gerald, in the office.', goal: 'Get the answer that Marge promised.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows what is wrong with the world and why their skill matters. They do not know the cause, and neither does anybody else.',
  ask: 'Why does it matter that somebody finds the short way?', answer: 'Places are getting farther apart, people stop visiting, and a place that nobody visits can be lost.',
  gives: ['getting farther apart'],
  beats: [
    ['She has been waiting for somebody to notice.', "marge:0 You've got a look on your face. Tell me what you've seen."],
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

/** What June has seen by then. It depends on who the player has met. */
export const clues = (rose: boolean, gerald: boolean) => `There's a field next to my house where my neighbors used to be. ${rose ? "Edna's friend lives right behind her, and she says that it's too far to walk. " : ''}${gerald ? 'And I met a man whose house moved while he was asleep.' : 'I thought that I was remembering it wrong. I don’t think so anymore.'}`;

/** The first time that a bet is possible. */
export const BET: StoryScene = {
  id: 'bet', when: 'The first morning after the first review, or the first morning of the second route.', goal: 'Hear what Dutch has in mind.', done: 'The bet box is on the map.',
  change: 'The player can choose to make a day harder and be paid for it.', ask: 'What do you risk if you take Dutch’s bet?', answer: 'Your own limit goes down for the day, so it is easier to lose Standing.', gives: ['bet'],
  beats: [
    ['He is up to something.', "dutch:1 There you are! I've been thinking. Walking is a lot more fun when there's something riding on it."],
    ['Makes the offer in numbers.', "dutch:0 I've got five dollars here that says you can't do it with six blocks less out of every hundred. If you can do it with twelve less, I'll make it eleven dollars."],
    ['The player would ask this.', "me: And what do I pay you if I lose?"],
    ['Says what is at risk.', "dutch:0 Nothing! But a bet is a bet. Marge writes down the lower number, and that's your limit for the day. If you go over it, she gets out the pencil."],
    ['The player would want to know this.', 'me: Do I have to?'],
    ['Leaves it up to the player, and says where to find it.', "dutch:1 Never. I'll leave it next to your map every morning. Some days are good for it, and some days aren't."],
  ],
};

/** The way into the county, after the first review. */
export const COUNTY: StoryScene = {
  id: 'county', when: 'The morning after the first review, at a telephone on the county road.', goal: 'Find out what is different here.', done: 'The plan for the county opens.',
  change: 'The player knows that the blocks are longer here, and has heard of the three new things that they will meet one at a time.', ask: 'Why does the player get something to ride?', answer: 'The county is counted in country blocks, and a country block is a lot longer than one in town.', gives: ['the county'],
  beats: [
    ['Shows where this is.', '(There is a telephone on the wall by the toll booths. It starts ringing as you get up to it.)'],
    ['Shows that she is looking after the player from far away.', "marge:1 There you are! I've been ringing that thing on and off for an hour. I got a truck driver. He was very nice."],
    ['Says why the player is here.', "marge:0 So, this is the county. It's farms and little towns. Miss Gokhale wouldn't have sent you if she didn't think that you could do it."],
    ['Keeps the same unit, and explains why the player will want to ride.', "marge:0 I still count your limit in blocks, but these are country blocks. One of those goes from one farm to the next. You could walk it, but you wouldn't thank me."],
    { why: 'The player reacts to the size of it.', pick: [
      { say: 'That sounds like a long way to walk.', then: [['Reminds the player that they have something to ride.', "marge:0 It is, so if you took something from Gus, ride it. For a short hop it's quicker to walk, and you'll do whichever is better."]] },
      { say: 'Is there anything that I should watch out for?', then: [['She has been waiting for that question.', "marge:1 I was hoping that you'd ask."]] },
      { say: 'Who is the truck driver?', then: [['Rewards curiosity with a small, ordinary story.', "marge:0 His name is Earl. He's on his way to see his brother. I know all about the brother."]] },
    ] },
    ['Names two of the new things, and promises help with them.', "marge:0 Some of the bridges have a toll. There's a train, too, and it's cheap if it goes your way. I'll mark them on your map when you get to them."],
    ['Names the third one.', "marge:0 And if a road is full of people, it's a parade. There's always one going on somewhere out there. You can go through, but it's slow."],
    ['The player would ask this.', 'me: What are the parades for?'],
    ['Gives the place some life.', "marge:0 All sorts of things. The fire department, or somebody's hundredth birthday. One of them was for a cow."],
    ['Ends the call and gives the next step.', "marge:1 Have some breakfast first. And call me if you get lost. I like it when the phone rings."],
  ],
};

/** Later in the first weeks, on a second visit to Edna. It is the first real evidence. */
export const FENCE: StoryScene = {
  id: 'fence', when: 'The second route or later, at Edna’s.', goal: 'Look at what Edna has found.', done: 'She shows the gap.',
  change: 'The player has seen proof that the ground itself is getting wider.', ask: 'What happened to the fence?', answer: 'It used to cross the whole yard. Nobody moved a board, and now there is a gap.', gives: ['Mr. Petrie'],
  beats: [
    ['Starts with something that has been bothering her.', "edna:0 I'm glad it's you. I want somebody with good eyes. Come over here to the window."],
    ['Shows the evidence.', '(There is a wooden fence across the back of the yard. In the middle of it there is a gap as wide as a car.)'],
    ['Says what it used to be.', "edna:0 Mr. Petrie next door built that fence in the fall. It went all the way across. I watched him put in the last board."],
    ['The player would guess this.', 'me: Did some of the boards fall down?'],
    ['Says plainly what does not add up.', "edna:2 That's what I said. So he counted them. They're all there."],
    ['June says it out loud, so that nobody can miss it.', "me: Then the fence didn't get shorter. The yard got wider."],
    ['Connects it to Rose.', "edna:2 I keep thinking about Rose. All winter I told her that it was only her knees."],
    { why: 'The player chooses how to help.', pick: [
      { say: "I'm going past Birch Street. I'll knock on her door.", then: [['Shows what a visit is worth.', "edna:1 Would you? Take her the crossword. Tell her that I've left her the easy ones."]] },
      { say: 'Why don’t we both walk over there?', then: [['Shows what a visit is worth.', "edna:1 Now? In these shoes? Well, why not. Get his leash. He'll want to come."]] },
    ] },
    ['Shows that it helped.', '(It takes a while. But when Rose opens the door and sees who it is, she starts to laugh.)'],
  ],
};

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
    ['Says why the player will need it.', "gus:0 You'll want the wheels. The county starts where that road ends, and it goes on for a long way."],
  ],
};

/** In the order that a player meets them. */
export const STORY: StoryScene[] = [KNOCK, OFFER, MOTHER, RIDE, ARRIVE, OFFICE, CASE, KEY, SUPPER, MORNING, SALES.hearth, SALES.bottle, SALES.lint, EDNA, FINCH, GOODTURN, GOODTURN2, CHOOSE, SUPPLIERS, TOBY, GUS, COUNTY, BET, FENCE, GERALD, WALLMAP];

/** Words that belong to this world. Each one has to be introduced by the scene that is named here before anybody uses it. */
export const LEDGER: [RegExp, string][] = [
  [/Dutch|Vandermeer/, 'knock'], [/\bbrush/i, 'knock'], [/\bMarge\b/, 'offer'], [/Depot/, 'offer'], [/Coleman/, 'offer'], [/sample case/, 'office'], [/pocket/, 'case'], [/\bcards?\b/, 'office'], [/room four/, 'key'],
  [/Walt\b/, 'supper'], [/meatloaf/, 'supper'], [/\blimit\b/, 'morning'], [/Standing/, 'morning'], [/Maple Hollow/, 'morning'], [/Edna|Kowalczyk|Larch Lane/, 'morning'], [/Biscuit/, 'edna'], [/Leverage/, 'edna'],
  [/Finch/, 'finch'], [/Gokhale/, 'choose'], [/\breview\b/, 'choose'], [/Commissary/, 'toby'], [/Toby/, 'toby'], [/Gerald|Ames/, 'gerald'], [/Petrie|\bfence\b/, 'fence'], [/\bbets?\b/, 'bet'], [/Pell Street/, 'wallmap'], [/\bGus\b/, 'gus'],
];
