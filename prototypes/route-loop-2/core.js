// Rules of the second route-loop prototype. No drawing in here, so sim.mjs can run the same code in Node.
//
// There is one screen and one verb. Everything that a player can do in the town is a stop on the day's route:
// calling on a customer, meeting a new one, collecting a product from a van, or fetching a work crew.
{
const COLS = 11, ROWS = 7, W = 1160, H = 700, WEEKS = 3, DAYS = 15;
const NAMES = 'Abbott Acker Baines Bixby Boggs Cobb Crane Cutler Dabney Dill Dorsey Eads Eckert Fenn Figg Foss Gantt Garvey Goss Hobbs Hyde Ives Irwin Jessup Judd Kemp Kibbe Lund Lyle Mapes Moody Mudd Nagle Nye Oakes Orr Pike Poole Pratt Quill Quinby Rusk Royce Seward Snell Stubbs Tate Toomey Udall Upton Vail Vickers Wadley Wick Yancey Yost Zeller Zook'.split(' ');

// A product belongs to one house. Its rule is about how the route passes through that house.
const PRODUCTS = {
  knocker: { name: 'Brass Knocker', price: 8, text: 'This house pays triple when it is your first stop.' },
  mat: { name: 'Welcome Mat', price: 8, text: 'The walk to this house and the walk away from it are free.' },
  thermos: { name: 'Tartan Thermos', price: 9, text: 'After this house, your next 10 blocks are free.' },
  broom: { name: 'Push Broom', price: 10, text: 'The next house on your route pays double.' },
  bottle: { name: 'Bottle Brush', price: 9, text: 'This house pays triple when the walk to it is 1 or 2 blocks.' },
  postcard: { name: 'Scenic Postcard', price: 9, text: 'This house pays $3 more for each block of the walk to it.' },
  hearth: { name: 'Hearth Brush', price: 9, text: 'This house pays triple when your whole walk today is 45 blocks or fewer.' },
  beads: { name: 'Counting Beads', price: 8, text: 'This house pays $1 more for each block that you walk twice today, up to $30.' },
  compass: { name: 'Bent Compass', price: 9, text: 'This house pays triple when you leave it by the street that you came in on.' },
  watch: { name: 'Wind-Up Watch', price: 9, text: 'This house pays triple when it is the middle stop of your route.' },
  bowls: { name: 'Nesting Bowls', price: 11, text: 'The houses just before it and just after it pay $6 more.' },
  tape: { name: 'Golden Tape', price: 9, text: 'This house pays $3 more from then on, each time that you call and your order was the best possible.' },
  index: { name: 'Card Index', price: 10, text: 'This house pays $1 more for each stop on your route.' },
  vacuum: { name: 'Upright Vacuum', price: 8, text: 'This house pays $8 more for each customer at home that you skip today.' },
  party: { name: 'Porch Party', price: 10, text: 'This house pays $2 more for each stop that you made before it.' },
  clock: { name: 'Alarm Clock', price: 9, text: 'This house pays triple when you reach it within your first 12 blocks.' },
  carbon: { name: 'Carbon Paper', price: 11, text: 'This house copies the product of the house that you visited just before it.' },
};
// A crew works on the stops that come right after it.
const CREWS = {
  movers: { name: 'House movers', price: 10, text: 'Tonight they move the next house on your route beside the house that follows it.' },
  roads: { name: 'Road crew', price: 12, text: 'Tonight they build a street, 1 block long, between the next two houses on your route.' },
  painter: { name: 'Sign painter', price: 10, text: 'The next three houses on your route pay $3 more from tomorrow on.' },
};
const EVENTS = {
  oneway: { name: 'One-way streets', text: 'Walking against an arrow costs 2 for each block.' },
  parade: { name: 'Parade', text: 'Walking along the parade costs 3 for each block. You can cross it freely.' },
  appt: { name: 'Appointments', text: 'Some houses must be reached by a certain block. If you are late, they pay nothing.' },
  parcels: { name: 'Parcels', text: 'A house that waits for a parcel pays double after you have been to the sender, and nothing before.' },
};
const EVENT_DAYS = [5, 8, 11, 13, 15];
const BILLS = [0, 6, 9, 13, 20, 30, 42, 56, 74, 95, 120, 150, 182, 215, 252, 295];
const bill = d => d <= DAYS ? BILLS[d] : Math.round(BILLS[DAYS] * 1.15 ** (d - DAYS));
const eventOn = (S, d) => d <= DAYS ? S.events[EVENT_DAYS.indexOf(d)] : d % 2 ? S.events[(d >> 1) % 5] : undefined;

// ---- random numbers, kept in the saved state so that a run can be resumed
const rnd = S => { let t = S.rng = (S.rng + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const int = (S, a, b) => a + Math.floor(rnd(S) * (b - a + 1));
const shuffle = (S, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(S, 0, i);[a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- the town: corners joined by streets
const key = (c, r) => r * COLS + c;
function buildTown(S) {
  S.at = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) S.at.push([Math.round(62 + c * 99.5 + int(S, -13, 13)), Math.round(76 + r * 93 + int(S, -9, 9))]);
  // Ponds and parks take out a corner each, so that a straight line is not always the way.
  const spots = shuffle(S, [[2, 2], [8, 2], [2, 4], [8, 4], [5, 1], [5, 5]]).slice(0, 3); S.parks = spots.map(([c, r], i) => ({ n: key(c, r), pond: i === 0 }));
  const gone = new Set(S.parks.map(p => p.n)), E = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const a = key(c, r); if (gone.has(a)) continue; if (c + 1 < COLS && !gone.has(a + 1)) E.push([a, a + 1]); if (r + 1 < ROWS && !gone.has(a + COLS)) E.push([a, a + COLS]); }
  const deg = n => E.filter(e => e.includes(n)).length;
  for (const e of shuffle(S, E).slice(0, 34)) if (E.length > 100 && deg(e[0]) > 2 && deg(e[1]) > 2) { const i = E.indexOf(e); E.splice(i, 1); if (!whole(S, E, gone)) E.push(e); }
  S.edges = E; S.home = key(5, 3); S.gone = [...gone];
}
function whole(S, E, gone) {
  const adj = S.at.map(() => []); for (const [a, b] of E) { adj[a].push(b); adj[b].push(a); }
  const s = S.at.findIndex((_, i) => !gone.has(i)), seen = new Set([s]), q = [s]; for (const u of q) for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); q.push(v); }
  return seen.size === S.at.length - gone.size;
}
const row = n => Math.floor(n / COLS), col = n => n % COLS;
/** The direction that an arrow points on a one-way day: 1 for the order in which the street is stored, -1 for the other way. */
const arrow = (a, b) => row(a) === row(b) ? (row(a) % 2 ? 1 : -1) : col(a) === col(b) ? (col(a) % 2 ? 1 : -1) : 0;
function cost(S, a, b) {
  if (S.event === 'oneway') { const w = a < b ? arrow(a, b) : -arrow(b, a); return w < 0 ? 2 : 1; }
  if (S.event === 'parade' && row(a) === S.parade && row(b) === S.parade) return 3;
  return 1;
}
const free = S => { const used = new Set([S.home, ...S.gone, ...S.houses.map(h => h.n), ...(S.stops || []).map(s => s.n)]); return S.at.map((_, i) => i).filter(i => !used.has(i)); };

function newRun(seed) {
  const S = { v: 2, seed, rng: seed | 0, day: 0, purse: 12, houses: [], uid: 1, best: 0, perfect: 0, blocks: 0, roads: 0 };
  buildTown(S);
  const kinds = shuffle(S, Object.keys(EVENTS)); S.events = [...kinds, kinds[int(S, 0, 2)]];
  for (let i = 0; i < 8; i++) S.houses.push(newHouse(S)); startDay(S); return S;
}
function newHouse(S) {
  const taken = new Set([...S.houses, ...(S.stops || [])].map(h => h.name)), spots = free(S);
  const near = S.day < 2 ? spots.filter(n => Math.abs(row(n) - 3) + Math.abs(col(n) - 5) < 6) : spots;
  return { id: S.uid++, kind: 'house', n: near[int(S, 0, near.length - 1)], name: shuffle(S, NAMES.filter(n => !taken.has(n)))[0] || 'Zimmer', pay: int(S, 5, 9) + Math.floor(S.day / 5), look: int(S, 0, 5) };
}
function startDay(S) {
  S.day++; S.phase = 'plan'; S.route = []; S.result = null; S.event = eventOn(S, S.day); S.stops = []; S.parade = S.event === 'parade' ? int(S, 2, 4) : -1; S.due = {}; S.parcels = [];
  const list = shuffle(S, S.houses), lit = Math.min(list.length, 14, Math.max(5, Math.round(list.length * .72)));
  S.stops = list.slice(0, lit).map(h => h);
  const news = S.day < 2 ? 0 : S.houses.length > 26 ? 1 : 2, vans = S.day < 3 ? 0 : S.day < 6 ? 1 : 2, crews = S.day > 6 && S.day % 2 ? 1 : 0;
  for (let i = 0; i < news; i++) S.stops.push({ ...newHouse(S), kind: 'new' });
  const up = 1 + S.day * .07, shelf = shuffle(S, Object.keys(PRODUCTS).filter(p => S.day > 4 || !['carbon', 'tape', 'compass', 'beads'].includes(p)));
  for (let i = 0; i < vans; i++) { const s = free(S); S.stops.push({ id: S.uid++, kind: 'van', n: s[int(S, 0, s.length - 1)], what: shelf[i], price: Math.round(PRODUCTS[shelf[i]].price * up) }); }
  for (let i = 0; i < crews; i++) { const s = free(S), w = shuffle(S, Object.keys(CREWS))[0]; S.stops.push({ id: S.uid++, kind: 'crew', n: s[int(S, 0, s.length - 1)], what: w, price: Math.round(CREWS[w].price * up) }); }
  roadsFrom(S);
  const houses = S.stops.filter(s => s.kind === 'house');
  if (S.event === 'appt') shuffle(S, houses).slice(0, Math.ceil(houses.length * .5)).forEach(h => { S.due[h.id] = distance(S, S.home, h.n) + int(S, 2, 12); });
  if (S.event === 'parcels') { const q = shuffle(S, houses); for (let i = 0; i + 1 < q.length && S.parcels.length < 4; i += 2) S.parcels.push([q[i].id, q[i + 1].id]); }
}
// ---- shortest walks between the day's stops. They are rebuilt when they are needed and never saved.
const cache = new WeakMap();
function roadsFrom(S) {
  const adj = S.at.map(() => []); for (const [a, b] of S.edges) { adj[a].push(b); adj[b].push(a); }
  const from = {}; for (const s of [S.home, ...S.stops.map(s => s.n)]) {
    const d = Array(S.at.length).fill(1e9), p = Array(S.at.length).fill(-1), left = new Set(S.at.map((_, i) => i)); d[s] = 0;
    while (left.size) { let u = -1; for (const i of left) if (u < 0 || d[i] < d[u]) u = i; left.delete(u); if (d[u] >= 1e9) break; for (const v of adj[u]) { const w = d[u] + cost(S, u, v); if (w < d[v]) { d[v] = w; p[v] = u; } } }
    from[s] = { d, p };
  }
  const R = { from, paths: {} }; cache.set(S, R); return R;
}
const roads = S => cache.get(S) || roadsFrom(S);
const distance = (S, a, b) => roads(S).from[a].d[b];
/** The corners along the walk from a to b, both included. */
function path(S, a, b) { const R = roads(S), k = a * 100 + b; if (R.paths[k]) return R.paths[k]; const p = R.from[a].p, out = [b]; while (out[0] !== a) out.unshift(p[out[0]]); return R.paths[k] = out; }

/** Works out one day. `detail` also returns what happened at each stop, for the walk on screen. */
function walk(S, ids, detail, extra) {
  const by = extra?.by || new Map(S.stops.map(s => [s.id, s])), R = roads(S), L = ids.length, stops = ids.map(i => by.get(i)), lit = extra?.lit ?? S.stops.filter(s => s.kind === 'house').length;
  // A copied product counts as the product of the house before it.
  const own = []; let prev = null; for (const s of stops) { let u = s.kind === 'house' ? s.what : null; if (u === 'carbon') u = prev; own.push(u); if (s.kind === 'house') prev = u; }
  const has = u => own.includes(u), needTwice = detail || has('beads'); let twice = 0, whole = 0;
  if (has('hearth')) { let a = S.home; for (const s of stops) { whole += R.from[a].d[s.n]; a = s.n; } whole += R.from[a].d[S.home]; }
  if (needTwice) { const seen = {}; let at = S.home; for (let i = 0; i <= L; i++) { const p = path(S, at, i < L ? stops[i].n : S.home); for (let k = 1; k < p.length; k++) { const e = p[k] < p[k - 1] ? p[k] * 100 + p[k - 1] : p[k - 1] * 100 + p[k]; if (seen[e]) twice++; seen[e] = 1; } at = p[p.length - 1]; } }
  const skipped = lit - stops.filter(s => s.kind === 'house').length, legs = detail ? [] : null;
  let at = S.home, blocks = 0, gratis = 0, credit = 0, sales = 0, spent = 0, boost = 1, boostBy = 0;
  const given = {}, moves = [], paint = {}; const cargo = []; let mover = null, crew = null, brush = 0;
  for (let i = 0; i <= L; i++) {
    const s = stops[i], to = s ? s.n : S.home, d = R.from[at].d[to]; blocks += d; let off = Math.min(credit, d); credit -= off; const fire = detail ? [] : null, u = own[i];
    if (own[i - 1] === 'mat' && u !== 'mat') { off = d; fire?.push([stops[i - 1].id, 'free walk']); }
    if (u === 'mat') { off = d; fire?.push([s.id, 'free walk']); } gratis += off;
    let p = 0, lost = null;
    if (s?.kind === 'house') {
      p = s.pay; let m = 1;
      if (u === 'postcard') { p += 3 * d; fire?.push([s.id, `+$${3 * d}`]); }
      if (u === 'beads' && twice) { p += Math.min(30, twice); fire?.push([s.id, `+$${Math.min(30, twice)}`]); }
      if (u === 'index') { p += L; fire?.push([s.id, `+$${L}`]); }
      if (u === 'vacuum' && skipped) { p += 8 * skipped; fire?.push([s.id, `+$${8 * skipped}`]); }
      if (u === 'party' && i) { p += 2 * i; fire?.push([s.id, `+$${2 * i}`]); }
      if (own[i - 1] === 'bowls') { p += 6; fire?.push([stops[i - 1].id, '+$6']); }
      if (own[i + 1] === 'bowls') { p += 6; fire?.push([stops[i + 1].id, '+$6']); }
      const triple = u === 'knocker' && !i || u === 'bottle' && d <= 2 || u === 'hearth' && whole <= 45 || u === 'watch' && Math.abs(i - (L - 1) / 2) < 1 || u === 'clock' && blocks <= 12
        || u === 'compass' && turned(S, at, s.n, stops[i + 1] ? stops[i + 1].n : S.home);
      if (triple) { m *= 3; fire?.push([s.id, '×3']); }
      if (boost > 1) { m *= boost; fire?.push([boostBy, `×${boost}`]); } boost = 1;
      if (S.event === 'parcels') { const j = S.parcels.findIndex(q => q[1] === s.id); if (j >= 0) { if (ids.indexOf(S.parcels[j][0]) < i && ids.includes(S.parcels[j][0])) m *= 2; else { m = 0; lost = 'no parcel'; } } }
      if (S.due[s.id] && blocks > S.due[s.id]) { m = 0; lost = 'late'; }
      p *= m; if (u === 'broom') { boost = 2; boostBy = s.id; } if (u === 'thermos') { credit += 10; fire?.push([s.id, '10 free blocks']); }

    }
    if (s && (s.kind === 'house' || s.kind === 'new')) {
      if (mover) { if (mover.a) { moves.push({ what: 'movers', a: mover.a, b: s.id }); spent += mover.price; mover = null; } else mover.a = s.id; }
      if (crew) { if (crew.a) { moves.push({ what: 'roads', a: crew.a, b: s.id }); spent += crew.price; crew = null; } else crew.a = s.id; }
      if (brush) { paint[s.id] = 3; brush--; }
      if (cargo.length && !s.what && !given[s.id]) { const v = cargo.shift(); given[s.id] = v.what; spent += v.price; }
    }
    if (s?.kind === 'van') cargo.push(s);
    if (s?.kind === 'crew') { if (s.what === 'movers') mover = { price: s.price }; if (s.what === 'roads') crew = { price: s.price }; if (s.what === 'painter') { brush = 3; spent += s.price; } }
    sales += p; legs?.push({ id: s?.id, d, off, p, lost, fire, sales, blocks, paid: blocks - gratis }); at = to;
  }
  const shoes = blocks - gratis, net = sales - shoes - spent;
  // Orders are only comparable when every product and every crew ends up at the same house.
  return detail ? { net, sales, shoes, blocks, gratis, spent, twice, given, moves, paint, legs, loose: cargo.map(v => v.id), idle: [mover, crew].filter(Boolean).length } : extra?.sign ? [net, JSON.stringify([given, moves, paint])] : net;
}
/** True when a walk leaves a corner by the street that it came in on. */
function turned(S, a, n, b) { if (a === n || b === n) return false; const p = path(S, a, n), q = path(S, n, b); return p[p.length - 2] === q[1]; }

/** Searches for the best order of the same stops. Seventeen stops have too many orders to try them all, so this is a strong search and not a proof. */
function improve(S, ids, tries = 10) {
  const extra = { by: new Map(S.stops.map(s => [s.id, s])), lit: S.stops.filter(s => s.kind === 'house').length, sign: true };
  const [bv0, sign] = walk(S, ids, false, extra), fixed = ids.some(i => extra.by.get(i).kind === 'van' || extra.by.get(i).kind === 'crew');
  if (!fixed) extra.sign = false;
  const f = q => { if (!fixed) return walk(S, q, false, extra); const [v, s] = walk(S, q, false, extra); return s === sign ? v : -1e9; };
  let best = ids.slice(), bv = bv0; let r = ids.slice(), v = bv0; let g = 7; const rand = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let t = 0; t < tries; t++) {
    for (let go = true; go;) {
      go = false; let nb = null, nv = v + 1e-6; const test = q => { const w = f(q); if (w > nv) { nv = w; nb = q; } }, L = r.length;
      for (let i = 0; i < L; i++) { const cut = r.filter((_, k) => k !== i); for (let j = 0; j < L; j++) if (j !== i) { const q = cut.slice(); q.splice(j, 0, r[i]); test(q); } for (let j = i + 1; j < L; j++) test([...r.slice(0, i), ...r.slice(i, j + 1).reverse(), ...r.slice(j + 1)]); }
      if (nb) { r = nb; v = nv; go = true; }
    }
    if (v > bv) { bv = v; best = r; }
    const L = best.length; if (L < 4) break; let k = 0;
    do { const c = [1 + rand() * (L - 1) | 0, 1 + rand() * (L - 1) | 0, 1 + rand() * (L - 1) | 0].sort((a, b) => a - b); r = [...best.slice(0, c[0]), ...best.slice(c[1], c[2]), ...best.slice(c[0], c[1]), ...best.slice(c[2])]; v = f(r); } while (v < -1e8 && ++k < 30);
    if (v < -1e8) { r = best.slice(); v = bv; }
  }
  return { route: best, net: bv };
}
/** Always walk to the closest lit house that is left. Dutch swears by it. */
function nearest(S, ids) {
  const out = ids.slice(), left = S.stops.filter(s => s.kind === 'house' && !ids.includes(s.id)); let at = out.length ? S.stops.find(s => s.id === out[out.length - 1]).n : S.home;
  while (left.length) { let b = 0; left.forEach((s, i) => { if (distance(S, at, s.n) < distance(S, at, left[b].n)) b = i; }); const [s] = left.splice(b, 1); out.push(s.id); at = s.n; }
  return out;
}

