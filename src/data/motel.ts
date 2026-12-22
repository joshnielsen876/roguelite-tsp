import type { Meta } from '../core/meta';
import type { Line } from './script';

/** What the player notices about a thing at the motel. Looking again gives the next one. */
export type Look = (m: Meta, day: number) => Line[][];
const seen = (m: Meta, k: string) => !!m.flags[k];

export const LOOK: Record<string, Look> = {
  one: (_, d) => d < 5 ? [['(You knock at number one. A man calls out that he already has towels.)'], ["(There's a newspaper on the mat, and a pair of golf shoes.)"]] : [['(Number one has checked out. The bed is stripped, and the window is open.)']],
  two: (m) => [m.met.includes('priya') ? ['(Miss Gokhale has number two. There is a clean doormat, and a pair of rubber boots beside it.)'] : ["(There's a light on in number two, and somebody is using an adding machine.)"]],
  three: () => [["(Nobody has number three at the moment. You can see some folded sheets and a mop through the gap in the curtain.)"], ["(It's locked.)"]],
  chair: () => [['(You sit down. One of the straps is about to go, so you sit on the other side.)', '(A truck goes by. After a while there is another one.)'], ['(You sit for a minute and get the gravel out of your shoe.)']],
  ice: (m, d) => seen(m, 'eve:marge#2') ? [["(It's running. There's plenty of ice in it, and last year's calendar is taped on the side.)"]] : seen(m, 'eve:gus#1') ? [['(The light is on. It drops some ice, and you jump.)'], ['(You take a piece of ice. It is nice and cold.)']] : d > 3 ? [['(The sign says “out of order.” Under it, in pencil, somebody has written “still.”)'], ["(You lift the lid anyway. It's dry inside, and the scoop is lying on the bottom.)"]] : [['(You lift the lid. There is no ice. Somebody has left a flashlight in there.)'], ['(It makes a clicking noise every few seconds.)']],
  soda: () => [['(There are five buttons. You press grape and get an orange.)'], ['(You press root beer this time. It is another orange. You drink it anyway.)']],
  keys: () => [['(There are sixteen hooks, and only four rooms on this side. Some of the keys look pretty old.)'], ["(The hook for number four is empty. You've got that one in your pocket.)"]],
  wallmap: (_, d) => d < 1 ? [['(It is a map of the whole county. There are pins in it, and red thread between the pins.)', "me: Are these all people?", "marge:0 Customers, mostly. The blue one's my dentist."]] : [['(You find Maple Hollow, and then the motel. They look very close together from here.)'], ['(One of the red pins has been moved so many times that the hole won\'t hold it.)']],
  tube: () => [['(There is a hatch in the pipe with a brass handle. A card says “Slips only. No food.”)'], ['(You put your ear against the pipe. There is some air moving in it.)']],
  cabinet: () => [['(The top drawer is A to F, and it is stuffed full. There is a hot plate in the second one, and a box of tea bags.)']],
  ledger: (m) => m.met.includes('priya') ? [['(This is where Miss Gokhale works. The pencils are lined up next to the ledger.)'], ['(There is a tray marked “receipts.” Yours is on top.)']] : [['(It is a very tidy desk. There is a green ledger on it, and a cup of sharp pencils.)']],
  window: () => [["(It's the good booth. Somebody has carved W.P. into the table, and then tried to sand it off.)"], ['(From here you can see the road, and the bus stop, and the back of the sign.)']],
  pie: (_, d) => [[`(Under the lid there is ${['a cherry pie', 'an apple pie', 'half a lemon meringue', 'a rhubarb pie', 'one slice of something with coconut'][d % 5]}. The note says “Ask first. W.”)`], ["(It's still there. You ask first. Walt says all right.)", '(You have a slice, standing up.)']],
  phone: () => [["(You pick it up. There are two women on the line already, and one is telling the other about her hip. You hang up.)", "(You'll have to try again later.)"], ["(You think about calling home. It's long distance, and you only have a dime.)"], ['(They are still talking.)']],
  jigsaw: (m, d) => seen(m, 'eve:toby#1') ? [["(The jigsaw is finished. It's a harbor. Somebody has already put a coffee cup down on it.)"]] : d >= 6 ? [["(It's all done except for one piece, in the sky. You look on the floor, but it isn't there.)"]] : d > 1 ? [['(Someone has done the boats since yesterday. You try a blue piece in four places.)', '(You find where it goes on the fifth.)'], ["(You turn over a few more pieces. It's mostly sky.)"]] : [["(Somebody has done the edges. You look around for the lid with the picture on it, but you can't find it.)"]],
  mirror: () => [['(You practice saying hello.)', 'me: Hello.', 'me: Hello! Hi. Good morning.', '(You decide to go with “good morning.”)'], ["(There's a chip in one corner, and a sticker from the store that nobody ever got off.)"], ['(You need a haircut.)']],
  ducks: () => [["(It's a picture of a duck pond. There are two ducks.)"], ['(You thought the one on the left was asleep yesterday. Maybe you were looking at the other one.)'], ['(The frame is a little crooked. You straighten it.)']],
  view: (_, d) => [['(You can see the parking lot, and past that a field, and a light on in a farmhouse.)'], [d > 12 ? '(You look for the farmhouse. It takes you a minute. It must be the angle.)' : '(There is a dog trotting along by the road.)']],
  tap: (m) => seen(m, 'eve:marge#1') ? [['(There is a note over the sink in Marge\'s writing. “Hot is hot now. Sorry.”)', '(You try it. It is.)']] : [['(You turn on the tap that says cold and let it run.)', '(It is still cold.)'], ['(It is warm now. You wash your face.)']],
  ladder: () => [['(It goes up to the roof. There is a jar up there with a cloth over it, and something green inside.)'], ['(Gus shouts that the third rung is no good.)']],
  laundry: () => [['(Sheets, mostly. Somebody has pegged out one very small sweater.)'], ['(They are nearly dry. You take in the ones on the end, because it might rain.)']],
  moped: () => [["(It's a little moped, mint green, with some mud on it. There's a tag on the handlebar that says “do not touch.”)"]],
  car: () => [['(The hood is up. You look at the engine for a while. It is a lot dirtier than you expected.)'], ['(There is a road map in the glove box, and a pack of gum.)']],
  tree: () => [['(There are some initials cut into it. Most of them are too old to read.)'], ['(A bird has its nest in the fork. You look for eggs, but it is sitting on them.)']],
};

