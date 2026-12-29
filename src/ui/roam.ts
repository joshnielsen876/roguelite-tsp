import { app, click } from '../app';
import * as audio from '../audio';
import { $, h, img } from './dom';
import { openSettings } from './settings';
import { litArt } from './time';

/** A place that the player can walk through. Distances are shares of the painting's width and height. */
export interface Stage { art: string; ratio: number; top: number; bottom: number; feet: number; person: number; from: number; to: number; outdoors?: boolean; rain?: boolean }
/** Something to walk up to: a person, a door or an object. */
export interface Spot {
  id: string; x: number; label: string;
  /** How far around x a click counts, as a share of the width. */
  wide?: number;
  body?: { art: string; h: number; flip?: boolean; feet?: number; front?: boolean };
  /** Height of the marker, as a share of the painting. */
  y?: number;
  news?: boolean; door?: boolean;
  act: () => void | Promise<void>;
}

const FRAMES: Record<string, { stand: string; walk: string[]; tall: number }> = {
  june: { stand: 'walk_june-0', walk: ['walk_june-1', 'walk_june-2', 'walk_june-3', 'walk_june-2'], tall: 716 },
  calvin: { stand: 'walk_a-0', walk: ['walk_a-1', 'walk_a-0'], tall: 720 }, dolores: { stand: 'walk_a-2', walk: ['walk_a-3', 'walk_a-2'], tall: 720 },
  arthur: { stand: 'walk_b-0', walk: ['walk_b-1', 'walk_b-0'], tall: 720 }, ingrid: { stand: 'walk_b-2', walk: ['walk_b-3', 'walk_b-2'], tall: 720 },
};

export class Roam {
  readonly el = h('main', { class: 'screen roam' });
  private world = h('div', { class: 'world' }); private me = h('div', { class: 'walker' }); private cue = h('button', { class: 'cue' }); private corner = h('div', { class: 'roam-corner' });
  private stage!: Stage; private spots: Spot[] = []; private x = .5; private goal: number | null = null; private then: Spot | null = null; private near: Spot | null = null;
  private keys = new Set<string>(); private face = 1; private gone = 0; private last = 0; private raf = 0; private W = 0; private H = 0; private S = 1; /** How many things are asking the player to stand still. */ private holds = 0; private moved = app.meta.seen.includes('walked'); private frame = '';
  private bodies = new Map<string, HTMLElement>();
  constructor(private who: () => string) {
    this.el.append(this.world, this.cue, this.corner);
    this.world.addEventListener('pointerdown', e => { if (e.button || this.busy) return; audio.unlock(); const x = (e.clientX - this.world.getBoundingClientRect().left) / this.W; const s = this.hit(x, (e.target as HTMLElement).closest<HTMLElement>('[data-spot]')?.dataset.spot); this.goTo(s ? this.beside(s) : x, s); });
    this.world.addEventListener('pointermove', e => { const x = (e.clientX - this.world.getBoundingClientRect().left) / this.W; this.world.style.cursor = this.hit(x, (e.target as HTMLElement).closest<HTMLElement>('[data-spot]')?.dataset.spot) ? 'pointer' : 'default'; });
    this.cue.addEventListener('click', e => { e.stopPropagation(); if (this.near) void this.use(this.near); });
  }
  private hit(x: number, id?: string) { return id ? this.spots.find(s => s.id === id) ?? null : this.spots.filter(s => !s.body && Math.abs(s.x - x) < (s.wide ?? .03)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] ?? null; }
  private beside(s: Spot) { if (!s.body) return s.x; const gap = this.stage.person * this.stage.ratio ** -1 * .42; return Math.max(this.stage.from, Math.min(this.stage.to, s.x + (this.x <= s.x ? -gap : gap))); }
  private goTo(x: number, s: Spot | null = null) { this.goal = Math.max(this.stage.from, Math.min(this.stage.to, x)); this.then = s; }