function settle(S) {
  const r = walk(S, S.route, true), b = S.route.length > 1 ? improve(S, S.route, S.route.length > 13 ? 5 : 9) : { route: S.route.slice(), net: r.net }, better = b.net > r.net, bw = better ? walk(S, b.route, true) : r;
  S.result = { route: S.route.slice(), mine: r, best: better ? b.route : S.route.slice(), top: bw, gap: Math.max(0, b.net - r.net), bill: bill(S.day), was: S.purse };
  S.result.note = explain(S, S.result); S.purse += r.net - bill(S.day); S.blocks += r.blocks; if (!better) S.perfect++; S.best = Math.max(S.best, r.net);
  S.phase = S.purse < 0 ? 'lost' : S.day === DAYS ? 'won' : 'evening'; return S.result;
}
const nameOf = (S, id) => S.stops.find(s => s.id === id)?.name;
/** Plain sentences about the one change that matters most. */
function explain(S, { mine: m, top: b, route: r, best: q, gap }) {
  const out = [], late = m.legs.find(l => l.lost);
  if (late) out.push(late.lost === 'late' ? `You reached the ${nameOf(S, late.id)} house at block ${late.blocks}, and the appointment was at block ${S.due[late.id]}. That sale was lost.` : `The ${nameOf(S, late.id)} house paid nothing, because you had not collected its parcel yet.`);
  if (gap > 0) {
    const save = m.shoes - b.shoes, more = b.sales - m.sales;
    if (save > 0) out.push(`The better order costs ${save} fewer ${save > 1 ? 'blocks' : 'block'} of shoe leather.`); if (more > 0) out.push(`${save > 0 ? 'It also brings in' : 'The better order brings in'} $${more} more, because the products line up with it.`);
    if (save > 0 && m.twice > b.twice) out.push(`You walked ${m.twice} ${m.twice > 1 ? 'blocks' : 'block'} twice, and the better order repeats ${b.twice || 'none'}.`);
  } else {
    // The order was right, so look at one door that was in or out by mistake.
    const lit = S.stops.filter(s => s.kind === 'house'); let tip = null, gain = 0;
    for (const s of lit) { if (r.includes(s.id)) { const cut = r.filter(i => i !== s.id), g = walk(S, cut) - m.net; if (cut.length && g > gain) { gain = g; tip = `Leaving out the ${s.name} house would have earned $${g} more today.`; } } else for (let i = 0; i <= r.length; i++) { const t = r.slice(); t.splice(i, 0, s.id); const w = walk(S, t, true), g = w.net - m.net; if (g > gain && w.spent === m.spent) { gain = g; tip = `Room for one more: the ${s.name} house would have earned $${g} more today.`; } } }
    if (tip) out.push(tip);
  }
  return out.join(' ');
}
function nextDay(S) {
  const r = S.result, m = r.mine;
  for (const l of m.legs) { const h = S.houses.find(h => h.id === l.id); if (h) h.pay++; }
  for (const id of r.route) { const s = S.stops.find(s => s.id === id); if (s.kind === 'new') { const { kind, ...rest } = s; S.houses.push({ ...rest, kind: 'house' }); } }
  for (const id in m.given) S.houses.find(h => h.id === +id).what = m.given[id];
  for (const id in m.paint) S.houses.find(h => h.id === +id).pay += 3;
  if (!r.gap) for (const id of r.route) { const h = S.houses.find(h => h.id === id); if (h?.what === 'tape') h.pay += 3; }
  S.stops = [];
  for (const j of m.moves) {
    const a = S.houses.find(h => h.id === j.a), b = S.houses.find(h => h.id === j.b); if (!a || !b) continue;
    if (j.what === 'roads') { if (!S.edges.some(e => e.includes(a.n) && e.includes(b.n))) { S.edges.push([Math.min(a.n, b.n), Math.max(a.n, b.n), 1]); S.roads++; } }
    else { const adj = S.edges.filter(e => e.includes(b.n)).map(e => e[0] === b.n ? e[1] : e[0]), ok = free(S), spot = adj.find(n => ok.includes(n)) ?? ok.sort((x, y) => dist2(S, x, b.n) - dist2(S, y, b.n))[0]; a.n = spot; }
  }
  startDay(S);
}
const dist2 = (S, a, b) => (S.at[a][0] - S.at[b][0]) ** 2 + (S.at[a][1] - S.at[b][1]) ** 2;

globalThis.Core = { W, H, COLS, ROWS, DAYS, PRODUCTS, CREWS, EVENTS, EVENT_DAYS, bill, eventOn, newRun, walk, improve, nearest, settle, nextDay, distance, path, cost, arrow, row, col };
}
