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
    ['Says who he is and what he sells.', "dutch:1 Good afternoon! My name is Dutch Vandermeer, and I sell brushes. I hope that I didn't get you up from anything."],
    ['June puts him at ease, and shows that she is home in the middle of a working day.', "me: No, you didn't. I was only reading the newspaper."],
    ['Shows what kind of goods these are, and gives him a voice.', "dutch:0 Oh, good. Well, I've got hairbrushes, and I've got scrub brushes for the kitchen floor, and I've got a long skinny one that goes down inside of a bottle."],
    ['Offers to show them, the way that he has done all day.', "dutch:0 I could get them out and show you, if you like. It only takes me a minute, and there's no charge for looking."],
    ['Tells the player what June is missing. This is what she wants for the rest of the story.', "me:2 I'd like to see them, but it wouldn't be fair to you. I can't buy anything just now. I used to work at a shoe store downtown, and it closed in January."],
    ['Finishes the thought, so that nothing is left to guess.', "me:2 I've been looking for another job ever since. That's what I was reading the newspaper for."],
    ['Shows that he is kind.', "dutch:0 Oh, I'm sorry to hear that. That's a hard time of year to lose a job, too. Then I won't get the brushes out. You've got enough on your mind."],
    ['Gives him a reason to stay. It also shows that this work is done on foot, all day.', "dutch:0 But I wonder if I could ask you for something else. Would you mind if I sat down on your step for a minute? I've been walking since eight o'clock this morning."],
    { why: 'The player decides how to treat a tired stranger. Being kind to people at a door is what the game is about.', pick: [
      { say: "Of course. I'll get you some water.", then: [
        ['Shows that he was thirsty and that the kindness mattered.', '(You bring him a glass of water. He drinks all of it, and he looks into the glass to see if there is any more.)'],
        ['He thanks the player.', "dutch:1 Thank you. I didn't know how thirsty I was. That's the nicest thing that anybody has done for me all day, and I've been to eleven houses."],
      ] },
      { say: 'Is this how you get people to buy a brush?', then: [
        ['He enjoys being teased, so the player may do it again.', "dutch:1 Ha! No, but it would be a pretty good trick, wouldn't it? I ought to try it sometime. No, right now I only want to sit down."],
      ] },
      { say: 'Stay as long as you like. I sold shoes, so I know tired feet.', then: [
        ['Uses what June is good at, and lets the two of them become friends.', "dutch:0 You did, didn't you? Then you can tell me the truth. How bad are these? My friend Marge says that I should throw them out."],
        ['Shows that she knows her work and that she is honest.', "me: Well, they're good shoes. Somebody has put new soles on them, at least twice. I think that you could do it one more time, but then Marge would be right."],
      ] },
    ] },
    ['Points at the thing that the player has already noticed in his portrait.', "me: Can I ask you about the other pair? The ones around your neck?"],
    ['Answers it, and shows that he is an experienced walker.', "dutch:0 Oh, these! These are my dry ones. You see, if it rains, or if I step in a puddle, I sit down and I change. You can walk all day long if your feet are dry."],
    ['Brings him back to his day.', "dutch:0 I'd better not sit here for too long, though. I've still got people to see."],
    ['Brings out the map, which is the thing the player will use for the rest of the game.', '(He takes a folded map out of his coat and opens it on his knees. He looks at it for a while, and he sighs.)'],
    ['June asks what the player would ask.', "me: Is something wrong?"],
    ['States his problem: how much is left, and the deadline.', "dutch:0 No, no. It's just that I've got four houses left to visit today, and the last bus goes at six o'clock. It stops right here, in front of your house. If I miss it, I have to walk home."],
    ['Tells the player who June lives with, and makes the deadline personal.', "me: I know that bus. My mother drives it. The two of us live here together."],
    ['He sees a chance.', "dutch:1 Your mother drives the six o'clock? Well, isn't that something! Do you think that she would wait for me, if I was a little bit late?"],
    ['Shows what her mother is like before the player meets her.', "me: I'm sorry, but no. She doesn't wait for anybody. She has been driving for nineteen years, and she's proud that she has never once been late."],
    ['Shows that this happens to him often, so there is something to fix.', "dutch:0 No, I had a feeling that you'd say that. She didn't wait for me yesterday, either. I saw the back of the bus going around the corner. It took me until nine o'clock to get home."],
    ['The player would ask why he goes to these houses and passes all of the others.', "me:2 Couldn't you skip a few houses? There must be a hundred of them on this side of town. You could just stop when you get tired."],
    ['Explains why it has to be these four.', "dutch:0 Well, I don't go to all of them. I've got a list. The people on my list each bought a brush from me about two years ago, and a brush wears out in about two years."],
    ['Finishes the reason.', "dutch:0 So I go back and see them, and I ask if they would like a new one. These four are the last ones on the list. I told them that I would come today, and I don't like to let people down."],
    ['Explains why he knocked on a door that is not on the list.', "dutch:1 You weren't on my list at all, if you're wondering. I only knocked because your step looked so comfortable."],
    ['The player would ask this.', 'me: So you have four houses to go to. How do you decide which one to visit first?'],
    ['Describes the simplest way to choose. The player will see it fail in a moment.', "dutch:0 I go to the closest one. That's easy, you just look around. Then, when I'm finished there, I go to the closest one from there. I've always done it that way."],
    ['Says plainly what goes wrong with it, so that the map can prove it.', "dutch:0 The only trouble is the last house. There's always one that I haven't been to yet, and it's always a long way from everything else. And by then it's a quarter to six."],
    ['June offers to help. The player now has a goal.', "me: Could I have a look at the map? I'm pretty good at finding my way around here."],
    ['Says what success would mean to him.', "dutch:1 Would you? Please do. Here, take my pencil, too. If you can find me a shorter way, I might really be standing here when your mother comes."],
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
  change: 'The player has been told that they are good at something, has been offered a job for it, and knows roughly what kind of company it is.',
  ask: 'What does the company do?', answer: 'It sells brushes and other things for the house, by sending somebody to the door to show them.',
  gives: ['Marge', 'the Depot', 'the company'],
  beats: [
    ['Tells the player how well they did, in the units they just used.', "dutch:1 Let me see that. Well, look what you did! You saved me {saved} blocks! I'm going to make that bus!"],
    ['He is curious, so the player can put the trick into words.', "dutch:0 I've been looking at that map since lunch. How did you do that?"],
    { why: 'The player says aloud what they just learned.', pick: [
      { say: 'I looked at all of the houses before I picked the first one.', then: [['Repeats the lesson and connects it to his own habit.', "dutch:0 All of them, before you even start walking. You know, I've been doing this since 1934, and I don't think that I've ever done that. I just get off the bus and go."]] },
      { say: "I tried to go around in a circle, so you wouldn't have to double back.", then: [['Repeats the lesson and connects it to his own habit.', "dutch:0 In a circle. Well, that makes sense, now that you say it. I've been doing this since 1934, and I've been going back and forth the whole time."]] },
      { say: "My mother drives a bus. It's all that we talk about at supper.", then: [['Rewards the joke, and explains where June got the talent.', "dutch:1 Ha! Then I should have knocked on this door years ago. I could have saved myself a lot of shoes."]] },
    ] },
    ['He stops, because he has had an idea.', "(He folds up the map and gets to his feet. Then he stands there for a moment and looks at you.)"],
    ['Leads up to the offer slowly.', "dutch:0 Listen. You said that you were looking for a job. Do you mind if I ask you something? How would you like to do what I do?"],
    ['June is surprised.', "me: You mean, sell brushes?"],
    ['Says why June would be good at it.', "dutch:0 Sell brushes, sure. But it's the walking that everybody has trouble with. You can be as friendly as you like, and it won't help you if you only get to half of the houses."],
    ['Offers the job, and introduces the person who can give it to her.', "dutch:0 The woman who runs our office is named Marge, and she's looking for somebody right now. She says that she needs a person who can read a map. I'm not that person, she's told me so."],
    ['June has a doubt that the player would share.', "me:2 I don't know. I've never sold anything except shoes. I wouldn't know what to say to people."],
    ['Answers the doubt.', "dutch:1 You've been talking to me for ten minutes, and you've been doing fine. I'd never sold anything at all when I started. You just say hello and see what they need."],
    ['Nobody takes a job without asking this, and Dutch has not said it yet.', "me: What company is it, though? You haven't told me who you work for."],
    ['Introduces the company in his own words.', "dutch:0 Haven't I? I'm sorry. It's called Harmon Household Supply. They sell things for the house, brushes mostly, and some kitchen things. You can't get them in a store. Somebody has to come to your door and show you."],
    ['Tells the player what the company is like to work for.', "dutch:0 The head office is in the city, in a big gray building. I've only been there twice. They're all right. They pay on time, and they send everybody a ham at Christmas."],
    ['The other thing that nobody forgets to ask.', 'me: And what does it pay?'],
    ['Says how the player earns money in this game.', "dutch:0 You get a share of everything that you sell. If somebody buys a brush for five dollars, one of those dollars is yours. And they give you a room to live in, and you don't pay anything for it."],
    ['Says what the player is thinking: June already has a home.', "me: I have a room. I've had the same one since I was five."],
    ['Gives June something to think about, without pushing her.', "dutch:0 Then you know what it's like in there. You might like to see another one. I'm only saying that you might."],
    ['Introduces the home base, its name, and why the company owns it.', "dutch:0 It's an old motel, out on the county road. The company bought it so that all of us would have a place to sleep. We call it the Depot."],
    ['Says what is good about it.', "dutch:1 There's a diner right there, and the food is good. And there's always somebody to talk to when you get home. I like that. I didn't use to have that."],
    { why: 'The player answers in their own way. Every answer leads to a talk with June’s mother.', pick: [
      { say: 'I would have to talk to my mother first.', then: [['He respects that.', "dutch:0 Of course you would. Take your time. I might talk to her a little bit myself, since I'm going to be on her bus."]] },
      { say: 'When could I start?', then: [['He is pleased, and points at the person who has to hear it first.', "dutch:1 On Friday, I think! But talk to your mother first. I'm going to be on her bus in an hour, and I'm no good at keeping a secret."]] },
      { say: 'Do I have to wear shoes around my neck?', then: [['Rewards the joke.', "dutch:1 Ha! No, no. Nobody else does it. They all think that it looks silly. You talk it over with your mother, and see what she says."]] },
    ] },
    ['Gives the next step.', "(He writes down the address of the motel on the back of an envelope. Then he thanks you again, and he hurries off down the street with your map in his hand.)"],
  ],
};

