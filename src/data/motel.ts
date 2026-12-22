import type { Meta } from '../core/meta';
import type { Line } from './script';

/** What the player notices about a thing at the motel. Looking again gives the next one. */
export type Look = (m: Meta, day: number) => Line[][];
const seen = (m: Meta, k: string) => !!m.flags[k];

export const LOOK: Record<string, Look> = {
  one: (_, d) => d < 5 ? [['(You knock at number one. A man calls out that he already has towels.)'], ["(There's a newspaper on the mat, and a pair of golf shoes.)"]] : [['(Number one has checked out. The bed is stripped, and the window is open.)']],
  two: (m) => [m.met.includes('priya') ? ['(Miss Gokhale has number two. There is a very clean doormat, and the curtain is open exactly halfway.)'] : ["(There's a light on in number two, and somebody is using an adding machine.)"]],
  three: () => [['(Number three is Toby\'s old linen closet. Someone has taped up a sign that says “linens,” and under that, “not Toby.”)'], ['(It is locked.)']],
  chair: () => [['(You sit down. One of the straps is about to go, so you sit on the other side.)', '(A truck goes by. After a while there is another one.)'], ['(You sit for a minute and get the gravel out of your shoe.)']],
  ice: (m, d) => seen(m, 'eve:marge#2') ? [['(It hums. There are two trays of ice in it, and last year\'s calendar is taped on the side.)']] : seen(m, 'eve:gus#1') ? [['(The light is on. It drops some ice, and you jump.)'], ['(You take a piece. It tastes a bit like pennies.)']] : d > 3 ? [['(The sign says “out of order.” Under it, in pencil, somebody has written “still.”)'], ["(You try the scoop anyway. It's just a scoop.)"]] : [['(You lift the lid. There is a flashlight in there, and a sandwich.)'], ['(It makes a clicking noise. It has been making it since you got here.)']],
  soda: () => [['(There are five buttons. You press grape and get an orange.)'], ['(You press orange, to be safe. It is an orange.)']],
  keys: () => [['(There are sixteen hooks, and the motel has four rooms on this side. You count the hooks again.)'], ["(Yours is missing, because it's in your pocket. You check.)"]],
  wallmap: (_, d) => d < 1 ? [['(It is a map of the whole county. There are pins in it, and red thread between the pins.)', "me: Are these all people?", "marge:0 Customers, mostly. The blue one's my dentist."]] : [['(You find Maple Hollow, and then the motel. They look very close together from here.)'], ['(One of the red pins has been moved so many times that the hole won\'t hold it.)']],
  tube: () => [['(There is a hatch in the pipe with a brass handle. A card says “Slips only. No food. This means you.”)'], ['(You put your ear on it. It sounds like the inside of a shell.)']],
  cabinet: () => [['(The top drawer is A to F. The second drawer is a hot plate.)']],
  ledger: (m) => m.met.includes('priya') ? [['(The pencils are lined up by length. You keep your hands in your pockets.)'], ['(There is a tray marked “receipts.” There is one receipt in it, and it is yours.)']] : [['(It is a very tidy desk. There is a green ledger on it, and somebody has sharpened all the pencils.)']],
  window: () => [["(It's the good booth. Somebody has carved W.P. into the table, and then tried to sand it off.)"], ['(From here you can see the road, and the bus stop, and the back of the sign.)']],
  pie: (_, d) => [[`(Under the lid there is ${['a cherry pie', 'an apple pie', 'half a lemon meringue', 'a rhubarb pie', 'one slice of something with coconut'][d % 5]}. The note says “Ask first. W.”)`], ["(It's still there. You ask first. Walt says all right.)", '(It is very good pie.)']],
  phone: () => [["(You pick it up. Somebody named Doris is telling somebody named Jean about her hip. You put it down again, very carefully.)"], ["(You think about calling home. It's long distance, and you only have a dime.)"], ['(It is still Doris.)']],
  jigsaw: (m, d) => seen(m, 'eve:toby#1') ? [["(The jigsaw is finished. It's a harbor. Nobody wants to be the one to put it back in the box.)"]] : d >= 6 ? [["(It's all done except for one piece, in the sky. You look on the floor again.)"]] : d > 1 ? [['(Someone has done the boats since yesterday. You try a blue piece in four places.)', '(You find where it goes on the fifth.)'], ["(You turn over a few more pieces. It's mostly sky.)"]] : [["(Somebody has done the edges. The lid is missing, so nobody knows what it's going to be.)"]],
  mirror: () => [['(You practice saying hello.)', 'me: Hello.', 'me: Hello! Hi. Good morning.', '(You decide to go with “good morning.”)'], ["(You practice looking surprised to see somebody. It doesn't look like that.)"], ['(You need a haircut.)']],
  ducks: () => [["(It's a picture of a duck pond. There are two ducks.)"], ['(You could have sworn that the one on the left was asleep yesterday. You have been very tired.)'], ['(Two ducks.)']],
  view: (_, d) => [['(You can see the parking lot, and past that a field, and a light on in a farmhouse.)'], [d > 12 ? '(You look for the farmhouse. It takes you a minute. It must be the angle.)' : '(There is a dog trotting along by the road. It looks like it knows where it\'s going.)']],
  tap: (m) => seen(m, 'eve:marge#1') ? [['(There is a note over the sink in Marge\'s writing. “Hot is hot now. Sorry.”)', '(You burn your hand anyway.)']] : [['(You turn on the tap that says cold and let it run.)', '(You let it run a while longer.)'], ['(It has got as far as warm.)']],
  ladder: () => [['(It goes up to the roof. There is a jar up there with a cloth over it, and something green inside.)'], ['(Gus shouts that the third rung is no good.)']],
  laundry: () => [['(Sheets, mostly. Somebody has pegged out one very small sweater.)'], ['(They are nearly dry. You take in the ones on the end, because it might rain.)']],
  moped: () => [["(There's a tag on the handlebar that says “do not touch,” and a second tag that says “that means you too, Dutch.”)"]],
  car: () => [['(The hood is up. You look at the engine for a while, the way people do.)'], ['(There is a map in the glove box, folded so that it will never go back the right way.)']],
  tree: () => [['(There are some initials cut into it. One pair has been crossed out and done again lower down.)'], ['(A bird has its nest in the fork. It looks at you until you go away.)']],
};

