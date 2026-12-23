import { Rng } from './rng';
import type { AuditId, CondId, Held, Stop, Territory } from './types';
import { FAVOR, FAVORS, PRODUCT, PRODUCTS, VEHICLE, VEHICLES, type Product } from '../data/products';
import { earnings, evaluate, has, type Kit } from './evaluate';
import { dist, generate, matrix, nodeAt, H, W, type Matrix } from './territory';
import { bestRoute, parOf } from './solver';

export type NodeType = 'territory' | 'rush' | 'shop' | 'event' | 'rest' | 'audit';
export interface MapNode { id: string; col: number; lane: number; type: NodeType; conds: CondId[]; stops: number; gold: number; to: number[]; done?: boolean }
export type Phase = 'chart' | 'plan' | 'settle' | 'reward' | 'shop' | 'event' | 'rest' | 'garage' | 'victory' | 'over';
export interface HeldFavor { id: string; used: boolean }
export interface ShopItem { kind: 'product' | 'favor' | 'tuneup' | 'standing' | 'postcard'; id: string; price: number; sold: boolean }
export interface RouteRecord { act: number; name: string; type: NodeType; total: number; allowance: number; par: number; best: number; lost: number }

export interface Person { id: string; name: string; title: string; art: string; pawn: number; slots: number; standing: number; text: string; cost: number }
export const PEOPLE: Person[] = [
  { id: 'june', name: 'June Albright', title: 'The Rookie', art: 'rookie', pawn: 0, slots: 6, standing: 5, cost: 0, text: 'Starts with a pair of Worn Loafers and good intentions.' },
  { id: 'calvin', name: 'Calvin Moss', title: 'The Walker', art: 'rook2-0', pawn: 1, slots: 7, standing: 5, cost: 12, text: 'Carries 7 products and never uses a vehicle. His walking legs cost less with every act.' },
  { id: 'dolores', name: 'Dolores Vega', title: 'The Rider', art: 'rook2-1', pawn: 2, slots: 6, standing: 4, cost: 18, text: 'Starts on a Mint Moped with 4 Standing. She was asked to leave the last company.' },
  { id: 'arthur', name: 'Arthur Sprague', title: 'The Good Listener', art: 'rook2-2', pawn: 3, slots: 6, standing: 5, cost: 24, text: 'Starts with Porch Party and 5 Leverage. Staying for a visit costs him no miles.' },
  { id: 'ingrid', name: 'Ingrid Halvorsen', title: 'The Haldener', art: 'rook3-0', pawn: 4, slots: 5, standing: 5, cost: 30, text: 'Carries 5 products, and every one arrives already tuned up once.' },
];
export const PERSON = Object.fromEntries(PEOPLE.map(p => [p.id, p])) as Record<string, Person>;

export interface Run {
  v: 1; seed: string; daily: boolean; person: string; clause: number;
  act: number; circuit: number; depth: number;
  chart: MapNode[]; at: string | null; phase: Phase;
  standing: number; money: number; leverage: number; drift: number; wager: number;
  products: Held[]; vehicle: string; favors: HeldFavor[];
  t: Territory | null; route: number[]; walked: number; visitMiles: number; allowPct: number;
  offers: string[]; shop: ShopItem[]; rerolls: number; event: string | null; garage: string[];
  regulars: string[]; records: RouteRecord[]; passed: Record<string, number>; pool: string[];
  earned: number; used: Record<string, number>; metThisRun: string[]; best: number;
}

const ACT_PCT = [1.25, .7, .47, .32, .29];
const AUDITS: AuditId[] = ['quarterly', 'race', 'toll', 'stretch', 'closing'];
export const AUDIT_PCT: Record<AuditId, number> = { quarterly: 1.22, race: 1.12, toll: 1.5, stretch: 1, closing: 1.18 };
/** The share of par that head office reimburses. This single number carries the difficulty of the whole game. */
export function allowanceShare(run: Run, node: MapNode): number {
  const next = run.act < 4 ? ACT_PCT[run.act + 1] : ACT_PCT[4] * 0.88;
  let p = ACT_PCT[run.act] + (next - ACT_PCT[run.act]) * node.col / 6;
  if (run.circuit) p *= 0.18 * Math.pow(0.91, (run.circuit - 1) * 5 + run.act) / ACT_PCT[run.act];
  p *= (1 - 0.03 * Math.min(run.clause, 1) - (run.clause >= 5 ? 0.04 : 0));
  if (node.type === 'audit') p *= AUDIT_PCT[AUDITS[run.act]] * (run.clause >= 3 ? 0.95 : 1);
  if (node.type === 'rush') p *= 0.96;
  return p;
}