export const MOTHER: StoryScene = {
  id: 'mother', when: 'That evening, on the front step.',
  goal: 'Tell June’s mother about the job.', done: 'Her mother says that she will drive June there.',
  change: 'The player knows who June is leaving behind, why she is allowed to go, and that somebody at home will miss her.',
  ask: 'Why does June take the job?', answer: 'She has been stuck at home since January, she is good at finding the way, and her mother wants her to have her own start.',
  gives: ['June’s mother'],
  beats: [
    ['Shows who she is, and that she has been to work.', '(Your mother comes up the walk at a quarter to eight, the same as every night. She still has her cap on. She sits down next to you on the step and takes off her shoes.)'],
    ['Shows that the player’s route worked, from the other side.', "mother:0 I had a man on my bus tonight with a pair of shoes around his neck. He was at the stop before I was. He waved at me the whole time that I was pulling in."],
    ['June is proud of it.', "me: That's Dutch! He made it! He was here this afternoon, and I helped him with his map."],
    ['Shows what Dutch is like when the player is not there.', "mother:1 I know you did. He told me about it, and then he turned around in his seat, and he told the whole bus about it."],
    ['Shows that she was listening to every word.', "mother:1 He said that he had never seen anybody do a thing like that. He said it three times. I told him that you've always been that way."],
    ['Says what June has to talk about.', "me: Did he tell you about the job?"],
    ['Shows that she has already heard everything, and has not made up June’s mind for her.', "mother:0 He told me about the job, and he told me about the motel, and he told me what they have for supper there on Thursdays. I know all about it. I want to know what you think about it."],
    { why: 'The player says what is holding June back, or what is not.', pick: [
      { say: 'I think that I could be good at it.', then: [
        ['Agrees, and begins a memory.', "mother:0 I think so, too. Do you remember riding along with me when you were little? You used to sit behind me with a crayon and draw all of the streets."],
        ['Shows how long June has been good at this.', "mother:1 You told me one day that I was driving the Elm Street loop the wrong way around. You were six. I tried it your way, just to be nice, and it was four minutes faster."],
      ] },
      { say: "I don't know anything about brushes.", then: [
        ['Answers it with something true about her daughter.', "mother:0 Well, you didn't know anything about shoes, either, when you started there. You learned it in about a week."],
        ['Says what June is really good at.', "mother:0 What you liked was the people. You used to come home and tell me about every one of them. I still know what size Mrs. Dunn wears."],
      ] },
      { say: 'Who would make your supper?', then: [
        ['Lets her tease June, so the goodbye is not too heavy.', "mother:1 I would make it myself! I made supper for a long time before you learned how. You've been cooking for me since January, and I've been very polite about it."],
      ] },
    ] },
    ['June asks what she is really worried about.', "me:2 But would you be all right here? You'd be all by yourself in the evenings."],
    ['Takes the question seriously.', "mother:2 I'd miss you. I won't tell you that I wouldn't. I'd probably set two plates for a while."],
    ['Tells the player that she did this herself once.', "mother:0 But let me tell you something. I was thirty-three years old when I went down there and asked them for a bus. You were five. Nobody in this town had ever seen a woman drive one."],
    ['Shows what she was up against.', "mother:0 People told me that I'd never manage it. My own sister told me that I'd be home again in a week. I was so nervous that first morning that I drove right past two of my stops."],
    ['June wants to know how she managed.', 'me: So what did you do?'],
    ['Gives advice that is true of her job, of this one, and of the game.', "mother:0 I went out at night, when the streets were empty, and I drove the whole route until I knew it. Once I knew the way around, I could stop worrying about that, and I could talk to people."],
    ['Shows that she wants June to go.', "mother:1 And I've liked it ever since. I'd like you to have something like that. You haven't found it in the newspaper, and you've been looking for two months."],
    ['June gives in.', "me: So you think that I should go and see."],
    ['Settles it, and gives the player the next step.', "mother:0 I think that you should go and see. If you don't like it, you come home. My bus goes right past that motel. I'll take you out there on Thursday."],
    ['Shows how she takes care of June.', "mother:0 Pack your good shoes, and pack a sweater, because those places are always cold. I'll make you two sandwiches."],
    ['June asks what the player would ask.', 'me: Why two?'],
    ['Shows that she liked Dutch, and sends something along for him.', "mother:1 The other one is for Dutch. He told me that he walks all day long and forgets to eat lunch. A man that age! Somebody ought to give him a sandwich."],
  ],
};

/** The bus ride, told without a picture of it. */
export const RIDE: StoryScene = {
  id: 'ride', when: 'Thursday, on the bus.', goal: 'Say goodbye.', done: 'The bus drives away.',
  change: 'The player has seen the one time that June’s mother ran late.',
  ask: 'What was unusual about the goodbye?', answer: 'Her mother is never late, and she was late for this.', gives: [],
  beats: [
    ['Shows how June travels, and keeps her mother’s promise.', '(On Thursday afternoon you sit in the seat right behind your mother, with your suitcase on your knees and the two sandwiches in your coat. It rains the whole way.)'],
    ['Shows how she is feeling, through the thing that she talks about.', "(She tells you the name of every street that you pass, the way that she did when you were little. You know all of them. You don't say so.)"],
    ['Sets up what she does next.', "mother:0 Well, here we are. That's the motel. You've got one minute, because I have a schedule to keep."],
    ['Shows what she would never say.', '(She puts on the brake, and she gets out of her seat and hugs you. She holds on for a lot longer than a minute. Nobody on the bus says anything about it.)'],
    ['Leaves the door open.', "mother:2 Now I'm late. I have never been late. Go on, go inside before you get soaked. You know where to find me. I come past here every day."],
  ],
};

export const ARRIVE: StoryScene = {
  id: 'arrive', when: 'Thursday evening.', goal: 'Get to the office.', done: 'The player walks through the office door.',
  change: 'The player has moved around for the first time and has seen the whole home base.',
  ask: 'Where are you supposed to go?', answer: 'To the office, where the light is on.', gives: [],
  beats: [
    ['Says where this is, using the name that the player already knows.', '(The bus drives off. This is the motel that Dutch told you about, the one that they call the Depot.)'],
    ['Says what to do next.', '(There is a light on in the office, at the left end of the building. Marge should be in there. She is the one who is looking for somebody.)'],
  ],
};

