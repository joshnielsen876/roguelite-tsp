import { lateFees } from './evaluate';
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
/** The cost of a route for advice about `route`. Coming late somewhere that the player reached on time is never worth it, however short the walk is. */
export const keepingPromises = (t: Territory, route: number[], cost: (o: number[]) => number) => { const now = lateFees(t, route); return (o: number[]) => cost(o) + Math.max(0, lateFees(t, o) - now) * 100; };
const pairs = (o: number[]): [number, number][] => { const s = [0, ...o, 0]; return s.slice(1).map((b, i) => [s[i], b]); };
/** Compares two routes. A stretch counts as the same in both directions. */
export function swapped(from: number[], to: number[]) {
  const key = ([a, b]: [number, number]) => Math.min(a, b) + '-' + Math.max(a, b), left = pairs(to).map(key), off: [number, number][] = [];
  for (const p of pairs(from)) { const i = left.indexOf(key(p)); if (i < 0) off.push(p); else left.splice(i, 1); }
  const rest = pairs(from).map(key), on: [number, number][] = [];
  for (const p of pairs(to)) { const i = rest.indexOf(key(p)); if (i < 0) on.push(p); else rest.splice(i, 1); }
  return { off, on };
}
export function bestChange(order: number[], cost: (o: number[]) => number, best: { order: number[]; cost: number }): Change | null {
  const base = cost(order); if (base - best.cost < .06) return null;
  let move: Change | null = null, turn: Change | null = null;
  order.forEach((door, i) => {
    const rest = order.filter((_, j) => j !== i), bare = cost(rest);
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
