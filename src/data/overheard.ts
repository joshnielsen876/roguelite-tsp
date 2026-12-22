/**
 * Small talk that the player overhears while walking past. It asks for nothing and explains nothing.
 * Each exchange is a list of [who, words], and it plays when everybody in it is in the same place.
 */
export interface Overheard { when?: 'day' | 'evening'; says: [string, string][] }
export const OVERHEARD: Overheard[] = [
  { says: [['wendell', "Winnie, have you got a five?"], ['winona', 'I had a five on Monday.'], ['wendell', "That's what I mean. That was a good five."]] },
  { says: [['winona', "You've got mustard on your cuff."], ['wendell', 'Where?'], ['winona', 'The other one.'], ['wendell', "Oh, that's from yesterday."]] },
  { says: [['winona', 'Did you ring Mother?'], ['wendell', 'I was going to.'], ['winona', "She'll be at bridge now until four."]] },
  { says: [['dutch', "Is this decaf? This tastes like decaf."], ['dutch', "It's all right. I'll drink it."]] },
  { says: [['dutch', 'They used to put the lemon one on Wednesdays.'], ['wendell', "It's Wednesday?"], ['dutch', 'No.']] },
  { says: [['finch', 'Sit up, Mr. Vandermeer. You will get a hump.'], ['dutch', "I've got one. It's paid for."]] },
  { says: [['finch', 'Has anybody got a piece with a bit of mast on it?'], ['winona', 'Is it brown?'], ['finch', 'Well, it is a mast.']] },
  { says: [['finch', 'That is not where that goes.'], ['wendell', 'It nearly fits.'], ['finch', 'Take it out, please.']] },
  { when: 'evening', says: [['odalys', 'Pass the ketchup down?'], ['wendell', "It's empty. You have to bang it."], ['odalys', "I've been banging it."]] },
  { when: 'evening', says: [['dutch', "Those lights are the bus. That's the nine-ten."], ['odalys', "It's twenty past."], ['dutch', "That's him, then."]] },
  { when: 'evening', says: [['odalys', 'What time is the kitchen till?'], ['dutch', 'Until he goes home.']] },
  { says: [['marge', 'Depot. No, dear, this is the motel. Well, it is both.']] },
  { says: [['marge', "Hold on, I'll look. I'm looking. No, it isn't here either."]] },
  { says: [['marge', 'Has anybody had my stapler?'], ['priya', 'It is in your other hand, Marge.'], ['marge', 'Oh, for heaven’s sake.']] },
  { says: [['priya', 'Marge, does this say seven or one?'], ['marge', 'Let me see. Oh, I wrote that. I have no idea.']] },
  { says: [['ignatius', 'Good morning, Miss Gokhale. Good morning, Marge.'], ['marge', 'You said good morning already, honey.'], ['ignatius', 'I went out and came in again.']], when: 'day' },
  { says: [['ignatius', 'Nine is not on its hook.'], ['marge', 'Nine is in the door, Ignatius.'], ['ignatius', 'Ah. Yes. I left it for them.']] },
  { when: 'evening', says: [['marge', 'Are you still here? Go and eat.'], ['priya', 'I have two more columns.'], ['marge', "They'll keep. The soup won't."]] },
  { says: [['gus', 'Come on. Come on, you had it a minute ago.']] },
  { says: [['gus', "Now where's the ten? I just had the ten."], ['meander', 'You are standing on it.'], ['gus', 'Thanks.']] },
  { when: 'day', says: [['meander', 'It might rain.'], ['gus', 'The radio says no.'], ['meander', 'Well, the radio is indoors.']] },
  { says: [['toby', 'Good afternoon, ma’am. No. Hello there! No.'], ['toby', 'Good afternoon.']], when: 'day' },
  { when: 'day', says: [['odalys', 'You practicing on that door again?'], ['toby', "It's a good door. Nobody lives in it."]] },
  { when: 'evening', says: [['meander', 'Have you eaten, Toby?'], ['toby', 'I had crackers.'], ['meander', 'That is a start.']] },
];
/** What Marge calls out when a trip has ended and the player walks back in. */
export const WELCOME: Record<'lost' | 'left' | 'won', string[]> = {
  lost: ["There you are! Don't look like that. I did your form already, you only have to sign it.", "Oh, good, you're back. Head office rang. I told them I'd lost your file.", "Come in, sit down. It happens to everybody. It happened to Dutch four times.", "You look worn out. There's coffee. We'll start you again tomorrow, that's all."],
  left: ["You're back early! Good. Your room's just how you left it.", "Oh, hello, you. I thought you were still out past the river.", "There you are. I kept your mail. It's mostly for the last person."],
  won: ["You did it! You went the whole way! Everybody, look who it is!", "Look at you. All that way and back. Have you had anything to eat?"],
};