export function newRun(o: { seed: string; person: string; clause: number; daily?: boolean; pool: string[] }): Run {
  const p = PERSON[o.person];
  const run: Run = {
    v: 1, seed: o.seed, daily: !!o.daily, person: o.person, clause: o.clause, act: 0, circuit: 0, depth: 0, chart: [], at: null, phase: 'chart',
    standing: p.standing - (o.clause >= 2 ? 1 : 0), money: 4, leverage: 2, drift: 0, wager: 0, products: [], vehicle: 'foot', favors: [],
    t: null, route: [], walked: 0, visitMiles: 0, allowPct: 0, offers: [], shop: [], rerolls: 0, event: null, garage: [], regulars: [], records: [], passed: {},
    pool: o.pool, earned: 0, used: {}, metThisRun: [], best: 0,
  };
  if (p.id === 'june') run.products.push({ id: 'loafers', lvl: 0 });
  if (p.id === 'dolores') run.vehicle = 'moped';
  if (p.id === 'arthur') { run.leverage = 5; run.favors.push({ id: 'porch', used: false }); }
  run.chart = makeChart(run);
  return run;
}
export const rngFor = (run: Run, tag: string) => new Rng(`${run.seed}/${run.circuit}/${run.act}/${tag}`);

/** Conditions each act may use. A new idea always arrives alone before it is combined. */
const INTRO: CondId[][] = [['appointments', 'phone'], ['tolls', 'rail', 'parade'], ['tolls', 'parcels', 'rail'], ['parcels', 'appointments', 'phone', 'parade'], ['appointments', 'parcels', 'phone']];
export function makeChart(run: Run): MapNode[] {
  const r = rngFor(run, 'chart'), a = run.act, out: MapNode[] = [], first = run.circuit === 0;
  const conds = (n: number): CondId[] => { const c = r.shuffle(INTRO[a]).slice(0, n); return c; };
  const base = [6, 9, 11, 12, 13][a] + run.circuit;
  const add = (col: number, lane: number, type: NodeType, c: CondId[] = [], extra = 0, gold = 0) => out.push({ id: `${col}-${lane}`, col, lane, type, conds: c, stops: Math.min(18, base + extra), gold, to: [] });
  if (a === 0 && first) {
    add(0, 1, 'territory'); add(1, 0, 'territory', [], 1, 2); add(1, 2, 'territory', ['appointments'], 1);
    add(2, 0, 'event'); add(2, 1, 'shop'); add(2, 2, 'territory', [], 1, 2);
    add(3, 0, 'territory', ['phone'], 2, 1); add(3, 1, 'territory', ['appointments'], 2, 1); add(3, 2, 'rush', ['phone', 'appointments'], 2, 2);
  } else {
    add(0, 1, 'territory', conds(1), 0, 1); add(1, 0, 'territory', conds(1), 1, 2); add(1, 2, 'territory', conds(1), 1, 1);
    const mid = r.shuffle<NodeType>(['event', 'shop', r.chance(.5) ? 'event' : 'territory']);
    mid.forEach((ty, i) => add(2, i, ty, ty === 'territory' ? conds(1) : [], 1, 2));
    const late = r.shuffle<NodeType>(['territory', 'territory', 'rush']);
    late.forEach((ty, i) => add(3, i, ty, conds(ty === 'rush' ? 2 : r.int(1, a >= 2 ? 2 : 1)), 2, r.int(1, 2)));
  }
  const end = r.shuffle<NodeType>(['rest', 'shop', r.chance(.5) ? 'event' : 'rest']); end.forEach((ty, i) => add(4, i, ty));
  add(5, 1, 'audit', a === 1 ? ['tolls'] : a === 2 ? [] : a === 4 ? ['appointments'] : [], 1, 1);
  for (const n of out) for (const m of out) if (m.col === n.col + 1 && (Math.abs(m.lane - n.lane) <= 1 || n.col === 0 || m.col === 5)) n.to.push(out.indexOf(m));
  return out;
}
export function reachable(run: Run): MapNode[] {
  if (!run.at) return run.chart.filter(n => n.col === 0);
  return run.chart.find(n => n.id === run.at)!.to.map(i => run.chart[i]);
}
export const nodeOf = (run: Run) => run.chart.find(n => n.id === run.at)!;

