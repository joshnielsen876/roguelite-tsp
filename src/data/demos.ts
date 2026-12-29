import type { Line } from './script';

/** What the maker does the first time that the player looks at their product. The player should want one by the end of it. */
export const DEMO: Record<string, Line[]> = {
  mat: [
    '(Mr. Lathrop is standing in the doorway of the diner. He has a rolled-up mat under one arm, and he does not come in.)',
    'halloway:0 Good evening. Would you be so kind as to ask me in?',
    'me: Of course. Come in.',
    '(He unrolls the mat at your feet. It is thick and brown, and it says “WELCOME.”)',
    'halloway:0 Stand on it, please. In your socks.',
    '(You take off your shoes and stand on it. It feels like warm grass.)',
    "halloway:0 I put one in front of every door that I'm fond of. After a long day, it is a fine thing to see that word on the ground.",
    'me: I walked all day. I might not get off.',
    'halloway:0 That is the idea. If you carry it, I will pay for part of your last trip, the one that brings you home.',
  ],
  paring: [
    '(Cass Severin puts a tomato on the table in front of you, and a little knife next to it.)',
    "severin:0 Don't press. That's all that I ask. Everybody presses.",
    '(You set the knife on the tomato. You are about to push when it goes through by itself.)',
    'me: I hardly touched it!',
    "severin:0 I know. Now hold up a slice. Can you see me?",
    '(You can see Cass through the tomato. Cass winks.)',
    "severin:0 It takes the worst part and makes it easy. I'll do the same for your day. Whichever trip is the longest, I'll pay for a good piece of it.",
  ],
  windup: [
    '(Tick Meridian already has his coat on. He opens one side of it, and there are twenty watches pinned to the lining. They are all ticking together.)',
    "meridian:0 I can't stay. Hold out your hand.",
    '(He puts a small silver watch in it and winds it four times. You can feel it start.)',
    "meridian:0 No battery. You wind it in the morning, and it runs best when it's just been wound. So do people.",
    'me: It does make me want to get up and go.',
    "meridian:0 You see? If you carry it, I'll pay for part of your first four trips. After that you're on your own. I really can't stay.",
    '(He sits down and orders some pie.)',
  ],
  knocker: [
    '(Mr. Lathrop has brought a heavy brass ring with a lion on it. He has also brought a piece of a door to hang it on.)',
    'halloway:0 Would you knock, please?',
    '(You lift the ring and let it fall. Everybody in the diner turns around to see who has come.)',
    '(The shutter behind the counter goes up an inch. After a moment, it goes down again.)',
    'halloway:0 Even the cook. You cannot buy a better hello than that.',
    "halloway:0 The first door is always the hardest one. If you carry this, I will pay for part of the walk to it.",
  ],
  hearth: [
    "(Miss Finch sprinkles a spoonful of sugar on the table. Then she hands you a stiff black brush.)",
    'finch:0 Go around the outside, dear, and work your way in.',
    '(You sweep it up in one loop. There is not a grain left.)',
    "finch:1 Very neat. You see, if you don't go back over your own path, you don't have to do anything twice.",
    'finch:0 It is the same with a day of walking. If your route never crosses itself, I will pay for a bit of all of it.',
  ],
  bottle: [
    '(Miss Finch sets a tall, narrow vase in front of you. There is something green at the bottom.)',
    'finch:0 That has been there since Easter. Would you see to it, please?',
    '(You push the little brush all the way down and turn it. It squeaks, and the green comes off.)',
    'me: I would never have gotten my hand in there.',
    'finch:0 It is made for tight places. So if two houses are close together, I will pay for part of the walk between them.',
  ],
  lint: [
    '(Miss Finch looks at your sleeve, and then she looks at you.)',
    'finch:0 You have been visiting somebody with a dog.',
    '(She hands you a roller. You run it up your arm once, and there is a clean stripe.)',
    '(You do the other sleeve. Then you do the front.)',
    "finch:1 Nobody ever stops at one. It takes a little bit away each time, and that adds up. I'll do the same with your walk, and take a little off every trip.",
  ],
};
