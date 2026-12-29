import { Rng } from './rng';
import type { AuditId, CondId, Edge, Pt, Stop, Territory } from './types';
import { HOODS, NAMES, TERRITORY_NAMES } from '../data/names';

export const W = 24, H = 14.5;
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

export interface GenOptions {
  seed: string; act: number; stops: number; gold: number; hoods: number;
  conds: CondId[]; audit?: AuditId; growth: number; regulars?: { id: string; name: string }[]; name?: string;
}

/** Distances along the ground between every pair of stops, with the roads each trip uses. */
export interface Matrix { len: number[][]; toll: number[][]; path: number[][][]; nodes: number[][][] }

function connected(n: number, edges: Edge[], used: Set<number>, skip = -1): boolean {
  const adj = new Map<number, number[]>();
  edges.forEach((e, i) => { if (i === skip) return; (adj.get(e.a) ?? adj.set(e.a, []).get(e.a)!).push(e.b); (adj.get(e.b) ?? adj.set(e.b, []).get(e.b)!).push(e.a); });
  const start = used.values().next().value as number; if (start === undefined) return n === 0;
  const seen = new Set([start]), q = [start];
  while (q.length) for (const v of adj.get(q.pop()!) ?? []) if (!seen.has(v)) { seen.add(v); q.push(v); }
  return [...used].every(u => seen.has(u));
}

export function generate(o: GenOptions): Territory {
  const rng = new Rng(o.seed);
  const t: Territory = {
    seed: o.seed, act: o.act, w: W, h: H, nodes: [], edges: [], stops: [], hoods: [], conds: [...o.conds], audit: o.audit,
    growth: o.growth, crow: o.act === 4, tollsWaived: false, freePairs: [], halfFirst: 0, par: 0,
    name: o.name ?? rng.pick(TERRITORY_NAMES[o.act]),
  };
  const hoodNames = rng.shuffle(HOODS[o.act]);
  // Neighborhood centers sit far apart from one another.
  const centers: Pt[] = [];
  for (let k = 0; k < o.hoods; k++) {
    let best: Pt = { x: W / 2, y: H / 2 }, bd = -1;
    for (let i = 0; i < 24; i++) {
      const p = { x: rng.range(3.2, W - 3.2), y: rng.range(2.8, H - 2.6) };
      const d = centers.length ? Math.min(...centers.map(c => dist({ x: c.x, y: c.y * 1.25 }, { x: p.x, y: p.y * 1.25 }))) : rng.next();
      if (d > bd) { bd = d; best = p; }
    }
    centers.push(best);
  }
  t.hoods = centers.map((c, i) => ({ name: hoodNames[i % hoodNames.length], x: c.x, y: c.y }));
  if (!t.crow) buildRoads(t, rng, centers); 
  placeStops(t, rng, o, centers);
  // The first act is walked in city blocks, and nobody counts half a block.
  if (o.act === 0) t.edges.forEach(e => { e.len = Math.max(1, Math.round(e.len)); });
  return t;
}