export const OFFICE: StoryScene = {
  id: 'office', when: 'Thursday evening, in the office.', goal: 'Find out what the job is.', done: 'Marge puts the empty sample case on the desk.',
  change: 'The player knows who the company is and who makes its goods. They understand why the houses are on the map, why somebody has to go there in person, and why the goods come by mail.',
  ask: 'What is the company, and who makes the things that it sells?', answer: 'It is an office in the city that takes orders and pays the salespeople. The goods are made by small family factories nearby, which have no salespeople of their own.',
  gives: ['order card', 'sample case', 'makers'],
  beats: [
    ['Welcomes the player and shows that she already knows who they are.', "marge:1 Come in, come in out of the rain! You must be {name}. Dutch has been talking about you for two days."],
    ['Says who she is.', "marge:0 I'm Marge. I run the office here. He says that you looked at his map for five minutes, and he was early for his bus. I've known that man for a long time, and he has never been early for a bus."],
    { why: 'The player answers a compliment.', pick: [
      { say: 'He looked like he needed some help.', then: [['Agrees, and says why that matters to her.', "marge:0 He does, bless him. He's a good salesman, and people love him. But he walks twice as far as he needs to, every single day, and then he can't get up in the morning."]] },
      { say: 'He told a whole bus about it, too.', then: [['Shows that everybody here is fond of him.', "marge:1 Oh, I'm sure that he did. He told the mailman. He told the man who came to read the electric meter, and that poor man only wanted to go home."]] },
      { say: "I'm soaking wet. Is there a towel?", then: [['Shows how she looks after people.', "marge:0 Oh, for heaven's sake, look at you! There's a towel on the hook behind you. Sit down here by the heater. I'll do the talking, and you can just drip."]] },
    ] },
    ['Begins the way that a person would, instead of starting a lecture.', "marge:0 Now, how much has Dutch told you? He gets excited, and then he leaves things out."],
    ['June says what the player knows so far.', "me: He told me that you sell brushes, and that the company is called Harmon Household Supply. And he said that there's a gray building in the city."],
    ['Explains the company, starting from what the player already has.', "marge:0 That's the head office. There are about forty people in there, and what they do all day is paperwork. They put the advertisements in the magazines, and they take the orders, and they pay us on Fridays."],
    ['Tells the player what the company does not do, and raises the next question.', "marge:0 But they don't make anything. People are always surprised by that. You could walk through that whole building, and you wouldn't find one brush."],
    ['The player would ask this.', "me: Then who makes the brushes?"],
    ['Introduces the makers as ordinary neighbors.', "marge:1 People around here! The brushes come from a little factory about ten minutes down this road. It's a family business. The woman who runs it is the third Finch to do it."],
    ['Says that there are others like her.', "marge:0 Then there's a man who makes nothing but rulers, and a woman who does bowls, and so on. They're all small, and they're all good at making one thing."],
    ['Explains why the company exists at all.', "marge:0 What they haven't got is anybody to go out and sell it. They can't afford to. So the company hires us, and we carry something from each of them. That's really all that the company is."],
    ['Prepares the player for meeting them at supper.', "marge:0 You'll meet them. They drop off their boxes here, so that's why we call it the Depot, and then they smell what Walt is cooking in the diner, and they stay for supper."],
    ['Asks what the player wants to know next.', 'me: And what would I be doing? What would a day be like?'],
    ['She shows instead of only telling.', "(She opens a drawer. It is full of small white cards, hundreds of them, and every one has been filled out by hand.)"],
    ['Explains where the houses on the map come from.', "marge:0 These come in the mail every morning. There's an advertisement in the magazine with a picture of a brush, and next to it there's a card that you can cut out. It says, “Would you like to try one at home?”"],
    ['Finishes the explanation with a person in it.', "marge:0 So people write their name and address on it, and they mail it to us. Look, this lady drew a little picture of her stove. She wants us to know how bad it is."],
    ['The player would ask this.', "me: But if she wants a brush, why doesn't she just send you the money?"],
    ['Explains why somebody has to go in person.', "marge:0 Because she's only seen a picture. It costs five dollars. Would you pay five dollars for something that you've never even held? I wouldn't. She wants to try it on her own stove first."],
    ['June works out the job in her own words.', 'me: So I take one to her house, and she tries it.'],
    ['Explains the rest of the sale.', "marge:0 That's right. It doesn't cost her anything to try it. If she doesn't like it, you say thank you, and you go on to the next house. If she does like it, she signs an order, and a new one comes in the mail."],
    ['The player would wonder about this.', "me: Couldn't I just sell her the one that I brought with me?"],
    ['Answers it, so that the case makes sense.', "marge:1 You could, once! And then you'd be standing at the next house with nothing to show them. No, you hold on to yours. It's a sample."],
    ['Connects this to Dutch’s list, so that both ways of finding customers fit together.', "marge:0 Dutch goes to see our old customers. You would have the new ones, the people who sent in a card. Every morning I take the cards from one part of town, and I mark the houses on a map for you."],
    ['Says what a day is.', "marge:0 You visit everybody on the map, and then you come home and have your supper. That's a day. The only hard part is finding a good way around, and I hear that you're not afraid of that."],
    ['Shows the object that the player will fill during the game.', '(She reaches under the desk and lifts up a brown leather case. She wipes the dust off with her sleeve, and she turns it around to face you.)'],
  ],
};

/** The first look at the sample case. The player hears about each brush and tries it, and then chooses the one that they would like to sell. */
export const CASE: StoryScene = {
  id: 'case', when: 'Thursday evening, at Marge’s desk.', goal: 'Choose the first thing to sell.', done: 'One pocket of the case is filled.',
  change: 'The player has tried the goods, believes in one of them, and owns a case with room for more.',
  ask: 'What is the sample case for?', answer: 'It holds one of each thing that you sell, so that people can try it. It has six pockets, and you begin with one.',
  gives: ['pocket'],
  beats: [
    ['Names the thing on the desk.', "marge:0 This is your sample case. You take it with you everywhere. One of everything that you sell goes in here, and you can see that it has six pockets."],
    ['Says what the player sees.', "me: They're all empty."],
    ['Explains the empty pockets and starts the choice.', "marge:0 They are, for now. I don't like to give a new person six things to learn at once. You start with one, and you get to know it, and then you'll add another one when you're ready."],
    ['Lets the player take their time.', "marge:1 I've got three brushes here from the Finch factory. Pick them up and try them. Don't take the one that you think I want you to take. Take the one that you'd buy for yourself."],
  ],
};
/** What Marge does with each brush. `took` is what she says when the player chooses it. */
export const FIRST_THREE: { id: string; line: string; try: Beat[]; took: Beat[] }[] = [
  { id: 'hearth', line: 'For ashes, soot, and burned pots.',
    try: [
      ['Makes a mess that the brush will have to fix.', '(Marge looks around her desk. She picks up a full ashtray, and she tips it out on top of her own papers.)'],
      ['Says what the player is thinking.', 'me: Aren’t those your papers?'],
      ['Shows that she trusts it.', "marge:1 They are! I do this for everybody, and I've never lost a page yet. Now, watch what it does."],
      ['Shows the brush working.', '(She makes one slow pass with the brush. The ashes roll up ahead of the bristles, and the paper behind them is clean. There is no gray smear on it at all.)'],
      ['Says why it works, and what else it is for.', "marge:0 That's horsehair. It's stiff enough to get the black off a burned pot, but it's soft enough that it won't leave a scratch. I've had this one at home for eleven years, and I use it on everything."],
    ],
    took: [['Agrees with the choice.', "marge:1 Oh, I'm glad. That's the one that I would have picked. Everybody burns something sooner or later, and they're always a little bit ashamed of it. You'll cheer them up."]] },
  { id: 'bottle', line: 'For anything that your hand does not fit into.',
    try: [
      ['Shows a problem that everybody has had.', '(Marge takes an old milk bottle down from the windowsill. There is a gray ring around the bottom of it, on the inside.)'],
      ['Makes the player imagine it.', "marge:0 I forgot about this one, and it sat in the sun all week. Go on and smell it."],
      ['Says what the player is thinking.', "me: I'd rather not, if that's all right."],
      ['Shows the brush working.', '(She laughs, and she pushes the brush down through the neck of the bottle and twists it a few times. The glass squeaks. When she rinses it out, the gray ring is gone.)'],
      ['Gives the player a way to remember it.', "marge:1 Did you hear it squeak? That's how you know that it's clean. You think of all the people in this town with a new baby, and how many bottles they have to wash in a day, and nobody's hand fits in one."],
    ],
    took: [['Agrees with the choice.', "marge:1 That's a good one to start with. Anybody with a baby will be happy to see you. Let them do the twisting themselves. They like to hear it squeak."]] },
  { id: 'lint', line: 'For coats, sofas, and people with a cat.',
    try: [
      ['Shows a problem that the player can see.', '(Marge takes a navy blue coat off the back of her chair and holds it up. It is covered in white hair, from the collar to the hem.)'],
      ['Connects it to somebody that the player knows.', "marge:0 This is Dutch's good coat. He sat next to a big white dog on the bus, and the two of them got along very well. I told him that I'd see what I could do."],
      ['Shows the roller working.', '(She rolls it down one sleeve, just once, from the shoulder to the cuff. It leaves a clean blue stripe behind it.)'],
      ['The player wants to do it, too.', 'me: Can I do the other sleeve?'],
      ['Explains why it sells.', "marge:1 Go ahead! You see? Everybody asks me that. I've never shown this to a person who didn't want to do the other sleeve. You hardly have to say a word."],
    ],
    took: [['Agrees with the choice.', "marge:1 That one is fun to show people. And since you've already got it in your hand, would you finish the back of Dutch's coat for me? He'll be so pleased."]] },
];
export const KEY: StoryScene = {
  id: 'key', when: 'Thursday evening, in the office.', goal: 'Get a room.', done: 'June has a key.',
  change: 'The player has a home here, and somebody is waiting for them.', ask: 'Where do you go next?', answer: 'To the diner, where Dutch is saving a seat.', gives: ['room four'],
  beats: [
    ['Gives the empty pockets a future.', "marge:0 So that's one pocket, and you've got five more. Don't worry about those tonight. They fill up faster than you'd think."],
    ['Gives the player a home.', "marge:0 Now, here's your key. You're in room four. It's the last red door before the diner. I put an extra blanket on the bed, because the heater in there takes a while to get going."],
    ['Gives the next goal.', "marge:1 But don't go to your room yet. Go over to the diner. Dutch has been saving you a seat since four o'clock, and he won't let anybody else sit in it."],
  ],
};

