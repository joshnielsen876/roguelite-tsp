/* The rules of the route loop. This file has no screen code, so the page and the simulator share it. */
(function (root) {
  const W = 15, H = 10, HOME = 0, POST = 1;
  /** Blocks that are allowed for each house. Every block saved below that adds 1 to the multiplier. */
  const ALLOW = 8;
  const HOODS = ['Hill', 'Mill', 'Harbor', 'Orchard'];
  const NAMES = 'Abbott,Adler,Baptiste,Bloom,Castro,Cho,Dietz,Dunn,Eklund,Ellis,Farrow,Fusco,Goldfarb,Greer,Hollis,Huang,Ibarra,Ingram,Jankowski,Jute,Keating,Kaplan,Lund,Lopez,Moffat,Moreno,Nakamura,Nash,Okafor,Olsen,Pettibone,Parks,Quigley,Quinn,Rasmussen,Rivera,Sato,Stone,Tully,Trent,Usher,Underhill,Vega,Voll,Whitlow,Wu,Yoder,Young,Zeller,Zabala'.split(',');

  /* ---- Chance that repeats: the same code always gives the same run ---- */
  function rng(seed) { let h = 1779033703; for (const c of String(seed)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; }
    const next = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const r = { next, int: (a, b) => a + Math.floor(next() * (b - a + 1)), pick: a => a[Math.floor(next() * a.length)], shuffle: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; } }; for (let i = 0; i < 5; i++) next(); return r; }
  const draw = (S, what) => rng(`${S.seed}/${what}/${S.tick++}`);

  /* ---- What a house can be ---- */
  const KIND = {
    big: { name: 'Big order', text: 'Worth 40 points.' },
    friend: { name: 'Friend', text: 'Adds 6 to the multiplier.' },
    ride: { name: 'Lends a bicycle', text: 'The walk to your next stop counts half.' },
    tip: { name: 'Tips well', text: 'Pays $2 every time that you visit.' },
  };

  /* ---- Products. `f` reads the finished route and returns points (p), multiplier (m), or a factor (x). ---- */
  const P = (id, name, price, text, f, extra) => ({ id, name, price, text, f, ...extra });
  const PRODUCTS = [
    P('insoles', 'Soft Insoles', 5, 'Every walk counts 1 block less.', null, { icon: 'walk' }),
    P('pole', 'Telescoping Pole', 6, 'Your longest walk counts half.', null, { icon: 'pole' }),
    P('bag', 'Overnight Bag', 8, 'The walk home counts as nothing.', null, { icon: 'bag' }),
    P('case', 'Bigger Suitcase', 7, 'You can visit 6 houses on one route.', null, { icon: 'case' }),
    P('rolodex', 'Rolodex', 6, 'You hold 2 more cards.', null, { icon: 'cards' }),
    P('bell', 'Doorbell', 5, 'The first house gives 40 more points.', c => ({ p: 40 }), { icon: 'bell' }),
    P('light', 'Porch Light', 5, 'Adds 2 to the multiplier for every block between your last house and home.', c => ({ m: 2 * c.lastFar }), { icon: 'light' }),
    P('bowls', 'Party Bowls', 5, 'Gives 15 points each time that you go to a house in the same neighborhood as the one before.', c => ({ p: 15 * c.sameHood }), { icon: 'bowls' }),
    P('globe', 'Globe', 7, 'Doubles the multiplier if you visit at least 3 neighborhoods.', c => c.hoods >= 3 && { x: 2 }, { icon: 'globe' }),
    P('book', 'Encyclopedia', 5, 'Adds 5 to the multiplier each time that a name comes later in the alphabet than the one before.', c => ({ m: 5 * c.alpha }), { icon: 'book' }),
    P('broom', 'Broom', 7, 'Doubles the multiplier if you never walk the same block twice.', c => !c.again && { x: 2 }, { icon: 'broom' }),
    P('tape', 'Tape Measure', 7, 'Doubles the multiplier if no walk is longer than 5 blocks.', c => c.longest <= 5 && { x: 2 }, { icon: 'tape' }),
    P('pad', 'Little Notepad', 7, 'Triples the multiplier if you visit exactly 3 houses.', c => c.n === 3 && { x: 3 }, { icon: 'pad' }),
    P('bank', 'Piggy Bank', 6, 'Adds 1 to the multiplier for every $1 that you have.', c => ({ m: c.money }), { icon: 'bank' }),
    P('pencil', 'Sharp Pencil', 7, 'Each time that you find the shortest order for your houses, it grows by 3. It adds that to the multiplier.', c => ({ m: c.item.grown }), { icon: 'pencil' }),
    P('mirror', 'Hand Mirror', 8, 'Does the same as the product to its right.', null, { icon: 'mirror' }),
  ];
  const PRODUCT = Object.fromEntries(PRODUCTS.map(p => [p.id, p]));

  /* ---- Bosses. Each one is a well-known version of the routing problem. ---- */
  const BOSSES = {
    clock: { name: 'Appointments', text: 'A house with a clock is only worth something if it is the first or second house on your route.', real: 'Routing with time windows' },
    parcel: { name: 'Parcels', text: 'A house with a parcel is only worth something if you have been to the post office first. The post office does not count as a house.', real: 'Pickup and delivery' },
    oneway: { name: 'One-way streets', text: 'You can only walk the way that the arrows point, so going around the other way can be shorter or longer.', real: 'The asymmetric traveling salesman problem' },
  };
  const DAYS = ['Monday', 'Wednesday', 'Friday'];
  /** Points needed for each day of the run. After the last one the player may go on, and the target keeps growing. */
  const TARGETS = [1200, 1900, 2600, 3600, 5200, 7000, 9500, 14000, 20000];
  const target = r => r < TARGETS.length ? TARGETS[r] : Math.round(TARGETS[TARGETS.length - 1] * Math.pow(1.7, r - TARGETS.length + 1) / 500) * 500;

  /* ---- The town ---- */
  const at = (x, y) => y * W + x, xy = v => ({ x: v % W, y: Math.floor(v / W) });
  function makeTown(seed) {
    const r = rng(seed + '/town'), river = r.pick([4, 5, 9, 10]), bridges = [r.int(0, 2), r.int(4, 5), r.int(7, 9)], home = at(7, 5), post = at(r.int(6, 8), r.pick([2, 7]));
    let pond; do pond = { x: r.pick([1, 2, 11, 12]), y: r.int(1, 6) }; while (pond.x <= river && pond.x + 2 > river);
    const wet = (x, y) => x === pond.x + 1 && y === pond.y + 1;
    const spots = r.shuffle([{ x: 2.6, y: 2 }, { x: 12, y: 2 }, { x: 12, y: 7.4 }, { x: 2.6, y: 7.4 }]), used = new Set([home, post]), houses = [], names = r.shuffle(NAMES);
    const place = (hood, wide) => { for (let t = 0; t < 400; t++) { const s = spots[hood], x = Math.round(s.x + (r.next() + r.next() + r.next() - 1.5) * wide), y = Math.round(s.y + (r.next() + r.next() + r.next() - 1.5) * wide * .8); if (x < 0 || y < 0 || x >= W || y >= H || wet(x, y) || used.has(at(x, y))) continue; used.add(at(x, y)); return at(x, y); } return -1; };
    for (let i = 0; i < 40; i++) { const hood = i % 4, v = place(hood, i < 28 ? 4.6 : 6.4); if (v >= 0) houses.push({ v, hood, name: names[houses.length] }); }
    return { river, bridges, pond, home, post, houses };
  }
  /** The street from (x,y) to the right (d=0) or down (d=1), if there is one. */
  function street(T, x, y, d) {
    const x2 = x + (d === 0), y2 = y + (d === 1); if (x2 >= W || y2 >= H) return false;
    const wet = (a, b) => a === T.pond.x + 1 && b === T.pond.y + 1; if (wet(x, y) || wet(x2, y2)) return false;
    return !(d === 0 && x === T.river && !T.bridges.includes(y));
  }
  /** One-way streets: every other row and column runs the opposite way. The outer streets and the ones by home go both ways. */
  const oneWay = (k, d) => d === 0 ? (k === 0 || k === H - 1 || k === 5 ? 0 : k % 2 ? 1 : -1) : (k === 0 || k === W - 1 || k === 7 ? 0 : k % 2 ? 1 : -1);
  const cache = new Map();
  function roads(S) {
    const dir = S.boss === 'oneway', key = S.seed + dir; if (cache.has(key)) return cache.get(key);
    const T = S.town, out = Array.from({ length: W * H }, () => []);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const d of [0, 1]) if (street(T, x, y, d)) { const a = at(x, y), b = at(x + (d === 0), y + (d === 1)), way = dir ? oneWay(d === 0 ? y : x, d) : 0; if (way >= 0) out[a].push(b); if (way <= 0) out[b].push(a); }
    const from = new Map(), into = Array.from({ length: W * H }, () => []); out.forEach((l, a) => l.forEach(b => into[b].push(a)));
    const bfs = a => { if (from.has(a)) return from.get(a); const D = new Int16Array(W * H).fill(-1), q = [a]; D[a] = 0; for (let i = 0; i < q.length; i++) for (const b of out[q[i]]) if (D[b] < 0) { D[b] = D[q[i]] + 1; q.push(b); } from.set(a, D); return D; };
    const walks = new Map();
    const path = (a, b) => { const k = a * 1000 + b; if (walks.has(k)) return walks.get(k); let p;
      if (!dir && a > b) p = path(b, a).slice().reverse(); else { const D = bfs(a); p = [b]; let c = b, last = 0; while (c !== a) { const o = into[c].filter(q => D[q] === D[c] - 1), n = o.find(q => q - c === last) ?? o[0]; last = n - c; c = n; p.push(c); } p.reverse(); } walks.set(k, p); return p; };
    const R = { len: (a, b) => bfs(a)[b], path }; if (cache.size > 6) cache.clear(); cache.set(key, R); return R;
  }

  /* ---- A run ---- */
  const has = (S, id) => S.items.some(i => i.id === id), copies = (S, id) => S.items.filter((_, i) => acts(S, i) === id).length;
  /** What the product in this place does. A mirror looks to its right. */
  function acts(S, i) { let k = i; while (S.items[k]?.id === 'mirror') k++; return S.items[k]?.id; }
  const handSize = S => 8 + 2 * copies(S, 'rolodex'), most = S => 5 + copies(S, 'case');
  function newRun(seed) {
    const S = { v: 1, seed, tick: 0, town: makeTown(seed), cards: [], items: [], money: 4, round: 0, phase: 'plan', bosses: rng(seed + '/boss').shuffle(Object.keys(BOSSES)), best: 0, perfect: 0, routes: 0, won: false };
    S.town.houses.slice(0, 28).forEach((h, i) => S.cards.push({ id: i, ...h, pts: 10, kind: null })); S.spare = S.town.houses.slice(28); begin(S); return S;
  }
  const bossOf = (S, r = S.round) => r % 3 === 2 ? S.bosses[Math.floor(r / 3) % 3] : null;
  function begin(S) {
    S.boss = bossOf(S); S.target = target(S.round); S.score = 0; S.left = 3; S.swaps = 3; S.hand = []; S.last = null; S.phase = 'plan'; S.pile = draw(S, 'deck').shuffle(S.cards.map(c => c.id));
    S.mark = S.boss === 'clock' || S.boss === 'parcel' ? draw(S, 'mark').shuffle(S.cards.map(c => c.id)).slice(0, Math.round(S.cards.length * .4)) : []; fill(S);
  }
  function fill(S) { while (S.hand.length < handSize(S)) { if (!S.pile.length) { const out = S.cards.map(c => c.id).filter(i => !S.hand.includes(i)); if (!out.length) break; S.pile = draw(S, 'again').shuffle(out); } S.hand.push(S.pile.pop()); } }
  const card = (S, id) => S.cards.find(c => c.id === id);
  const spot = (S, s) => s === 'home' ? S.town.home : s === 'post' ? S.town.post : card(S, s).v;

  /** Works out one route. `order` lists card ids, and may contain 'post'. `quick` leaves out the steps that the screen acts out. */
  function evaluate(S, order, quick) {
    const R = roads(S), stops = ['home', ...order, 'home'], homes = order.filter(o => o !== 'post'), n = homes.length, C = homes.map(i => card(S, i));
    const soft = copies(S, 'insoles'), legs = []; let walked = 0;
    for (let i = 1; i < stops.length; i++) { const a = spot(S, stops[i - 1]), b = spot(S, stops[i]), len = R.len(a, b); let cost = len; const c = typeof stops[i - 1] === 'number' && card(S, stops[i - 1]); if (c && c.kind === 'ride') cost = Math.ceil(cost / 2); if (cost) cost = Math.max(1, cost - soft); legs.push({ from: stops[i - 1], to: stops[i], a, b, len, cost }); walked += len; }
    for (let k = copies(S, 'pole'); k > 0 && legs.length; k--) { const l = legs.reduce((p, q) => q.cost > p.cost ? q : p); l.cost = Math.ceil(l.cost / 2); }
    if (copies(S, 'bag')) legs[legs.length - 1].cost = 0;
    const blocks = legs.reduce((s, l) => s + l.cost, 0), allow = ALLOW * n, saved = Math.max(0, allow - blocks); let points = 0, mult = 1 + saved, cash = 0; const steps = [];
    const step = (src, o, id) => { if (!o || !(o.p || o.m || o.x > 1)) return; if (o.p) points += o.p; if (o.m) mult += o.m; if (o.x) mult *= o.x; if (!quick) steps.push({ src, id, ...o, points, mult }); };
    let posted = false, k = 0;
    for (const o of order) { if (o === 'post') { posted = true; continue; } k++; const c = card(S, o), marked = S.mark.includes(o), fail = marked && (S.boss === 'clock' ? k > 2 : !posted);
      if (fail) { if (!quick) steps.push({ src: 'house', id: o, fail: true, points, mult }); continue; }
      step('house', { p: c.kind === 'big' ? 40 : c.pts, m: c.kind === 'friend' ? 6 : 0 }, o); if (c.kind === 'tip') cash += 2; }
    const seen = new Set(); let again = false; if (n && (!quick || S.items.some(i => i.id === 'broom'))) for (const l of legs) { const p = R.path(l.a, l.b); for (let i = 1; i < p.length; i++) { const e = Math.min(p[i], p[i - 1]) * 1000 + Math.max(p[i], p[i - 1]); if (seen.has(e)) again = true; seen.add(e); } }
    const ctx = { n, again, longest: Math.max(0, ...legs.map(l => l.cost)), lastFar: n ? legs[legs.length - 1].len : 0, sameHood: C.filter((c, i) => i && c.hood === C[i - 1].hood).length, hoods: new Set(C.map(c => c.hood)).size, alpha: C.filter((c, i) => i && c.name > C[i - 1].name).length, money: S.money };
    if (n) S.items.forEach((_, i) => { let q = i; while (S.items[q]?.id === 'mirror') q++; const it = S.items[q], d = it && PRODUCT[it.id]; if (d && d.f) step('item', d.f({ ...ctx, item: it }) || null, i); });
    return { legs, blocks, walked, allow, saved, points, mult, score: Math.round(points * mult), steps, cash, base: 1 + saved, n };
  }
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(q => [x, ...q]));
  /** The order with the fewest counted blocks for the same stops. Breaking a boss's rule is never the better order. */
  function shortest(S, order) { let best = null, bc = 1e9; const worth = o => evaluate(S, o, true); const now = worth(order).points; for (const o of order.length > 6 ? near(S, order) : perms(order)) { const e = worth(o); if (e.blocks < bc && (S.mark.length === 0 || e.points >= now || okay(S, o) >= okay(S, order))) { bc = e.blocks; best = o; } } return { order: best, blocks: bc }; }
  const okay = (S, order) => { let k = 0, posted = false, n = 0; for (const o of order) { if (o === 'post') { posted = true; continue; } k++; if (!S.mark.includes(o) || (S.boss === 'clock' ? k <= 2 : posted)) n++; } return n; };
  function near(S, order) { let o = order.slice(), c = evaluate(S, o, true).blocks; const out = [o]; for (let go = true; go;) { go = false; for (let i = 0; i < o.length; i++) for (let j = 0; j < o.length; j++) for (const t of [0, 1]) { if (i === j || t && i > j) continue; const q = o.slice(); if (t) q.splice(i, j - i + 1, ...o.slice(i, j + 1).reverse()); else { const [x] = q.splice(i, 1); q.splice(j, 0, x); } const v = evaluate(S, q, true).blocks; if (v < c) { o = q; c = v; go = true; out.push(o); } } } return out; }

  /** Walks a route. Returns what happened, and moves the run on. */
  function go(S, order) {
    const e = evaluate(S, order); if (!e.n) return null; const top = shortest(S, order), perfect = e.blocks <= top.blocks;
    S.last = { order, blocks: e.blocks, best: top.order, bestBlocks: top.blocks, perfect, score: e.score }; S.score += e.score; S.money += e.cash; S.left--; S.routes++; if (perfect) S.perfect++; S.best = Math.max(S.best, e.score);
    if (perfect && e.n > 2) for (const i of S.items) if (i.id === 'pencil') i.grown += 3;
    S.hand = S.hand.filter(i => !order.includes(i));
    if (S.score >= S.target) { S.pay = [['The day’s work', 3 + S.round % 3], ['Routes that you did not need', S.left], ['A dollar for every $5 that you kept', Math.min(5, Math.floor(S.money / 5))]].filter(p => p[1]); S.money += S.pay.reduce((s, p) => s + p[1], 0); S.phase = S.round === TARGETS.length - 1 && !S.won ? 'won' : 'paid'; if (S.phase === 'won') S.won = true; }
    else if (!S.left) S.phase = 'lost'; else fill(S);
    return { ...e, perfect, best: top };
  }
  function swap(S, ids) { if (!S.swaps || !ids.length || ids.length > 5) return false; S.swaps--; S.hand = S.hand.filter(i => !ids.includes(i)); fill(S); return true; }

  /* ---- The shop ---- */
  const SLOTS = 5;
  function openShop(S) { S.phase = 'shop'; S.reroll = 2; stock(S); const r = draw(S, 'desk'); S.desk = r.shuffle(['new', 'cut', 'big', 'friend', 'ride', 'tip']).slice(0, 2).map(id => ({ id, price: { new: 3, cut: 3, big: 4, friend: 4, ride: 4, tip: 3 }[id], sold: false })); }
  function stock(S) { const r = draw(S, 'stock'); S.stock = r.shuffle(PRODUCTS.filter(p => !has(S, p.id))).slice(0, 3).map(p => ({ id: p.id, price: p.price, sold: false })); }
  const value = i => Math.max(1, Math.floor(PRODUCT[i.id].price / 2));
  function buy(S, k) { const o = S.stock[k]; if (o.sold || S.money < o.price || S.items.length >= SLOTS) return false; S.money -= o.price; o.sold = true; S.items.push({ id: o.id, grown: 0 }); return true; }
  function sell(S, k) { S.money += value(S.items[k]); S.items.splice(k, 1); }
  function reroll(S) { if (S.money < S.reroll) return false; S.money -= S.reroll; S.reroll++; stock(S); return true; }
  /** Cards that a desk service lets the player choose from. */
  function choices(S, id) { const r = rng(`${S.seed}/choice/${S.round}/${id}`); if (id === 'new') { return r.shuffle(S.spare).slice(0, 3).map((h, i) => ({ ...h, id: 1000 + i, pts: 10, kind: r.pick(Object.keys(KIND)) })); } const plain = id === 'cut' ? S.cards : S.cards.filter(c => !c.kind); return r.shuffle(plain).slice(0, 8); }
  function serve(S, k, c) { const d = S.desk[k]; if (d.sold || S.money < d.price) return false; S.money -= d.price; d.sold = true; if (d.id === 'cut') S.cards = S.cards.filter(x => x.id !== c.id); else if (d.id === 'new') { S.spare = S.spare.filter(h => h.v !== c.v); S.cards.push({ ...c, id: Math.max(...S.cards.map(x => x.id)) + 1 }); } else card(S, c.id).kind = d.id; return true; }
  function nextDay(S) { S.round++; begin(S); }

  root.Route = { W, H, ALLOW, HOODS, KIND, PRODUCTS, PRODUCT, BOSSES, DAYS, TARGETS, SLOTS, rng, xy, at, street, oneWay, roads, acts, handSize, most, newRun, bossOf, card, spot, evaluate, shortest, perms, go, swap, openShop, buy, sell, value, reroll, choices, serve, nextDay, target };
})(typeof globalThis !== 'undefined' ? globalThis : window);
