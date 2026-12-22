/** Simulated players. Reports how often each act is passed, so that the allowance curve can be tuned with numbers. */
import { PRODUCTS } from '../src/data/products';
import { afterAudit, allowanceOf, buy, enter, gain, kitOf, newRun, nextAct, nextCircuit, nodeOf, PERSON, reachable, ringPhone, sell, sellPrice, settle, slotsOf, toChart, toReward, type Run } from '../src/core/run';
import { matrix } from '../src/core/territory';
import { bestRoute, nearestDoor } from '../src/core/solver';
import { evaluate } from '../src/core/evaluate';
import { Rng } from '../src/core/rng';
import type { Held } from '../src/core/types';

const N = +(process.argv[2] ?? 12), SKILL = process.argv[3] ?? 'good', WHO = process.argv[4] ?? 'june', FROM = +(process.argv[5] ?? 0);
const CIRC = +(process.argv[7] ?? 0);
const stats: Record<string, { n: number; ok: number; ratio: number; lost: number; vsPar: number }> = {};
const spare: Record<number, number[]> = {}; const taken: Record<string, number> = {}, offered: Record<string, number> = {}; const ends: string[] = []; let t0 = Date.now();

/** How much a set of products lowers the bill on a reference map. */
function value(run: Run, products: Held[]): number {
  const saved = run.products; run.products = products; const t = run.t!; const m = matrix(t);
  const r = bestRoute(t, m, kitOf(run), 1, run.route); const ev = evaluate(t, m, kitOf(run), r.order, false); run.products = saved;
  return ev.total / (1 + ev.allowPct / 130) - (products.some(h => h.id === 'resoled') ? 2 : 0);
}
for (let g = FROM; g < FROM + N; g++) {
  const rng = new Rng('bot' + g), run = newRun({ seed: 'sim' + g, person: WHO, clause: 0, pool: PRODUCTS.map(p => p.id) });
  for (let guard = 0; guard < 200 && run.phase !== 'over'; guard++) {
    if (run.phase === 'chart') {
      const opts = reachable(run); enter(run, rng.pick(opts));
    } else if (run.phase === 'plan') {
      const t = run.t!; let m = matrix(t); const node = nodeOf(run);
      const skill = (seed?: number[], fixed: number[] = []) => SKILL.startsWith('greedy') ? nearestDoor(t, m, fixed) : bestRoute(t, m, kitOf(run), SKILL.startsWith('good') ? 1 : 4, seed, fixed).order;
      run.route = skill();
      if (t.phone?.stop) { const at = t.phone.after; ringPhone(run); m = matrix(t); const fixed = run.route.slice(0, at); run.route = skill(undefined, fixed); }
      const s = settle(run, m, 0); if (s.ok && s.total < 0) throw new Error('negative');
      const k = `c${run.circuit} act${run.act + 1} ${node.type === 'audit' ? 'audit' : node.type === 'rush' ? 'rush ' : 'route'}`;
      const q = stats[k] ??= { n: 0, ok: 0, ratio: 0, lost: 0, vsPar: 0 }; q.n++; q.ok += +s.ok; q.ratio += s.total / s.allowance; q.lost += s.lost; q.vsPar += s.total / t.par;
      if (run.standing <= 0) ends.push(`c${run.circuit}a${run.act + 1}`);
      if ((run.phase as string) === 'settle') { const keep = run.t; toReward(run); run.t = keep; }
    } else if (run.phase === 'reward') {
      let best = value(run, run.products), pick: (() => void) | null = null;
      for (const id of run.offers) {
        offered[id] = (offered[id] ?? 0) + 1;
        const own = run.products.findIndex(h => h.id === id), lv = WHO === 'ingrid' ? 1 : 0; const tries: Held[][] = [];
        if (own >= 0) tries.push(run.products.map((h, i) => i === own ? { ...h, lvl: Math.min(2, h.lvl + 1) } : h));
        else if (run.products.length < slotsOf(run)) tries.push([...run.products, { id, lvl: lv, n: 0 }]);
        else run.products.forEach((_, i) => tries.push([...run.products.filter((_, j) => j !== i), { id, lvl: lv, n: 0 }]));
        for (const p of tries) { const v = value(run, p); if (v < best - 0.05) { best = v; pick = () => { const gone = run.products.filter(h => !p.some(q => q.id === h.id)); gone.forEach(h => run.money += sellPrice(h)); run.products = p; taken[id] = (taken[id] ?? 0) + 1; }; } }
      }
      if (SKILL.includes('random')) { pick = null; const id = rng.pick(run.offers); if (!gain(run, id) && rng.chance(.5)) { sell(run, rng.int(0, run.products.length - 1)); gain(run, id); } }
      if (pick) pick(); toChart(run);
    } else if (run.phase === 'shop') {
      const st = run.shop.find(i => i.kind === 'standing'); if (st) buy(run, st);
      for (const it of run.shop.filter(i => i.kind === 'product')) if (run.money >= it.price && (run.products.length < slotsOf(run) || run.products.some(h => h.id === it.id))) buy(run, it);
      const tu = run.shop.find(i => i.kind === 'tuneup'), k = run.products.findIndex(h => h.lvl < 2); if (tu && k >= 0) buy(run, tu, k);
      spare[run.act] = [...(spare[run.act] ?? []), run.money]; toChart(run);
    } else if (run.phase === 'rest') { if (run.standing < PERSON[run.person].standing) run.standing++; else { const c = run.products.filter(h => h.lvl < 2); if (c.length) rng.pick(c).lvl++; } toChart(run); }
    else if (run.phase === 'event') toChart(run);
    else if (run.phase === 'garage') { run.vehicle = rng.pick(run.garage); nextAct(run); }
    else if (run.phase === 'victory') { if (run.circuit >= CIRC) { ends.push('retired'); break; } nextCircuit(run); }
  }
}
void allowanceOf; void afterAudit; void gain; void sell;
for (const [k, s] of Object.entries(stats).sort()) console.log(k.padEnd(18), 'n', String(s.n).padStart(3), 'pass', (100 * s.ok / s.n).toFixed(0).padStart(4) + '%', 'spent/allowed', (s.ratio / s.n).toFixed(2), 'lost', (s.lost / s.n).toFixed(2), 'spent/par', (s.vsPar / s.n).toFixed(2));
const e: Record<string, number> = {}; ends.forEach(x => e[x] = (e[x] ?? 0) + 1); console.log('ends', JSON.stringify(e), 'won', ends.filter(x => x === 'retired').length + '/' + N, ((Date.now() - t0) / 1000).toFixed(0) + 's');
if (process.argv[6]) console.log(Object.keys(offered).sort((a, b) => (taken[b] ?? 0) / offered[b] - (taken[a] ?? 0) / offered[a]).map(k => `${k} ${taken[k] ?? 0}/${offered[k]}`).join(', '));
console.log('money left after shops', Object.entries(spare).map(([a, x]) => `act ${+a + 1}: ${(x.reduce((p, q) => p + q, 0) / x.length).toFixed(0)}`).join(', '));
