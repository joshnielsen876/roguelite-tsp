// Plays many runs without a screen, to set the targets. Usage: node sim.mjs [runs] [perfect|good|casual|random]
import './core.js';
const C = globalThis.Core, N = +process.argv[2] || 60;
// A skill of 1 always finds the best route. Lower skills keep the best of a few random routes.
function choose(S, tries) {
  const c = C.context(S); if (!tries) return C.best(c).order;
  let top = -1, out = [];
  for (let t = 0; t < tries; t++) {
    const h = S.hand.slice().sort(() => Math.random() - .5).slice(0, Math.min(S.hand.length, Math.random() < .2 ? 3 : Math.random() < .4 ? 4 : c.max));
    const s = C.walk(c, h); if (s > top) { top = s; out = h; }
  }
  return out;
}
const sample = (S, products) => { let t = 0; const T = structuredClone(S); T.products = products; T.boss = null; T.due = {}; for (let k = 0; k < 3; k++) { T.hand = C.deck(T).sort(() => Math.random() - .5).slice(0, 8); t += C.best(C.context(T)).score; } return t; };
function shop(S, use) {
  C.openShop(S); const pick = [];
  for (let k = 0; k < 2; k++) {
    for (;;) {
      const can = S.shop.goods.filter(g => C.product(g).price <= S.cash); if (!can.length) break;
      if (S.products.length >= C.SLOTS) {
        // With every slot full, trade the weakest product for a clearly better one.
        const all = sample(S, S.products), weak = S.products.map(p => [p.id, sample(S, S.products.filter(q => q !== p))]).sort((a, b) => b[1] - a[1])[0];
        const rest = S.products.filter(p => p.id !== weak[0]), up = can.map(id => [id, sample(S, [...rest, { id, n: 1 }])]).sort((a, b) => b[1] - a[1])[0];
        if (up[1] < all * 1.15) break;
        C.sell(S, weak[0]);
      }
      const base = sample(S, S.products), g = can.map(id => [id, sample(S, [...S.products, { id, n: 1 }]) / base * (id === 'medal' ? 1.25 : 1)]).sort((a, b) => b[1] - a[1])[0];
      if (g[1] < 1.08) break; C.buy(S, g[0]); pick.push(g[0]);
    }
    if (S.shop.jobs.includes('shoes') && S.cash >= C.jobPrice(S, 'shoes')) C.startJob(S, 'shoes');
    if (S.shop.jobs.includes('order') && S.cash >= 3) { C.startJob(S, 'order'); S.shop.job.picks = C.deck(S).sort((a, b) => C.blocks(S, 0, a) - C.blocks(S, 0, b)).slice(0, 2); C.finishJob(S); }
    if (S.shop.jobs.includes('strike') && S.cash >= 3) { C.startJob(S, 'strike'); S.shop.job.picks = C.deck(S).sort((a, b) => C.blocks(S, 0, b) - C.blocks(S, 0, a)).slice(0, 2); C.finishJob(S); }
    if (S.cash < 8 || S.products.length >= C.SLOTS || !C.reroll(S)) break;
  }
  for (const p of pick) use[p] = (use[p] || 0) + 1;
}
for (const [name, tries] of [['perfect', 0], ['good', 400], ['casual', 60], ['random', 12]]) {
  if (process.argv[3] && process.argv[3] !== name) continue;
  const reach = Array(10).fill(0), score = Array(9).fill(0), use = {}, wins = {}; let pct = 0, np = 0, doors = 0;
  for (let i = 0; i < N; i++) {
    const S = C.newRun(1000 + i * 77);
    for (;;) {
      while (S.phase === 'play') {
        let r = choose(S, tries);
        const need = (S.target - S.score) / S.routes;
        while (S.swaps && C.walk(C.context(S), r) < need * 1.05) { const out = S.hand.filter(k => !r.includes(k)).slice(0, 5); if (!out.length) break; C.swap(S, out); r = choose(S, tries); }
        S.route = r; doors += r.length; const l = C.settle(S); pct += l.pct; np++;
      }
      if (S.round < 9) { score[S.round] += S.score / (S.log.length); }
      if (!S.won) break;
      reach[S.round]++; if (S.round === 8) { for (const p of S.products) wins[p.id] = (wins[p.id] || 0) + 1; break; }
      shop(S, use); C.nextRound(S);
    }
  }
  console.log(name, 'win', (100 * reach[8] / N).toFixed(0) + '%', 'pct', (pct / np).toFixed(0), 'doors', (doors / np).toFixed(1), '\n cleared', reach.slice(0, 9).join(' '), '\n avg route', score.map((s, i) => Math.round(s / (i ? reach[i - 1] : N))).join(' '), '\n bought', JSON.stringify(use), '\n in wins', JSON.stringify(wins));
}
