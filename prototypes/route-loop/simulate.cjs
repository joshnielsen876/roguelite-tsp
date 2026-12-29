/* Plays whole runs to test the balance. Usage: node simulate.cjs RUNS [best|careful|careless] */
require('./engine.cjs'); const R = globalThis.Route, [, , runs = '20', who = 'best'] = process.argv;
const combos = (a, k) => k === 0 ? [[]] : a.length < k ? [] : [...combos(a.slice(1), k - 1).map(c => [a[0], ...c]), ...combos(a.slice(1), k)];
/** best: finds the highest score. careful: picks houses that are close together and orders them by eye. careless: takes any five and goes to the nearest one. */
function plan(S, rnd) {
  const n = Math.min(R.most(S), 5), needs = o => S.boss === 'parcel' && o.some(i => S.mark.includes(i));
  const nearest = ids => { const out = [], left = new Set(ids), roads = R.roads(S); if (needs(ids)) out.push('post'); while (left.size) { const c = out.length ? R.spot(S, out[out.length - 1]) : S.town.home, b = [...left].reduce((p, q) => roads.len(c, R.spot(S, q)) < roads.len(c, R.spot(S, p)) ? q : p); left.delete(b); out.push(b); } return out; };
  if (who === 'careless') return nearest(rnd.shuffle(S.hand).slice(0, n));
  const sets = combos(S.hand, n), three = S.items.some(i => i.id === 'pad') ? combos(S.hand, 3) : []; let best = null, bs = -1;
  const rough = [...sets, ...three].map(s => { const o = nearest(s); return { s, o, v: R.evaluate(S, o, true).score }; }).sort((a, b) => b.v - a.v);
  if (who === 'careful') return rough[0].o;
  for (const { s } of rough.slice(0, 14)) for (const o of R.perms(s)) for (const q of needs(o) ? [['post', ...o], [o[0], 'post', ...o.slice(1)]] : [o]) { const v = R.evaluate(S, q, true).score; if (v > bs) { bs = v; best = q; } }
  return best;
}
const RANK = { careless: () => Math.random(), careful: null, best: null }, wins = [], reached = Array(10).fill(0), rounds = {}, perRound = {};
for (let k = 0; k < +runs; k++) {
  const S = R.newRun('sim' + k), rnd = R.rng('bot' + k); let guard = 0;
  while (guard++ < 400) {
    if (S.phase === 'plan') { const o = plan(S, rnd), v = R.evaluate(S, o, true).score; if (who !== 'careless' && S.swaps && S.score + v < S.target && v < (S.target - S.score) / S.left * 1.1) { const keep = new Set(o.slice(0, 3)); R.swap(S, S.hand.filter(i => !keep.has(i)).slice(0, 5)); continue; } (perRound[S.round] ??= []).push(v); R.go(S, o); }
    else if (S.phase === 'paid') R.openShop(S);
    else if (S.phase === 'shop') {
      const worth = () => { let t = 0; for (let h = 0; h < 3; h++) { const T = structuredClone(S); T.boss = null; T.mark = []; T.hand = R.rng('w' + S.round + h).shuffle(T.cards.map(c => c.id)).slice(0, R.handSize(T)); const w = plan(T, rnd); t += R.evaluate(T, w, true).score; } return t; };
      if (S.items.length < R.SLOTS) { const w0 = worth(); let bi = -1, bw = w0; S.stock.forEach((o, i) => { if (o.price > S.money) return; if (who === 'careless') { if (bi < 0) bi = i; return; } S.items.push({ id: o.id, grown: 4 * (9 - S.round) }); const w = worth(); S.items.pop(); if (w > bw * 1.02) { bw = w; bi = i; } }); if (bi >= 0) { R.buy(S, bi); continue; } }
      const d = S.desk.findIndex(x => !x.sold && x.price <= S.money - 4); if (d >= 0) { const c = R.choices(S, S.desk[d].id); if (c.length) { R.serve(S, d, c[0]); continue; } } R.nextDay(S);
    } else break;
  }
  wins.push(S.phase === 'won'); for (let r = 0; r <= S.round; r++) reached[r]++;
}
const avg = a => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
console.log(who, 'won', wins.filter(Boolean).length, 'of', runs, '| runs that reached each day', reached.slice(0, 9).join(' '), '| average route', Object.values(perRound).map(avg).join(' '));
