// Search round 1. Builds one middle-of-the-run day for every combination in the box and measures it.
// Usage: node search1.mjs [days per combination]
const N = +process.argv[2] || 24;
let seed = 1; const rnd = () => { let t = seed = (seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[int(0, a.length - 1)], avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = int(0, i);[a[i], a[j]] = [a[j], a[i]]; } return a; };

const BOX = {
  ground: ['straight', 'streets'],              // legs across open ground, or along a street network
  score: ['multiplier', 'profit', 'fading'],    // sales x a walk bonus, sales - walking cost, or pay that falls through the day
  stops: ['5 of 8', '10 of 12', '14 of 16'],    // the most stops a route may have, and how many are open that day
  products: ['shelf', 'doors'],                 // rules for the whole route, or rules that belong to one door
};
// Which options are also in Balatro. A smaller count is farther from it.
const COPIED = { 'multiplier': 1, '5 of 8': 1, 'shelf': 1 };

function town(ground, n) {
  if (ground === 'straight') { const p = Array.from({ length: n + 1 }, () => [rnd() * 40, rnd() * 24]); p[0] = [20, 12]; return p.map(a => p.map(b => Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]))))); }
  const C = 11, R = 7, id = (c, r) => r * C + c, adj = Array.from({ length: C * R }, () => []);
  const add = (a, b) => { if (rnd() < .86) { adj[a].push(b); adj[b].push(a); } };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { if (c + 1 < C) add(id(c, r), id(c + 1, r)); if (r + 1 < R) add(id(c, r), id(c, r + 1)); }
  const bfs = s => { const d = Array(C * R).fill(99); d[s] = 0; const q = [s]; for (const u of q) for (const v of adj[u]) if (d[v] === 99) { d[v] = d[u] + 1; q.push(v); } return d; };
  const home = id(5, 3), reach = bfs(home), at = [home, ...shuffle(Array.from({ length: C * R }, (_, i) => i).filter(i => i !== home && reach[i] < 99)).slice(0, n)];
  const D = at.map(bfs); return at.map((_, i) => at.map((b, j) => i === j ? 0 : D[i][b]));
}
const DOOR = ['first', 'late', 'far', 'near', 'free', 'next', 'middle', 'around'], SHELF = ['shorter', 'close', 'far', 'firsttriple', 'later'];
function day(o) {
  const [max, n] = o.stops.split(' of ').map(Number), D = town(o.ground, n), pay = [0, ...Array.from({ length: n }, () => int(6, 14))];
  const rules = {}; if (o.products === 'doors') shuffle(pay.map((_, i) => i).slice(1)).slice(0, Math.round(n * .4)).forEach(i => { rules[i] = pick(DOOR); });
  return { ...o, D, pay, n, max, rules, shelf: o.products === 'shelf' ? shuffle(SHELF).slice(0, 3) : [], c: o.ground === 'straight' ? .75 : 1.7, long: o.ground === 'straight' ? 14 : 5, short: o.ground === 'straight' ? 6 : 2, span: (o.ground === 'straight' ? 32 : 13) * Math.sqrt(max) };
}
function value(d, r, plain = false) {
  const { D } = d, L = r.length; if (!L) return 0; let at = 0, walk = 0, sum = 0, add = 0, free = 0, boost = 1, before = 0;
  for (let i = 0; i < L; i++) {
    const h = r[i], leg = D[at][h], out = D[h][r[i + 1] ?? 0]; walk += leg; let p = d.pay[h]; const u = plain ? 0 : d.rules[h];
    if (u === 'first' && !i) p *= 3; if (u === 'late') p += 2 * i; if (u === 'far') p += (o => o)(leg) * d.c * 2; if (u === 'near' && leg <= d.short) p *= 2.5; if (u === 'free') free += leg; if (u === 'middle' && Math.abs(i - (L - 1) / 2) < 1) p *= 2.5; if (u === 'around' && leg + out >= d.long * 1.6) p *= 3;
    p *= boost; boost = u === 'next' ? 2 : 1;
    if (!plain) for (const s of d.shelf) { if (s === 'shorter' && i && leg < before) add++; if (s === 'close' && leg <= d.short) add++; if (s === 'far' && leg >= d.long) add += 1.5; if (s === 'firsttriple' && !i) p *= 3; if (s === 'later') p += i; }
    if (d.score === 'fading') p *= Math.max(0, 1 - walk / (d.span * 1.5));
    sum += p; before = leg; at = h;
  }
  walk += D[at][0] - free;
  if (d.score === 'multiplier') return sum * (1 + Math.max(0, d.span * 1.3 - walk) / d.span * 6 + add);
  if (d.score === 'fading') return sum * (1 + add / 8);
  return sum * (1 + add / 8) - d.c * walk;
}
function solve(d, tries = 7, plain = false) {
  const all = d.pay.map((_, i) => i).slice(1), f = r => value(d, r, plain); let best = [], bv = -1e9;
  for (let t = 0; t < tries; t++) {
    let r = shuffle(all).slice(0, d.max), v = f(r);
    for (let go = true; go;) {
      go = false; const L = r.length, out = all.filter(i => !r.includes(i)); let nb = null, nv = v + 1e-6; const test = q => { const w = f(q); if (w > nv) { nv = w; nb = q; } };
      for (let i = 0; i < L; i++) { const cut = r.filter((_, k) => k !== i); test(cut); for (let j = 0; j < L; j++) if (j !== i) { const q = cut.slice(); q.splice(j, 0, r[i]); test(q); } for (let j = i + 1; j < L; j++) test([...r.slice(0, i), ...r.slice(i, j + 1).reverse(), ...r.slice(j + 1)]); for (const o of out) { const q = r.slice(); q[i] = o; test(q); } }
      if (L < d.max) for (const o of out) for (let j = 0; j <= L; j++) { const q = r.slice(); q.splice(j, 0, o); test(q); }
      if (nb) { r = nb; v = nv; go = true; }
    }
    if (v > bv) { bv = v; best = r; }
  }
  return { r: best, v: bv };
}
/** A player who always goes to the closest open door and stops when the next one no longer pays. */
function nearest(d) { const r = []; let at = 0, bv = -1e9, best = []; const left = new Set(d.pay.map((_, i) => i).slice(1)); while (left.size && r.length < d.max) { const h = [...left].reduce((a, b) => d.D[at][b] < d.D[at][a] ? b : a); left.delete(h); r.push(h); at = h; const v = value(d, r); if (v > bv) { bv = v; best = r.slice(); } } return { r: best, v: bv }; }

