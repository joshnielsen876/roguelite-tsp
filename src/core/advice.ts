import { lateCharges } from './evaluate';
import { Rng } from './rng';
import { search } from './solver';
import type { Territory } from './types';

/** Looks at a finished route the way a teacher would: what is the one change that would have helped the most, and why? */
export interface Change {
  kind: 'move' | 'turn' | 'whole';
  /** The route after the change, and how much shorter it is. */
  order: number[]; saves: number;
  /** For a move: which door, the two places it goes between, and what it added to the route in the old place and in the new one. */
  door: number; between: [number, number]; was: number; now: number;
  /** The stretches that go away, and the ones that replace them. */
  off: [number, number][]; on: [number, number][];
}
/** A route is inadmissible if it breaks any individual promise the player kept. */
export const keepingPromises = (t: Territory, route: number[], cost: (o: number[]) => number) => {
  const missed = new Set(lateCharges(t, route).map(fee => fee.src));
  return (o: number[]) => lateCharges(t, o).some(fee => !missed.has(fee.src)) ? Infinity : cost(o);
};

/** Exhaustive search checks the actual game bill, including order-dependent products and promises.
 * Limit it to seven stops (at most 5,040 orders); larger routes use the existing local search.
 */
export interface ReviewRoute { order: number[]; cost: number; proven: boolean }
export function reviewRoute(ids: number[], cost: (o: number[]) => number, rng: Rng): ReviewRoute {
  if (ids.length > 7) return { ...search(ids, cost, rng, ids.length > 11 ? 3 : 5, ids), proven: false };
  let best = { order: ids.slice(), cost: cost(ids) };
  const order = ids.slice();
  function visit(i: number) {
    if (i === order.length) {
      const c = cost(order);
      if (c < best.cost) best = { order: order.slice(), cost: c };
      return;
    }
    for (let j = i; j < order.length; j++) {
      [order[i], order[j]] = [order[j], order[i]];
      visit(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
  }
  visit(0);
  return { ...best, proven: Number.isFinite(best.cost) };
}

export function reviewCopy(result: ReviewRoute, routeCost: number, amount: string) {
  const gap = routeCost - result.cost, matched = Math.abs(gap) <= 1e-7;
  const title = result.proven
    ? matched ? 'You found the least-cost route' : 'This is the least-cost route'
    : matched ? 'You matched the best route we found' : 'This is the best route we found';
  const detail = result.proven
    ? 'We checked every order of these houses that keeps the promises you kept. With your sample case, the lowest bill is ' + amount + '.'
    : 'The best route we found costs ' + amount + '. We kept the same houses and every promise you kept, but there may be a better order we did not find.';
  return { title: gap > 1e-7 && gap < .06 ? 'You came very close' : title, detail };
}
const pairs = (o: number[]): [number, number][] => { const s = [0, ...o, 0]; return s.slice(1).map((b, i) => [s[i], b]); };
/** Compares two routes. A stretch counts as the same in both directions. */
export function swapped(from: number[], to: number[]) {
  const key = ([a, b]: [number, number]) => Math.min(a, b) + '-' + Math.max(a, b), left = pairs(to).map(key), off: [number, number][] = [];
  for (const p of pairs(from)) { const i = left.indexOf(key(p)); if (i < 0) off.push(p); else left.splice(i, 1); }
  const rest = pairs(from).map(key), on: [number, number][] = [];
  for (const p of pairs(to)) { const i = rest.indexOf(key(p)); if (i < 0) on.push(p); else rest.splice(i, 1); }
  return { off, on };
}
export function bestChange(order: number[], cost: (o: number[]) => number, best: { order: number[]; cost: number }, rawCost = cost): Change | null {
  const base = cost(order); if (base - best.cost < .06) return null;
  let move: Change | null = null, turn: Change | null = null;
  order.forEach((door, i) => {
    const rest = order.filter((_, j) => j !== i), bare = rawCost(rest);
    for (let k = 0; k <= rest.length; k++) {
      if (k === i) continue; const q = [...rest.slice(0, k), door, ...rest.slice(k)], c = cost(q), saves = base - c; if (saves < .06 || move && saves <= move.saves + 1e-6) continue;
      move = { kind: 'move', order: q, saves, door, between: [rest[k - 1] ?? 0, rest[k] ?? 0], was: base - bare, now: c - bare, ...swapped(order, q) };
    }
  });
  for (let i = 0; i < order.length - 1; i++) for (let j = i + 1; j < order.length; j++) {
    const q = [...order.slice(0, i), ...order.slice(i, j + 1).reverse(), ...order.slice(j + 1)], saves = base - cost(q); if (saves < .06 || turn && saves <= (turn as Change).saves + 1e-6) continue;
    turn = { kind: 'turn', order: q, saves, door: 0, between: [0, 0], was: 0, now: 0, ...swapped(order, q) };
  }
  const m = move as Change | null, u = turn as Change | null;
  // Moving one door is the easier idea, so turning a stretch around has to be clearly better before it is taught.
  const pick = m && u ? u.saves > m.saves * 1.25 + .5 ? u : m : m ?? u;
  // Small steps are only worth showing when they get somewhere.
  if (pick && pick.saves >= Math.min(1, (base - best.cost) * .34)) return pick;
  return { kind: 'whole', order: best.order, saves: base - best.cost, door: 0, between: [0, 0], was: 0, now: 0, ...swapped(order, best.order) };
}

/** What a day would have come to. `lost` is Standing, and `worth` is the money and the Leverage that it would have paid. */
export interface Outcome { lost: number; money: number; leverage: number }
export interface DayAdvice { kind: 'add' | 'drop'; houses: number[]; order: number[]; now: Outcome; then: Outcome }
/**
 * Asks whether a different choice of houses would have made a better day, once the walk itself has been improved.
 * It only talks about the houses that nobody has to visit, and it never says that a house was a mistake while the day stayed within the limit.
 */
export function betterDay(t: Territory, order: number[], shortest: (ids: number[]) => number[] | null, outcome: (order: number[]) => Outcome): DayAdvice | null {
  const extra = t.stops.filter(s => s.kind === 'gold' && !s.waived).map(s => s.id), now = outcome(order), worth = (o: Outcome) => o.money + o.leverage * 2;
  let best = { order, o: now, houses: [] as number[] };
  if (now.lost) {
    for (let left = order.filter(i => extra.includes(i)); left.length;) {
      const tries = left.flatMap(id => { const q = shortest(best.order.filter(i => i !== id)); return q ? [{ order: q, o: outcome(q), houses: [...best.houses, id] }] : []; });
      if (!tries.length) break;
      best = tries.reduce((a, b) => a.o.lost < b.o.lost || a.o.lost === b.o.lost && worth(a.o) >= worth(b.o) ? a : b); left = left.filter(i => !best.houses.includes(i)); if (!best.o.lost) break;
    }
    return best.o.lost < now.lost ? { kind: 'drop', houses: best.houses, order: best.order, now, then: best.o } : null;
  }
  for (;;) {
    const tries = extra.filter(i => !best.order.includes(i)).flatMap(id => { const q = shortest([...best.order, id]); return q ? [{ order: q, o: outcome(q), houses: [...best.houses, id] }] : []; }).filter(x => !x.o.lost && worth(x.o) > worth(best.o));
    if (!tries.length) break; best = tries.reduce((a, b) => worth(a.o) >= worth(b.o) ? a : b);
  }
  return best.houses.length ? { kind: 'add', houses: best.houses, order: best.order, now, then: best.o } : null;
}