/** Things that people have given the player. They turn up in room four. */
export interface Keepsake { id: string; art: string; x: number; y: number; h: number; label: string; when: (m: Meta) => boolean; lines: Line[] }
export const KEEPSAKES: Keepsake[] = [
  { id: 'k-coat', art: 'ic_d-5', x: .135, y: .845, h: .07, label: 'Shoes', when: m => (m.flags.days ?? 0) > 0, lines: ['(Your work shoes. You have put newspaper in them, the way Dutch told you to.)'] },
  { id: 'k-thermos', art: 'ic_b-0', x: .315, y: .52, h: .085, label: 'Thermos', when: m => (m.bond.lorraine ?? 0) >= 3, lines: ["(Lorraine's spare thermos. She says that she'll want it back, and then she says there's no hurry.)"] },
  { id: 'k-postcard', art: 'ic_d-4', x: .335, y: .3, h: .07, label: 'Postcard', when: m => (m.bond.halina ?? 0) >= 2, lines: ['(It is a picture postcard of the bridge. Someone has drawn a ship on it in crayon, and the ship is bigger than the bridge.)'] },
  { id: 'k-volume', art: 'ic_b-3', x: .665, y: .53, h: .08, label: 'Encyclopedia', when: m => !!m.flags.entry, lines: ["(The Keeper's spare volume. It is C. There are crumbs in the part about cheese.)"] },
  { id: 'k-brush', art: 'ic_a-4', x: .6, y: .3, h: .1, label: 'Hearth brush', when: m => !!m.flags.brush && !m.flags.delivered, lines: ["(Mrs. Kowalczyk's old brush, for her son. It still has the string on it.)"] },
  { id: 'k-candle', art: 'ic_c-9', x: .69, y: .53, h: .06, label: 'Candle', when: m => m.wins > 0, lines: ['(There was a power cut, and this was outside your door in the morning. It is about half gone.)'] },
];