export function kitOf(run: Run): Kit {
  const p = PERSON[run.person];
  const products = run.products.map(h => h.id === 'ledger' ? { ...h, n: run.money } : h);
  return { products, vehicle: p.id === 'calvin' ? VEHICLE.foot : VEHICLE[run.vehicle], leverage: run.leverage, money: run.money, drift: run.drift, wager: run.wager, walkBonus: p.id === 'calvin' ? [.08, .22, .36, .48, .58][run.act] + Math.min(.2, run.circuit * .08) : 0 };
}
export const slotsOf = (run: Run) => PERSON[run.person].slots;

export function enter(run: Run, node: MapNode, regulars: { id: string; name: string }[] = []) {
  run.at = node.id; run.depth++;
  if (node.type === 'territory' || node.type === 'rush' || node.type === 'audit') startTerritory(run, node, regulars);
  else if (node.type === 'shop') { run.phase = 'shop'; run.rerolls = 0; stockShop(run); }
  else if (node.type === 'event') run.phase = 'event';
  else run.phase = 'rest';
}

function startTerritory(run: Run, node: MapNode, regulars: { id: string; name: string }[]) {
  const growth = [0, 0, 0, 0.022, 0.026][run.act] + (run.circuit ? 0.008 * run.circuit : 0);
  const audit = node.type === 'audit' ? AUDITS[run.act] : undefined;
  let best: Territory | null = null, m!: Matrix;
  for (let k = 0; k < 6; k++) {
    const t = generate({
      seed: `${run.seed}/${run.circuit}/${run.act}/${node.id}/${k}`, act: run.act, stops: node.stops, gold: node.gold,
      hoods: Math.min(5, node.stops <= 7 ? 2 : node.stops <= 11 ? 3 : 4), conds: [...node.conds, ...(growth ? ['expansion' as const] : [])], audit,
      growth: audit === 'stretch' ? growth + 0.03 : audit === 'closing' ? growth + 0.012 : growth, regulars, name: node.type === 'audit' ? AUDIT_NAMES[audit!] : undefined,
    });
    m = matrix(t); if (m.len.flat().every(x => x < 60)) { best = t; break; }
  }
  const t = best!; t.par = parOf(t, m); if (t.phone?.stop) t.par = parOf(t, matrix(t, t.phone.stop), t.phone.stop);
  run.t = t; run.route = []; run.walked = 0; run.visitMiles = 0; run.wager = 0; run.phase = 'plan'; run.allowPct = allowanceShare(run, node);
  run.favors.forEach(f => f.used = false);
}
export const AUDIT_NAMES: Record<AuditId, string> = { quarterly: 'The Review', race: 'Straightline Direct', toll: 'The Toll Authority', stretch: 'The Stretch', closing: 'The Closing' };

export function allowanceOf(run: Run, allowPct: number): number {
  const x = run.t!.par * (run.allowPct + allowPct / 100) * (1 - [0, .06, .12][run.wager]);
  // In town the limit is a whole number of blocks.
  return run.act || run.circuit ? x : Math.ceil(x - 1e-6);
}
/** In the player's first town, the limit always leaves room for the best route that they could walk with what they carry. */
export function fairLimit(run: Run) {
  const t = run.t!, m = matrix(t), kit = kitOf(run), r = bestRoute(t, m, kit, 4), need = Math.ceil(r.cost * 1.06), have = allowanceOf(run, evaluate(t, m, kit, r.order).allowPct);
  if (have < need) run.allowPct += (need - have) / t.par;
}
/** Finishing up to this share over the allowance is forgiven. */
export const graceOf = (run: Run) => { const b = run.products.find(h => h.id === 'beads'); return b ? PRODUCT.beads.v[b.lvl] / 100 : 0; };
export const skipsOf = (run: Run) => { const b = run.products.find(h => h.id === 'vacuum'); return b ? PRODUCT.vacuum.v[b.lvl] : 0; };

