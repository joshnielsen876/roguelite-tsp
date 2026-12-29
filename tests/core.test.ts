import { OVERHEARD } from '../src/data/overheard';
import { chord, pitch, tunes } from '../src/audio';
import { describe, expect, it } from 'vitest';
import { evaluate, lateFees, ZENO } from '../src/core/evaluate';
import { loadMeta, loadRun, saveMeta, saveRun } from '../src/core/meta';
import { allowanceOf, buy, enter, gain, kitOf, newRun, reachable, ringPhone, settle, slotsOf, toReward, useFavor, type Run } from '../src/core/run';
import { search, bestRoute, nearestDoor, shortestTour } from '../src/core/solver';
import { generate, matrix } from '../src/core/territory';
import type { CondId, Territory } from '../src/core/types';
import { PRODUCT, PRODUCTS, VEHICLES } from '../src/data/products';
import { RESIDENTS } from '../src/data/depot';
import { EVENTS, FELLOWS } from '../src/data/road';
import { Rng } from '../src/core/rng';
import { flat } from '../src/data/script';
import { ACT_INTRO, BOSS, HOME, PHONE, WIN } from '../src/data/story';
import { beatsOf, clues, LEDGER, lines as storyLines, STORY, TOO_EARLY } from '../src/data/opening';
import { bestChange, betterDay, keepingPromises, reviewCopy, reviewRoute } from '../src/core/advice';
import { PITCH } from '../src/data/principals';
import { REGULARS } from '../src/data/regulars';
import { CAST } from '../src/data/cast';

const pool = PRODUCTS.map(p => p.id);
const start = (seed = 'test', act = 0): Run => { const r = newRun({ seed, person: 'june', clause: 0, pool }); r.act = act; enter(r, reachable(r)[0]); return r; };
const perms = (a: number[]): number[][] => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));

describe('territories', () => {
  it('are the same for the same seed', () => expect(JSON.stringify(start('a').t)).toBe(JSON.stringify(start('a').t)));
  it('differ between seeds', () => expect(JSON.stringify(start('a').t)).not.toBe(JSON.stringify(start('b').t)));
  it('always connect every door to every other door', () => {
    const conds: CondId[][] = [['appointments', 'phone'], ['tolls', 'rail', 'parade'], ['parcels', 'tolls'], ['parcels', 'parade'], ['appointments']];
    for (let act = 0; act < 5; act++) for (let i = 0; i < 12; i++) { const t = generate({ seed: `g${act}${i}`, act, stops: 6 + act * 2, gold: 2, hoods: 3, conds: conds[act], growth: 0 }); const m = matrix(t); t.stops.forEach((_, a) => t.stops.forEach((_, b) => expect(Number.isFinite(m.len[a][b])).toBe(true))); expect(new Set(t.stops.map(s => s.node)).size).toBe(t.stops.length); }
  });
});

describe('the solver', () => {
  it('finds the exact shortest tour', () => {
    for (let i = 0; i < 6; i++) { const t = start('exact' + i).t!, m = matrix(t), ids = t.stops.slice(1).map(s => s.id); const len = (o: number[]) => [0, ...o].reduce((s, a, k) => s + m.len[a][[...o, 0][k]], 0); expect(shortestTour((a, b) => m.len[a][b], ids).cost).toBeCloseTo(Math.min(...perms(ids).map(len)), 6); }
  });
  it('never loses to Nearest Door', () => { for (let i = 0; i < 8; i++) { const r = start('nd' + i), t = r.t!, m = matrix(t), k = kitOf(r); expect(bestRoute(t, m, k).cost).toBeLessThanOrEqual(evaluate(t, m, k, nearestDoor(t, m, [])).total + 1e-6); } });
});