export const SUPPER: StoryScene = {
  id: 'supper', when: 'Thursday evening, in the diner.', goal: 'Have supper with Dutch.', done: 'Dutch hands over the napkin, and the Nearest Door button appears on the map from then on.',
  change: 'The player has a friend here, sees what their help did for him, and gets a first tool from him along with a warning about it.',
  ask: 'What does the Nearest Door button do, and why should you be careful with it?', answer: 'It always goes to the closest house. It gives you a start, but it often leaves a far house for the end.',
  gives: ['Walt', 'Nearest Door'],
  beats: [
    ['He is glad to see the player.', "dutch:1 You came! I told Marge that you would come. I said, she'll be here on Thursday, you wait and see. Sit down, sit down. This is your seat."],
    ['Keeps her mother’s promise.', "me: I brought you something. My mother made you a sandwich."],
    ['Shows how he felt about being early, and that he remembers her.', "dutch:1 She made me a sandwich? Your mother did? Well, that's awfully nice of her. I wasn't sure that she liked me. What kind is it?"],
    ['Answers him.', "me: It's egg salad."],
    ['Shows that he is touched by it.', "dutch:1 I love egg salad. You tell her that I said thank you. No, I'll tell her myself. I'll be on time for that bus every day this week, if I have to run."],
    ['Offers food, says what it is, and names the cook.', "dutch:0 I'm going to save this for my lunch tomorrow, because it's Thursday, and Thursday is meatloaf. You have to try the meatloaf. Walt! Could we have one more plate, please?"],
    ['Shows where Walt is, and why the player cannot see him.', '(There is a metal shutter over the window to the kitchen. It goes up a little way, about as high as a plate. Two hands slide out some meatloaf, and the shutter comes down again.)'],
    ['The player would ask this.', "me: Was that Walt?"],
    ['Makes Walt a shy man that everybody here has gotten used to.', "dutch:0 That was Walt. He's the cook. He's shy, so he keeps the shutter down. I've been eating his cooking for years, and I've never seen any more of him than that."],
    ['Shows how they treat him.', "dutch:0 We all say thank you through the shutter. He knocks twice if he heard you."],
    { why: 'The player can be polite to somebody that they cannot see.', pick: [
      { say: 'Thank you, Walt!', then: [['He answers.', '(There are two quiet knocks from the other side of the shutter.)'], ['Dutch approves.', "dutch:1 There you go. Now he knows you."]] },
      { say: 'What is his last name?', then: [['Nobody has asked.', "dutch:0 You know, I couldn't tell you. I never thought to ask him. Marge might know, she does his paycheck."]] },
      { say: '(Try the meatloaf.)', then: [['The food is as good as Dutch said.', "(It's very good. There is a lot of onion in it. Dutch watches you until you have eaten three bites, and then he starts on his own.)"]] },
    ] },
    ['June wants help with tomorrow.', "me: Dutch, tomorrow is my first day, and I'm a little nervous. Do you have any advice for me?"],
    ['He is honest about it.', "dutch:0 I wish that I did! You've already seen the only trick that I know. I go to the closest house, and then from there I go to the closest one again."],
    ['Says the catch again, as a joke between them.', "me: And that's how you missed the bus."],
    ['Says how to use it well.', "dutch:1 That's how I missed the bus! But I'll tell you, it's not a bad way to start. Some mornings you look at a map, and you've got no idea where to begin. So begin with my way."],
    ['Says the second half of the advice, which is the important one.', "dutch:0 You draw that, and then you look for the part that's wrong with it. It's usually the last house. You're good at that. You did it on your own front step, with a stranger talking at you."],
    ['Turns the advice into an object.', '(He takes a napkin and writes on it, “Go to the closest one.” He signs it at the bottom, as if it were a letter, and he gives it to you.)'],
    ['Gives the next goal.', "dutch:0 There. Now you've got it in writing. You should go and get some sleep. You'll be on your feet all day tomorrow, and it's the first day that hurts the most."],
  ],
};

export const MORNING: StoryScene = {
  id: 'morning', when: 'Friday morning, in the office.', goal: 'Get the first map.', done: 'The map opens.',
  change: 'The player knows the two things that every day asks for: visit everybody, and keep the walk under the limit. They know that today is only for practice.',
  ask: 'What is the limit?', answer: 'It is the number of blocks that the company will pay you to walk in a day.',
  gives: ['Maple Hollow', 'limit', 'Edna'],
  beats: [
    ['Starts the first day.', "marge:1 Good morning! Did you sleep? Did the heater come on? Here, have some coffee. I've got your first map all ready for you."],
    ['Names the place.', "marge:0 This part of town is called Maple Hollow. It's a nice, easy place to begin. Five people have sent us cards from there, and I've marked their houses for you."],
    ['States the goal of every map.', "marge:0 You start here, at the Depot. You go to all five of them, and then you come back home. It doesn't matter to me who you visit first. You choose the order."],
    ['The player would want to know what makes one order better than another.', "me: Does it matter to anybody? If I get to all five of them?"],
    ['Explains who pays for the walking.', "marge:0 It matters to the company, because they pay you to walk. You get a little bit for every block. That's on top of your share of the sales, and it's what pays for your room and your supper."],
    ['The player would think of this.', "me: Then shouldn't I walk as far as I can?"],
    ['Explains the limit.', "marge:1 That's exactly what Dutch said on his first day! No, they've thought of that. They'll only pay for a sensible walk. So I sit down with the map and work out how many blocks that would be, and that's your limit."],
    ['Shows where to find it.', "marge:0 I write it down next to the map every morning. You try to get to everybody, and get home, without walking any farther than that."],
    ['The player would ask this.', "me: And what happens if I do walk farther?"],
    ['Takes the pressure off the first day, and says that the answer is coming.', "marge:0 Today? Nothing at all. It's your first day, and I'm not going to write anything down. Just see how it goes. Tomorrow it starts to count, and I'll explain it to you then."],
    ['Introduces the one house that is different.', "marge:0 There's one more thing. You see this house, on Larch Lane? That's Edna Kowalczyk. She sends us a card every single month, and she has never bought one brush."],
    ['The player would ask this.', 'me: Then why do we keep going there?'],
    ['Tells the player that there is a choice to make, and what it costs.', "marge:0 Well, because she asks us to. She'll offer you a cup of coffee. You don't have to stay. If you do, it takes a while, so I put the time down as if you'd walked a couple of extra blocks."],
    ['Gives a reason to be curious.', "marge:1 I always stayed, when it was me. She makes very good coffee, and she's nice to talk to. But you decide."],
  ],
};

/** The scene that goes with the brush that the player chose. */
const sale = (id: string, problem: Beat[], proof: Beat[]): StoryScene => ({
  id: 'sale', when: `Friday, at the first sale. The player chose the ${id === 'hearth' ? 'Hearth Brush' : id === 'bottle' ? 'Bottle Brush' : 'Lint Roller'}.`, goal: 'Sell something.', done: 'She signs the order.',
  change: 'The player has done the job once with their own hands. Every “Signed” after this means the same thing.',
  ask: 'How does a sale work?', answer: 'Somebody has a problem, you let them try what is in the case, they sign an order, and it comes in the mail.',
  gives: ['order'],
  beats: [
    ['She sent a card, and she has been waiting.', "buyer:0 Are you from the brush company? Oh, thank goodness! I mailed that card two weeks ago, and I was starting to think that it got lost."],
    ['June introduces herself for the first time.', "me: I'm {name}. This is my first day, so I hope that you'll be patient with me."],
    ['She is friendly, so the player can relax.', "buyer:1 Is it? Well, you've come to the right house. I'll be the easiest customer that you ever had. Come in, I want to show you something."],
    ...problem,
    { why: 'The player finds out what works on a real person. No answer loses the sale, because the point is to learn what to do.', pick: [
      { say: '“May I show you how it works?”', then: [['She would rather do it herself, which is how these things sell.', "buyer:0 Would you mind if I did it? You sell these, so I'm sure that it works for you. I want to know if it works for me."]] },
      { say: '(Hand it to her, and let her try it.)', then: [['The player has remembered what Marge did.', "buyer:0 Oh! You're just going to let me try it? The last salesman who came here talked for an hour before he let me touch anything."]] },
      { say: '“It costs five dollars.”', then: [['Shows why the price comes last.', "buyer:0 Well, I don't mind that, but I don't know yet if I want it. Can I try it first, and then we can talk about the money?"]] },
    ] },
    ...proof,
    ['June closes the sale in her own words.', "me: If you'd like to have one of your own, you can sign this order form, and the company will mail it to you. It should be here in about a week."],
    ['She buys, and she is a person with a sister.', "buyer:1 I'll take two of them, please. One is for my sister. She won't admit that she needs it, but I've been to her house."],
    ['Says what was earned, and when the player will see it.', "(She signs the order form, and you put it away in your case. Part of what she pays is yours. You'll get it when you are back at the Depot.)"],
  ],
});
export const SALES: Record<string, StoryScene> = {
  hearth: sale('hearth', [
    ['Shows the problem that has to be solved.', '(She goes to the kitchen and comes back with a big soup pot, holding it out in both hands. The bottom of it is burned completely black.)'],
    ['Says what she needs.', "buyer:0 I put some rice on, and then the telephone rang. That was on Sunday. I've soaked this pot, and I've scrubbed it every day since then, and it doesn't look any different."],
  ], [
    ['Shows that the brush works.', '(She puts the pot in the sink and scrubs for a minute. Then she stops and leans down to look. A clean, shiny spot has come up in the middle of the black.)'],
    ['Shows how it feels to help somebody.', "buyer:1 Would you look at that! I can see my own face in it! I was going to throw this pot away, and it was my grandmother's."],
  ]),
  bottle: sale('bottle', [
    ['Shows the problem that has to be solved.', '(She takes you into the kitchen. There are nine baby bottles standing in a row next to the sink. Every one of them is cloudy.)'],
    ['Says what she needs.', "buyer:0 My sister is coming at noon with her twins, and I promised her that I'd have everything ready. These were up in the attic. I can't get my hand down inside them to clean them."],
  ], [
    ['Shows that the brush works.', '(She takes the first bottle and gives the brush a few twists. It squeaks. She rinses it and holds it up to the window, and you can see right through it.)'],
    ['Shows how it feels to help somebody.', "buyer:1 Did you hear that? It squeaked! Oh, this is wonderful. Hand me the next one, would you? We might even finish before she gets here."],
  ]),
  lint: sale('lint', [
    ['Shows the problem that has to be solved.', '(She goes to the bedroom and comes back with a black dress on a hanger. There is a patch of orange hair on it, in the exact shape of a sleeping cat.)'],
    ['Says what she needs.', "buyer:0 I'm going to a wedding at two o'clock. This is the only good dress that I own. The cat can sleep anywhere in this whole house, and he picked this."],
  ], [
    ['Shows that the roller works.', '(She lays the dress on the table and rolls it from the shoulder down to the hem. It leaves a clean black stripe. She does the next stripe, and then the next one, without stopping.)'],
    ['Shows how it feels to help somebody.', "buyer:1 It looks brand new! I was going to wear my raincoat for the whole wedding, and tell everybody that I was cold."],
  ]),
};

