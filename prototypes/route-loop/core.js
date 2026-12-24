// Rules of the route-loop prototype. No drawing in here, so sim.mjs can run the same code in Node.
// House 0 is always the motel. Every other house is a customer card in the player's deck.
{
const W = 1000, H = 600, BLOCK = 25, MOTEL = 0;
const ROUNDS = 9, HAND = 8, ROUTES = 3, SWAPS = 3, SLOTS = 5, MIN_DECK = 16;
const TARGETS = [450, 900, 1500, 2600, 3800, 5000, 7200, 9500, 12000];
const target = r => r < ROUNDS ? TARGETS[r] : Math.round(TARGETS[8] * 1.35 ** (r - 8) / 100) * 100;

const QUARTERS = ['Orchard', 'Harbor', 'Mill', 'College'];
const NAMES = 'Abbott Acker Baines Bixby Boggs Cobb Crane Cutler Dabney Dill Dorsey Eads Eckert Fenn Figg Foss Gantt Garvey Goss Hobbs Hyde Ives Irwin Jessup Judd Kemp Kibbe Lund Lyle Mapes Moody Mudd Nagle Nye Oakes Orr Pike Poole Pratt Quill Quinby Rusk Royce Seward Snell Stubbs Tate Toomey Udall Upton Vail Vickers Wadley Wick Yancey Yost Zeller Zook'.split(' ');

const PRODUCTS = [
  { id: 'knocker', name: 'Brass Knocker', price: 4, text: 'The first door pays three times its sales.' },
  { id: 'thermos', name: 'Tartan Thermos', price: 5, text: 'Each door pays 3 more for every door you visited before it.' },
  { id: 'mat', name: 'Welcome Mat', price: 3, text: 'The walk home is free.' },
  { id: 'broom', name: 'Push Broom', price: 4, text: 'Each leg that is shorter than the leg before it adds 1 to the multiplier.' },
  { id: 'bottle', name: 'Bottle Brush', price: 4, text: 'Each leg of 8 blocks or fewer adds 1 to the multiplier.' },
  { id: 'atoz', name: 'Volume A to Z', price: 4, text: 'Each door that comes later in the alphabet than the door before it adds 1 to the multiplier.' },
  { id: 'odometer', name: 'Odometer Key', price: 4, text: 'The longest leg is free.' },
  { id: 'hamper', name: 'Scenic Postcard', price: 6, text: 'Each leg of 18 blocks or more multiplies your score by 1.4.' },
  { id: 'hearth', name: 'Hearth Brush', price: 6, text: 'Multiplies your score by 1.5 if you visit four or more doors and your path never crosses itself.' },
  { id: 'twine', name: 'Counting Beads', price: 5, text: 'Each time your path crosses itself adds 1 to the multiplier.' },
  { id: 'vacuum', name: 'Upright Vacuum', price: 6, text: 'Multiplies your score by 2.2 if you visit three doors or fewer.' },
  { id: 'banner', name: 'Porch Party', price: 6, text: 'Multiplies your score by 2 if you visit three or more doors, all in one neighborhood.' },
  { id: 'vane', name: 'Bent Compass', price: 6, text: 'Multiplies your score by 2 if you visit all four neighborhoods.' },
  { id: 'watch', name: 'Wind-Up Watch', price: 6, text: 'Multiplies your score by 1.6 if you walk 45 blocks or fewer.' },
  { id: 'case', name: 'Nesting Bowls', price: 7, text: 'You may visit six doors on a route, and the sixth adds 3 to the multiplier.' },
  { id: 'medal', name: 'Golden Tape', price: 7, text: 'Multiplies your score. It grows by 0.15 each time a route reaches 95% of the best possible.' },
];
const SERVICES = [
  { id: 'add', name: 'New address', price: 3, picks: 1, text: 'Choose one of three new customers and add them to your deck.' },
  { id: 'strike', name: 'Strike two off', price: 3, picks: 2, text: 'Remove up to two customers from your deck.' },
  { id: 'order', name: 'Standing order', price: 3, picks: 2, text: 'Two customers pay 10 more from now on.' },
  { id: 'move', name: 'House movers', price: 4, picks: 1, text: 'Pick up one house and put it down anywhere on the map.' },
  { id: 'link', name: 'Shortcut', price: 5, picks: 2, text: 'Choose two houses. The walk between them is 1 block from now on.' },
  { id: 'shoes', name: 'Better shoes', price: 5, picks: 0, text: 'Your daylight grows by 8 blocks for the rest of the run.' },
];
const BOSSES = {
  appt: { name: 'Appointments', text: 'Some doors must be reached before a certain block. A late door pays nothing.' },
  parcel: { name: 'Parcels', text: 'A drop-off pays nothing unless you visited its pickup earlier on the same route.' },
  oneway: { name: 'One-way streets', text: 'Every leg that heads west counts double.' },
};
const product = id => PRODUCTS.find(p => p.id === id), service = id => SERVICES.find(p => p.id === id);

// ---- random numbers, kept in the saved state so that a run can be resumed
const rnd = S => { let t = S.rng = (S.rng + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const int = (S, a, b) => a + Math.floor(rnd(S) * (b - a + 1));
const shuffle = (S, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(S, 0, i);[a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- the town
const quarterOf = (S, p) => S.centers.reduce((b, c, i) => Math.hypot(p.x - c.x, p.y - c.y) < Math.hypot(p.x - S.centers[b].x, p.y - S.centers[b].y) ? i : b, 0);
const free = (S, p, gap = 58, skip) => p.x > 45 && p.x < W - 45 && p.y > 50 && p.y < H - 45 && S.houses.every(h => h.gone || h === skip || Math.hypot(h.x - p.x, h.y - p.y) >= gap);
function newHouse(S, q, bonus = 0) {
  let p, tries = 0;
  do { const c = S.centers[q], a = rnd(S) * 7, d = 40 + rnd(S) * 190; p = { x: Math.round(c.x + Math.cos(a) * d * 1.15), y: Math.round(c.y + Math.sin(a) * d * .85) }; }
  while ((!free(S, p) || quarterOf(S, p) !== q) && ++tries < 400);
  const used = new Set(S.houses.map(h => h.name)), far = Math.hypot(p.x - S.houses[0].x, p.y - S.houses[0].y);
  return { name: shuffle(S, NAMES.filter(n => !used.has(n)))[0] || 'Zimmer', x: p.x, y: p.y, q, sales: int(S, 5, 11) + Math.round(far / 110) + bonus };
}
function newRun(seed) {
  const S = { v: 1, seed, rng: seed | 0, round: 0, phase: 'play', products: [], cash: 4, daylight: 100, links: [], big: 0, perfect: 0, walked: 0, shoes: 0 };
  S.centers = shuffle(S, [[250, 165], [750, 165], [250, 440], [750, 440]]).map(([x, y]) => ({ x: x + int(S, -45, 45), y: y + int(S, -25, 25) }));
  S.houses = [{ name: 'Motel', x: 500 + int(S, -70, 70), y: 300 + int(S, -45, 45), q: -1, sales: 0 }];
  for (let i = 0; i < 28; i++) S.houses.push(newHouse(S, i % 4));
  S.bosses = shuffle(S, Object.keys(BOSSES));
  startRound(S); return S;
}
const deck = S => S.houses.map((h, i) => i).filter(i => i && !S.houses[i].gone);
const bossOf = (S, r = S.round) => r % 3 === 2 ? S.bosses[Math.floor(r / 3) % 3] : null;

function startRound(S) {
  Object.assign(S, { phase: 'play', score: 0, target: target(S.round), boss: bossOf(S), routes: ROUTES, swaps: SWAPS, hand: [], aside: [], route: [], log: [], due: {}, parcels: [], shop: null });
  S.pile = shuffle(S, deck(S));
  if (S.boss === 'appt') for (const i of S.pile) if (rnd(S) < .6) S.due[i] = blocks(S, 0, i) + int(S, 3, 24);
  draw(S);
}
function draw(S) {
  while (S.hand.length < HAND) {
    if (!S.pile.length) { if (!S.aside.length) break; S.pile = shuffle(S, S.aside); S.aside = []; }
    S.hand.push(S.pile.pop());
  }
  if (S.boss === 'parcel') {
    S.parcels = S.parcels.filter(p => p.every(i => S.hand.includes(i)));
    const loose = shuffle(S, S.hand.filter(i => !S.parcels.flat().includes(i)));
    while (S.parcels.length < 3 && loose.length > 1) S.parcels.push([loose.pop(), loose.pop()]);
  }
}
function swap(S, ids) {
  if (!S.swaps || !ids.length || ids.length > 6) return false;
  S.swaps--; S.hand = S.hand.filter(i => !ids.includes(i)); S.route = [];
  // Draw before the old cards go back, so that a swap never hands the same card straight back.
  draw(S); S.aside.push(...ids); draw(S); return true;
}

// ---- distances and scoring
const linked = (S, a, b) => S.links.some(l => l.includes(a) && l.includes(b));
function blocks(S, a, b) {
  const p = S.houses[a], q = S.houses[b];
  const d = linked(S, a, b) ? 1 : Math.max(1, Math.round(Math.hypot(p.x - q.x, p.y - q.y) / BLOCK));
  return S.boss === 'oneway' && q.x < p.x ? d * 2 : d;
}
function context(S) {
  const n = S.houses.length, D = new Int16Array(n * n), P = {}, pick = {};
  const near = [0, ...S.hand]; for (const a of near) for (const b of near) if (a !== b) D[a * n + b] = blocks(S, a, b);
  for (const p of S.products) P[p.id] = p;
  if (S.boss === 'parcel') for (const [a, b] of S.parcels) pick[b] = a;
  return { S, n, D, P, pick, H: S.houses, due: S.due, max: P.case ? 6 : 5 };
}
const side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
/** Pairs of legs that cross. Leg i runs from stop i-1 to stop i, and the last leg runs home. */
function crossings(H, r) {
  const p = i => H[i < 0 || i >= r.length ? 0 : r[i]], out = [];
  for (let i = 0; i <= r.length; i++) for (let j = i + 2; j <= r.length; j++) if (!(i === 0 && j === r.length) && cross(p(i - 1), p(i), p(j - 1), p(j))) out.push([i, j]);
  return out;
}
/** Scores a route. With `ev`, also lists what happened, in order, for the walk on screen. */
function walk(c, r, ev) {
  const { P, H, D, n, S } = c, last = r.length;
  let raw = 0, freeLeg = 0, longest = 0, longAt = -1, sales = 0, add = 0, times = 1, from = 0, before = 0, qs = 0;
  for (let i = 0; i <= last; i++) {
    const to = i < last ? r[i] : 0, d = D[from * n + to]; raw += d;
    const fire = ev && [];
    if (P.mat && i === last) { freeLeg = d; fire?.push(['mat', `${d} free`]); } else if (d > longest) { longest = d; longAt = i; }
    if (P.broom && i && d < before) { add++; fire?.push(['broom', '+1']); }
    if (P.bottle && d <= 8) { add++; fire?.push(['bottle', '+1']); }
    if (P.hamper && d >= 18) { times *= 1.4; fire?.push(['hamper', '×1.4']); }
    let s = 0, lost = null;
    if (to) {
      const h = H[to]; s = h.sales; qs |= 1 << h.q;
      if (c.due[to] && raw > c.due[to]) { s = 0; lost = 'late'; }
      const pk = c.pick[to]; if (pk) { let ok = false; for (let k = 0; k < i; k++) if (r[k] === pk) ok = true; if (!ok) { s = 0; lost = 'no parcel'; } }
      if (s && P.thermos && i) { s += 3 * i; fire?.push(['thermos', `+${3 * i} sales`]); }
      if (s && P.knocker && i === 0) { s *= 3; fire?.push(['knocker', '×3 sales']); }
      if (P.atoz && i && h.name > H[from].name) { add++; fire?.push(['atoz', '+1']); }
      sales += s;
    }
    ev?.push({ to, d, raw, s, lost, sales, fire, free: P.mat && i === last });
    before = d; from = to;
  }
  const after = ev && [];
  let walked = raw - freeLeg;
  if (P.odometer) { walked -= longest; after?.push(['odometer', `${longest} free`]); }
  const base = 1 + Math.max(0, S.daylight - walked) / 10;
  if (P.hearth || P.twine || ev) {
    const x = crossings(H, r).length;
    if (P.twine && x) { add += x; after?.push(['twine', `+${x}`]); }
    if (P.hearth && !x && last >= 4) { times *= 1.5; after?.push(['hearth', '×1.5']); }
  }
  if (P.case && last === 6) { add += 3; after?.push(['case', '+3']); }
  if (P.vacuum && last <= 3) { times *= 2.2; after?.push(['vacuum', '×2.2']); }
  if (P.banner && last >= 3 && !(qs & qs - 1)) { times *= 2; after?.push(['banner', '×2']); }
  if (P.vane && qs === 15) { times *= 2; after?.push(['vane', '×2']); }
  if (P.watch && walked <= 45) { times *= 1.6; after?.push(['watch', '×1.6']); }
  if (P.medal && P.medal.n > 1) { times *= P.medal.n; after?.push(['medal', '×' + P.medal.n.toFixed(2)]); }
  const score = Math.round(sales * (base + add) * times + 1e-6);
  return ev ? { score, sales, raw, walked, base, add, times, longAt, legs: ev, after } : score;
}
/** Tries every route that the hand allows. Eight cards and five doors make 8,800 routes. */
function best(c) {
  const hand = c.S.hand, r = []; let top = -1, order = [];
  const go = used => { for (let i = 0; i < hand.length; i++) if (!(used >> i & 1)) { r.push(hand[i]); const s = walk(c, r); if (s > top) { top = s; order = r.slice(); } if (r.length < c.max) go(used | 1 << i); r.pop(); } };
  go(0); return { score: top, order };
}

/** Walks the chosen route, compares it with the best one and draws new cards. */
function settle(S) {
  const c = context(S), mine = walk(c, S.route, []), b = best(c), bw = walk(c, b.order, []);
  const pct = Math.min(100, Math.floor(100 * mine.score / Math.max(1, b.score)));
  const rec = { route: S.route.slice(), mine, best: b.order, bestWalk: bw, pct, hand: S.hand.slice(), due: S.due, parcels: S.parcels.map(p => p.slice()), note: explain(c, S.route, mine, b.order, bw) };
  S.log.push(rec); S.score += mine.score; S.routes--; S.big = Math.max(S.big, mine.score); S.walked += mine.raw; if (pct === 100) S.perfect++;
  const m = S.products.find(p => p.id === 'medal'); if (m && pct >= 95) m.n = +(m.n + .15).toFixed(2);
  S.hand = S.hand.filter(i => !S.route.includes(i)); S.route = [];
  if (S.score >= S.target || !S.routes) endRound(S); else draw(S);
  return rec;
}
function endRound(S) {
  S.won = S.score >= S.target; S.phase = 'review';
  if (!S.won) return;
  const pay = [['Round pay', S.boss ? 5 : 4]];
  if (S.routes) pay.push([`${S.routes} ${S.routes > 1 ? 'routes' : 'route'} left over`, S.routes]);
  const sharp = S.log.filter(l => l.pct >= 95).length; if (sharp) pay.push([`${sharp} ${sharp > 1 ? 'routes' : 'route'} at 95% or better`, sharp]);
  const int = Math.min(4, Math.floor(S.cash / 5)); if (int) pay.push(['Interest, $1 for each $5 saved', int]);
  S.pay = pay; S.cash += pay.reduce((a, p) => a + p[1], 0);
}
const fmt = n => n.toLocaleString('en-US');
/** One or two plain sentences on why the best route beat the player's. */
function explain(c, r, m, b, bw) {
  if (m.score >= bw.score) return 'You found the best route that these cards allowed.';
  const nm = i => c.H[i].name, out = [], gone = r.filter(i => !b.includes(i)), extra = b.filter(i => !r.includes(i));
  m.legs.forEach(l => { if (l.lost === 'late' && out.length < 1) out.push(`You reached ${nm(l.to)} at block ${l.raw}, after the appointment at ${c.due[l.to]}, so that sale was lost.`); if (l.lost === 'no parcel' && out.length < 1) out.push(`You reached ${nm(l.to)} without the parcel from ${nm(c.pick[l.to])}, so that sale was lost.`); });
  const plain = !Object.keys(c.P).length && !c.S.boss && !c.S.links.length;
  if (!gone.length && !extra.length) {
    const saved = m.walked - bw.walked;
    if (saved > 0) out.push(`The best route visits the same doors in a different order and walks ${saved} fewer ${saved > 1 ? 'blocks' : 'block'}.`);
    else out.push('The best route visits the same doors in a different order.');
    if (saved > 0 && plain && crossings(c.H, r).length) out.push('Your path crossed itself. When two legs cross, untangling them always makes the walk shorter.');
  } else {
    const cost = (route, i) => walk(c, route, []).walked - (route.length > 1 ? walk(c, route.filter(k => k !== i), []).walked : 0);
    const bl = n => `${n} ${Math.abs(n) === 1 ? 'block' : 'blocks'}`;
    if (gone.length && !out.length) { const i = gone.reduce((a, k) => cost(r, k) / c.H[k].sales > cost(r, a) / c.H[a].sales ? k : a); out.push(`${nm(i)} added ${bl(cost(r, i))} to your walk for ${c.H[i].sales} in sales, and the best route left that door out.`); }
    if (extra.length) { const i = extra.reduce((a, k) => cost(b, k) / c.H[k].sales < cost(b, a) / c.H[a].sales ? k : a); out.push(`In the best route, ${nm(i)} adds ${bl(cost(b, i))} for ${c.H[i].sales} in sales.`); }
  }
  const ids = w => new Set([...w.legs.flatMap(l => l.fire), ...w.after].map(f => f[0])), have = ids(m), miss = [...ids(bw)].filter(i => !have.has(i));
  if (miss.length) out.push(`The best route also set off the ${miss.slice(0, 2).map(i => product(i).name).join(' and the ')}.`);
  return out.slice(0, 3).join(' ');
}

// ---- the shop
function openShop(S) { S.phase = 'shop'; S.shop = { reroll: 2, goods: [], jobs: [], job: null }; stock(S); }
function stock(S) {
  const have = S.products.map(p => p.id);
  S.shop.goods = shuffle(S, PRODUCTS.filter(p => !have.includes(p.id))).slice(0, 3).map(p => p.id);
  S.shop.jobs = shuffle(S, SERVICES.filter(j => j.id !== 'strike' || deck(S).length > MIN_DECK)).slice(0, 2).map(j => j.id);
}
const jobPrice = (S, id) => service(id).price + (id === 'shoes' ? 2 * S.shoes : 0);
function reroll(S) { if (S.cash < S.shop.reroll) return false; S.cash -= S.shop.reroll++; stock(S); return true; }
function buy(S, id) {
  const p = product(id); if (S.cash < p.price || S.products.length >= SLOTS) return false;
  S.cash -= p.price; S.shop.goods = S.shop.goods.filter(g => g !== id); S.products.push({ id, n: 1 }); return true;
}
const resale = id => Math.floor(product(id).price / 2);
function sell(S, id) { S.cash += resale(id); S.products = S.products.filter(p => p.id !== id); }
/** Starts a job. The player then picks houses, and `finishJob` charges for it. */
function startJob(S, id) {
  if (S.cash < jobPrice(S, id)) return false;
  if (id === 'shoes') { S.cash -= jobPrice(S, id); S.shoes++; S.daylight += 8; S.shop.jobs = S.shop.jobs.filter(j => j !== id); return true; }
  S.shop.job = { id, picks: [], offers: S.shop.offers || [] };
  if (id === 'add' && !S.shop.offers) { const qs = shuffle(S, [0, 1, 2, 3]).slice(0, 3); const o = []; const T = { ...S, houses: S.houses.slice() }; for (const q of qs) { const h = newHouse(T, q, 5); T.houses.push(h); o.push(h); } S.rng = T.rng; S.shop.offers = S.shop.job.offers = o; }
  return true;
}
function finishJob(S, at) {
  const { id, picks, offers } = S.shop.job;
  if (id === 'add') { S.houses.push(offers[picks[0]]); S.shop.offers = null; }
  if (id === 'strike') for (const i of picks) S.houses[i].gone = true;
  if (id === 'order') for (const i of picks) S.houses[i].sales += 10;
  if (id === 'move') { const h = S.houses[picks[0]]; h.x = at.x; h.y = at.y; h.q = quarterOf(S, h); }
  if (id === 'link') S.links.push(picks.slice());
  S.cash -= jobPrice(S, id); S.shop.jobs = S.shop.jobs.filter(j => j !== id); S.shop.job = null;
}
function nextRound(S) { S.round++; startRound(S); }

globalThis.Core = { W, H, BLOCK, ROUNDS, SLOTS, MIN_DECK, QUARTERS, PRODUCTS, SERVICES, BOSSES, product, service, target, newRun, swap, blocks, context, crossings, walk, best, settle, openShop, reroll, buy, resale, sell, startJob, finishJob, jobPrice, nextRound, deck, bossOf, quarterOf, free, fmt, linked };
}