function buildRoads(t: Territory, rng: Rng, centers: Pt[]) {
  const cols = 11, rows = 7, sx = (W - 2) / (cols - 1), sy = (H - 2.2) / (rows - 1);
  const idx: number[][] = [];
  const river = t.act === 1 || t.act === 2;
  const riverW = t.act === 2 ? 3 : 1.1;
  const rx = rng.range(W * 0.4, W * 0.6), amp = rng.range(0.6, 1.6), ph = rng.range(0, 6), slant = rng.range(-2.5, 2.5);
  const riverX = (y: number) => rx + Math.sin(y * 0.45 + ph) * amp + slant * (y / H - 0.5);
  if (river) { t.riverW = riverW; t.river = Array.from({ length: 25 }, (_, i) => { const y = -1 + (H + 2) * i / 24; return { x: riverX(y), y }; }); }
  for (let r = 0; r < rows; r++) { idx.push([]); for (let c = 0; c < cols; c++) {
    const p = { x: 1 + c * sx + rng.range(-.55, .55), y: 1.2 + r * sy + rng.range(-.45, .45) };
    let ok = true;
    if (river && Math.abs(p.x - riverX(p.y)) < riverW / 2 + 0.45) ok = false;
    if (t.act === 3 && Math.min(...centers.map(q => dist(p, q))) > 4.1) ok = false;
    if (ok && t.act !== 3 && rng.chance(0.06)) ok = false;
    idx[r].push(ok ? t.nodes.push(p) - 1 : -1);
  } }
  const add = (a: number, b: number, kind: Edge['kind'] = 'road', toll = 0) => {
    if (a < 0 || b < 0 || a === b) return;
    if (t.edges.some(e => (e.a === a && e.b === b) || (e.a === b && e.b === a))) return;
    t.edges.push({ a, b, kind, toll, len: dist(t.nodes[a], t.nodes[b]) });
  };
  const side = (p: Pt) => river ? Math.sign(p.x - riverX(p.y)) : 0;
  const homeHood = (p: Pt) => centers.reduce((b, q, i) => dist(p, q) < dist(p, centers[b]) ? i : b, 0);
  const near = (a: number, b: number) => a >= 0 && b >= 0 && side(t.nodes[a]) === side(t.nodes[b]) && (t.act !== 3 || homeHood(t.nodes[a]) === homeHood(t.nodes[b]));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (c + 1 < cols && near(idx[r][c], idx[r][c + 1])) add(idx[r][c], idx[r][c + 1]);
    if (r + 1 < rows && near(idx[r][c], idx[r + 1][c])) add(idx[r][c], idx[r + 1][c]);
    if (rng.chance(0.1) && r + 1 < rows && c + 1 < cols && near(idx[r][c], idx[r + 1][c + 1])) add(idx[r][c], idx[r + 1][c + 1]);
  }
  // Join separate pieces: bridges over water in Acts 2 and 3, stretched roads between shelves in Act 4.
  const comp = () => {
    const c = t.nodes.map((_, i) => i); const f = (i: number): number => c[i] === i ? i : (c[i] = f(c[i]));
    t.edges.forEach(e => { c[f(e.a)] = f(e.b); }); return t.nodes.map((_, i) => f(i));
  };
  const link = (extra: number) => {
    for (;;) {
      const c = comp(); let best: [number, number] | null = null, bd = 1e9;
      for (let i = 0; i < t.nodes.length; i++) for (let j = i + 1; j < t.nodes.length; j++) if (c[i] !== c[j]) {
        const cross = side(t.nodes[i]) !== side(t.nodes[j]);
        const d = dist(t.nodes[i], t.nodes[j]) + (cross ? 4 : 0); if (d < bd) { bd = d; best = [i, j]; }
      }
      if (!best) break;
      const cross = river && side(t.nodes[best[0]]) !== side(t.nodes[best[1]]);
      add(best[0], best[1], cross ? 'bridge' : 'road', cross ? toll() : 0);
    }
    for (let k = 0; k < extra; k++) {
      let best: [number, number] | null = null, bd = 1e9;
      for (let i = 0; i < t.nodes.length; i++) for (let j = i + 1; j < t.nodes.length; j++) {
        const a = t.nodes[i], b = t.nodes[j];
        const apart = river ? side(a) !== side(b) : homeHood(a) !== homeHood(b); if (!apart) continue;
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const away = Math.min(...t.edges.filter(e => river ? e.kind === 'bridge' : homeHood(t.nodes[e.a]) !== homeHood(t.nodes[e.b])).map(e => dist(mid, { x: (t.nodes[e.a].x + t.nodes[e.b].x) / 2, y: (t.nodes[e.a].y + t.nodes[e.b].y) / 2 })));
        if (away < 3.4) continue;
        const d = dist(a, b); if (d < bd) { bd = d; best = [i, j]; }
      }
      if (best && bd < 8) add(best[0], best[1], river ? 'bridge' : 'road', river ? toll() : 0);
    }
  };
  const toll = () => t.conds.includes('tolls') ? rng.pick([1.5, 2, 3]) : 0;
  link(river ? 2 : t.act === 3 ? 2 : 0);
  // Remove some streets so that the shape of the roads matters.
  const used = new Set<number>(t.edges.flatMap(e => [e.a, e.b]));
  for (const e of rng.shuffle(t.edges.filter(e => e.kind === 'road'))) {
    const deg = (n: number) => t.edges.filter(x => x.a === n || x.b === n).length;
    // Removing a road makes the map interesting. Dead ends only make neighbors seem far apart, so none are created here.
    if (!rng.chance(t.act === 0 ? 0.24 : 0.32) || deg(e.a) < 3 || deg(e.b) < 3) continue;
    const i = t.edges.indexOf(e); if (connected(t.nodes.length, t.edges, used, i)) t.edges.splice(i, 1);
  }
  if (t.conds.includes('rail')) {
    const west = t.nodes.map((n, i) => ({ n, i })).filter(o => used.has(o.i)).sort((a, b) => a.n.x - b.n.x);
    const a = rng.pick(west.slice(0, 7)).i, b = rng.pick(west.slice(-7)).i;
    const mids = west.slice(7, -7).sort((p, q) => bend(p.n) - bend(q.n)); function bend(p: Pt) { return dist(p, t.nodes[a]) + dist(p, t.nodes[b]); }
    const m = mids.length ? rng.pick(mids.slice(2, 9)).i : -1;
    const rail = (p: number, q: number) => t.edges.push({ a: p, b: q, kind: 'rail', toll: 0, len: 1 + dist(t.nodes[p], t.nodes[q]) * 0.22 });
    if (m >= 0) { rail(a, m); rail(m, b); } else rail(a, b);
  }
  if (t.conds.includes('parade')) {
    const c = rng.pick(centers);
    t.edges.forEach(e => { if (e.kind === 'road' && dist({ x: (t.nodes[e.a].x + t.nodes[e.b].x) / 2, y: (t.nodes[e.a].y + t.nodes[e.b].y) / 2 }, c) < 2.7) { e.busy = true; e.len *= 1.6; } });
  }
}