export const EDNA: StoryScene = {
  id: 'edna', when: 'Friday, at Larch Lane.', goal: 'Have coffee with Edna.', done: 'Edna offers to help, and the player gets their first Leverage.',
  change: 'The player has made a friend, and has learned that time spent with people is worth something.',
  ask: 'Why does Edna send a card every month?', answer: 'Her house has been quiet since her children grew up, and she likes to have a visitor.',
  gives: ['Biscuit', 'Leverage'],
  beats: [
    ['Introduces the dog, who will be here every time.', '(You follow her into the kitchen. A small dog runs out from under the table, and he stands in front of you and barks at your shoes.)'],
    ['Says who he is, and gives a reason to come back.', "edna:0 That's Biscuit. Don't mind him. He barks at everybody who comes here to sell something. I think that it's the case. If you come often enough, he'll get used to you."],
    ['Asks about the player.', "edna:0 Now, sit down, and I'll pour you a cup. Marge told me on the telephone that you were new. Is this your first week?"],
    ['June answers.', "me: It's my first day."],
    ['Shows that she cares about the answer.', "edna:1 Your very first day! And you came to see me! Well, I'm honored. Tell me, how is it going so far?"],
    { why: 'The player says how the first day feels.', pick: [
      { say: 'My feet hurt.', then: [['She takes care of them.', "edna:1 Oh, I'm sure that they do. Put them up on that other chair. Go on, I won't tell anybody. My husband Teddy always put his feet up on that one, and he had very large feet."]] },
      { say: 'I like meeting people.', then: [['She agrees, which leads to why she writes.', "edna:1 So do I, dear. I always have. I used to know everybody who walked past this window, and what they were having for supper."]] },
      { say: 'I burned my tongue on this coffee.', then: [['She is amused, and the player is at home here.', "edna:1 I should have told you! I make it very hot. Here, have a cookie with it. The cookies are the reason that people come back."]] },
    ] },
    ['They talk for a while, and the player gets to feel it.', "(She asks where you are from, and what your mother does, and whether you have a warm coat. You eat two cookies. Biscuit goes on barking, but he doesn't seem to mean it as much.)"],
    ['Asks what Marge left open.', "me: Mrs. Kowalczyk, can I ask you something? Marge says that you send us a card every month, but you've never bought a brush."],
    ['Answers it honestly.', "edna:0 She told you that, did she? Well, it's true. I've got a closet full of brushes, dear. I don't need another one until I'm a hundred and ten."],
    ['Gives the reason, which is an ordinary one.', "edna:0 The first time, I really did want one. And they sent the nicest young man, and he sat right where you're sitting, and we talked for an hour. So the next month I sent another card."],
    ['Tells the player about her life.', "edna:2 It's a quiet house now. I raised four children, and it was never quiet then. They're all grown up, and they live a long way off. It isn't the same as having somebody across the table."],
    ['Asks for permission, which the player can give.', "edna:0 I hope that the company doesn't mind. I know that it takes up your time."],
    { why: 'The player tells her how they feel about it.', pick: [
      { say: "I don't mind at all. I'd like to come again.", then: [['She is happy.', "edna:1 Would you? Well, then I'll make the lemon cookies next time. Those are the good ones."]] },
      { say: "You could just call us. You don't have to send a card.", then: [['She likes the cards.', "edna:1 Oh, but I like sending the card. I like putting the stamp on it, and then I've got something to look forward to."]] },
    ] },
    ['Lets Biscuit decide about the player.', "(It takes you a moment to notice how quiet it is. Biscuit has stopped barking. He has put his chin down on top of your shoe, and his eyes are closed.)"],
    ['Shows how rare that is.', "edna:1 Well, look at that! He's never done that on a first visit. It took him a year to do that with my own sister."],
    ['Explains why a friend is useful.', "edna:0 I've lived here for a long time, and I know nearly everybody in this part of town. If you ever need some help around here, you tell people that you're a friend of mine. They'll do it for me."],
  ],
};
/** Shown on a card the first time that somebody owes the player a good turn. */
export const LEVERAGE_CARD = { name: 'You have 1 Leverage', text: 'Leverage is how many good turns people would do for you. When somebody likes you, or you do right by them, you gain 1. Later on you can spend it to ask for help, and that help will change the map.' };

export const FINCH: StoryScene = {
  id: 'finch', when: 'Friday evening, in the diner.', goal: 'Meet the woman who makes the brush.', done: 'The brush in the case begins to shorten the walk.',
  change: 'The player knows who makes the things in the case, why those people are at the diner, why they help, and what each thing does on the map.',
  ask: 'Why does Miss Finch pay for part of your walking?', answer: 'You show her brush to people, and that is how she gets new customers.',
  gives: ['Miss Finch', 'supplier'],
  beats: [
    ['Brings the player back and asks about the day.', "marge:1 You're back! You did it! Your first whole day. Come and sit down, and I'll get you something to eat. There's somebody here who has been waiting to meet you."],
    ['Says who she is, and connects her to the factory that Marge told the player about.', "marge:0 This is Philippa Finch. It's her family's factory that I told you about, the one down the road. She made the {first} that you've been carrying around all day."],
    ['Explains why she is here tonight.', "finch:0 Good evening, dear. I bring over a few boxes on Friday evenings, and then I stay and have my supper. It is better than eating alone at my desk, and I like to hear how the week went."],
    ['She looks at the player the way that a teacher would.', "finch:0 Marge tells me that you let the customer hold the brush herself. That was very well done. Most new people talk and talk, and they never let go of it."],
    { why: 'The player answers her.', pick: [
      { say: 'She knew what she wanted. I hardly did anything.', then: [['She likes a modest answer.', "finch:1 That is exactly what I mean. It is a good brush. One only has to stay out of its way."]] },
      { say: 'Did you really make it yourself?', then: [['She is proud of it.', "finch:1 Not every one, there are fourteen of us. But I still tie the first one of every batch with my own hands. My grandmother did, and it keeps me honest."]] },
    ] },
    ['Says what is hard about her position.', "finch:0 I will tell you what my trouble is. I am at the factory from six in the morning. I know how to make a brush, but I never see the people who use it. You do. You were in their kitchens today."],
    ['Says what she needs from the player.', "finch:0 So I have a proposal for you. I would like you to keep my {first} in your case, and to show it at every house, even when somebody has asked for something else."],
    ['The player would ask this.', "me: I'd be happy to do that. But Marge says that you have a proposal, so I think that there must be something in it for me, too."],
    ['Explains what every item in the case does.', "finch:1 A sensible question. There is. You know that the company pays for your walking, up to a limit. If you carry my {first}, then I will pay for some of your walking, too."],
    ['Connects the money to the limit.', "finch:0 Marge does not count the part that I pay for. It is as if you had not walked it. So you can go a little farther in a day and still stay under your limit."],
    ['Checks the idea, so that nobody can miss it.', "me: So I could walk the same streets as today, and it would count as fewer blocks?"],
    ['Confirms it, and says where the details are.', "finch:0 Just so. Have a look at the label on the handle. It says which part of the walk I pay for. If you plan your route with that in mind, it is worth a good deal more to you."],
  ],
};

export const GOODTURN: StoryScene = {
  id: 'goodturn', when: 'Friday night, in the office. The player had coffee with Edna.', goal: 'Say good night to Marge.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows that visiting pays off later.',
  ask: 'Why is it worth sitting down with people?', answer: 'They will do you a good turn later.', gives: [],
  beats: [
    ['Shows that what the player did today reached other people.', "marge:1 There you are. I was hoping that you'd stop in. I just got off the telephone with Edna Kowalczyk. She called to talk about you, and I couldn't get a word in for ten minutes."],
    ['The player would ask this.', 'me: What did she say?'],
    ['Pays off the dog.', "marge:1 She said that Biscuit went to sleep on your foot! I've been to that house I don't know how many times, and he still barks at me. I bring him a bone, and he takes the bone, and then he barks."],
    ['Says why visits matter, which is the clue that friends pay off later.', "marge:0 I'm glad that you stayed with her. I know that it took up some of your day. But I'll tell you something that isn't in any of the company's booklets."],
    ['Says it plainly, with examples.', "marge:0 When you've sat down with people like that, they remember it. One day you'll be stuck somewhere, and somebody will call up a neighbor for you, or their nephew will drive you across town. They'll want to do it."],
    ['June thinks about what she saw.', "me: I don't think that she wants anything from us. I think that she just likes the company."],
    ['Agrees, and gives the player a reason to visit again.', "marge:0 That's right. And there are a lot of Ednas on those maps. You can't stop at all of them every day. But when you've got a few blocks to spare, I'd spend them that way."],
    ['Gives the next step.', "marge:0 Now, go and get some sleep, sweetheart. You did very well today. Your bed's made up, and I got the heater to work. You have to kick it."],
  ],
};
export const GOODTURN2: StoryScene = {
  id: 'goodturn2', when: 'Friday night, in the office. The player did not stop at Edna’s.', goal: 'Say good night to Marge.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows that the visit was worth more than it cost, and that there will be another chance.',
  ask: 'Why is it worth sitting down with people?', answer: 'They will do you a good turn later.', gives: [],
  beats: [
    ['Shows that what the player did today reached other people.', "marge:0 There you are. I just got off the telephone with Edna Kowalczyk. She says that you came by, but that you were in a hurry."],
    ['June explains.', "me: I'm sorry. I was worried about the limit, and I didn't know how long it would take."],
    ['Forgives it.', "marge:0 Oh, she isn't cross with you, and I'm not, either. You had a lot to think about today. She'll send another card, she always does. But let me tell you why I would have stayed."],
    ['Says why visits matter, with examples.', "marge:0 When you've sat down with people like that, they remember it. One day you'll be stuck somewhere, and somebody will call up a neighbor for you, or their nephew will drive you across town."],
    ['Gives the player a rule of thumb.', "marge:0 You can't stop at every house every day. But when you've got a few blocks to spare, I'd spend them that way."],
    ['Gives the next step.', "marge:0 Now, go and get some sleep, sweetheart. You did very well today. Your bed's made up, and I got the heater to work. You have to kick it."],
  ],
};

