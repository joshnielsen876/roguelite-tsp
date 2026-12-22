import type { Held, Stop } from '../core/types';

export interface LegCtx {
  k: number; last: number; len: number; cost: number; prev: number; next: number; from: Stop; to: Stop;
  longest: number; shortest: number; leverage: number; hoodDone: boolean; ride: boolean; held: Held;
}
export interface RouteCtx {
  legs: { len: number; cost: number; toll: number; from: number; to: number }[]; total: number; crossings: number; skippedGold: number;
  tolls: number; hoodRuns: number; hoods: number; held: Held; stops: Stop[]; lateFees: number; leverage: number; drift: number;
}
export type Rarity = 'common' | 'uncommon' | 'rare';
export interface Product {
  id: string; name: string; by: string; rarity: Rarity; icon: string;
  v: [number, number, number];               // the number that a tune-up improves
  text: (v: number, h?: Held) => string;
  leg?: (c: LegCtx, v: number) => number | void;  // returns the new cost of a leg
  route?: (c: RouteCtx, v: number) => number | void; // returns the miles to add (negative saves)
  allow?: (v: number) => number;             // allowance percentage points
  money?: (c: RouteCtx, v: number, under: number) => number;
  lev?: (c: RouteCtx, v: number) => number;
  tag?: 'cross' | 'skip' | 'stretch' | 'tolls' | 'late' | 'grace' | 'shield' | 'wager' | 'copy' | 'grow';
}
const off = (c: number, pct: number) => c * (1 - pct / 100);
const ord = (n: number) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