const rows = [];
for (const ground of BOX.ground) for (const score of BOX.score) for (const stops of BOX.stops) for (const products of BOX.products) {
  seed = 77; const o = { ground, score, stops, products }, m = [];
  for (let i = 0; i < N; i++) {
    const d = day(o), b = solve(d), g = nearest(d), p = solve(d, 4, true), pv = value(d, p.r);
    m.push({ easy: g.v >= b.v * .97 ? 1 : 0, greedy: Math.max(0, g.v / b.v), blind: Math.max(0, pv / b.v), skips: b.r.length < d.max ? 1 : 0, len: b.r.length });
  }
  const a = k => avg(m.map(x => x[k])), copied = Object.values(o).reduce((t, v) => t + (COPIED[v] || 0), 0);
  rows.push({ ...o, len: a('len'), easy: a('easy'), greedy: a('greedy'), blind: a('blind'), skips: a('skips'), copied });
}
// A good day is hard for a greedy player, changes when products change, and asks which doors to leave out.
for (const r of rows) r.total = (1 - r.easy) + (1 - r.greedy) * 1.5 + (1 - r.blind) * 1.5 + Math.min(r.skips, .8) * .5 - r.copied * .35;
rows.sort((a, b) => b.total - a.total);
console.log('ground    score       stops     products  len  easy  greedy blind skips copied total');
for (const r of rows) console.log(r.ground.padEnd(9), r.score.padEnd(11), r.stops.padEnd(9), r.products.padEnd(9), r.len.toFixed(1).padStart(4), ...['easy', 'greedy', 'blind', 'skips'].map(k => (100 * r[k]).toFixed(0).padStart(4) + '%'), String(r.copied).padStart(4), r.total.toFixed(2).padStart(6));
const eff = {}; for (const k in BOX) for (const v of BOX[k]) eff[v] = avg(rows.filter(r => r[k] === v).map(r => r.total)).toFixed(2); console.log(JSON.stringify(eff));