/** The second morning. The first day was for practice, so this is where the player learns what can be lost. */
export const STANDING: StoryScene = {
  id: 'standing', when: 'Saturday morning, in the office.', goal: 'Find out what happens if you walk too far.', done: 'Marge gives June a card of her own, with five red shoes on it.',
  change: 'The player knows how shoes are lost, how to get them back, what happens at zero, and what they would get to keep.',
  ask: 'What happens when all five shoes are crossed out?', answer: 'You hand in your sample case with everything in it, and you begin again with an empty one. You keep your room and your friends.',
  gives: ['Standing'],
  beats: [
    ['Keeps yesterday’s promise.', "marge:1 Good morning! I told you that I'd explain what happens when you go over your limit. Pull up a chair. It's not as bad as it sounds."],
    ['Shows a real example instead of a rule.', "(She takes a card out of a box and puts it in front of you. It says “Dutch Vandermeer” at the top. Under his name there are five little red shoes, and three of them have been crossed out.)"],
    ['The player would ask this.', "me: What did he do?"],
    ['Says how shoes are lost, through Dutch.', "marge:0 He walked too far, that's all. When you go over your limit, the company has to pay for it, and they don't like that. So they make me cross out a shoe. This one was in January, when he got lost."],
    ['Names Standing.', "marge:0 We call this your Standing. It's how patient the company is with you. Everybody begins with five shoes, and yours are all there. I haven't touched them."],
    ['Shows that it depends on how far over the player goes.', "marge:0 If you go over by a little, I cross out one. If you go over by a lot, it's two, or it's three. I'll give you a list, so that you don't have to remember it."],
    ['The player would ask this.', "me: And when they're all crossed out?"],
    ['Says exactly what is lost.', "marge:2 Then the company makes me let you go. You'd have to hand in your sample case, with everything that you've collected in it, and whatever money you have goes back to the office, too."],
    ['June reacts the way that the player might.', "me:2 I'd lose the job? I only just got here!"],
    ['Says what is kept, and that the player will get another chance.', "marge:1 For one night, sweetheart! I hire you back in the morning. I've done it for Dutch four times. You'd keep your room, and everybody who likes you would still like you."],
    ['Says why it still matters.', "marge:0 But you'd be starting over on the first streets, with hardly anything in your case. It's a shame when that happens, if somebody has built up a good case. So keep an eye on your shoes."],
    ['Tells the player that shoes can be won back.', "marge:0 You can get a shoe back, too. If you take a day off and rest, I'm allowed to erase one. So it isn't the end of the world if you lose one or two."],
    ['Makes it the player’s own.', '(She takes a new card out of the box, and she writes your name at the top.)'],
  ],
};
/** The list that Marge hands over at the end of that scene. */
export const STANDING_CARD = { name: 'Your Standing', rows: [[0, 'You stay within your limit'], [1, 'You go over it by up to a tenth'], [2, 'You go over it by up to two tenths'], [3, 'You go over it by more than that']] as [number, string][], text: 'This is what each day can cost you. With a limit of 30 blocks, a walk of 33 costs one shoe, a walk of 36 costs two, and anything longer costs three. From now on your shoes are at the top of the screen.' };

export const CHOOSE: StoryScene = {
  id: 'choose', when: 'Saturday morning, in the office.', goal: 'Pick the next day’s work.', done: 'The player clicks on a place on the plan.',
  change: 'The player can see where the week is going and what is at the end of it.',
  ask: 'Who is waiting at the end of the plan?', answer: 'Miss Gokhale, who checks the work and decides whether the player gets a bigger area.',
  gives: ['Miss Gokhale', 'review'],
  beats: [
    ['Rewards the first day with a choice.', "marge:1 There, that's the unpleasant part over with. Now for the nice part. You got to every house yesterday, so from now on you get to choose where you go."],
    ['Explains the screen.', "marge:0 This is my plan for the next few days. You start on the left, and you work your way across to the right. You can go anywhere that there's a line to, but you can't go back."],
    ['Tells the player how to compare.', "marge:0 Point at a place, and it will tell you about it. They aren't all the same. Some of them are harder, and some of them pay better, and one or two are days off."],
    ['Gives the area an ending.', "marge:0 And over here, on the far right, is Miss Gokhale. She does the accounts for the company. When you've finished these streets, she comes and spends a day looking over your work. We call that your review."],
    ['The player would ask this.', 'me: What happens if she likes it?'],
    ['Gives the larger goal.', "marge:1 Then you've passed! They give you the whole county to work in, and you get something with wheels to go around it. It's a real promotion. Dutch cried."],
    ['Tells the player how to prepare.', "marge:0 She's fair, but she's stricter than I am. I would try to have a few more things in your sample case before you get to her. They'll make it a lot easier."],
  ],
};

export const SUPPLIERS: StoryScene = {
  id: 'suppliers', when: 'Saturday evening, in the diner.', goal: 'Meet the other suppliers.', done: 'The player chooses a second item.',
  change: 'The player knows that everybody who offers something at supper wants the same thing that Miss Finch wanted.',
  ask: 'Who are the people at supper?', answer: 'They run the other small factories, and they want the player to show their goods to customers.',
  gives: [],
  beats: [
    ['Explains why there are more people tonight.', "marge:1 Well, aren't you popular! Miss Finch went home and told everybody that there was a new salesperson with good manners, and now they've all come to supper."],
    ['Reminds the player who these people are.', "marge:0 Do you remember that I told you about the other factories? The rulers, and the bowls, and all of that? Those are the people who run them. They've each brought along something of theirs to show you."],
    ['Says that it is the same bargain.', "marge:0 It's the same arrangement that you have with Miss Finch. You carry something of theirs, and you show it to people, and they pay for part of your walking. Each of them pays for a different part."],
    ['Tells the player what to do with the empty pockets.', "marge:0 You've got five empty pockets, so you can take one thing home tonight. Let them show you how it works. If you wouldn't buy it yourself, then don't carry it. Nobody here will be offended."],
  ],
};

export const TOBY: StoryScene = {
  id: 'toby', when: 'Saturday night, in the office.', goal: 'Meet the young man on the floor.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows what money is for, and has met somebody who is even newer at working than June is.',
  ask: 'What can you do at the Commissary?', answer: 'Spend money on things for the case, or have something in the case improved.',
  gives: ['Toby', 'Commissary'],
  beats: [
    ['Shows a new person in the middle of something.', '(A young man is sitting on the office floor with his legs crossed. There are brushes all around him, laid out in rows, and he is pointing at them one at a time and moving his lips.)'],
    ['Says who he is and what he does here.', "toby:1 Thirty-eight, thirty-nine. Oh! Hi! You're {name}! I'm Toby. I look after the supply room. I would get up, but then I'd lose my place."],
    ['Asks about what the player can see.', 'me: What are you doing?'],
    ['Shows what he is like: eager, and new at everything.', "toby:0 I'm counting the brushes. Marge needs to know how many we have. I've counted them four times now, and I've gotten four different numbers. I don't understand it, because none of them went anywhere."],
    { why: 'The player helps him or teases him.', pick: [
      { say: 'I think that you are sitting on one.', then: [['Solves his problem.', "(He leans over to one side and feels around underneath himself. He pulls out a brush.)"], ['He is delighted.', "toby:1 I am! I was! Forty-one! That's what I got the second time! Thank you!"]] },
      { say: 'Would you like some help?', then: [['They do it together.', "(You sit down on the floor. He counts, and you make a mark on a piece of paper for every one. It takes a few minutes.)"], ['Shows that it goes better with two people.', "toby:1 Forty-one! And we got it on the first try! I'm going to do it that way every time."]] },
    ] },
    ['June asks about him.', 'me: Have you worked here for a long time?'],
    ['Says something ordinary about him.', "toby:0 Only since the fall. It's my first job. I was so nervous that I called Marge “Mom” on the first day, in front of everybody. She was really nice about it."],
    ['Names the shop, and says what money is for.', "toby:0 Oh, and I run the store! Did anybody tell you about the store? It's called the Commissary, but it's really just the supply room with a sign on it. That's where you can spend your money."],
    ['The player would ask this.', 'me: What can I buy there?'],
    ['Says what the shop does.', "toby:0 Things for your sample case, mostly. And if you've already got something that you like, you can bring it to me, and I'll work on it, and then it's even better. I'm pretty good at that part."],
    ['Says where to find it.', "toby:0 I'm not open every day. Look at the plan that Marge gave you. If there's a shop on it, that's me."],
    ['Ends the evening.', "toby:1 Good night, {name}! Watch out for the ones by the door."],
  ],
};