export const PRODUCTS: Product[] = [
  // Ambrose Halloway, the first Threshold
  { id: 'knocker', name: 'Brass Knocker', by: 'halloway', rarity: 'common', icon: 'ic_a-0', v: [40, 55, 70], text: v => `The first leg of every route costs ${v}% less.`, leg: (c, v) => c.k === 0 ? off(c.cost, v) : undefined },
  { id: 'mat', name: 'Welcome Mat', by: 'halloway', rarity: 'common', icon: 'ic_a-1', v: [40, 55, 70], text: v => `The leg home to the Depot costs ${v}% less.`, leg: (c, v) => c.k === c.last ? off(c.cost, v) : undefined },
  { id: 'chime', name: 'Three-Tone Chime', by: 'halloway', rarity: 'uncommon', icon: 'ic_a-2', v: [26, 35, 44], text: v => `Every 3rd leg costs ${v}% less.`, leg: (c, v) => c.k % 3 === 2 ? off(c.cost, v) : undefined },
  { id: 'revolving', name: 'Revolving Door', by: 'halloway', rarity: 'rare', icon: 'ic_a-3', v: [6, 5, 4], text: v => `Every ${ord(v)} leg is as good as free.`, leg: (c, v) => c.k % v === v - 1 ? 0 : undefined },
  // Philippa Finch, the first Tidying
  { id: 'hearth', name: 'Hearth Brush', by: 'finch', rarity: 'common', icon: 'ic_a-4', v: [6, 9, 12], tag: 'cross', text: v => `If your thread never crosses itself, the whole route costs ${v}% less.`, route: (c, v) => c.crossings === 0 ? -c.total * v / 100 : undefined },
  { id: 'bottle', name: 'Bottle Brush', by: 'finch', rarity: 'common', icon: 'ic_a-5', v: [24, 32, 40], text: v => `Legs shorter than 2.5 miles cost ${v}% less.`, leg: (c, v) => c.len < 2.5 ? off(c.cost, v) : undefined },
  { id: 'lint', name: 'Lint Roller', by: 'finch', rarity: 'common', icon: 'ic_a-6', v: [0.2, 0.3, 0.4], text: v => `Rolls ${v} miles off every leg.`, leg: (c, v) => c.cost > 0 ? c.cost - v : undefined },
  { id: 'broom', name: 'Push Broom', by: 'finch', rarity: 'uncommon', icon: 'ic_a-7', v: [15, 20, 25], text: v => `Each leg that is shorter than the leg before it costs ${v}% less.`, leg: (c, v) => c.k > 0 && c.len < c.prev ? off(c.cost, v) : undefined },
  // Big Dale Odom, the first Measure
  { id: 'yardstick', name: 'Company Yardstick', by: 'odom', rarity: 'common', icon: 'ic_a-8', v: [.5, .75, 1], text: v => `The cost of every leg is rounded down to a multiple of ${v === 1 ? '1 mile' : v + ' miles'}.`, leg: (c, v) => Math.floor(c.cost / v + 1e-9) * v },
  { id: 'ruler', name: 'Folding Ruler', by: 'odom', rarity: 'uncommon', icon: 'ic_a-9', v: [26, 35, 44], text: v => `A leg within 0.7 miles of the length of the leg before it costs ${v}% less.`, leg: (c, v) => c.k > 0 && Math.abs(c.len - c.prev) <= .7 ? off(c.cost, v) : undefined },
  { id: 'odometer', name: 'Odometer Key', by: 'odom', rarity: 'rare', icon: 'ic_a-10', v: [100, 100, 100], text: () => 'The longest leg of the route is as good as free. Dale will not say how.', leg: c => c.k === c.longest ? 0 : undefined },
  { id: 'tape', name: 'Golden Tape', by: 'odom', rarity: 'uncommon', icon: 'ic_a-11', v: [9, 12, 15], text: v => `The whole route costs ${v}% less if every leg is shorter than 6 miles.`, route: (c, v) => c.legs.every(l => l.len < 6) ? -c.total * v / 100 : undefined },
  // Auntie Thermidor, the first Keeping Warm
  { id: 'thermos', name: 'Tartan Thermos', by: 'thermidor', rarity: 'uncommon', icon: 'ic_b-0', v: [1.2, 1.7, 2.2], text: v => `Each leg costs ${v}% less for every door already visited, up to 25%.`, leg: (c, v) => c.k > 0 ? off(c.cost, Math.min(25, v * c.k)) : undefined },
  { id: 'casserole', name: 'Casserole Dish', by: 'thermidor', rarity: 'common', icon: 'ic_b-1', v: [5, 7, 9], text: v => `Head office allows ${v}% more miles. Somebody sent the accountants a casserole.`, allow: v => v },
  { id: 'hotwater', name: 'Hot Water Bottle', by: 'thermidor', rarity: 'uncommon', icon: 'ic_b-2', v: [3, 6, 9], tag: 'stretch', text: v => `Roads stop stretching for you: Drift and expansion have no effect. The route also costs ${v}% less.`, route: (c, v) => -c.total * v / 100 },
  // Everett Britt, the first Name
  { id: 'volume', name: 'Volume A to Z', by: 'britt', rarity: 'uncommon', icon: 'ic_b-3', v: [17, 23, 29], text: v => `A leg to a door later in the alphabet than the last one costs ${v}% less.`, leg: (c, v) => c.from.letter && c.to.letter && c.to.letter > c.from.letter ? off(c.cost, v) : undefined },
  { id: 'index', name: 'Card Index', by: 'britt', rarity: 'common', icon: 'ic_b-4', v: [0.7, 1, 1.3], text: v => `Doors that start with a vowel are already on file. Legs to them cost ${v} miles less.`, leg: (c, v) => c.to.letter && 'AEIOU'.includes(c.to.letter) ? c.cost - v : undefined },
  // Nilda Voss, the Void
  { id: 'vacuum', name: 'Upright Vacuum', by: 'voss', rarity: 'rare', icon: 'ic_b-5', v: [1, 1, 2], tag: 'skip', text: v => `You may leave ${v === 1 ? 'one required door' : v + ' required doors'} off each route. Nobody will ever have lived there.` },
  { id: 'crevice', name: 'Crevice Tool', by: 'voss', rarity: 'common', icon: 'ic_b-6', v: [4, 6, 8], tag: 'tolls', text: v => `Tolls vanish, and the route costs ${v}% less.`, route: (c, v) => -(c.tolls + (c.total - c.tolls) * v / 100) },
  { id: 'dustbag', name: 'Dust Bag', by: 'voss', rarity: 'common', icon: 'ic_b-7', v: [1, 1.4, 1.8], text: v => `Each gold account you leave off the route saves ${v} miles.`, route: (c, v) => c.skippedGold ? -v * Math.min(3, c.skippedGold) : undefined },
  // Cass Severin, the first Division
  { id: 'paring', name: 'Paring Knife', by: 'severin', rarity: 'common', icon: 'ic_b-8', v: [35, 45, 55], text: v => `The longest leg costs ${v}% less.`, leg: (c, v) => c.k === c.longest ? off(c.cost, v) : undefined },
  { id: 'cleaver', name: 'Cleaver', by: 'severin', rarity: 'uncommon', icon: 'ic_b-9', v: [3.8, 3.3, 2.8], text: v => `No leg can cost more than ${v} miles before the products to its right act.`, leg: (c, v) => c.cost > v ? v : undefined },
  { id: 'shears', name: 'Penny Shears', by: 'severin', rarity: 'rare', icon: 'ic_b-10', v: [32, 40, 48], text: v => `Even-numbered legs cost ${v}% less. Odd-numbered legs cost 10% more.`, leg: (c, v) => c.k % 2 === 1 ? off(c.cost, v) : c.cost * 1.1 },
  // Mortimer Lott, the first Chance
  { id: 'wholelife', name: 'Whole Life Policy', by: 'lott', rarity: 'uncommon', icon: 'ic_c-0', v: [3, 5, 7], tag: 'shield', text: v => `Prevents the next loss of Standing, then lapses. Until then, the route costs ${v}% less.`, route: (c, v) => c.held.n ? undefined : -c.total * v / 100 },
  { id: 'term', name: 'Term Policy', by: 'lott', rarity: 'common', icon: 'ic_c-1', v: [1, 1.4, 1.8], text: v => `Pays $${v} for every mile that you finish under the allowance, up to $12.`, money: (_c, v, under) => Math.min(12, Math.floor(under * v)) },
  { id: 'indemnity', name: 'Double Indemnity', by: 'lott', rarity: 'common', icon: 'ic_c-2', v: [5, 8, 11], tag: 'wager', text: v => `Wagers pay double, and the route costs ${v}% less while a wager is placed.` },
  // Dot Lidgate, the first Container
  { id: 'bowls', name: 'Nesting Bowls', by: 'lidgate', rarity: 'common', icon: 'ic_c-3', v: [13, 18, 23], text: v => `Legs between two doors in the same neighborhood cost ${v}% less.`, leg: (c, v) => c.from.hood >= 0 && c.from.hood === c.to.hood ? off(c.cost, v) : undefined },
  { id: 'party', name: 'Party Tray', by: 'lidgate', rarity: 'uncommon', icon: 'ic_c-4', v: [1.2, 1.7, 2.2], text: v => `Saves ${v} miles for every neighborhood that you finish in one unbroken visit.`, route: (c, v) => { const whole = c.hoods - (c.hoodRuns - c.hoods); return whole > 0 ? -v * whole : undefined; } },
  { id: 'sealed', name: 'Burping Lid', by: 'lidgate', rarity: 'uncommon', icon: 'ic_c-5', v: [32, 42, 52], text: v => `The leg to the last door in each neighborhood costs ${v}% less.`, leg: (c, v) => c.hoodDone ? off(c.cost, v) : undefined },
  // Tick Meridian, the first Moment
  { id: 'windup', name: 'Wind-Up Watch', by: 'meridian', rarity: 'common', icon: 'ic_c-6', v: [18, 24, 30], text: v => `The first 4 legs cost ${v}% less.`, leg: (c, v) => c.k < 4 ? off(c.cost, v) : undefined },
  { id: 'stopwatch', name: 'Stopwatch', by: 'meridian', rarity: 'common', icon: 'ic_c-7', v: [4, 6, 8], tag: 'late', text: v => `Late fees are waived, and the route costs ${v}% less.`, route: (c, v) => -(c.lateFees + (c.total - c.lateFees) * v / 100) },
  { id: 'hourglass', name: 'Second Hand', by: 'meridian', rarity: 'rare', icon: 'ic_c-8', v: [20, 26, 32], text: v => `The second half of the route costs ${v}% less.`, leg: (c, v) => c.k > c.last / 2 ? off(c.cost, v) : undefined },
  // Solomon Wick, the first Wonder
  { id: 'candle', name: 'Window Candle', by: 'wick', rarity: 'common', icon: 'ic_c-9', v: [1, 1, 2], text: v => `Gain ${v} extra Leverage after every territory. People like to be asked nicely.`, lev: (_c, v) => v },
  { id: 'beads', name: 'Counting Beads', by: 'wick', rarity: 'common', icon: 'ic_c-10', v: [8, 12, 16], tag: 'grace', text: v => `Grace: finishing up to ${v}% over the allowance still counts as within it.` },
  { id: 'shrine', name: 'Household Shrine', by: 'wick', rarity: 'rare', icon: 'ic_c-11', v: [2, 2.6, 3.2], text: v => `The route costs ${v}% less for every Leverage you hold, up to 8.`, route: (c, v) => c.leverage > 0 ? -c.total * v * Math.min(8, c.leverage) / 100 : undefined },
  // Madame Vesper, the first Appearance
  { id: 'mirror', name: 'Hand Mirror', by: 'vesper', rarity: 'rare', icon: 'ic_d-0', v: [1, 1, 1], tag: 'copy', text: () => 'Copies the product to its right.' },
  { id: 'compact', name: 'Powder Compact', by: 'vesper', rarity: 'uncommon', icon: 'ic_d-1', v: [5, 6.5, 8], tag: 'cross', text: v => `The route costs ${v}% less for each time your thread crosses itself, up to 4 times.`, route: (c, v) => c.crossings ? -c.total * v * Math.min(4, c.crossings) / 100 : undefined },
  { id: 'cream', name: 'Vanishing Cream', by: 'vesper', rarity: 'uncommon', icon: 'ic_d-2', v: [50, 70, 90], text: v => `Legs to gold accounts cost ${v}% less.`, leg: (c, v) => c.to.kind === 'gold' ? off(c.cost, v) : undefined },
  // Goods from the Depot
  { id: 'compass', name: 'Bent Compass', by: 'meander', rarity: 'uncommon', icon: 'ic_d-3', v: [2, 3, 4], tag: 'cross', text: v => `Gain 1 Leverage for each time your thread crosses itself, up to ${v}.`, lev: (c, v) => Math.min(v, c.crossings) },
  { id: 'postcard', name: 'Scenic Postcard', by: 'meander', rarity: 'common', icon: 'ic_d-4', v: [24, 32, 40], text: v => `Legs longer than 5 miles cost ${v}% less. You took the scenic route.`, leg: (c, v) => c.len > 5 ? off(c.cost, v) : undefined },
  { id: 'loafers', name: 'Worn Loafers', by: 'dutch', rarity: 'common', icon: 'ic_d-5', v: [6, 9, 12], text: v => `Every leg costs ${v}% less.`, leg: (c, v) => off(c.cost, v) },
  { id: 'resoled', name: 'Resoled Loafers', by: 'dutch', rarity: 'uncommon', icon: 'ic_d-6', v: [1, 1.4, 1.8], tag: 'grow', text: (v, h) => `Every leg costs ${v}% less for each territory finished within its allowance since you got these. Now ${Math.min(40, Math.round(v * (h?.n ?? 0) * 10) / 10)}%.`, leg: (c, v) => c.held.n ? off(c.cost, Math.min(40, v * c.held.n)) : undefined },
  { id: 'carbon', name: 'Carbon Paper', by: 'priya', rarity: 'common', icon: 'ic_b-11', v: [2, 3, 4], text: v => `Every gold account pays $${v} more, and the first one each territory pays twice.`, money: (c, v) => { const g = c.stops.filter(s => s.kind === 'gold').length; return g ? g * v + 5 : 0; } },
  { id: 'ledger', name: 'Green Ledger', by: 'priya', rarity: 'uncommon', icon: 'ic_d-7', v: [1, 1.5, 2], text: (v, h) => `The route costs ${v}% less for each $5 Commission you carry, up to 15%. Now ${Math.min(15, v * Math.floor((h?.n ?? 0) / 5))}%.`, route: (c, v) => c.held.n ? -c.total * Math.min(15, v * Math.floor(c.held.n / 5)) / 100 : undefined },
  { id: 'tonic', name: 'Plunkett Tonic', by: 'wendell', rarity: 'uncommon', icon: 'ic_d-8', v: [18, 23, 28], text: v => `The first half of the route costs ${v}% less. The last leg costs double. Results are typical.`, leg: (c, v) => c.k === c.last ? c.cost * 2 : c.k < c.last / 2 ? off(c.cost, v) : undefined },
];
export const PRODUCT = Object.fromEntries(PRODUCTS.map(p => [p.id, p])) as Record<string, Product>;