/** Things that people have given the player. They turn up in room four. */
export interface Keepsake { id: string; art: string; x: number; y: number; h: number; label: string; when: (m: Meta) => boolean; lines: Line[] }
export const KEEPSAKES: Keepsake[] = [
  { id: 'k-coat', art: 'ic_d-5', x: .135, y: .845, h: .07, label: 'Shoes', when: m => (m.flags.days ?? 0) > 0, lines: ['(Your work shoes. You have put newspaper in them, the way Dutch told you to.)'] },
  { id: 'k-thermos', art: 'ic_b-0', x: .315, y: .52, h: .085, label: 'Thermos', when: m => (m.bond.lorraine ?? 0) >= 3, lines: ["(Lorraine's spare thermos. She wants it back sometime, but she said there's no hurry.)"] },
  { id: 'k-postcard', art: 'ic_d-4', x: .335, y: .3, h: .07, label: 'Postcard', when: m => (m.bond.halina ?? 0) >= 2, lines: ['(It is a picture postcard of the bridge. Someone has drawn a big ship on it in crayon.)'] },
  { id: 'k-volume', art: 'ic_b-3', x: .712, y: .597, h: .08, label: 'Encyclopedia', when: m => !!m.flags.entry, lines: ["(The Keeper's spare volume. It's the letter C, and it has crumbs in it.)"] },
  { id: 'k-brush', art: 'ic_a-4', x: .6, y: .3, h: .1, label: 'Hearth brush', when: m => !!m.flags.brush && !m.flags.delivered, lines: ["(Mrs. Kowalczyk's old brush, for her son. It still has the string on it.)"] },
  { id: 'k-candle', art: 'ic_c-9', x: .692, y: .597, h: .06, label: 'Candle', when: m => m.wins > 0, lines: ['(There was a power cut, and this was outside your door in the morning. It is about half gone.)'] },
];