export const GERALD: StoryScene = {
  id: 'gerald', when: 'After at least eight days of work. The player has the hang of the game by then.', goal: 'Help a man find out where he is.', done: 'June writes his new address on the map.',
  change: 'The player has seen the strange thing happen to somebody overnight, and has done the first useful thing about it.',
  ask: 'What happened to Gerald Ames?', answer: 'His house moved about two miles during the night, with him in it, and nobody moved it.',
  gives: ['Gerald Ames'],
  beats: [
    ['Starts with something ordinary, and it is the wrong answer.', "me: This is Orchard Road, sir."],
    ['Says why that is a problem.', "gerald:2 Orchard Road. Oh, dear. That's what the last person told me, and I was hoping that he was mistaken. You see, I live on Cutler Street."],
    ['The player would guess this.', 'me: Are you visiting somebody? I can help you find the way home.'],
    ['Proves that this is his own house.', "gerald:0 No, no, this is my house. I'm Gerald Ames. That's my number by the door, twenty-two. That's my chair in the window, and that's my breakfast on the table."],
    ['Says exactly what happened, in order.', "gerald:2 Last night I went to bed at ten o'clock. My house was on Cutler Street, across from the school, where it has always been. This morning I came out to get the newspaper, and there wasn't any school. There was all this."],
    ['Puts a distance on it.', "(You unfold your map and look for Cutler Street. It's on the other side of town. You measure it with your thumb, and then you measure it again. It's almost two miles away.)"],
    ['Says it out loud, so that nobody can miss it.', "me: Do you mean that your whole house moved two miles while you were asleep?"],
    ['Shows how strange it is, through small ordinary things.', "gerald:0 I know how it sounds. I've been standing here trying to think of a better explanation. But nothing fell off the shelves. There was still ice in my glass."],
    { why: 'The player asks the question that they have.', pick: [
      { say: 'Did you feel anything?', then: [['Nothing happened that anybody could notice.', "gerald:0 Nothing at all. I slept very well, in fact. I remember thinking how quiet it was. There's usually some noise from the school."]] },
      { say: 'Have you told anybody?', then: [['Shows that the ordinary world has no answer.', "gerald:0 I telephoned the city. A woman there told me to look at an envelope and check my address. I said that I knew my address, and that my house didn't. She hung up."]] },
    ] },
    ['June looks for an ordinary explanation, and there is none.', "(You walk all the way around the house. The grass comes right up to the walls. The flower beds are full of daffodils, and none of them have been disturbed.)"],
    ['Shows what he is afraid of.', "gerald:2 You can tell me the truth. Do you think that I'm losing my mind?"],
    ['June believes him.', "me: No, I don't. Your house has a street number that doesn't belong on this street. I can see it from here. I don't understand it, but I don't think that you made it up."],
    ['Says what is at stake for a person like him.', "gerald:2 Thank you. That helps. What worries me is that nobody knows where I am. My office doesn't, and my mother doesn't. If they came to see me, there would only be an empty lot."],
    ['June does something about it. This is what the job turns out to be.', "me: Then I'll put you on our map, right here. I'll tell Marge, too. She'll know where to find you, and so will I."],
    ['He is grateful.', "gerald:1 Would you do that? That's very kind of you. I feel a good deal better, knowing that I'm written down somewhere."],
  ],
};

export const WALLMAP: StoryScene = {
  id: 'wallmap', when: 'An evening after the player has met Gerald, in the office.', goal: 'Tell Marge what happened, and hear what she knows.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows what is wrong with the world and why their skill matters. They do not know the cause, and neither does anybody else.',
  ask: 'Why does it matter that somebody finds the short way?', answer: 'Places are getting farther apart, people stop visiting, and a place that nobody visits can be lost.',
  gives: ['getting farther apart'],
  beats: [
    ['She can see that something is wrong.', "marge:0 You've been stirring that coffee for five minutes. Did something happen out there today?"],
    ['June says what she has seen.', "me: {clues}"],
    ['Shows that she believes it, and that she already knew.', "(Marge doesn't laugh. She gets up and closes the office door, and then she sits down again, on your side of the desk.)"],
    ['She has been wondering when to say this.', "marge:2 I've been wondering when I ought to tell you about this. I wanted you to get settled first. Come over here, sweetheart. I want you to read something out loud for me."],
    ['Shows the evidence that she has collected.', '(She turns on the lamp by the wall map. There are small numbers next to every street, in her handwriting. Most of them have been crossed out, and new ones have been written beside them.)'],
    ['Explains what the numbers are.', "marge:0 Every January I go out with a measuring wheel, and I measure how long the streets are. I started doing it for your limits. Read me the numbers for Larch Lane, from the top."],
    ['The player hears the street growing.', "me: Nine blocks. Then ten. Then twelve. Then fifteen. Those are all for the same street?"],
    ['Says it plainly.', "marge:0 It's the same street, with the same houses on it. And it isn't only that one. Every street on this map is getting longer. Everybody on it is getting farther away from everybody else."],
    { why: 'The player asks the question that they have.', pick: [
      { say: 'Why is it happening?', then: [['Keeps the cause a mystery, honestly.', "marge:2 I don't know. I wrote to the city, and I wrote to the newspaper, and I asked a man at the college. Nobody could tell me. Most of them didn't write back."]] },
      { say: "Why hasn't anybody noticed?", then: [['Explains why the world looks normal.', "marge:0 It's slow, most of the time. The walk to the store takes you a little longer than it used to, and you think, well, I'm not getting any younger. I thought so, too, until I measured it."]] },
    ] },
    ['Says what is at stake.', "marge:0 What bothers me is what it does to people. If your friend gets too far away, you don't go and see them as often. After a while you don't go at all. And if nobody goes to a place for long enough, then you can't find it anymore."],
    ['Makes that real.', "(She puts her finger on an empty space in the corner of the map. If you look closely, you can see that there was a street there once, and that somebody has erased the name.)"],
    ['Makes that real.', "marge:2 That was Pell Street. I had a friend who lived there, and I kept meaning to visit her. It was two years before I got around to it. I walked up and down all day, and there wasn't any Pell Street."],
    ['June understands the job for the first time.', "me: So this isn't really about the brushes."],
    ['Says why the player is needed. This is the point of the whole game.', "marge:0 The brushes are a good reason to knock on somebody's door. But it's the visit that does something. The streets that you've been walking haven't grown since you started. I went out and measured them twice."],
    ['Finishes the reason.', "marge:0 Somebody has to keep going to see these people. And it has to be somebody who can find a short way around, because there's a little more ground to cover every year."],
    ['Ends the day and gives the player a reason to go on.', "marge:1 That's a lot to hear at this time of night, isn't it? Go to bed. The cards will still come in tomorrow, and people will still want their brushes. We'll just keep going to see them."],
  ],
};

/** What June has seen by then. It depends on who the player has met. */
export const clues = (fence: boolean, gerald: boolean) => gerald ? `I met a man whose whole house moved while he was asleep. I know how that sounds, but I saw it.${fence ? " And Edna's neighbor built a fence that doesn't reach across the yard anymore." : ''}` : fence ? "Edna's neighbor built a fence all the way across the yard, and now there's a gap in it. They didn't lose any boards. I think that the yard got wider." : "It keeps taking me longer to get places than it should. I've walked some of those streets before, and I could swear that they used to be shorter.";

/** The same, read from the save. Edna shows the fence in the last of the scenes in her file. */
export const told = (flags: Record<string, number>) => clues(!!flags.fence, !!flags['gerald#0']);

/** The first time that a bet is possible. */
export const BET: StoryScene = {
  id: 'bet', when: 'The first morning after the first review, or the first morning of the second route.', goal: 'Hear what Dutch has in mind.', done: 'The bet box is on the map.',
  change: 'The player can choose to make a day harder and be paid for it.', ask: 'What do you risk if you take Dutch’s bet?', answer: 'Your own limit goes down for the day, so it is easier to lose Standing.', gives: ['bet'],
  beats: [
    ['He is up to something.', "dutch:1 There you are! Have you got a minute? I've been thinking about something all night. You're getting so good at this that it must be a little bit dull for you."],
    ['Leads up to the offer.', "dutch:0 So I thought, why don't we make a bet on it? I used to do this with a fella in Fenton, back in the thirties. It makes the whole day more interesting."],
    ['Makes the offer in numbers.', "dutch:0 I'll put up five dollars, and I'll say that you can't do it if Marge takes six blocks off for every hundred in your limit. If you think you can do it with twelve off, then I'll make it eleven dollars."],
    ['The player would ask this.', "me: And what do I have to pay you if I lose?"],
    ['Says what is at risk.', "dutch:0 You don't pay me anything! But a bet is a bet. Marge writes down the lower number, and that's your real limit for the day. If you go over it, she crosses out a shoe, the same as always."],
    ['The player would want to know this.', 'me: Do I have to say yes?'],
    ['Leaves it up to the player, and says where to find it.', "dutch:1 Of course not. I'll leave it next to your map every morning, and you can take it or not. Some days are good for it, and some days aren't. I won't be hurt."],
  ],
};