export interface Vehicle { id: string; name: string; start: number; rate: number; crow?: boolean; perStop?: number; act: number; icon: string; text: string }
export const VEHICLES: Vehicle[] = [
  { id: 'foot', name: 'On Foot', start: 0, rate: 1, act: 0, icon: 'ic_d-5', text: 'Every mile costs a mile.' },
  { id: 'bicycle', name: 'Company Bicycle', start: .4, rate: .72, act: 1, icon: 'ic_e-9', text: 'Good for legs of a mile and a half or more.' },
  { id: 'moped', name: 'Mint Moped', start: .8, rate: .6, act: 1, icon: 'ic_e-10', text: 'It sounds like a hornet in a coffee can.' },
  { id: 'sedan', name: 'Company Sedan', start: 1.5, rate: .42, act: 2, icon: 'ic_e-11', text: 'Park it, walk the block, and drive to the next one.' },
  { id: 'milk', name: 'Milk Truck', start: 1, rate: .55, perStop: 1, act: 2, icon: 'ic_f-0', text: 'Earns $1 at every other door. People assume you have milk.' },
  { id: 'duster', name: 'Crop Duster', start: 1.8, rate: .36, crow: true, act: 3, icon: 'ic_f-1', text: 'Flies in a straight line and ignores the roads.' },
  { id: 'tube', name: 'Pneumatic Capsule', start: .8, rate: .42, act: 3, icon: 'ic_f-2', text: 'Gus says to keep your elbows in.' },
  { id: 'ferry', name: 'Night Ferry', start: 1.2, rate: .28, act: 4, icon: 'ic_f-3', text: 'It no longer needs water.' },
  { id: 'coat', name: 'Folded Overcoat', start: .5, rate: .36, crow: true, act: 4, icon: 'ic_f-4', text: 'Step into the left sleeve and out of the right one, in a straight line.' },
  { id: 'rocket', name: 'Company Rocket', start: 1.4, rate: .16, crow: true, act: 5, icon: 'ic_f-5', text: 'Requisition form 1968-R. Please return it with a full tank.' },
  { id: 'ajar', name: 'The Door Ajar', start: .3, rate: .27, act: 5, icon: 'ic_f-6', text: 'Every door is a little bit the same door.' },
];
export const VEHICLE = Object.fromEntries(VEHICLES.map(v => [v.id, v])) as Record<string, Vehicle>;