describe('the expense report', () => {
  it('adds up leg by leg', () => {
    for (const p of PRODUCTS) { const r = start('sum' + p.id); r.products = [{ id: p.id, lvl: 1, n: 3 }]; const t = r.t!, m = matrix(t), ev = evaluate(t, m, kitOf(r), nearestDoor(t, m, [])); const sum = ev.legs.reduce((s, l) => s + l.cost, 0) + ev.extra.reduce((s, x) => s + x.delta, 0); expect(ev.total, p.id).toBeCloseTo(sum, 5); for (const l of ev.legs) expect(l.cost, p.id).toBeCloseTo(l.len + l.steps.reduce((s, x) => s + x.delta, 0), 5); }
  });
  it('never lets products push a leg below a tenth of its length', () => {
    for (const v of VEHICLES) { const r = start('floor' + v.id, 1); r.vehicle = v.id; r.products = ['lint', 'loafers', 'knife'].filter(i => PRODUCT[i]).map(id => ({ id, lvl: 2, n: 0 })); const t = r.t!, m = matrix(t), o = nearestDoor(t, m, []), full = evaluate(t, m, kitOf(r), o); r.products = []; const bare = evaluate(t, m, kitOf(r), o); full.legs.forEach((l, i) => expect(l.cost).toBeGreaterThanOrEqual(Math.min(l.len * ZENO, bare.legs[i].cost) - 1e-6)); }
  });
  it('writes text for every product at every level', () => { for (const p of PRODUCTS) for (const v of p.v) { const s = p.text(v, { id: p.id, lvl: 0, n: 0 }); expect(s).not.toMatch(/undefined|NaN|\u2014/); expect(s.endsWith('.')).toBe(true); } });
});

describe('a run', () => {
  it('costs Standing when the route is over the allowance', () => { const r = start('over'), t = r.t!, m = matrix(t); r.route = nearestDoor(t, m, []); r.visitMiles = 1000; const s = settle(r, m, 0); expect(s.ok).toBe(false); expect(s.lost).toBe(3); expect(r.standing).toBe(2); });
  it('pays and moves on when the route is within the allowance', () => { const r = start('ok'), t = r.t!, m = matrix(t); r.route = bestRoute(t, m, kitOf(r)).order; const s = settle(r, m, 0); expect(s.ok).toBe(true); expect(s.allowance).toBeCloseTo(allowanceOf({ ...r, t } as Run, 0), 3); toReward(r); expect(r.offers.length).toBe(3); });
  it('keeps the sample case within its slots', () => { const r = start(); r.products = []; for (const id of pool) gain(r, id); expect(r.products.length).toBe(slotsOf(r)); });
  it('refuses a sale without enough Commission', () => { const r = start(); r.money = 1; expect(buy(r, { kind: 'product', id: pool[0], price: 6, sold: false })).toMatch(/You need \$5/); expect(r.money).toBe(1); });
  it('charges Leverage for a favor once per territory', () => { const r = start('fav'); r.leverage = 9; r.favors = [{ id: 'gate', used: false }, { id: 'porch', used: false }]; const t = r.t!, near = t.stops.slice(2).sort((a, b) => matrix(t).len[1][a.id] - matrix(t).len[1][b.id])[0]; const e = useFavor(r, 'porch', 1, { x: 0, y: 0, stop: near.id }); if (!e) { expect(r.leverage).toBe(7); expect(useFavor(r, 'porch', 1, { x: 0, y: 0, stop: near.id })).toBeTruthy(); expect(r.leverage).toBe(7); } });
  it('adds the phoned order to the map', () => { for (let i = 0; i < 5; i++) { const r = start('ph' + i); r.t = generate({ seed: 'ph' + i, act: 0, stops: 7, gold: 0, hoods: 2, conds: ['phone'], growth: 0 }); const n = r.t.stops.length; expect(ringPhone(r)).toBeTruthy(); expect(r.t.stops.length).toBe(n + 1); expect(Number.isFinite(matrix(r.t).len[0][n])).toBe(true); } });
});

describe('saves', () => {
  it('survive a round trip, and damaged data starts fresh', () => {
    (globalThis as Record<string, unknown>).matchMedia = () => ({ matches: false }); const store = new Map<string, string>(); (globalThis as Record<string, unknown>).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
    const m = loadMeta(); m.tenure = 7; saveMeta(m); expect(loadMeta().tenure).toBe(7); const r = start('save'); saveRun(r); expect(JSON.stringify(loadRun())).toBe(JSON.stringify(r)); store.set('lastmile.run', '{broken'); expect(loadRun()).toBeNull(); store.set('lastmile.meta', 'x'); expect(loadMeta().tenure).toBe(0);
  });
});