/** The phone rings: the promised order becomes a required door. */
export function ringPhone(run: Run): Stop | null {
  const t = run.t!; if (!t.phone?.stop) return null;
  const s = t.phone.stop; s.id = t.stops.length; t.stops.push(s); t.phone.stop = null; return s;
}

export interface Settlement { total: number; allowance: number; ok: boolean; graced: boolean; lost: number; saved: boolean; money: { src: string; delta: number }[]; leverage: { src: string; delta: number }[] }
export function settle(run: Run, m: Matrix, best: number): Settlement {
  const t = run.t!, kit = kitOf(run), ev = evaluate(t, m, kit, run.route), node = nodeOf(run);
  ev.total += run.visitMiles;
  const allowance = allowanceOf(run, ev.allowPct), ok0 = ev.total <= allowance + 1e-6, graced = !ok0 && ev.total <= allowance * (1 + graceOf(run));
  const ok = ok0 || graced;
  let lost = ok ? 0 : Math.min(3, Math.ceil((ev.total / allowance - 1) * 10 - 1e-6)), saved = false;
  if (lost) { const w = run.products.find(h => h.id === 'wholelife' && !h.n); if (w) { w.n = 1; lost = 0; saved = true; } }
  const e = earnings(t, kit, ev, run.route, allowance);
  if (node.type === 'rush' && ok) e.money.push({ src: 'rush', delta: 6 });
  if (node.type === 'audit' && ok) e.money.push({ src: 'audit', delta: 8 });
  const money = e.money.reduce((s, x) => s + x.delta, 0);
  run.money += money; run.earned += money; run.leverage = Math.min(10, run.leverage + e.leverage.reduce((s, x) => s + x.delta, 0));
  run.standing -= lost; run.best = Math.max(run.best, allowance ? 1 - ev.total / allowance : 0);
  if (ok) for (const h of run.products) if (h.id === 'resoled') h.n = (h.n ?? 0) + 1;
  run.records.push({ act: run.act + run.circuit * 5, name: t.name, type: node.type, total: ev.total, allowance, par: t.par, best, lost });
  run.phase = run.standing <= 0 ? 'over' : 'settle';
  return { total: ev.total, allowance, ok, graced, lost, saved, money: e.money, leverage: e.leverage };
}

const RARITY_W = (depth: number, rush: boolean) => ({ common: Math.max(28, 66 - depth * 1.6) - (rush ? 18 : 0), uncommon: 30 + depth * .5 + (rush ? 8 : 0), rare: 4 + depth * .7 + (rush ? 10 : 0) });
export function rollProducts(run: Run, r: Rng, n: number, rush = false): string[] {
  const w = RARITY_W(run.depth + run.circuit * 25, rush), out: Product[] = [];
  // Nobody offers a cure for a problem that the first town does not have.
  const early = run.act === 0 && run.circuit === 0;
  const pool = PRODUCTS.filter(p => run.pool.includes(p.id) && !(early && ['crevice', 'hotwater', 'indemnity'].includes(p.id)) && !(run.products.find(h => h.id === p.id && h.lvl >= 2)) && !(p.id === 'mirror' && run.products.some(h => h.id === 'mirror')) && !(p.id === 'odometer' && run.products.some(h => h.id === 'odometer')));
  while (out.length < n) { const rar = r.weighted(['common', 'uncommon', 'rare'] as const, k => w[k]); const c = pool.filter(p => p.rarity === rar && !out.includes(p) && !out.some(q => q.by === p.by)); if (c.length) out.push(r.pick(c)); else if (pool.length <= out.length) break; }
  return out.map(p => p.id);
}
export function toReward(run: Run) {
  const node = nodeOf(run), r = rngFor(run, 'reward' + node.id);
  run.offers = rollProducts(run, r, 3, node.type !== 'territory'); run.phase = 'reward';
}
/** Adds a product, or tunes it up when the player already owns one. Returns false when the case is full. */
export function gain(run: Run, id: string): boolean {
  const own = run.products.find(h => h.id === id);
  if (own) { if (own.lvl < 2) own.lvl++; return true; }
  if (run.products.length >= slotsOf(run)) return false;
  run.products.push({ id, lvl: run.person === 'ingrid' ? 1 : 0, n: 0 }); return true;
}
export const priceOf = (id: string) => ({ common: 6, uncommon: 9, rare: 14 })[PRODUCT[id].rarity];
export const sellPrice = (h: Held) => Math.floor(priceOf(h.id) / 2) + h.lvl * 2;
export function sell(run: Run, i: number) { const [h] = run.products.splice(i, 1); run.money += sellPrice(h); }

