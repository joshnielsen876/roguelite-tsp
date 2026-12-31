import { Rng } from '../core/rng';
import type { Evaluation, Pt, Territory } from '../core/types';
import { dist, type Matrix } from '../core/territory';
import { artUrl } from './dom';

const cache = new Map<string, HTMLImageElement>();
export function sprite(n: string): HTMLImageElement { let i = cache.get(n); if (!i) { i = new Image(); i.src = artUrl(n); cache.set(n, i); } return i; }
export const preload = (ns: string[]) => Promise.all(ns.map(n => { const i = sprite(n); return i.complete ? null : i.decode().catch(() => null); }));

interface Look { ground: string; patches: string[]; road: string; edge: string; lane: string; water: string; wave: string; trees: string[]; ink: string }
export const LOOKS: Look[] = [
  { ground: '#17595c', patches: ['#1f6a66', '#2b4f7e', '#4b3f86', '#205f74'], road: '#352a78', edge: '#0f1033', lane: '#6d5fc4', water: '#1c2f78', wave: '#3d5bb5', trees: ['map_b-0', 'map_b-0', 'map_b-1', 'map_b-2'], ink: '#0f1033' },
  { ground: '#5a2f6e', patches: ['#74386f', '#a3475f', '#47397f', '#8a3f66'], road: '#2b2160', edge: '#170f38', lane: '#7f62c9', water: '#1d4f86', wave: '#48a0c4', trees: ['map_b-3', 'map_b-1', 'map_b-0', 'map_b-3'], ink: '#170f38' },
  { ground: '#1b5560', patches: ['#226b6d', '#35588a', '#2b7a70', '#4a4a8c'], road: '#30276c', edge: '#0c1238', lane: '#7f73d0', water: '#1a2a74', wave: '#4668c9', trees: ['map_b-1', 'map_b-0', 'map_b-3'], ink: '#0c1238' },
  { ground: '#110d33', patches: ['#1f6664', '#5a3f92', '#8a3c5c', '#2c5f8c'], road: '#3a2d82', edge: '#0a0822', lane: '#8d7be0', water: '#110d33', wave: '#3d2f86', trees: ['map_b-0', 'map_b-1', 'map_b-2'], ink: '#0a0822' },
  { ground: '#0d0a2b', patches: ['#2a1f66', '#4b2370', '#1b3a78', '#5c2350'], road: '#3a2d82', edge: '#07051a', lane: '#8d7be0', water: '#0d0a2b', wave: '#3d2f86', trees: ['map_b-6'], ink: '#07051a' },
];
/** The same ground in daylight. Among the stars it is always night. */
const DAY: (Look | null)[] = [
  { ground: '#79c267', patches: ['#94d470', '#a9dd8a', '#c3dd6a', '#83cf95'], road: '#8b8fae', edge: '#23204f', lane: '#dcdcf5', water: '#2f93d8', wave: '#a5e0ff', trees: ['map_b-0', 'map_b-0', 'map_b-1', 'map_b-2'], ink: '#23204f' },
  { ground: '#d9a850', patches: ['#e8bf62', '#b9c75a', '#e59a58', '#8fc070'], road: '#7d78a8', edge: '#2a1d4c', lane: '#efe3ff', water: '#2f93d8', wave: '#a5e0ff', trees: ['map_b-3', 'map_b-1', 'map_b-0', 'map_b-3'], ink: '#2a1d4c' },
  { ground: '#4fb39a', patches: ['#6cc9a8', '#86cfe0', '#79c97a', '#a5d6b5'], road: '#8b8fae', edge: '#1c2257', lane: '#dcdcf5', water: '#2a86d0', wave: '#9fe0ff', trees: ['map_b-1', 'map_b-0', 'map_b-3'], ink: '#1c2257' },
  { ground: '#4aa3e8', patches: ['#79c97a', '#b59be0', '#ef9d74', '#6fc7c0'], road: '#7d78a8', edge: '#23204f', lane: '#efe3ff', water: '#4aa3e8', wave: '#cbeaff', trees: ['map_b-0', 'map_b-1', 'map_b-2'], ink: '#23204f' }, null,
];
export const HOOD_COLORS = ['#35c2b4', '#ff6a5a', '#b18cff', '#ffb52e', '#6cb6ff'];
const GRAND = ['map_a-7', 'map_a-6', 'map_a-8', 'map_a-10', 'map_a-4'];

