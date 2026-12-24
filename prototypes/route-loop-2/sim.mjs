// Plays whole runs without a screen, to set the bills. Usage: node sim.mjs [runs] [strong|steady|greedy|careless]
import './core.js';
const C = globalThis.Core, N = +process.argv[2] || 12, who = process.argv[3] || 'strong';
const mode = { strong: { order: 3, buy: 1 }, steady: { order: 1, buy: 1 }, greedy: { order: 0, buy: 1 }, careless: { order: 0, buy: 2 } }[who];
const days = Array(16).fill(0), purse = Array(16).fill(0), len = Array(16).fill(0), gap = Array(16).fill(0), end = {}, bought = {}, share = Array(16).fill(0); let ms = 0;
const insert = (S, r, id) => { let b = null, bv = -1e9; for (let i = 0; i <= r.length; i++) { const q = r.slice(); q.splice(i, 0, id); const v = C.walk(S, q); if (v > bv) { bv = v; b = q; } } return [b, bv]; };
for (let k = 0; k < N; k++) {
  const S = C.newRun(500 + k * 91);
  for (;;) {
    let r = C.nearest(S, []);
    if (mode.order) r = C.improve(S, r, mode.order).route;
    for (let go = true; go && r.length > 2;) { go = false; const v = C.walk(S, r); let b = v, q = null; for (const id of r) { const t = r.filter(i => i !== id), w = C.walk(S, t); if (w > b) { b = w; q = t; } } if (q) { r = q; go = true; } }
    // Investments: meet new customers and collect products while the bill is still covered.
    const spare = () => S.purse + C.walk(S, r) - C.bill(S.day);
    const wants = S.stops.filter(s => s.kind !== 'house').sort((a, b) => (a.kind === 'new' ? 0 : 1) - (b.kind === 'new' ? 0 : 1));
    for (const s of wants) {
      const base = C.walk(S, r); let [q, v] = insert(S, r, s.id);
      if (s.kind === 'van' || s.kind === 'crew') { const w = C.walk(S, q, true); if (!w.spent) { q = [s.id, ...r]; v = C.walk(S, q); } }
      const price = base - v, limit = s.kind === 'new' ? 6 : (s.price + 5), left = Math.max(1, 15 - S.day);
      if (S.purse + v - C.bill(S.day) >= (mode.buy === 2 ? 0 : 2) && (mode.buy === 2 || price <= limit && left > 3)) { r = q; if (s.what) bought[s.what] = (bought[s.what] || 0) + 1; }
    }
    if (mode.order && r.length > 1) r = C.improve(S, r, mode.order).route;
    S.route = r; const t = performance.now(), res = C.settle(S); ms = Math.max(ms, performance.now() - t);
    days[S.day]++; purse[S.day] += S.purse; len[S.day] += r.length; gap[S.day] += res.gap; share[S.day] += res.mine.shoes / Math.max(1, res.mine.sales);
    if (S.phase !== 'evening') { end[S.phase === 'won' ? 'won' : S.day] = (end[S.phase === 'won' ? 'won' : S.day] || 0) + 1; break; }
    C.nextDay(S);
  }
}
const f = a => a.slice(1).map((v, i) => days[i + 1] ? (v / days[i + 1]).toFixed(a === share ? 2 : 0) : '-').join(' ');
console.log(who, 'ends', JSON.stringify(end), '\n reached', days.slice(1).join(' '), '\n purse  ', f(purse), '\n stops  ', f(len), '\n gap $  ', f(gap), '\n walk/sales', f(share), '\n slowest review', ms.toFixed(0) + 'ms');