/** Snaps a point to the nearest road and returns a node there, splitting the road if needed. */
export function nodeAt(t: Territory, p: Pt): number {
  if (t.crow) return t.nodes.push({ ...p }) - 1;
  let bi = -1, bd = 1e9, bt = 0;
  t.edges.forEach((e, i) => {
    if (e.kind === 'rail' || e.kind === 'bridge' || e.kind === 'link' || e.kind === 'path') return;
    const a = t.nodes[e.a], b = t.nodes[e.b], L = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
    const u = Math.max(0.22, Math.min(0.78, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / L));
    const d = dist(p, { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }); if (d < bd) { bd = d; bi = i; bt = u; }
  });
  const e = t.edges[bi], a = t.nodes[e.a], b = t.nodes[e.b];
  const n = t.nodes.push({ x: a.x + (b.x - a.x) * bt, y: a.y + (b.y - a.y) * bt }) - 1;
  t.edges.splice(bi, 1, { ...e, b: n, len: e.len * bt }, { ...e, a: n, len: e.len * (1 - bt) });
  return n;
}

function placeStops(t: Territory, rng: Rng, o: GenOptions, centers: Pt[]) {
  const mid = { x: W / 2 + rng.range(-4, 4), y: H / 2 + rng.range(-2.5, 2.5) };
  t.stops.push({ id: 0, node: nodeAt(t, mid), name: 'The Depot', letter: '', hood: -1, kind: 'depot' });
  const letters = rng.shuffle([...NAMES[o.act].keys()]);
  // In town, a face always goes with the same name, so the player can recognize people.
  const people = rng.shuffle(Array.from({ length: 18 }, (_, i) => i));
  const place = (h: number, spread: number, gap: number): number => {
    for (let k = 0; ; k++) {
      const a = rng.range(0, 6.283), r = Math.sqrt(rng.next()) * (spread + k * 0.05);
      const p = { x: centers[h].x + Math.cos(a) * r * 1.15, y: centers[h].y + Math.sin(a) * r };
      if (p.x < 1 || p.y < 1.3 || p.x > W - 1 || p.y > H - 1) continue;
      const snap = structuredClone({ nodes: t.nodes, edges: t.edges });
      const n = nodeAt(t, p); const q = t.nodes[n];
      if (t.stops.every(s => dist(t.nodes[s.node], q) > gap) || k > 220) return n;
      t.nodes = snap.nodes; t.edges = snap.edges;
    }
  };
  const total = o.stops + o.gold;
  for (let i = 0; i < total; i++) {
    const gold = i >= o.stops, h = i < o.hoods ? i : rng.int(0, o.hoods - 1), who = people[i % people.length], li = o.act ? letters[i] : who;
    t.stops.push({
      id: i + 1, node: place(h, gold ? 4.4 : 3.2, 1.75), name: NAMES[o.act][li], letter: NAMES[o.act][li][0], hood: h,
      kind: gold ? 'gold' : 'door', person: who,
    });
  }
  const doors = () => rng.shuffle(t.stops.filter(s => s.kind === 'door' && s.by === undefined && s.after === undefined && !s.regular));
  for (const r of o.regulars ?? []) { const s = doors()[0]; if (s) { s.regular = r.id; s.name = r.name; s.letter = r.name.split(' ').pop()![0]; } }
  if (o.conds.includes('appointments')) doors().slice(0, o.act >= 3 ? 3 : 2).forEach(s => { s.by = rng.int(2, Math.ceil(o.stops * 0.55)); });
  if (o.conds.includes('parcels')) {
    const free = doors(); const n = o.act >= 3 ? 2 : 1;
    for (let i = 0; i < n && free.length >= 2; i++) { const a = free.pop()!, b = free.pop()!; b.after = a.id; }
  }
  if (o.audit === 'race') {
    // Sterling walks his own route by always taking the nearest door, starting from the far side of the map.
    const left = new Set(t.stops.filter(s => s.kind === 'door').map(s => s.id)); const dep = t.nodes[t.stops[0].node];
    let cur = [...left].sort((a, b) => dist(t.nodes[t.stops[b].node], dep) - dist(t.nodes[t.stops[a].node], dep))[0], k = 1;
    while (cur) { left.delete(cur); t.stops[cur].rival = k++; const p = t.nodes[t.stops[cur].node]; cur = [...left].sort((a, b) => dist(t.nodes[t.stops[a].node], p) - dist(t.nodes[t.stops[b].node], p))[0]; }
  }
  if (o.conds.includes('phone')) {
    const h = rng.int(0, o.hoods - 1), n = place(h, 4, 1.75), li = o.act ? letters[total] : people[total % people.length];
    const stop: Stop = { id: total + 1, node: n, name: NAMES[o.act][li], letter: NAMES[o.act][li][0], hood: h, kind: 'door', phoned: true, person: people[total % people.length] };
    t.phone = { after: Math.max(2, Math.floor(o.stops * 0.4)), x: t.nodes[n].x + rng.range(-.8, .8), y: t.nodes[n].y + rng.range(-.8, .8), stop };
  }
}