/** The closed blocks between the roads, found by always taking the next road clockwise. */
function blocks(t: Territory): Pt[][] {
  const nb: number[][] = t.nodes.map(() => []); for (const e of t.edges) if (e.kind === 'road' || e.kind === 'bridge') { nb[e.a].push(e.b); nb[e.b].push(e.a); }
  nb.forEach((q, i) => q.sort((a, b) => Math.atan2(t.nodes[a].y - t.nodes[i].y, t.nodes[a].x - t.nodes[i].x) - Math.atan2(t.nodes[b].y - t.nodes[i].y, t.nodes[b].x - t.nodes[i].x)));
  const seen = new Set<string>(), out: Pt[][] = [];
  nb.forEach((q, i) => q.forEach(j => { let a = i, b = j; const f: Pt[] = []; let area = 0; while (!seen.has(a + '>' + b)) { seen.add(a + '>' + b); const p = t.nodes[a], n = t.nodes[b]; f.push(p); area += p.x * n.y - n.x * p.y; const o = nb[b], c = o[(o.indexOf(a) - 1 + o.length) % o.length]; a = b; b = c; } if (area > 0 && f.length > 2) out.push(f); }));
  return out;
}
export interface Floater { x: number; y: number; text: string; color: string; t0: number; big?: boolean }
/** The width to keep free on the right for a box that stands beside the map. */
export const beside = (box: HTMLElement, gap: number) => box.isConnected ? innerWidth - box.getBoundingClientRect().left + gap : gap * 21;
export class MapView {
  readonly el = document.createElement('canvas'); private g = this.el.getContext('2d')!; private base = document.createElement('canvas'); private sunny = document.createElement('canvas');
  /** 1 is full daylight, and 0 is dusk with the lamps lit. */
  sun = 1; private sunNow = 1;
  /** A pointer that acts out the next move for a new player. */
  /** Places to light up while something new is introduced. */
  spot: { x: number; y: number; r?: number }[] = [];
  coach: { from: Pt; to: Pt; drag: boolean; t0: number } | null = null;
  t!: Territory; m!: Matrix; ev: Evaluation | null = null; order: number[] = []; walked = 0;
  view = { x: 0, y: 0, s: 40 }; private W = 0; private H = 0; private dpr = 1;
  hover = -1; selected = -1; hoverLeg = -1; targets: number[] | null = null; drag: { leg: number; x: number; y: number; over: number } | null = null; ghost: number[] | null = null; preview: number[] | null = null;
  pawn: { x: number; y: number; face: number; art: string; bob: number; ride: string | null } | null = null; walkTrail: Pt[] = [];
  /** What stop 0 looks like, and the color of a second route that is drawn beside the player's. */
  homeArt = 'map_a-9'; homeSize = 2; ghostColor = '#57e6d2'; ghostBy = 4;
  /** Stretches to compare: the ones to leave out in red, and the ones to walk instead in green. */
  marks: { a: number; b: number; good: boolean; text: string }[] = [];
  floaters: Floater[] = []; bind = -1; showChords = false; doneIds = new Set<number>(); foldLine: { x: number; left: boolean } | null = null; motion = true; cursorPt: Pt | null = null;
  private raf = 0; private dirty = true; private stars: { x: number; y: number; r: number; p: number }[] = [];
  private watch = new ResizeObserver(() => { const now = JSON.stringify(this.pad()); if (now === this.fitted || !this.t) return; this.resize(); this.frame(performance.now()); }); private fitted = '';
  /** `panel` is the box beside or under the map. The map is laid out again when that box needs more or less room, as it does with a new text size. */
  constructor(private pad: () => { l: number; t: number; r: number; b: number }, private panel?: () => HTMLElement) { this.el.className = 'map'; this.el.setAttribute('role', 'img'); }
  start() { const loop = (now: number) => { this.raf = requestAnimationFrame(loop); this.frame(now); }; this.resize(); this.raf = requestAnimationFrame(loop); addEventListener('resize', this.resize); if (this.panel) this.watch.observe(this.panel()); }
  stop() { cancelAnimationFrame(this.raf); removeEventListener('resize', this.resize); this.watch.disconnect(); }
  resize = () => {
    this.dpr = Math.min(2, devicePixelRatio || 1); this.W = innerWidth; this.H = innerHeight; this.el.width = this.W * this.dpr; this.el.height = this.H * this.dpr; this.layout(); this.dirty = true;
  };
  layout() {
    if (!this.t) return; const p = this.pad(); this.fitted = JSON.stringify(p); const w = this.W - p.l - p.r, hh = this.H - p.t - p.b, N = this.t.nodes; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const n of N) { x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y); } x0 -= 1.3; x1 += 1.3; y0 -= 1.2; y1 += 1.1;
    if (this.t.phone) { x0 = Math.min(x0, this.t.phone.x - 1.3); x1 = Math.max(x1, this.t.phone.x + 1.3); y0 = Math.min(y0, this.t.phone.y - 1.2); y1 = Math.max(y1, this.t.phone.y + 1.1); }
    // Every street stays in the open space, because a route may use any of them.
    const s = Math.min(w / (x1 - x0), hh / (y1 - y0)); this.view = { s, x: p.l + (w - s * (x1 - x0)) / 2 - x0 * s, y: p.t + (hh - s * (y1 - y0)) / 2 - y0 * s };
  }
  set(t: Territory, m: Matrix) { this.t = t; this.m = m; this.layout(); this.dirty = true; const r = new Rng(t.seed + 'st'); this.stars = Array.from({ length: 170 }, () => ({ x: r.next(), y: r.next(), r: r.range(.5, 1.7), p: r.range(0, 6) })); this.el.setAttribute('aria-label', `Map of ${t.name} with ${t.stops.length - 1} houses`); }
  X(x: number) { return this.view.x + x * this.view.s; } Y(y: number) { return this.view.y + y * this.view.s; }
  pos(i: number): Pt { const s = this.t.stops[i]; return this.t.nodes[s.node]; }
  world(px: number, py: number): Pt { return { x: (px - this.view.x) / this.view.s, y: (py - this.view.y) / this.view.s }; }
  stopAt(px: number, py: number): number {
    let b = -1, bd = Math.max(26, this.view.s * .85); this.t.stops.forEach((s, i) => { if (s.waived) return; const p = this.pos(i), d = Math.hypot(this.X(p.x) - px, (this.Y(p.y) - this.view.s * .25 - py)); if (d < bd) { bd = d; b = i; } }); return b;
  }
  legAt(px: number, py: number): number { let b = -1, bd = 11; if (!this.ev) return -1; this.ev.legs.forEach((_, k) => { if (k < this.walked) return; const P = this.legPath(k); for (let i = 1; i < P.length; i++) { const d = segD(px, py, this.X(P[i - 1].x), this.Y(P[i - 1].y), this.X(P[i].x), this.Y(P[i].y)); if (d < bd) { bd = d; b = k; } } }); return b; }
  tripPath(a: number, b: number, crow = false): Pt[] {
    if (a === b) return [this.pos(a)];
    if (this.t.freePairs.includes(a + '-' + b) || this.t.freePairs.includes(b + '-' + a)) return [this.pos(a), this.pos(b)];
    const ns = this.m.nodes[a]?.[b]; if (crow || !ns?.length) { const p = this.pos(a), q = this.pos(b), n = 14, d = dist(p, q), out: Pt[] = []; const bow = crow && !this.t.crow ? Math.min(1.1, d * .13) : 0; for (let i = 0; i <= n; i++) { const u = i / n; out.push({ x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u - Math.sin(u * Math.PI) * bow }); } return out; }
    return ns.map(i => this.t.nodes[i]);
  }
  crowRides = false;
  legPath(k: number): Pt[] { const l = this.ev!.legs[k]; return this.tripPath(l.from, l.to, l.ride && this.crowRides); }
  float(x: number, y: number, text: string, color = '#ffe3a1', big = false) { this.floaters.push({ x, y, text, color, t0: performance.now(), big }); }
  redraw() { this.dirty = true; }

  /* The ground, roads and scenery only change when the map does, so they are painted once. */
  private paintBase() { this.dirty = false; this.paintGround(this.base, LOOKS[this.t.act], false); const d = DAY[this.t.act]; if (d) this.paintGround(this.sunny, d, true); }
  private paintGround(b: HTMLCanvasElement, L: Look, day: boolean) {
    const t = this.t; b.width = this.el.width; b.height = this.el.height; const g = b.getContext('2d')!; g.scale(this.dpr, this.dpr);
    const r = new Rng(t.seed + 'paint'), s = this.view.s, X = (x: number) => this.X(x), Y = (y: number) => this.Y(y);
    g.fillStyle = L.ground; g.fillRect(0, 0, this.W, this.H);
    const blob = (cx: number, cy: number, R: number, squash = .8, wob = .18) => { const n = 9, a0 = r.range(0, 6); const P: Pt[] = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, q = R * r.range(1 - wob, 1 + wob); P.push({ x: X(cx + Math.cos(a) * q), y: Y(cy + Math.sin(a) * q * squash) }); } g.beginPath(); for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; if (!i) { const o = P[n - 1]; g.moveTo((o.x + p.x) / 2, (o.y + p.y) / 2); } g.quadraticCurveTo(p.x, p.y, m.x, m.y); } g.closePath(); };
    if (t.act < 3) { for (let i = 0; i < 9; i++) { g.fillStyle = shade(L.ground, i % 2 ? -.14 : -.09); blob(r.range(-4, t.w + 4), r.range(-3, t.h + 3), r.range(2.4, 4.6)); g.fill(); }
      // Each city block is a flat piece of color, and the blocks near a neighborhood take its tint.
      for (const f of blocks(t)) { const c = { x: f.reduce((q, p) => q + p.x, 0) / f.length, y: f.reduce((q, p) => q + p.y, 0) / f.length }; let k = -1, d = 3.4; t.hoods.forEach((o, i) => { const q = dist(o, c); if (q < d) { d = q; k = i; } }); g.fillStyle = k >= 0 ? shade(L.patches[k % L.patches.length], r.range(-.06, .06)) : shade(L.ground, r.pick([.05, .1, -.05])); g.beginPath(); f.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y)) : g.moveTo(X(p.x), Y(p.y))); g.closePath(); g.fill(); } }
    if (t.act >= 3 && !day) for (const st of this.stars) { g.fillStyle = st.p > 5 ? '#ffd98a' : '#cfc6ff'; g.beginPath(); g.arc(st.x * this.W, st.y * this.H, st.r, 0, 7); g.fill(); }
    if (t.act === 4) { for (const c of t.hoods) { g.fillStyle = r.pick(L.patches); g.globalAlpha = .55; blob(c.x, c.y, 4.6, .6, .3); g.fill(); g.globalAlpha = .5; g.fillStyle = r.pick(L.patches); blob(c.x + 1, c.y, 2.8, .6, .3); g.fill(); g.globalAlpha = 1; } }
    // Neighborhood ground
    const by = t.hoods.map(() => [] as Pt[]);
    if (t.act === 3) t.nodes.forEach(n => { let k = 0, d = 1e9; t.hoods.forEach((c, i) => { const q = dist(c, n); if (q < d) { d = q; k = i; } }); if (d < 5.2) by[k].push(n); }); else t.stops.forEach(st => { if (st.hood >= 0) by[st.hood].push(t.nodes[st.node]); });
    const pathAround = (P: Pt[], R: number, dy = 0) => { g.beginPath(); for (const p of P) { g.moveTo(X(p.x) + R * s, Y(p.y) + dy); g.arc(X(p.x), Y(p.y) + dy, R * s, 0, 7); } };
    if (t.act !== 4) by.forEach((P, i) => { const col = L.patches[i % L.patches.length];
      if (t.act === 3) { g.fillStyle = L.ink; pathAround(P, 1.34, s * .62); g.fill(); g.fillStyle = shade(col, -.45); pathAround(P, 1.26, s * .5); g.fill(); g.fillStyle = L.ink; pathAround(P, 1.32); g.fill(); g.fillStyle = col; pathAround(P, 1.24); g.fill(); }
      });
    if (t.river) { const R = () => { g.beginPath(); t.river!.forEach((p, i) => i ? g.lineTo(X(p.x), Y(p.y * 1.25 - 1.6)) : g.moveTo(X(p.x), Y(p.y * 1.25 - 1.6))); }; g.lineJoin = 'round'; g.strokeStyle = L.ink; g.lineWidth = t.riverW! * s + 6; R(); g.stroke(); g.strokeStyle = L.water; g.lineWidth = t.riverW! * s; R(); g.stroke();
      g.strokeStyle = L.wave; g.lineWidth = 2; g.lineCap = 'round'; for (let i = 0; i < (t.act === 2 ? 70 : 26); i++) { const p = r.pick(t.river), x = X(p.x + r.range(-.42, .42) * t.riverW!), y = Y(r.range(-1, t.h + 1)); const near = t.river.reduce((a, b) => Math.abs(b.y - this.world(0, y).y) < Math.abs(a.y - this.world(0, y).y) ? b : a); const xx = X(near.x + r.range(-.4, .4) * t.riverW!); void x; g.beginPath(); g.moveTo(xx - 7, y); g.quadraticCurveTo(xx, y - 4, xx + 7, y); g.stroke(); }
      if (t.act === 2) for (let i = 0; i < 3; i++) { const p = t.river[4 + i * 7]; this.stamp(g, 'map_b-8', X(p.x + r.range(-.7, .7)), Y(p.y), s * .95); } }
    // Roads: an ink edge first, then the surface, then the center line
    const line = (e: { a: number; b: number }) => { const a = t.nodes[e.a], c = t.nodes[e.b]; g.beginPath(); g.moveTo(X(a.x), Y(a.y)); g.lineTo(X(c.x), Y(c.y)); g.stroke(); };
    const rw = Math.max(9, s * .3); g.lineCap = 'round'; g.setLineDash([]);
    const roads = t.edges.filter(e => e.kind === 'road' || e.kind === 'bridge');
    g.strokeStyle = L.edge; g.lineWidth = rw + 6; roads.forEach(line);
    for (const e of roads) { g.strokeStyle = e.kind === 'bridge' ? '#c65b52' : e.busy ? '#8a2f6d' : L.road; g.lineWidth = rw; line(e); }
    g.strokeStyle = L.lane; g.lineWidth = 1.4; g.setLineDash([5, 8]); g.lineCap = 'butt'; roads.forEach(line); g.setLineDash([]); g.lineCap = 'round';
    for (const e of t.edges.filter(e => e.busy)) { const a = t.nodes[e.a], c = t.nodes[e.b], n = Math.max(1, Math.round(dist(a, c) / .55)); for (let i = 0; i < n; i++) { const u = (i + .5) / n; g.fillStyle = ['#ffb52e', '#35c2b4', '#ff6a5a'][i % 3]; g.beginPath(); g.arc(X(a.x + (c.x - a.x) * u) + (i % 2 ? 4 : -4), Y(a.y + (c.y - a.y) * u), 2.6, 0, 7); g.fill(); } }
    for (const e of t.edges.filter(e => e.kind === 'rail')) { g.strokeStyle = L.ink; g.lineWidth = 9; line(e); g.strokeStyle = '#7ff0de'; g.lineWidth = 5; line(e); g.strokeStyle = L.ink; g.lineWidth = 2; line(e); g.lineWidth = 9; g.lineCap = 'butt'; g.setLineDash([2, 9]); g.strokeStyle = '#7ff0de'; line(e); g.setLineDash([]); g.lineCap = 'round'; }
    for (const e of t.edges.filter(e => e.kind === 'path')) { g.strokeStyle = L.ink; g.lineWidth = 8; line(e); g.strokeStyle = '#8fe07a'; g.lineWidth = 4; g.setLineDash([1, 8]); line(e); g.setLineDash([]); }
    // Scenery stays off the roads and away from doors
    const small: Pt[] = [], taken: Pt[] = t.stops.map((_, i) => this.pos(i)); if (t.phone?.stop) taken.push(t.nodes[t.phone.stop.node]);
    const clear = (p: Pt, d: number) => taken.every(q => dist(p, q) > d + .35) && t.edges.every(e => segD(p.x, p.y, t.nodes[e.a].x, t.nodes[e.a].y, t.nodes[e.b].x, t.nodes[e.b].y) > d * .62) && !(t.river && t.river.some(q => dist({ x: q.x, y: q.y * 1.25 - 1.6 }, p) < t.riverW! / 2 + .5));
    // Neighbors who are not buying today: small dark houses with a lamp on, set along the roads
    if (t.act < 3) for (const e of roads) { if (e.kind === 'bridge') continue; const a = t.nodes[e.a], c = t.nodes[e.b], len = dist(a, c); if (len < 1.2) continue; const nx = -(c.y - a.y) / len, ny = (c.x - a.x) / len; for (let q = .55; q < len - .4; q += .62) for (const sd of [-1, 1]) { if (!r.chance(.5)) continue; const u = q / len, p = { x: a.x + (c.x - a.x) * u + nx * sd * .52, y: a.y + (c.y - a.y) * u + ny * sd * .52 }; if (taken.some(o => dist(o, p) < 1.15) || t.edges.some(o => segD(p.x, p.y, t.nodes[o.a].x, t.nodes[o.a].y, t.nodes[o.b].x, t.nodes[o.b].y) < .43) || t.river && t.river.some(o => dist({ x: o.x, y: o.y * 1.25 - 1.6 }, p) < t.riverW! / 2 + .5)) continue; small.push(p); taken.push({ x: p.x, y: p.y }); } }
    small.sort((a, b) => a.y - b.y).forEach(p => { const x = X(p.x), y = Y(p.y), w = s * .3, k = s * .2; g.fillStyle = L.ink; g.fillRect(x - w / 2 - 1.5, y - k - 1, w + 3, k + 3); g.beginPath(); g.moveTo(x - w * .72, y - k); g.lineTo(x, y - k * 2.1); g.lineTo(x + w * .72, y - k); g.closePath(); g.fill(); g.fillStyle = day ? '#fff1d6' : shade(L.road, .16); g.fillRect(x - w / 2, y - k, w, k); if (r.chance(.6)) { g.fillStyle = day ? '#4c5590' : '#ffd36b'; g.fillRect(x + (r.chance(.5) ? w * .08 : -w * .3), y - k * .75, w * .24, k * .45); } });
    const scen: { p: Pt; a: string; z: number }[] = [];
    if (t.act < 4) for (let i = 0; i < 520 && scen.length < 78; i++) { const p = { x: r.range(-5, t.w + 6), y: r.range(-2.5, t.h + 3) }; if (t.act === 3 && !by.some(P => P.some(q => dist(p, q) < 1))) continue; if (!clear(p, .5)) continue; const roll = r.next(); const a = roll < .82 ? r.pick(L.trees) : roll < .86 ? 'map_b-11' : roll < .9 ? 'map_b-9' : roll < .93 ? 'map_b-10' : r.pick(['map_b-2', 'map_b-0']); scen.push({ p, a, z: a === 'map_b-11' ? .8 : a === 'map_b-9' ? .55 : a === 'map_b-2' ? .6 : r.range(.85, 1.25) }); taken.push(p); }
    else for (let i = 0; i < 14; i++) { const p = { x: r.range(-2, t.w + 2), y: r.range(-1, t.h + 1) }; if (taken.every(q => dist(p, q) > 2)) { scen.push({ p, a: r.pick(['map_b-5', 'map_b-6', 'map_b-6', 'map_b-7']), z: r.range(.6, 1.1) }); taken.push(p); } }
    scen.sort((a, b) => a.p.y - b.p.y).forEach(o => this.stamp(g, o.a, X(o.p.x), Y(o.p.y) + s * .2, s * o.z));
    for (const e of t.edges) if (e.toll && !t.tollsWaived) { const a = t.nodes[e.a], c = t.nodes[e.b], x = X((a.x + c.x) / 2), y = Y((a.y + c.y) / 2); this.badge(g, x, y, `toll ${e.toll}`, '#ffb52e', '#1a1140'); }
    for (const c of t.hoods) { g.font = `700 ${Math.max(11, s * .34)}px Jost`; g.textAlign = 'center'; const y = Math.max(this.pad().t + 12, Y(c.y) - s * 2.5); void y; }
  }
  private stamp(g: CanvasRenderingContext2D, n: string, x: number, y: number, hgt: number, flip = false) { const i = sprite(n); if (!i.complete || !i.naturalWidth) { i.onload = () => { this.dirty = true; }; return; } const w = i.naturalWidth / i.naturalHeight * hgt; g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(i, -w / 2, -hgt, w, hgt); g.restore(); }
  private badge(g: CanvasRenderingContext2D, x: number, y: number, text: string, bg: string, fg: string, size0 = 11.5) { const size = Math.max(size0, size0 * this.view.s / 42); g.font = `700 ${size}px Jost`; const w = g.measureText(text).width + 12; g.fillStyle = '#0f1033'; rr(g, x - w / 2 - 2, y - size * .8 - 2, w + 4, size * 1.6 + 4, 6); g.fill(); g.fillStyle = bg; rr(g, x - w / 2, y - size * .8, w, size * 1.6, 4); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 1); g.textBaseline = 'alphabetic'; }
  private trace(g: CanvasRenderingContext2D, P: Pt[], dx = 0, dy = 0) { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(this.X(p.x) + dx, this.Y(p.y) + dy) : g.moveTo(this.X(p.x) + dx, this.Y(p.y) + dy)); }

  frame(now: number) {
    if (!this.t) return; if (this.dirty) this.paintBase();
    const g = this.g, s = this.view.s, t = this.t; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.base, 0, 0);
    this.sunNow += (this.sun - this.sunNow) * (this.motion ? .02 : 1); const daylight = DAY[t.act] ? this.sunNow : 0; if (daylight > .01) { g.globalAlpha = Math.min(1, daylight); g.drawImage(this.sunny, 0, 0); g.globalAlpha = 1; }
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (t.act >= 3 && this.motion && daylight < .3) for (const st of this.stars) if (st.r > 1.3) { const a = Math.sin(now / 700 + st.p * 5); if (a > .7) { g.strokeStyle = '#fff1d6'; g.lineWidth = 1; const x = st.x * this.W, y = st.y * this.H, q = 4 * a; g.beginPath(); g.moveTo(x - q, y); g.lineTo(x + q, y); g.moveTo(x, y - q); g.lineTo(x, y + q); g.stroke(); } }
    for (const fp of t.freePairs) { const [a, b] = fp.split('-').map(Number); g.strokeStyle = '#ff6a5a'; g.lineWidth = 3; g.setLineDash([2, 7]); this.trace(g, [this.pos(a), this.pos(b)]); g.stroke(); g.setLineDash([]); }
    if (t.phone?.stop) { const x = this.X(t.phone.x), y = this.Y(t.phone.y), R = s * 1.35; g.strokeStyle = '#ffb52e'; g.lineWidth = 3; g.setLineDash([7, 7]); g.lineDashOffset = this.motion ? -now / 60 : 0; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; g.fillStyle = 'rgba(255,181,46,.16)'; g.fill(); this.badge(g, x, y, `a call after door ${t.phone.after}`, '#ffb52e', '#1a1140'); }
    if (this.foldLine) { const x = this.X(this.foldLine.x); g.fillStyle = 'rgba(255,241,214,.16)'; if (this.foldLine.left) g.fillRect(0, 0, x, this.H); else g.fillRect(x, 0, this.W, this.H); g.strokeStyle = '#fff1d6'; g.lineWidth = 2; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, this.H); g.stroke(); g.setLineDash([]); }
    this.drawRoute(g, now); this.drawMarks(g, now); this.drawStops(g, now); this.drawMarkTexts(g);
    if (this.pawn) { const p = this.pawn, x = this.X(p.x), y = this.Y(p.y), hop = p.ride ? 0 : Math.abs(Math.sin(p.bob)) * s * .12; g.fillStyle = 'rgba(8,6,30,.55)'; g.beginPath(); g.ellipse(x, y, s * .3, s * .1, 0, 0, 7); g.fill(); if (p.ride) { this.stamp(g, p.ride, x, y + s * .28, s * 1.25, p.face > 0); } else this.stamp(g, p.art, x, y + s * .08 - hop, s * 1.7, p.face < 0); }
    if (this.spot.length) {
      // Everything goes dark except the thing that is being pointed out.
      const p = this.motion ? Math.sin(now / 260) * 4 : 0; g.fillStyle = 'rgba(10, 11, 38, .62)'; g.beginPath(); g.rect(0, 0, this.W, this.H); for (const q of this.spot) { const r = s * (q.r ?? 1.05) + p; g.moveTo(this.X(q.x) + r, this.Y(q.y) - s * .2); g.arc(this.X(q.x), this.Y(q.y) - s * .2, r, 0, 7, true); } g.fill('evenodd');
      g.strokeStyle = '#ffc83d'; g.lineWidth = 4; for (const q of this.spot) { g.beginPath(); g.arc(this.X(q.x), this.Y(q.y) - s * .2, s * (q.r ?? 1.05) + p, 0, 7); g.stroke(); }
    }
    if (this.coach) {
      const c = this.coach, u = ((now - c.t0) / 2300) % 1, go = Math.min(1, Math.max(0, (u - .12) / .5)), e = go * go * (3 - 2 * go), x = this.X(c.from.x + (c.to.x - c.from.x) * e), y = this.Y(c.from.y + (c.to.y - c.from.y) * e) - s * .15, press = c.drag ? u > .08 && u < .72 : u > .64 && u < .8;
      if (u < .92) { if (c.drag && u > .12) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([2, 8]); g.beginPath(); g.moveTo(this.X(c.from.x), this.Y(c.from.y)); g.lineTo(x, y); g.stroke(); g.setLineDash([]); }
        if (press) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 16, 0, 7); g.stroke(); } hand(g, x, y, press ? 1.25 : 1.4); }
    }
    for (const f of this.floaters) { const a = (now - f.t0) / 1100; if (a > 1) continue; const y = this.Y(f.y) - s * .9 - a * 34; g.globalAlpha = a > .7 ? (1 - a) / .3 : 1; g.font = `800 ${f.big ? 24 : 16}px Jost`; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#0f1033'; g.lineJoin = 'round'; g.strokeText(f.text, this.X(f.x), y); g.fillStyle = f.color; g.fillText(f.text, this.X(f.x), y); g.globalAlpha = 1; }
    this.floaters = this.floaters.filter(f => now - f.t0 < 1100);
  }
  private drawRoute(g: CanvasRenderingContext2D, now: number) {
    const z = Math.max(.7, Math.min(2, this.view.s / 40)); g.lineJoin = 'round'; g.lineCap = 'round';
    if (this.preview) { g.strokeStyle = '#8ff5e4'; g.lineWidth = z * 4; g.setLineDash([3, 8]); for (let i = 1; i < this.preview.length; i++) { this.trace(g, this.tripPath(this.preview[i - 1], this.preview[i])); g.stroke(); } g.setLineDash([]); }
    if (this.ghost) { const q = [0, ...this.ghost, 0]; g.lineWidth = z * 5; for (let i = 1; i < q.length; i++) { const P = this.tripPath(q[i - 1], q[i]); g.strokeStyle = '#0f1033'; g.lineWidth = z * 8; this.trace(g, P, this.ghostBy, this.ghostBy); g.stroke(); g.strokeStyle = this.ghostColor; g.lineWidth = z * 4; this.trace(g, P, this.ghostBy, this.ghostBy); g.stroke(); } }
    if (!this.ev || !this.order.length) return; const L = this.ev.legs;
    const pulse = this.bind >= 0 ? this.bind : -1;
    for (let pass = 0; pass < 2; pass++) L.forEach((l, k) => {
      if (l.len === 0) return; const P = this.legPath(k), done = k < this.walked, home = k === L.length - 1 && !done, hot = this.hoverLeg === k || this.drag?.leg === k;
      if (!pass) { g.setLineDash([]); g.strokeStyle = '#1a0f33'; g.lineWidth = z * (hot ? 12 : 9); this.trace(g, P); g.stroke(); return; }
      g.strokeStyle = done ? '#ffd873' : hot ? '#ffffff' : home ? '#ff8f66' : '#ffb52e'; g.lineWidth = z * (hot ? 7 : 5);
      if (l.ride) g.setLineDash([]); else g.setLineDash([.1, 9 * z]);
      if (done) g.setLineDash([]); this.trace(g, P); g.stroke(); g.setLineDash([]);
      if (!done && this.motion) { const len = plen(P), u = ((now / 1000 * 1.6 + k * .7) % (len + 1.2)); const q = along(P, u); if (q && u < len) { g.fillStyle = '#fff7e0'; g.beginPath(); g.arc(this.X(q.x), this.Y(q.y), 3.4 * z, 0, 7); g.fill(); } }
    });
    if (this.walkTrail.length > 1) { g.strokeStyle = '#1a0f33'; g.lineWidth = z * 9; this.trace(g, this.walkTrail); g.stroke(); g.strokeStyle = '#ffd873'; g.lineWidth = z * 5; this.trace(g, this.walkTrail); g.stroke(); }
    if (this.showChords) { const q = [0, ...this.order, 0]; g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = z * 1.2; g.setLineDash([3, 5]); for (let i = 1; i < q.length; i++) { this.trace(g, [this.pos(q[i - 1]), this.pos(q[i])]); g.stroke(); } g.setLineDash([]); for (const c of this.ev.crossings) { const x = this.X(c.x), y = this.Y(c.y); g.strokeStyle = '#0f1033'; g.lineWidth = z * 8; cross(g, x, y, 6); g.strokeStyle = '#ff6a5a'; g.lineWidth = z * 4; cross(g, x, y, 6); } }
    if (pulse >= 0) { const q = [0, ...this.order, 0]; for (let i = 1; i < q.length; i++) { const P = this.legPath(i - 1); g.strokeStyle = `rgba(255,232,160,${.8 * (1 - pulse)})`; g.lineWidth = z * (8 + pulse * 30); this.trace(g, P); g.stroke(); } g.strokeStyle = '#fff3c9'; g.lineWidth = z * 5; for (let i = 0; i < L.length; i++) { this.trace(g, this.legPath(i)); g.stroke(); } }
    if (this.drag) { const l = L[this.drag.leg], a = this.pos(l.from), b = this.pos(l.to); g.strokeStyle = '#fff'; g.lineWidth = z * 3; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(this.X(a.x), this.Y(a.y)); g.lineTo(this.drag.x, this.drag.y); g.lineTo(this.X(b.x), this.Y(b.y)); g.stroke(); g.setLineDash([]); }
  }
  private drawMarks(g: CanvasRenderingContext2D, now: number) {
    if (!this.marks.length) return; const z = Math.max(.7, Math.min(2, this.view.s / 40)); g.lineJoin = 'round'; g.lineCap = 'round';
    // Everything else steps back, so that only the difference is bright.
    g.fillStyle = 'rgba(10, 11, 38, .45)'; g.fillRect(0, 0, this.W, this.H);
    for (const m of [...this.marks].sort((a, b) => +a.good - +b.good)) {
      const P = this.tripPath(m.a, m.b), d = m.good ? -3 * z : 3 * z; g.setLineDash([]); g.strokeStyle = '#0f1033'; g.lineWidth = z * 13; this.trace(g, P, d, d); g.stroke();
      g.strokeStyle = m.good ? '#57e6a0' : '#ff5a4d'; g.lineWidth = z * 7; if (!m.good) g.setLineDash([z * 2, z * 12]); this.trace(g, P, d, d); g.stroke(); g.setLineDash([]);
      if (m.good && this.motion) { const len = plen(P), q = along(P, (now / 1000 * 2.2) % Math.max(.1, len)); if (q) { g.fillStyle = '#fff'; g.beginPath(); g.arc(this.X(q.x) + d, this.Y(q.y) + d, 4 * z, 0, 7); g.fill(); } }
    }
  }
  private drawMarkTexts(g: CanvasRenderingContext2D) {
    const used: Pt[] = [];
    for (const m of this.marks) { const P = this.tripPath(m.a, m.b), len = plen(P); let q = along(P, len / 2); for (const u of [.5, .35, .65, .22, .78]) { const c = along(P, len * u); if (c && used.every(o => Math.hypot(this.X(o.x) - this.X(c.x), this.Y(o.y) - this.Y(c.y)) > 46)) { q = c; break; } } if (!q) continue; used.push(q); this.badge(g, this.X(q.x), this.Y(q.y), m.text, m.good ? '#57e6a0' : '#ff5a4d', m.good ? '#0f1033' : '#fff', 14); }
  }
  private drawStops(g: CanvasRenderingContext2D, now: number) {
    const t = this.t, s = this.view.s, idx = new Map(this.order.map((id, i) => [id, i + 1]));
    const list = t.stops.map((st, i) => ({ st, i, p: this.pos(i) })).sort((a, b) => a.p.y - b.p.y);
    type R = [number, number, number, number]; const boxes: R[] = [], labels: (() => void)[] = []; const hits = (a: R) => boxes.reduce((q, b) => q + Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), 0);
    for (const { st, p } of list) if (!st.waived) { const x = this.X(p.x), y = this.Y(p.y); boxes.push([x - s * .5, y - s * 1.35, x + s * .5, y + s * .4]); }
    for (const { st, i, p } of list) {
      const x = this.X(p.x), y = this.Y(p.y), n = idx.get(i), hot = this.hover === i || this.drag?.over === i, sel = this.selected === i, done = this.doneIds.has(i), can = this.targets ? this.targets.includes(i) : true;
      const lift = hot || sel ? s * .12 : 0; g.globalAlpha = can ? 1 : .35;
      if (st.kind === 'depot') { this.stamp(g, this.homeArt, x, y + s * .5 - lift, s * this.homeSize); }
      else {
        const col = HOOD_COLORS[st.hood % 5]; g.lineWidth = sel ? 5 : 3.5; g.fillStyle = '#0f1033'; g.beginPath(); g.ellipse(x, y + s * .16, s * .66 + 3, s * .34 + 3, 0, 0, 7); g.fill(); g.fillStyle = sel ? '#fff1d6' : col; g.beginPath(); g.ellipse(x, y + s * .16, s * .66, s * .34, 0, 0, 7); g.fill();
        const art = st.waived ? 'map_b-10' : t.act === 4 ? (st.kind === 'gold' ? 'map_a-10' : st.regular ? 'map_b-7' : ['map_a-11', 'map_b-5', 'map_a-11'][i % 3]) : st.kind === 'gold' ? GRAND[i % GRAND.length] : `map_a-${st.hood % 4}`;
        this.stamp(g, art, x, y + s * .34 - lift, s * (st.kind === 'gold' ? 1.6 : 1.25));
        if (this.targets && can && this.motion) { g.strokeStyle = '#8ff5e4'; g.lineWidth = 3; const q = 1 + .1 * Math.sin(now / 160); g.beginPath(); g.ellipse(x, y + s * .16, s * .8 * q, s * .44 * q, 0, 0, 7); g.stroke(); }
      }
      if (st.waived) { g.globalAlpha = 1; continue; }
      const top = y - s * (st.kind === 'gold' ? 1.2 : .92) - lift;
      if (n) this.disc(g, x, top - 7, String(n), done ? '#ffd873' : '#ffb52e', '#1a1140', 12.5); else if (st.kind === 'gold') this.disc(g, x, top - 7, '$', '#fff1d6', '#b0392f', 11.5); else if (st.kind !== 'depot') this.disc(g, x, top - 7, st.letter, '#1a1140', '#fff1d6', 10.5);
      labels.push(() => { g.globalAlpha = can ? 1 : .35;
      const nm = Math.max(11, Math.min(20, s * .31)); g.font = `${hot || sel ? 700 : 600} ${nm}px Jost`; const w = g.measureText(st.name).width / 2; let lx = x, ny = y + s * .52 + nm * .75, best = 1e9; for (const [dx, dy] of [[0, s * .52 + nm * .75], [w + s * .72, nm * .3], [-w - s * .72, nm * .3], [w * .8 + s * .3, s * .5 + nm * .75], [-w * .8 - s * .3, s * .5 + nm * .75]]) { const q = hits([x + dx - w, y + dy - nm, x + dx + w, y + dy + 3]) + (dx ? 6 : 0); if (q < best) { best = q; lx = x + dx; ny = y + dy; } } boxes.push([lx - w, ny - nm, lx + w, ny + 3]); g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#0f1033'; g.strokeText(st.name, lx, ny); g.fillStyle = st.kind === 'depot' ? '#ffb52e' : st.regular ? '#ff9d8f' : '#fff1d6'; g.fillText(st.name, lx, ny);
      let ty = Math.max(ny, y + s * .52) + nm * 1.25; const tag = (txt: string, bg: string, fg = '#1a1140') => { this.badge(g, lx, ty, txt, bg, fg, 10.5); ty += Math.max(18, s * .43); };
      if (st.by !== undefined) tag(`by ${st.by}${n ? (n <= st.by ? ' ✓' : ' late') : ''}`, n && n > st.by ? '#ff6a5a' : '#8ff5e4');
      if (st.after !== undefined && !t.stops[st.after].waived) { const an = idx.get(st.after); tag(`parcel from ${t.stops[st.after].name}`, n && (!an || an > n) ? '#ff6a5a' : '#c9b2ff'); }
      if (st.rival !== undefined) tag(`Sterling ${st.rival}`, n && n > st.rival ? '#ff6a5a' : '#fff1d6');
      });
      g.globalAlpha = 1;
    }
    labels.forEach(f => f()); g.globalAlpha = 1;
  }
  private disc(g: CanvasRenderingContext2D, x: number, y: number, txt: string, bg: string, fg: string, r0: number) { const r = r0 * Math.max(.72, this.view.s / 40); g.fillStyle = '#0f1033'; g.beginPath(); g.arc(x, y, r + 2.5, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = fg; g.font = `800 ${r * 1.25}px Jost`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + 1); g.textBaseline = 'alphabetic'; }
}
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function cross(g: CanvasRenderingContext2D, x: number, y: number, r: number) { g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); }
function segD(px: number, py: number, ax: number, ay: number, bx: number, by: number) { const L = (bx - ax) ** 2 + (by - ay) ** 2 || 1, u = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / L)); return Math.hypot(px - ax - (bx - ax) * u, py - ay - (by - ay) * u); }
export const plen = (P: Pt[]) => P.reduce((a, p, i) => i ? a + dist(P[i - 1], p) : 0, 0);
export function along(P: Pt[], d: number): (Pt & { dx: number }) | null { for (let i = 1; i < P.length; i++) { const L = dist(P[i - 1], P[i]); if (d <= L || i === P.length - 1) { const u = L ? Math.min(1, d / L) : 1; return { x: P[i - 1].x + (P[i].x - P[i - 1].x) * u, y: P[i - 1].y + (P[i].y - P[i - 1].y) * u, dx: P[i].x - P[i - 1].x }; } d -= L; } return P[0] ? { ...P[0], dx: 1 } : null; }
function shade(hex: string, k: number) { const n = parseInt(hex.slice(1), 16), f = (c: number) => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }

/** A pointing hand in ink and cream. Its fingertip is at x, y. */
function hand(g: CanvasRenderingContext2D, x: number, y: number, k: number) {
  g.save(); g.translate(x, y); g.scale(k, k); g.beginPath();
  g.moveTo(-3, 2); g.quadraticCurveTo(0, -3, 3, 2); g.lineTo(3, 13); g.lineTo(15, 16); g.quadraticCurveTo(19, 18, 18, 23); g.lineTo(15, 34); g.lineTo(-1, 34); g.lineTo(-11, 23); g.quadraticCurveTo(-13, 18, -8, 18); g.lineTo(-3, 22); g.closePath();
  g.lineJoin = 'round'; g.strokeStyle = '#0f1033'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#fff1d6'; g.fill(); g.restore();
}
