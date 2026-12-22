import { Rng } from './rng';
import type { Stop, Territory } from './types';
import type { Matrix } from './territory';
import { evaluate, type Kit } from './evaluate';

/** Shortest closed tour through the listed points of a distance matrix (exact up to 11 stops). */
export function shortestTour(d: (a: number, b: number) => number, ids: number[]): { order: number[]; cost: number } {
  const n = ids.length; if (!n) return { order: [], cost: 0 };
  if (n <= 11) {
    const full = 1 << n, C = new Float64Array(full * n).fill(1e9), P = new Int8Array(full * n).fill(-1);
    for (let i = 0; i < n; i++) C[(1 << i) * n + i] = d(0, ids[i]);
    for (let s = 1; s < full; s++) for (let i = 0; i < n; i++) { const c = C[s * n + i]; if (c >= 1e9) continue;
      for (let j = 0; j < n; j++) if (!(s & (1 << j))) { const q = (s | (1 << j)) * n + j, v = c + d(ids[i], ids[j]); if (v < C[q]) { C[q] = v; P[q] = i; } } }
    let best = 0, bc = 1e9; for (let i = 0; i < n; i++) { const v = C[(full - 1) * n + i] + d(ids[i], 0); if (v < bc) { bc = v; best = i; } }
    const order: number[] = []; let s = full - 1, c = best;
    while (c >= 0) { order.push(ids[c]); const p = P[s * n + c]; s &= ~(1 << c); c = p; }
    return { order: order.reverse(), cost: bc };
  }
  const cost = (o: number[]) => { let c = d(0, o[0]) + d(o[o.length - 1], 0); for (let i = 1; i < o.length; i++) c += d(o[i - 1], o[i]); return c; };
  return search(ids, cost, new Rng('par' + n), 14);
}

/** Local search over visiting orders for any cost function. */
export function search(ids: number[], cost: (o: number[]) => number, rng: Rng, starts = 5, seed?: number[]): { order: number[]; cost: number } {
  let best = seed?.slice() ?? ids.slice(), bc = cost(best);
  for (let r = 0; r < starts; r++) {
    let o = r === 0 && seed ? seed.slice() : r % 2 && best.length > 5 ? kick(best, rng) : rng.shuffle(ids), c = cost(o);
    for (let improved = true; improved;) {
      improved = false;
      for (let i = 0; i < o.length - 1; i++) for (let j = i + 1; j < o.length; j++) {
        const q = [...o.slice(0, i), ...o.slice(i, j + 1).reverse(), ...o.slice(j + 1)], v = cost(q);
        if (v < c - 1e-7) { o = q; c = v; improved = true; }
      }
      for (let i = 0; i < o.length; i++) for (let j = 0; j < o.length; j++) if (i !== j) {
        const q = o.slice(); const [x] = q.splice(i, 1); q.splice(j, 0, x); const v = cost(q);
        if (v < c - 1e-7) { o = q; c = v; improved = true; }
      }
    }
    if (c < bc) { bc = c; best = o; }
  }
  return { order: best, cost: bc };
}
function kick(o: number[], rng: Rng) { const c = [1, 2, 3].map(() => rng.int(1, o.length - 1)).sort((a, b) => a - b); return [...o.slice(0, c[0]), ...o.slice(c[1], c[2]), ...o.slice(c[0], c[1]), ...o.slice(c[2])]; }

/** Par is the shortest honest walk past every required door, with no vehicle, products or favors. */
export function parOf(t: Territory, m: Matrix, extra?: Stop): number {
  const ids = [...t.stops, ...(extra ? [extra] : [])].filter(s => s.kind === 'door').map(s => s.id);
  return shortestTour((a, b) => m.len[a][b] + m.toll[a][b], ids).cost;
}

/** The best route the surveyors can find with the player's own kit. */
export function bestRoute(t: Territory, m: Matrix, kit: Kit, starts = 5, seed?: number[], fixed: number[] = [], withGold = false) {
  const skip = kit.products.find(h => h.id === 'vacuum'); const allowed = skip ? (skip.lvl === 2 ? 2 : 1) : 0;
  const done = new Set(fixed);
  const ids = t.stops.filter(s => (s.kind === 'door' && !s.waived || withGold && s.kind === 'gold') && !done.has(s.id)).map(s => s.id);
  const cost = (o: number[]) => evaluate(t, m, kit, [...fixed, ...o], false).total;
  let r = search(ids, cost, new Rng(t.seed + 'best'), starts, seed);
  const gold = t.stops.filter(s => s.kind === 'gold' && !done.has(s.id)).map(s => s.id);
  for (let k = 0; k < allowed; k++) { let bi = -1, bc = r.cost; r.order.forEach((_, i) => { if (t.stops[r.order[i]].kind !== 'door') return; const c = cost(r.order.filter((_, j) => j !== i)); if (c < bc) { bc = c; bi = i; } }); if (bi >= 0) r = { order: r.order.filter((_, j) => j !== bi), cost: bc }; }
  if (!withGold) for (const g of gold) for (let i = 0; i <= r.order.length; i++) { const q = r.order.slice(); q.splice(i, 0, g); const c = cost(q); if (c < r.cost - 1e-6) { r = { order: q, cost: c }; break; } }
  return { order: [...fixed, ...r.order], cost: r.cost };
}
/** Always walk to the closest door that is left. Dutch swears by it. */
export function nearestDoor(t: Territory, m: Matrix, order: number[]): number[] {
  const out = order.slice(), left = new Set(t.stops.filter(s => s.kind === 'door' && !s.waived && !order.includes(s.id)).map(s => s.id));
  let c = out.length ? out[out.length - 1] : 0;
  while (left.size) { const b = [...left].reduce((p, q) => m.len[c][q] + m.toll[c][q] < m.len[c][p] + m.toll[c][p] ? q : p); left.delete(b); out.push(b); c = b; }
  return out;
}