  /** Shows the walker. Call `enter` first. */
  open() { app.show(this.el); this.size(); addEventListener('resize', this.size); addEventListener('keydown', this.down); addEventListener('keyup', this.up); addEventListener('blur', this.lift); this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); if (import.meta.env.DEV || location.hash === '#test') (globalThis as Record<string, unknown>).roamTo = (id: string) => { const s = this.spots.find(q => q.id === id); if (!s || this.busy) return false; this.x = this.beside(s); void this.use(s); return true; }; app.leave = () => this.close(); }
  private close() { cancelAnimationFrame(this.raf); removeEventListener('resize', this.size); removeEventListener('keydown', this.down); removeEventListener('keyup', this.up); removeEventListener('blur', this.lift); }
  enter(stage: Stage, spots: Spot[], x: number, tools: HTMLElement[] = []) {
    this.stage = stage; this.spots = spots; this.x = x; this.goal = null; this.then = null; this.keys.clear(); this.bodies.clear(); this.frame = '';
    this.world.className = `world ${app.time}${stage.outdoors ? ' outdoors' : ''}`;
    this.world.replaceChildren(img(litArt(stage.art), 'stage'), ...spots.map(s => this.make(s)), this.me); if (stage.rain) this.world.append(h('div', { class: 'rain', 'aria-hidden': 'true' }));
    this.corner.replaceChildren(...tools, h('button', { class: 'quiet', onclick: click(() => openSettings()) }, 'Menu')); this.size(); this.place();
  }
  private get busy() { return this.holds > 0; }
  get at() { return this.x; }
  /** Keeps the player in place while a scene plays. */
  hold(on: boolean) { this.holds = Math.max(0, this.holds + (on ? 1 : -1)); this.last = performance.now(); if (this.stage) this.place(); }
  /** Hides the small figures of the two people whose portraits are on the screen. */
  cover(id: string | null) { this.me.classList.toggle('away', !!id); this.bodies.forEach((b, k) => b.classList.toggle('away', k === id)); }
  /** Somebody speaks while the player walks around. The words float over their head. */
  speak(id: string, words: string | null) { const el = this.bodies.get(id); el?.querySelector('.says')?.remove(); if (el && words) el.append(h('p', { class: 'says' }, words)); el?.classList.toggle('talking', !!words); }
  get free() { return this.el.isConnected && !this.busy && !$('.veil,.vn'); }
  /** Hangs up things that belong to the player. */
  dress(things: { id: string; art: string; x: number; y: number; h: number; label: string; act: () => void | Promise<unknown> }[]) {
    for (const t of things) { const i = img(t.art, 'keepsake'); i.style.cssText = `left:${t.x * 100}%;top:${t.y * 100}%;height:${t.h * 100}%`; i.setAttribute('data-spot', t.id); this.world.insertBefore(i, this.me); this.spots.push({ id: t.id, x: t.x, y: t.y - t.h, label: t.label, wide: .018, act: async () => { await t.act(); } }); }
  }
  /** Draws the people and markers again, after a talk has changed who has something to say. */
  refresh(spots: Spot[]) { this.spots = spots; this.bodies.forEach(b => b.remove()); this.bodies.clear(); spots.forEach(s => this.world.insertBefore(this.make(s), this.me)); this.size(); }
  private make(s: Spot) {
    const el = h('div', { class: `spot${s.body ? ' someone' : ''}${s.news ? ' news' : ''}${s.door ? ' door' : ''}${s.body?.front ? ' front' : ''}`, 'data-spot': s.id }, s.body ? img(s.body.art) : null, s.news ? h('span', { class: 'mark', 'aria-hidden': 'true' }, s.body ? '…' : '▼') : null);
    this.bodies.set(s.id, el); return el;
  }
  private size = () => {
    if (!this.stage) return; const g = this.stage, iw = g.ratio; this.S = Math.max(innerHeight / (g.bottom - g.top), innerWidth / iw); this.H = this.S; this.W = this.S * iw;
    const over = this.H * (g.bottom - g.top) - innerHeight; this.world.style.width = this.W + 'px'; this.world.style.height = this.H + 'px'; this.world.style.top = -g.top * this.H - Math.max(0, over) * .55 + 'px';
    for (const s of this.spots) { const el = this.bodies.get(s.id); if (!el) continue; const p = g.person * this.H * (s.body ? s.body.h / 716 : 0); el.style.left = s.x * 100 + '%'; el.style.bottom = (1 - (s.body ? s.body.feet ?? g.feet : s.y ?? g.feet - g.person * 1.25)) * this.H + 'px'; const i = $('img', el); if (i) { i.style.height = p + 'px'; i.style.transform = s.body!.flip ? 'scaleX(-1)' : ''; } }
    this.place();
  };
  private place() {
    const g = this.stage, F = FRAMES[this.who()] ?? FRAMES.june, step = Math.floor(this.gone / (g.person * .30)) % F.walk.length; const f = this.goal !== null || this.pushing() ? F.walk[step] : F.stand;
    if (f !== this.frame) { this.frame = f; let i = $(`img[data-f="${f}"]`, this.me); if (!i) { i = img(f); i.setAttribute('data-f', f); this.me.append(i); } this.me.querySelectorAll('img').forEach(q => { q.hidden = q !== i; }); }
    const tall = g.person * this.H; this.me.querySelectorAll('img').forEach(q => { q.style.height = tall * (q.naturalHeight || F.tall) / F.tall + 'px'; });
    this.me.style.left = this.x * 100 + '%'; this.me.style.bottom = (1 - g.feet - .012) * this.H + 'px'; this.me.style.transform = `translateX(-50%) scaleX(${this.face})`;
    const cam = Math.max(0, Math.min(this.W - innerWidth, this.x * this.W - innerWidth / 2)); this.world.style.transform = `translateX(${-cam}px)`;
    const near = this.spots.filter(s => Math.abs(s.x - this.x) < (s.body ? g.person / g.ratio * .75 : (s.wide ?? .03) + .012)).sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0] ?? null;
    if (near !== this.near) { this.near = near; if (near) this.cue.replaceChildren(h('kbd', {}, 'E'), near.label); }
    this.cue.hidden = !near || this.busy; if (near) { const top = near.body ? (near.body.feet ?? g.feet) - g.person * near.body.h / 716 : near.y ?? g.feet - g.person * 1.25; this.cue.style.left = Math.max(90, Math.min(innerWidth - 90, near.x * this.W - cam)) + 'px'; this.cue.style.top = Math.max(70, parseFloat(this.world.style.top) + top * this.H - (near.news ? 58 : 14)) + 'px'; }
  }
  private pushing() { return Number(this.keys.has('d') || this.keys.has('arrowright')) - Number(this.keys.has('a') || this.keys.has('arrowleft')); }
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick); const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; if (this.busy) return;
    const g = this.stage, push = this.pushing(), speed = g.person / g.ratio * 1.55; let d = 0;
    if (push) { this.goal = null; this.then = null; d = push * speed * dt; }
    else if (this.goal !== null) { const left = this.goal - this.x; d = Math.sign(left) * Math.min(Math.abs(left), speed * dt * (Math.abs(left) > .3 ? 1.5 : 1)); if (Math.abs(left) < 1e-4) { const s = this.then; this.goal = null; this.then = null; if (s) { if (s.body) this.face = Math.sign(s.x - this.x) || this.face; this.place(); void this.use(s); return; } } }
    if (d) { const was = Math.floor(this.gone / (g.person * .6)); this.x = Math.max(g.from, Math.min(g.to, this.x + d)); this.face = Math.sign(d); this.gone += Math.abs(d) * g.ratio; if (Math.floor(this.gone / (g.person * .6)) > was) audio.sound.step(); if (!this.moved && this.gone > g.person) { this.moved = true; app.seen('walked'); } }
    this.place(); this.el.classList.toggle('unmoved', !this.moved);
  };
  private async use(s: Spot) { if (this.busy) return; this.holds++; this.keys.clear(); this.goal = null; this.place(); if (s.body) this.cover(s.id); try { await s.act(); } finally { this.hold(false); this.cover(null); this.last = performance.now(); if (this.el.isConnected) this.place(); } }
  private down = (e: KeyboardEvent) => {
    if ($('.veil,.vn') || this.busy) return; const k = e.key.toLowerCase();
    if (['a', 'd', 'arrowleft', 'arrowright'].includes(k)) { this.keys.add(k); e.preventDefault(); }
    else if (['e', 'w', 'arrowup'].includes(k) || (['enter', ' '].includes(k) && !(e.target instanceof HTMLButtonElement))) { if (!e.repeat && this.near) { e.preventDefault(); if (this.near.body) this.face = Math.sign(this.near.x - this.x) || this.face; void this.use(this.near); } }
    else if (k === 'escape') openSettings();
  };
  private up = (e: KeyboardEvent) => { this.keys.delete(e.key.toLowerCase()); };
  private lift = () => this.keys.clear();
}
