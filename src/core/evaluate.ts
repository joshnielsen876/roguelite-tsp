import type { Evaluation, Held, Leg, LegStep, Pt, Territory } from './types';
import { PRODUCT, type Product, type LegCtx, type RouteCtx, type Vehicle } from '../data/products';
import { dist, segCross, type Matrix } from './territory';

export interface Kit { products: Held[]; vehicle: Vehicle; leverage: number; money: number; drift: number; wager: number; walkBonus?: number; perk?: string }
/** No leg can cost less than this share of its length. Zeno insists that arriving is never free. */
export const ZENO = 0.1;
export const LATE_FEE = 3, RIVAL_FEE = 2, PARCEL_FEE = 4;
/** What a route adds for coming late, for carrying a parcel the wrong way around, and for losing a door to the rival. */
export function lateFees(t: Territory, order: number[]): number {
  let fee = 0; const at = new Map(order.map((id, i) => [id, i + 1]));
  for (const id of order) {
    const s = t.stops[id], k = at.get(id)!;
    if (s.by !== undefined && k > s.by) fee += LATE_FEE;
    if (s.after !== undefined && !t.stops[s.after].waived && !((at.get(s.after) ?? 1e9) < k)) fee += PARCEL_FEE;
    if (t.audit === 'race' && s.rival !== undefined && k > s.rival) fee += RIVAL_FEE;
  }
  return fee;
}

/** Resolves mirrors: each mirror stands in for the product to its right. */
export function resolve(products: Held[]): { p: Product; h: Held; slot: number }[] {
  return products.map((h, i) => {
    let j = i; while (j < products.length && products[j].id === 'mirror') j++;
    return j < products.length ? { p: PRODUCT[products[j].id], h: products[j], slot: i } : null;
  }).filter(x => x !== null);
}
export const has = (k: Kit, tag: Product['tag']) => k.products.some(h => PRODUCT[h.id].tag === tag);

/**
 * Prices a route. `order` lists stop ids without the Depot, and the route always starts and ends there.
 * Everything is deterministic, so the number the player sees before leaving is the number they will pay.
 * Pass detail = false in searches to skip the itemized steps.
 */