/** The way into the county, after the first review. */
export const COUNTY: StoryScene = {
  id: 'county', when: 'The morning after the first review, at a telephone on the county road.', goal: 'Find out what is different here.', done: 'The plan for the county opens.',
  change: 'The player knows that the blocks are longer here, and has heard of the three new things that they will meet one at a time.', ask: 'Why does the player get something to ride?', answer: 'The county is counted in country blocks, and a country block is a lot longer than one in town.', gives: ['the county'],
  beats: [
    ['Shows where this is.', '(There is a telephone on the wall by the toll booths, where the county road begins. It starts to ring just as you walk up to it.)'],
    ['Shows that she is looking after the player from far away.', "marge:1 Is that you? Oh, good! I've been ringing this telephone on and off for an hour. A truck driver picked it up the first time, and we had a very nice talk."],
    ['Says why the player is here.', "marge:0 Well, this is it. This is the county. It's mostly farms out here, and some little towns. Miss Gokhale wouldn't have sent you if she didn't think that you were ready for it."],
    ['Keeps the same unit, and explains why the player will want to ride.', "marge:0 I still count your limit in blocks, but they're country blocks. A country block goes from one farm to the next one, so it's a lot longer than a block in town. You won't want to walk all of them."],
    { why: 'The player reacts to the size of it.', pick: [
      { say: 'That sounds like a long way to walk.', then: [['Reminds the player that they have something to ride.', "marge:0 It is, so if you took something with wheels from Gus, use it for the long parts. For a short hop it's quicker to go on foot. You'll do whichever one is better."]] },
      { say: 'Is there anything that I should watch out for?', then: [['She has been waiting for that question.', "marge:1 I was hoping that you'd ask me that. I've made a list. Have you got something to write with?"]] },
      { say: 'Who was the truck driver?', then: [['Rewards curiosity with a small, ordinary story.', "marge:0 His name is Earl. He was on his way to see his brother. They haven't spoken since their father's birthday, and it was all about a boat. I told him to just knock and say hello."]] },
    ] },
    ['Names one of the new things.', "marge:0 Some of the bridges out there have a toll, so you have to stop and pay before you can go across. That counts against your limit. Sometimes it's better to go around."],
    ['Names the second one, and promises help with them.', "marge:0 There's a train, too. If it happens to be going your way, it's a very cheap way to travel. You don't have to remember all this. I'll mark it on your map when you come to it."],
    ['Names the third one.', "marge:0 And if you see a road that's full of people, that will be a parade. There's always one going on somewhere out there. You can go through it, but you'll go slowly."],
    ['The player would ask this.', 'me: What are the parades for?'],
    ['Gives the place some life.', "marge:0 Oh, all sorts of things. The fire department has one. Somebody turned a hundred last spring, and she had one. I went to one that was for a cow. She'd won something."],
    ['Ends the call and gives the next step.', "marge:1 Now, have some breakfast before you start. And if you get lost, you find a telephone and you call me. I'm here all day, and I like it when it rings."],
  ],
};

/** Later in the first weeks, on a second visit to Edna. It is the first real evidence. */
export const FENCE: StoryScene = {
  id: 'fence', when: 'After at least eight days of work, on another visit to Edna.', goal: 'Look at what Edna has found.', done: 'Edna visits her friend Rose for the first time since the fall.',
  change: 'The player has seen proof that the ground itself is getting wider.', ask: 'What happened to the fence?', answer: 'It used to cross the whole yard. Nobody moved a board, and now there is a gap.', gives: ['Mr. Petrie', 'Rose'],
  beats: [
    ['Starts with something that has been bothering her.', "edna:0 Oh, I'm glad that it's you. You're good with distances, aren't you? Come over here to the window. I want you to tell me if I'm being silly."],
    ['Shows the evidence.', '(There is a wooden fence across the back of the yard. In the middle of it, where two of the boards should meet, there is a gap. You could drive a car through it.)'],
    ['Says what it used to be.', "edna:0 Mr. Petrie next door built that fence for me in October. It went all the way across. I know that it did, because I stood right here and watched him put in the last board. I took him some pie."],
    ['The player would guess this.', 'me: Did some of the boards fall down in the winter?'],
    ['Says plainly what does not add up.', "edna:2 That's what I said to him. So he went out and counted them. He bought sixty boards in October, and there are sixty boards out there. Every one of them is standing up."],
    ['June works it out slowly.', "me: If all of the boards are there, then the fence is just as long as it ever was."],
    ['June says it out loud, so that nobody can miss it.', "me:2 So it must be the yard. The yard would have to be wider than it was."],
    ['Shows that she had the same thought, and was afraid to say it.', "edna:2 That's what I thought, too, and I didn't like to say it. A yard doesn't get wider."],
    ['Introduces Rose, so that the next part matters.', "edna:0 I'll tell you why it bothers me. I have a friend named Rose. She lives right behind me, on Birch Street. We used to do the crossword together every single morning, at this table."],
    ['Connects Rose to the yard.', "edna:2 She stopped coming in the winter. She told me that it was too far for her to walk. I said, “Rose, it's only across the yard. It's your knees.” I told her that for months."],
    ['Shows what she is sorry for.', "edna:2 And now I think that it might not have been her knees at all."],
    { why: 'The player chooses how to help.', pick: [
      { say: "I'm going past Birch Street. I'll knock on her door.", then: [['Shows what a visit is worth.', "edna:1 Would you do that? Take her this crossword. Tell her that I've left all the easy ones for her, and tell her that I'm sorry. No, wait. I'll get my coat. I'll tell her myself."]] },
      { say: 'Why don’t we walk over there together?', then: [['Shows what a visit is worth.', "edna:1 Now? In these shoes? Well, I don't see why not. Get Biscuit's leash, it's on the hook. He'll want to come, too. He was always fond of Rose."]] },
    ] },
    ['Shows that it helped.', "(It is a much longer walk than it looks. You have to stop once, so that Edna can rest. But when Rose opens the door and sees who is there, she puts both hands over her mouth, and then she starts to laugh.)"],
  ],
};

export const GUS: StoryScene = {
  id: 'gus', when: 'The evening of the fifth day of visits, behind the motel.', goal: 'Meet the mechanic.', done: 'The scene ends, and the bed is open.',
  change: 'The player knows where a vehicle will come from after the review.',
  ask: 'When do you get something to drive?', answer: 'After the review, from Gus.', gives: ['Gus'],
  beats: [
    ['Shows a new person at work.', '(There is a man behind the motel with his head under the hood of a car. The radio is on. He holds out one hand behind him without looking up.)'],
    ['Shows what he is like: busy, and short with words.', "gus:0 Wrench. The small one."],
    ['The player helps before they are introduced.', '(There are about thirty tools on the ground. You find a small wrench, and you put it in his hand.)'],
    ['He looks up and introduces himself.', "gus:0 Thanks. That's the right one, too. Toby always gives me the pliers. Oh. You're not Toby."],
    ['June introduces herself.', "me: No, I'm {name}. I'm new. I'm in room four."],
    ['Says who he is and what he does.', "gus:0 The one who fixed Dutch's map. I heard. I'm Gus. I look after the cars. I look after the pipes, too, but I like the cars better."],
    ['June says what she does not have.', "me: I don't have a car. I've been walking."],
    ['Connects the review to a vehicle.', "gus:0 You won't be for long. You've got your review coming up. When you pass it, you come and see me. I'll have two things here with wheels on them, and you can pick one."],
    { why: 'The player asks what they want to know.', pick: [
      { say: 'What kind of things?', then: [['Gives something to look forward to.', "gus:0 It might be a bicycle. It might be a moped. It depends on what's running that day. I don't promise anybody a car. I promised Wendell a car once, and he still brings it up."]] },
      { say: 'Can you fix the ice machine, too?', then: [['Explains the broken machine that the player can see out front.', "gus:0 I could fix that thing in ten minutes. But it belongs to the ice company, and nobody's allowed to touch it except their man. I've been calling him since Christmas."]] },
    ] },
    ['Says why the player will need it.', "gus:0 You'll want the wheels, believe me. The county starts at the end of this road, and it's a long way between houses out there. Hand me that rag before you go, would you?"],
  ],
};

/** In the order that a player meets them. */
export const STORY: StoryScene[] = [KNOCK, OFFER, MOTHER, RIDE, ARRIVE, OFFICE, CASE, KEY, SUPPER, MORNING, SALES.hearth, SALES.bottle, SALES.lint, EDNA, FINCH, GOODTURN, GOODTURN2, STANDING, CHOOSE, SUPPLIERS, TOBY, GUS, COUNTY, BET, FENCE, GERALD, WALLMAP];

/** Words that belong to this world. Each one has to be introduced by the scene that is named here before anybody uses it. */
export const LEDGER: [RegExp, string][] = [
  [/Dutch|Vandermeer/, 'knock'], [/\bbrush/i, 'knock'], [/\bMarge\b/, 'knock'], [/Depot/, 'offer'], [/Harmon/, 'offer'], [/the company|head office/, 'offer'], [/sample case/, 'office'], [/factor(y|ies)/, 'office'], [/pocket/, 'case'], [/\bcards?\b/, 'office'], [/room four/, 'key'],
  [/Walt\b/, 'office'], [/meatloaf/, 'supper'], [/\blimit\b/, 'morning'], [/Standing/, 'standing'], [/Maple Hollow/, 'morning'], [/Edna|Kowalczyk|Larch Lane/, 'morning'], [/Biscuit/, 'edna'], [/Leverage/, 'edna'],
  [/Finch/, 'office'], [/Gokhale/, 'choose'], [/\breview\b/, 'choose'], [/Commissary/, 'toby'], [/Toby/, 'toby'], [/Gerald|Ames/, 'gerald'], [/Petrie|\bfence\b|\bRose\b/, 'fence'], [/\bbets?\b/, 'bet'], [/Pell Street/, 'wallmap'], [/\bGus\b/, 'gus'],
];
/** Words that would give the strange part of the world away. No scene before FENCE may use one of them. */
export const TOO_EARLY = /Coleman|empty field|(house|street)s? (has |have )?(moved|grown)|getting (longer|farther)|farther apart/i;
