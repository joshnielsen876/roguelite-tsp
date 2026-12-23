type Child = Node | string | number | false | null | undefined | Child[];
type Props = Record<string, unknown> & { class?: string; style?: string };
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'html') el.innerHTML = String(v); else el.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (c: Child) => { if (Array.isArray(c)) c.forEach(add); else if (c instanceof Node) el.append(c); else if (c !== null && c !== undefined && c !== false) el.append(String(c)); };
  add(kids); return el;
}
const BASE = import.meta.env.BASE_URL;
/** The one-page build fills this with addresses of images that it has already loaded. */
export const inline: Record<string, string> = {};
export const artUrl = (n: string) => inline[n] ?? `${BASE}art/${n}.webp`;
export const img = (n: string, cls = '', alt = '') => h('img', { src: artUrl(n), class: cls, alt, draggable: 'false' });
export const $ = <T extends HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
/** The town and the county are counted in blocks. Beyond the bridge it is all highway, and everybody counts miles. */
export const measure = { word: 'mile' as 'block' | 'mile' };
export const mi = (x: number, d = 1) => (Math.abs(x) < 0.05 ? '0' : measure.word === 'block' ? x.toFixed(1).replace(/\.0$/, '') : x.toFixed(d)).replace('-', '−');
/** A length with its unit, such as "12 blocks" or "4.5 miles". */
export const far = (x: number) => `${mi(x)} ${measure.word}${mi(x) === '1' ? '' : 's'}`;
/** Puts the unit of the day into a sentence that was written in miles. */
export const local = (s: string) => measure.word === 'block' ? s.replace(/\bmile(s?)\b/g, 'block$1') : s;
export const plural = (n: number, s: string, p = s + 's') => `${n} ${n === 1 ? s : p}`;
/** Attaches a tooltip that opens on hover, on keyboard focus, and on touch. */
let lastKey = false; addEventListener('keydown', e => { lastKey = e.key === 'Tab' || e.key.startsWith('Arrow'); }, true); addEventListener('pointerdown', () => { lastKey = false; }, true);
let tipEl: HTMLElement | null = null;
export function tip<T extends HTMLElement>(el: T, make: () => Node | string): T {
  const show = () => { hideTip(); if (!el.isConnected || [...document.querySelectorAll('.vn,.veil')].some(v => !v.contains(el))) return; tipEl = h('div', { class: 'tip', role: 'tooltip' }, make()); document.body.append(tipEl); const r = el.getBoundingClientRect(), t = tipEl.getBoundingClientRect(); const above = r.top > t.height + 14; if (el.closest('.legs')) { tipEl.style.left = r.left - t.width - 16 + 'px'; tipEl.style.top = Math.max(8, Math.min(innerHeight - t.height - 8, r.top - 12)) + 'px'; return; } tipEl.style.left = Math.max(8, Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2)) + 'px'; tipEl.style.top = (above ? r.top - t.height - 10 : Math.min(innerHeight - t.height - 8, r.bottom + 10)) + 'px'; };
  el.addEventListener('pointerenter', show); el.addEventListener('pointerleave', hideTip); el.addEventListener('focus', () => { if (el.matches(':focus-visible') && lastKey) show(); }); el.addEventListener('blur', hideTip); return el;
}
export function hideTip() { tipEl?.remove(); tipEl = null; }
export function toast(text: string, kind = '') { document.querySelectorAll('.toast').forEach(t => t.remove()); const t = h('div', { class: 'toast ' + kind, role: 'status' }, text); document.body.append(t); setTimeout(() => t.classList.add('gone'), 2600); setTimeout(() => t.remove(), 3000); }