export function evaluate(t: Territory, m: Matrix, kit: Kit, order: number[], detail = true): Evaluation {
  const S = t.stops, seq = [0, ...order, 0], n = seq.length - 1, act = resolve(kit.products);
  const legs: Leg[] = [], extra: LegStep[] = [];
  const steady = has(kit, 'stretch');
  const drift = steady ? 1 : 1 + kit.drift * 0.015, growth = steady ? 0 : t.growth;
  const V = kit.vehicle, pos = S.map(s => t.nodes[s.node]);
  const lens = new Array<number>(n);
  let longest = 0, shortest = 0;
  for (let k = 0; k < n; k++) {
    const a = seq[k], b = seq[k + 1];
    const free = t.freePairs.length > 0 && (t.freePairs.includes(a + '-' + b) || t.freePairs.includes(b + '-' + a));
    lens[k] = a === b || free ? 0 : m.len[a][b] * drift * (1 + growth * k);
    if (lens[k] > lens[longest]) longest = k; if (lens[k] < lens[shortest]) shortest = k;
  }
  // The last visit in each neighborhood, for the products that care about finishing one.
  const lastIn = new Map<number, number>(); order.forEach((id, i) => { if (S[id].hood >= 0) lastIn.set(S[id].hood, i); });
  const usedRoads = t.audit === 'toll' ? new Set<number>() : null;
  let total = 0, tolls = 0;
  const ctx = {} as LegCtx; ctx.last = n - 1; ctx.longest = longest; ctx.shortest = shortest; ctx.leverage = kit.leverage;
  for (let k = 0; k < n; k++) {
    const a = seq[k], b = seq[k + 1], len = lens[k], steps: LegStep[] = [];
    let toll = len > 0 ? m.toll[a][b] : 0;
    let cost = len, ride = false;
    const rideLen = V.crow ? dist(pos[a], pos[b]) * drift * (1 + growth * k) : len;
    const rideCost = V.start + V.rate * rideLen;
    if (len > 0 && rideCost < cost) { if (detail) steps.push({ src: 'vehicle:' + V.id, delta: rideCost - cost }); cost = rideCost; ride = true; if (V.crow) toll = 0; }
    if (usedRoads && len > 0 && !(ride && V.crow)) { let again = 0; for (const e of m.path[a][b]) { if (usedRoads.has(e)) again += t.edges[e].len; else usedRoads.add(e); } if (again > 0.01) { const d = again * drift; cost += d; if (detail) steps.push({ src: 'audit:toll', delta: d }); } }
    if ((t.audit === 'quarterly' || t.audit === 'closing') && k === longest) { if (detail) steps.push({ src: 'audit:quarterly', delta: cost }); cost *= 2; }
    if (k < t.halfFirst) { if (detail) steps.push({ src: 'favor:morning', delta: -cost / 2 }); cost /= 2; }
    if (kit.walkBonus && !ride) { const d = -cost * kit.walkBonus; if (detail && d) steps.push({ src: 'person', delta: d }); cost += d; }
    ctx.k = k; ctx.len = len; ctx.prev = k ? lens[k - 1] : 0; ctx.next = k < n - 1 ? lens[k + 1] : 0; ctx.from = S[a]; ctx.to = S[b]; ctx.ride = ride;
    ctx.hoodDone = b !== 0 && lastIn.get(S[b].hood) === k;
    const floor = len * ZENO;
    for (const { p, h, slot } of act) if (p.leg) {
      ctx.cost = cost; ctx.held = h; const c = p.leg(ctx, p.v[h.lvl]);
      if (c !== undefined) { const q = Math.min(cost, floor) === cost ? Math.max(cost, c) : Math.max(floor, c); if (detail && Math.abs(q - cost) > 0.004) steps.push({ src: 'slot:' + slot, delta: q - cost }); cost = q; }
    }
    if (toll) { cost += toll; tolls += toll; if (detail) steps.push({ src: 'toll', delta: toll }); }
    total += cost;
    legs.push({ from: a, to: b, len, toll, ride, cost, steps });
  }
  // Fees for arriving late or out of order.
  let late = 0; const at = new Map(order.map((id, i) => [id, i + 1]));
  for (const id of order) {
    const s = S[id], k = at.get(id)!;
    const fee = (amt: number, src: string) => { late += amt; if (detail) { extra.push({ src: src + ':' + id, delta: amt }); } };
    if (s.by !== undefined && k > s.by) fee(LATE_FEE, 'late');
    if (s.after !== undefined && !S[s.after].waived && !((at.get(s.after) ?? 1e9) < k)) fee(PARCEL_FEE, 'parcel');
    if (t.audit === 'race' && s.rival !== undefined && k > s.rival) fee(RIVAL_FEE, 'rival');
  }
  total += late;
  const crossings: Pt[] = [];
  if (detail || has(kit, 'cross')) for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue; if (lens[i] === 0 || lens[j] === 0) continue;
    const c = segCross(pos[seq[i]], pos[seq[i + 1]], pos[seq[j]], pos[seq[j + 1]]); if (c) crossings.push(c);
  }
  let hoodRuns = 0, prevHood = -2; const hs = new Set<number>();
  for (const id of order) { const h = S[id].hood; if (h !== prevHood) hoodRuns++; prevHood = h; hs.add(h); }
  const visited = new Set(order);
  const rc: RouteCtx = { legs, total, crossings: crossings.length, skippedGold: S.filter(s => s.kind === 'gold' && !visited.has(s.id)).length, tolls, hoodRuns, hoods: hs.size, held: null!, stops: order.map(i => S[i]), lateFees: late, leverage: kit.leverage, drift: kit.drift };
  let allowPct = 0;
  const missing = S.filter(s => s.kind === 'door' && !s.waived && !visited.has(s.id)).map(s => s.id);
  if (order.length) for (const { p, h, slot } of act) {
    const v = p.v[h.lvl]; rc.held = h; rc.total = total;
    let d = p.route?.(rc, v); if (p.tag === 'wager' && kit.wager) d = -total * v / 100;
    if (p.tag === 'late' && late) { late = 0; rc.lateFees = 0; } if (p.tag === 'tolls') rc.tolls = 0;
    if (d) { d = Math.max(-total * .6, d); total += d; if (detail) extra.push({ src: 'slot:' + slot, delta: d }); }
    if (p.allow) allowPct += p.allow(v);
  }
  return { legs, extra, total, crossings, money: [], leverage: [], missing, allowPct };
}

/** Commission and Leverage earned from a finished route. */
export function earnings(t: Territory, kit: Kit, ev: Evaluation, order: number[], allowance: number) {
  const money: LegStep[] = [], leverage: LegStep[] = [], stops = order.map(i => t.stops[i]);
  const gold = stops.filter(s => s.kind === 'gold').length, under = Math.max(0, allowance - ev.total);
  const ok = ev.total <= allowance;
  money.push({ src: 'sales', delta: Math.ceil(stops.length * 0.5) }); if (gold) { money.push({ src: 'gold', delta: gold * 5 }); leverage.push({ src: 'gold', delta: gold }); }
  if (ok) money.push({ src: 'thrift', delta: Math.min(5, Math.floor(under / allowance * 20)) });
  if (kit.vehicle.perStop) money.push({ src: 'vehicle:' + kit.vehicle.id, delta: Math.floor(stops.length / 2) });
  if (ok && kit.wager) money.push({ src: 'wager', delta: [0, 5, 11][kit.wager] * (has(kit, 'wager') ? 2 : 1) });
  if (ok) leverage.push({ src: 'territory', delta: 1 });
  const rc = { legs: ev.legs, total: ev.total, crossings: ev.crossings.length, skippedGold: 0, tolls: 0, hoodRuns: 0, hoods: 0, stops, lateFees: 0, leverage: kit.leverage, drift: kit.drift, held: null! } as RouteCtx;
  for (const { p, h, slot } of resolve(kit.products)) {
    rc.held = h; const v = p.v[h.lvl];
    if (p.money) { const d = p.money(rc, v, under); if (d) money.push({ src: 'slot:' + slot, delta: d }); }
    if (p.lev) { const d = p.lev(rc, v); if (d) leverage.push({ src: 'slot:' + slot, delta: d }); }
  }
  return { money: money.filter(m => m.delta), leverage: leverage.filter(m => m.delta) };
}