/** Shortest trips along the roads between all stops. Rebuild this whenever the map changes. */
export function matrix(t: Territory, extra?: Stop): Matrix {
  const stops = extra ? [...t.stops, extra] : t.stops, n = stops.length;
  const len = stops.map(() => new Array<number>(n).fill(0)), toll = stops.map(() => new Array<number>(n).fill(0));
  const path: number[][][] = stops.map(() => stops.map(() => [])), nodes: number[][][] = stops.map(() => stops.map(() => []));
  const adj: { to: number; e: number }[][] = t.nodes.map(() => []);
  t.edges.forEach((e, i) => { adj[e.a].push({ to: e.b, e: i }); adj[e.b].push({ to: e.a, e: i }); });
  for (let i = 0; i < n; i++) {
    const src = stops[i].node, D = new Float64Array(t.nodes.length).fill(1e9), prev = new Int32Array(t.nodes.length).fill(-1), pe = new Int32Array(t.nodes.length).fill(-1), done = new Uint8Array(t.nodes.length);
    D[src] = 0;
    for (;;) {
      let u = -1, bd = 1e9; for (let k = 0; k < D.length; k++) if (!done[k] && D[k] < bd) { bd = D[k]; u = k; }
      if (u < 0) break; done[u] = 1;
      for (const { to, e } of adj[u]) { const E = t.edges[e], c = D[u] + E.len + (t.tollsWaived ? 0 : E.toll); if (c < D[to]) { D[to] = c; prev[to] = u; pe[to] = e; } }
    }
    for (let j = 0; j < n; j++) if (j !== i) {
      const dst = stops[j].node, direct = dist(t.nodes[src], t.nodes[dst]);
      if (t.crow && D[dst] >= direct) { len[i][j] = direct; nodes[i][j] = [src, dst]; continue; }
      let c = dst, L = 0, T = 0; const es: number[] = [], ns = [dst];
      while (c !== src && prev[c] >= 0) { const E = t.edges[pe[c]]; L += E.len; T += t.tollsWaived ? 0 : E.toll; es.push(pe[c]); c = prev[c]; ns.push(c); }
      if (c !== src) { L = direct; ns.length = 0; ns.push(dst, src); es.length = 0; }
      len[i][j] = L; toll[i][j] = T; path[i][j] = es.reverse(); nodes[i][j] = ns.reverse();
    }
  }
  return { len, toll, path, nodes };
}

export function segCross(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y }, den = r.x * s.y - r.y * s.x;
  if (Math.abs(den) < 1e-9) return null;
  const u = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den, v = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
  return u > 1e-3 && u < 1 - 1e-3 && v > 1e-3 && v < 1 - 1e-3 ? { x: a.x + r.x * u, y: a.y + r.y * u } : null;
}