export function favorPool(run: Run) { return FAVORS.filter(f => (f.cosmic ? run.act >= 2 || run.circuit > 0 : true) && !(f.id === 'tollpass' && (run.act === 0 || run.act > 2)) && !run.favors.some(h => h.id === f.id) && !(f.id === 'mile' && run.act === 4)); }
export function stockShop(run: Run) {
  const r = rngFor(run, 'shop' + run.at + run.rerolls), up = run.clause >= 4 ? 1.25 : 1;
  const c = (n: number) => Math.round(n * up * (1 + 0.25 * run.act + 0.4 * run.circuit));
  run.shop = rollProducts(run, r, 3).map(id => ({ kind: 'product', id, price: c(priceOf(id)), sold: false }));
  for (const f of r.shuffle(favorPool(run)).slice(0, 2)) run.shop.push({ kind: 'favor', id: f.id, price: c(f.cosmic ? 9 : 6), sold: false });
  if (run.products.some(h => h.lvl < 2)) run.shop.push({ kind: 'tuneup', id: 'tuneup', price: c(9), sold: false });
  if (run.standing < PERSON[run.person].standing) run.shop.push({ kind: 'standing', id: 'standing', price: c(8), sold: false });
  if (run.drift > 1) run.shop.push({ kind: 'postcard', id: 'postcard', price: c(5), sold: false });
}
export const MAX_FAVORS = 3;
export function buy(run: Run, it: ShopItem, pick = 0): string | null {
  if (it.sold) return 'It is already sold.'; if (run.money < it.price) return `You need $${it.price - run.money} more.`;
  if (it.kind === 'product') { if (!gain(run, it.id)) return 'Your sample case is full. Sell something first.'; }
  else if (it.kind === 'favor') { if (run.favors.length >= MAX_FAVORS) return 'You can be owed three favors at most.'; run.favors.push({ id: it.id, used: false }); }
  else if (it.kind === 'tuneup') { const h = run.products[pick]; if (!h || h.lvl >= 2) return 'That product cannot be improved any further.'; h.lvl++; }
  else if (it.kind === 'standing') run.standing++;
  else if (it.kind === 'postcard') run.drift = Math.max(0, run.drift - 3);
  run.money -= it.price; it.sold = true; return null;
}

/** After an audit: a new vehicle, then the next act. */
export function afterAudit(run: Run) {
  const tier = run.act + 1 + (run.circuit ? 5 : 0);
  const opts = run.person === 'calvin' ? [] : VEHICLES.filter(v => v.act === tier && v.id !== run.vehicle);
  run.garage = opts.map(v => v.id);
  if (run.garage.length) run.phase = 'garage'; else nextAct(run);
}
export function nextAct(run: Run) {
  if (run.act === 4) { run.phase = 'victory'; return; }
  run.act++; if (run.clause >= 6) run.drift++; run.chart = makeChart(run); run.at = null; run.t = null; run.phase = 'chart';
}
export function nextCircuit(run: Run) { run.circuit++; run.act = 0; run.standing = Math.min(PERSON[run.person].standing, run.standing + 2); run.chart = makeChart(run); run.at = null; run.t = null; run.phase = 'chart'; }
export function toChart(run: Run) {
  const n = nodeOf(run); n.done = true; run.t = null; run.offers = [];
  if (n.type === 'audit') afterAudit(run); else run.phase = 'chart';
}
/** Dimes for the soda machine. Money that was never spent is changed at $20 to the dime. */
export const tenureOf = (run: Run) => Math.floor(run.money / 20) + Math.round((run.records.length + run.records.filter(r => r.type === 'audit' && !r.lost).length * 3 + run.circuit * 10 + (run.phase === 'victory' ? 10 : 0)) * (1 + run.clause * 0.15));