export type FavorTarget = 'none' | 'stop' | 'two' | 'stop-road' | 'hood-point';
export interface Favor { id: string; name: string; by: string; cost: number; drift: number; cosmic: boolean; target: FavorTarget; icon: string; text: string; hint: string[] }
export const FAVORS: Favor[] = [
  { id: 'shortcut', name: "Dutch's Shortcut", by: 'dutch', cost: 1, drift: 0, cosmic: false, target: 'two', icon: 'ic_d-9', text: 'Dutch knows a fellow with a gate. A footpath joins two doors in a straight line at half its length.', hint: ['Choose the first door.', 'Choose the door at the other end of the footpath.'] },
  { id: 'porch', name: 'Porch Party', by: 'edna', cost: 2, drift: 0, cosmic: false, target: 'two', icon: 'ic_d-10', text: 'One customer waits on another customer’s porch. The first door moves next to the second, if they are within 7 miles.', hint: ['Choose the customer who will walk over.', 'Choose the porch where they will wait.'] },
  { id: 'phonecall', name: 'Marge Makes a Call', by: 'marge', cost: 3, drift: 0, cosmic: false, target: 'stop', icon: 'ic_d-11', text: 'Marge takes one order by telephone. You no longer need to visit that door.', hint: ['Choose the door that Marge will call.'] },
  { id: 'tollpass', name: 'Lorraine Looks Away', by: 'lorraine', cost: 1, drift: 0, cosmic: false, target: 'none', icon: 'ic_e-0', text: 'Every toll in this territory is waived.', hint: [] },
  { id: 'relocate', name: 'Relocation Order', by: 'odalys', cost: 2, drift: 1, cosmic: true, target: 'stop-road', icon: 'ic_e-1', text: 'Pick up one door, with its house and its lawn, and set it down anywhere on the map.', hint: ['Choose the door to pick up.', 'Choose where to set it down.'] },
  { id: 'fold', name: 'Fold the Map', by: 'odalys', cost: 4, drift: 3, cosmic: true, target: 'stop-road', icon: 'ic_e-2', text: 'Crease the map through one door. Everything on the wide side of the crease is folded onto the other side.', hint: ['Choose the door that the crease runs through.', 'Click the side of the map to fold over.'] },
  { id: 'doors', name: 'Pair of Doors', by: 'halloway', cost: 2, drift: 1, cosmic: true, target: 'two', icon: 'ic_e-3', text: 'Two doors become the same door. Travel between them costs nothing.', hint: ['Choose the first door.', 'Choose the door that it will also be.'] },
  { id: 'shelf', name: 'Continental Shelf', by: 'odalys', cost: 3, drift: 2, cosmic: true, target: 'hood-point', icon: 'ic_e-6', text: 'Drag a whole neighborhood to a new place on the map.', hint: ['Choose any door in the neighborhood.', 'Choose where its middle should go.'] },
  { id: 'mile', name: 'Redefine the Mile', by: 'odom', cost: 3, drift: 2, cosmic: true, target: 'none', icon: 'ic_e-5', text: 'For this territory, every trip is measured in a straight line.', hint: [] },
  { id: 'depot', name: 'Move the Depot', by: 'ignatius', cost: 2, drift: 1, cosmic: true, target: 'stop-road', icon: 'ic_e-7', text: 'The motel gets up and sits down somewhere else.', hint: ['Choose the Depot.', 'Choose where it should sit.'] },
  { id: 'morning', name: 'Long Morning', by: 'meridian', cost: 2, drift: 1, cosmic: true, target: 'none', icon: 'ic_e-8', text: 'It stays nine o’clock for a while. The first 4 legs cost half.', hint: [] },
];
export const FAVOR = Object.fromEntries(FAVORS.map(f => [f.id, f])) as Record<string, Favor>;