describe('the script', () => {
  const lines = flat([
    ...STORY.flatMap(x => storyLines(x.beats)), ...PHONE.flat(), ...ACT_INTRO.flatMap(a => a.lines), ...WIN, ...HOME, ...FELLOWS.flatMap(f => f.lines),
    ...REGULARS.flatMap(r => [...r.greet, ...r.after.flat(), ...r.scenes.flatMap(s => s.lines)]),
    ...RESIDENTS.flatMap(r => [...r.idle, ...r.chats.flatMap(c => c.lines), ...r.evenings.flatMap(e => e.lines)]),
    ...Object.values(BOSS).flatMap(b => [...b.first, ...b.again.flat(), ...b.pass]),
    ...EVENTS.flatMap(e => [...e.lines, ...e.choices.flatMap(c => c.result)]),
  ]);
  it('marks every line as speech or narration', () => { for (const l of lines) expect(l).toMatch(/^(\w+:\d |me: |\()/); });
  it('fits every line in the box', () => { for (const l of lines) expect(l.length, l).toBeLessThanOrEqual(235); });
  it('keeps every flag that a scene waits for', () => {
    const talks = [...REGULARS.flatMap(r => r.scenes), ...RESIDENTS.flatMap(r => [...r.chats, ...r.evenings])], set = new Set(['win', 'later', 'beatsterling', 'confidant', ...talks.map(t => t.flag)]);
    for (const t of talks) for (const k of t.needs?.split(' ') ?? []) { const [who, n] = k.split('#'); expect(n ? REGULARS.find(r => r.id === who)!.scenes.length > +n : set.has(k), k).toBe(true); }
    for (const f of ['homekey', 'dutchhome', 'tobyfound', 'letter', 'reply', 'reconciled', 'stefanmet', 'brush', 'delivered', 'entry', 'truth', 'sat', 'secondcard', 'told']) expect(set.has(f), f).toBe(true);
  });
  it('uses only people who exist', () => { for (const l of lines) { const m = /^(\w+):\d /.exec(l); if (m) expect(CAST[m[1]], l).toBeTruthy(); } });
  it('always offers a choice that anyone can take', () => { for (const e of EVENTS) expect(e.choices.some(c => !c.need), e.id).toBe(true); });
  it('has no em dashes', () => { for (const l of lines) expect(l).not.toMatch(/[\u2014;]/); });
});

describe('the first days', () => {
  it('gives every scene a goal, an ending, a change and a question that tests it', () => { for (const s of STORY) for (const k of ['goal', 'done', 'change', 'ask', 'answer'] as const) expect(s[k].length, s.id + ' ' + k).toBeGreaterThan(4); });
  it('says how to use every product that a supplier offers', () => { for (const p of PRODUCTS) if (p.by) expect(PITCH[p.id], p.id).toBeTruthy(); });
  it('gives every line a purpose', () => { for (const s of STORY) for (const [why, line] of beatsOf(s.beats)) expect(why.length, line).toBeGreaterThan(10); });
  it('uses no word of this world before the scene that introduces it', () => {
    STORY.forEach((s, i) => { for (const [, line] of beatsOf(s.beats)) for (const [word, where] of LEDGER) if (word.test(line.replace(/^\w+:\d? ?/, ''))) expect(STORY.findIndex(x => x.id === where), `${s.id} says ${word}: ${line}`).toBeLessThanOrEqual(i); });
    expect(clues(true, true).length).toBeLessThan(235);
  });
  it('keeps the first hour ordinary', () => { const end = STORY.findIndex(x => x.id === 'fence'); for (const s of STORY.slice(0, end)) for (const [, line] of beatsOf(s.beats)) expect(line).not.toMatch(TOO_EARLY); });
  it('keeps the measure of the day in blocks', () => { for (const s of STORY.slice(0, 13)) for (const l of storyLines(s.beats).filter(x => typeof x === 'string')) expect(l).not.toMatch(/\bmiles?\b/); });
});

describe('looking back at a route', () => {
  it('finds the door that is out of place, and says what it cost there', () => {
    const at = [0, 1, 2, 3, 4], cost = (o: number[]) => { const s = [0, ...o, 0]; return s.slice(1).reduce((c, b, i) => c + Math.abs(at[b] - at[s[i]]), 0); };
    const c = bestChange([1, 3, 4, 2], cost, { order: [1, 2, 3, 4], cost: 8 }); expect(c).toBeNull();
    const d = bestChange([3, 1, 4, 2], cost, { order: [1, 2, 3, 4], cost: 8 })!; expect(d.saves).toBeGreaterThan(0); expect(cost(d.order)).toBeCloseTo(cost([3, 1, 4, 2]) - d.saves);
  });
  it('always gets a plan to the best route in a few steps', () => {
    for (let k = 0; k < 20; k++) { const r = start('advice' + k), t = r.t!, m = matrix(t), kit = kitOf(r), best = bestRoute(t, m, kit, 4), cost = (o: number[]) => evaluate(t, m, kit, o, false).total; let o = nearestDoor(t, m, []).reverse(), n = 0;
      for (let c = bestChange(o, cost, best); c; c = bestChange(o, cost, best)) { expect(cost(c.order)).toBeLessThan(cost(o)); o = c.order; if (++n > 9) break; } expect(n).toBeLessThan(9); expect(cost(o)).toBeLessThan(best.cost + .06); }
  });
  it('cannot trade one missed appointment for another, even at equal total late fees', () => {
    const t = { stops: Array.from({ length: 6 }, (_, id) => ({ id, by: id === 1 || id === 2 ? 2 : undefined })) } as Territory;
    const points = [[18, 0], [1, 11], [5, 2], [8, 16], [7, 7], [12, 12]];
    const original = [1, 3, 2, 4, 5], lateElsewhere = [2, 4, 1, 3, 5];
    const raw = (o: number[]) => { const seq = [0, ...o, 0]; return lateFees(t, o) + seq.slice(1).reduce((a, b, i) => a + Math.hypot(points[b][0] - points[seq[i]][0], points[b][1] - points[seq[i]][1]), 0); };
    expect(lateFees(t, original)).toBe(lateFees(t, lateElsewhere));
    const cost = keepingPromises(t, original, raw);
    expect(cost(lateElsewhere)).toBe(Infinity);
    const best = reviewRoute(original, cost, new Rng('promise'));
    expect(best.proven).toBe(true);
    expect(best.cost).toBeGreaterThan(raw(lateElsewhere));
    expect(best.order.indexOf(1)).toBeLessThan(2);
    let o = original;
    for (let c = bestChange(o, cost, best, raw); c; c = bestChange(o, cost, best, raw)) {
      expect(c.order.indexOf(1)).toBeLessThan(2);
      expect(cost(c.order)).toBeLessThan(cost(o));
      o = c.order;
    }
    expect(cost(o)).toBeCloseTo(best.cost);
  });
  it('does not trade a kept parcel or rival promise for a different missed one', () => {
    const t = { audit: 'race', stops: [{ id: 0 }, { id: 1, rival: 1 }, { id: 2, rival: 1 }, { id: 3, after: 1 }, { id: 4, after: 3 }] } as Territory;
    const original = [1, 4, 3, 2], cost = keepingPromises(t, original, () => 1);
    expect(cost([2, 4, 3, 1])).toBe(Infinity);
    expect(cost([1, 3, 4, 2])).toBe(1);
    expect(cost([3, 1, 4, 2])).toBe(Infinity);
  });
  it('certifies the exact game bill for small routes, with the selected stops fixed', () => {
    const r = start('review-proof'), t = generate({ seed: 'review-proof', act: 0, stops: 5, gold: 1, hoods: 2, conds: ['appointments'], growth: .04 }), m = matrix(t);
    const order = t.stops.slice(1).map(s => s.id), kit = kitOf(r), raw = (o: number[]) => evaluate(t, m, kit, o, false).total, cost = keepingPromises(t, order, raw);
    const best = reviewRoute(order, cost, new Rng('proof'));
    expect(best.proven).toBe(true);
    expect(best.order.slice().sort()).toEqual(order.slice().sort());
    expect(best.cost).toBeCloseTo(Math.min(...perms(order).map(cost)), 8);
    expect(best.cost).toBeCloseTo(raw(best.order), 8);
  });
  it('labels an exhaustive proof differently from a heuristic match or a near tie', () => {
    const raw = (o: number[]) => o.reduce((s, id, i) => s + Math.abs(id - i - 1), 0);
    const small = reviewRoute([7, 6, 5, 4, 3, 2, 1], raw, new Rng('small'));
    const large = reviewRoute([8, 7, 6, 5, 4, 3, 2, 1], raw, new Rng('large'));
    expect(small.proven).toBe(true);
    expect(small.cost).toBe(0);
    expect(large.proven).toBe(false);
    expect(large.cost).toBeLessThanOrEqual(raw([8, 7, 6, 5, 4, 3, 2, 1]));
    expect(reviewCopy(small, small.cost, '0 blocks').title).toContain('least-cost route');
    expect(reviewCopy(small, small.cost + .01, '0 blocks').title).toBe('You came very close');
    expect(reviewCopy(large, large.cost, '0 blocks').title).toContain('best route we found');
    expect(reviewCopy(large, large.cost, '0 blocks').detail).toContain('there may be a better order');
    expect(reviewCopy(large, large.cost + 1, '0 blocks').title).toBe('This is the best route we found');
  });
  it('never tells the player to come late to a house that they reached on time', () => {
    let tried = 0;
    for (let k = 0; k < 40; k++) {
      const t = generate({ seed: 'kept' + k, act: 0, stops: 8, gold: 0, hoods: 3, conds: ['appointments'], growth: 0 }), m = matrix(t), kit = kitOf(start('kept')), by = t.stops.filter(x => x.by).sort((a, b) => a.by! - b.by!).map(x => x.id);
      let o = [...by, ...t.stops.filter(x => x.id && !x.by).map(x => x.id)]; if (lateFees(t, o)) continue; tried++;
      const cost = keepingPromises(t, o, q => evaluate(t, m, kit, q, false).total), r = search(o, cost, new Rng('kept' + k), 4, o), best = { order: r.order, cost: r.cost }; let n = 0; expect(lateFees(t, best.order)).toBe(0);
      for (let c = bestChange(o, cost, best); c && n++ < 9; c = bestChange(o, cost, best)) { o = c.order; expect(lateFees(t, o)).toBe(0); }
    }
    expect(tried).toBeGreaterThan(20);
  });
});

describe('looking back at a day', () => {
  const t = { stops: [0, 1, 2, 3].map(id => ({ id, kind: id === 0 ? 'depot' : id === 3 ? 'gold' : 'door' })) } as unknown as Parameters<typeof betterDay>[0];
  const day = (limit: number, far: number) => (o: number[]) => { const walk = o.reduce((a, i) => a + (i === 3 ? far : 10), 0); return { lost: walk > limit ? 1 : 0, money: o.length + (o.includes(3) ? 5 : 0), leverage: o.includes(3) ? 1 : 0 }; };
  it('points out a $ house that would have fitted under the limit', () => { const d = betterDay(t, [1, 2], x => x, day(30, 5))!; expect(d.kind).toBe('add'); expect(d.houses).toEqual([3]); });
  it('says nothing against a $ house that did fit, or about one that did not', () => { expect(betterDay(t, [1, 2, 3], x => x, day(30, 5))).toBeNull(); expect(betterDay(t, [1, 2], x => x, day(30, 25))).toBeNull(); });
  it('skips optional-house alternatives when no admissible order was found', () => { expect(betterDay(t, [1, 2], () => null, day(30, 5))).toBeNull(); expect(betterDay(t, [1, 2, 3], () => null, day(30, 25))).toBeNull(); });
  it('says when there was no room for one', () => { const d = betterDay(t, [1, 2, 3], x => x, day(30, 25))!; expect(d.kind).toBe('drop'); expect(d.houses).toEqual([3]); expect(d.then.lost).toBe(0); });
});

describe('overheard talk', () => {
  it('keeps to short lines by people who live at the motel, and uses the plain punctuation of the script', () => {
    for (const x of OVERHEARD) for (const [id, words] of x.says) { expect(RESIDENTS.some(r => r.id === id), id).toBe(true); expect(words.length).toBeLessThan(90); expect(words).not.toMatch(/[—;]/); }
  });
});

describe('music', () => {
  it('has a full bar of notes under a known chord in every bar, and strong notes that fit it', () => {
    for (const [id, t] of Object.entries(tunes)) for (const [c, line] of t.bars) {
      const L = line.split(' '), k = chord(c); expect(L.length, `${id} ${c} ${line}`).toBe(t.beats * 2);
      for (const n of L) if (n !== '.' && n !== '-') expect(pitch(n)).toBeGreaterThan(60);
      expect(k.mid.every(Number.isFinite)).toBe(true);
    }
  });
});