/** Checks whether a favor can be used on these targets, and applies it. Returns an error message or null. */
export function useFavor(run: Run, id: string, a?: number, p?: { x: number; y: number; stop?: number }): string | null {
  const f = FAVOR[id], t = run.t!, held = run.favors.find(h => h.id === id)!;
  if (held.used) return 'You have already asked for that today.';
  if (run.leverage < f.cost) return `You need ${f.cost} Leverage and you hold ${run.leverage}.`;
  const done = (i?: number) => i !== undefined && run.route.slice(0, run.walked).includes(i);
  const pos = (i: number) => t.nodes[t.stops[i].node];
  if (f.target !== 'none' && (a === undefined || (a !== 0 && done(a)))) return 'You have already visited that door.';
  const move = (i: number, q: { x: number; y: number }) => { t.stops[i].node = nodeAt(t, { x: Math.max(.8, Math.min(W - .8, q.x)), y: Math.max(1, Math.min(H - .8, q.y)) }); };
  const b = p?.stop;
  if (f.target === 'two') { if (b === undefined || b === a) return 'Choose two different doors.'; }
  switch (id) {
    case 'shortcut': { const d = dist(pos(a!), pos(b!)); t.edges.push({ a: t.stops[a!].node, b: t.stops[b!].node, kind: 'path', toll: 0, len: d / 2 }); break; }
    case 'porch': { if (a === 0) return 'The Depot does not go visiting.'; if (dist(pos(a!), pos(b!)) > 7) return 'That porch is more than 7 miles away.'; t.stops[a!].node = t.stops[b!].node; t.stops[a!].hood = t.stops[b!].hood < 0 ? t.stops[a!].hood : t.stops[b!].hood; const n = t.nodes.push({ x: pos(b!).x + .55, y: pos(b!).y + .3 }) - 1; t.edges.push({ a: t.stops[b!].node, b: n, kind: 'path', toll: 0, len: .1 }); t.stops[a!].node = n; break; }
    case 'phonecall': { if (t.stops[a!].kind !== 'door') return 'Marge only calls required doors.'; t.stops[a!].waived = true; run.route = run.route.filter(x => x !== a); break; }
    case 'tollpass': t.tollsWaived = true; break;
    case 'relocate': if (a === 0) return 'The Depot needs a different form.'; move(a!, p!); break;
    case 'depot': if (a !== 0) return 'Choose the Depot first.'; if (run.walked) return 'The Depot can only move before you set out.'; move(0, p!); break;
    case 'doors': t.freePairs.push(`${a}-${b}`); break;
    case 'mile': { t.crow = true; break; }
    case 'morning': if (run.walked) return 'It is no longer morning.'; t.halfFirst = 4; break;
    case 'shelf': { const h = t.stops[a!].hood; if (h < 0) return 'The Depot belongs to no neighborhood.'; const c = t.hoods[h], dx = p!.x - c.x, dy = p!.y - c.y; for (const s of t.stops) if (s.hood === h && !done(s.id)) { const q = pos(s.id); move(s.id, { x: q.x + dx, y: q.y + dy }); } c.x += dx; c.y += dy; break; }
    case 'fold': { const c = pos(a!), left = p!.x < c.x; for (const s of t.stops) { if (s.kind === 'depot' || done(s.id)) continue; const q = pos(s.id); if (left ? q.x < c.x - .2 : q.x > c.x + .2) move(s.id, { x: 2 * c.x - q.x, y: q.y }); } for (const h of t.hoods) if (left ? h.x < c.x : h.x > c.x) h.x = 2 * c.x - h.x; break; }
  }
  held.used = true; run.leverage -= f.cost; run.drift += f.drift; run.used[id] = (run.used[id] ?? 0) + 1;
  return null;
}
export { has };
