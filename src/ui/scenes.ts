import { app, click } from '../app';
import * as audio from '../audio';
import type { Stop } from '../core/types';
import { PERSON, slotsOf } from '../core/run';
import { CAST, CUSTOMER_ART, CUSTOMER_LINES } from '../data/cast';
import { REGULAR, type Gift, type Scene } from '../data/regulars';
import { $, h, img, mi, wait } from './dom';

export const cast = (id: string) => id === 'me' && app.run ? { ...CAST.me, name: PERSON[app.run.person].name.split(' ')[0], art: PERSON[app.run.person].art === 'rookie' ? CAST.me.art : [PERSON[app.run.person].art] } : id === 'me' ? CAST.me : CAST[id];
export const face = (id: string, f = 0) => { const a = cast(id).art; return a[Math.min(f, a.length - 1)] ?? a[0]; };
export function meet(id: string) { if (id === 'me' || app.meta.met.includes(id)) return; app.meta.met.push(id); if (app.meta.met.length >= 25) app.feat('rolodex'); }

/** Plays lines over a background, visual novel style. Resolves with the index of the chosen option, or -1 when there are no options. */
export function talk(o: { bg: string; lines: string[]; choices?: { text: string; note?: string; off?: string }[]; title?: string; keep?: boolean }): Promise<number> {
  return new Promise(res => {
    const back = document.activeElement as HTMLElement | null; const left = h('div', { class: 'actor left' }), right = h('div', { class: 'actor right' }), name = h('div', { class: 'who' }), text = h('p', { class: 'say' }), more = h('div', { class: 'more' }, 'Click or press Enter'), opts = h('div', { class: 'opts' });
    const box = h('div', { class: 'box' }, name, text, opts, more); const root = h('div', { class: 'vn', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title ?? 'Conversation' }, img(o.bg, 'vn-bg'), left, right, o.title ? h('h2', { class: 'vn-title' }, o.title) : null, box);
    let i = -1, typing = 0, full = '', done = false;
    const end = (r: number) => { if (done) return; done = true; clearInterval(typing); removeEventListener('keydown', key, true); root.classList.add('out'); setTimeout(() => root.remove(), 180); back?.focus?.(); res(r); };
    const put = (el: HTMLElement, art: string) => { const cur = $('img', el); if (cur?.getAttribute('data-a') === art) return; const n = img(art); n.setAttribute('data-a', art); el.replaceChildren(n); };
    const next = () => {
      if (typing) { clearInterval(typing); typing = 0; text.textContent = full; after(); return; }
      if (++i >= o.lines.length) { if (!o.choices) end(-1); return; }
      const raw = o.lines[i], mm = /^(\w+)(?::(\d))?:? ([\s\S]*)$/.exec(raw); let who = '', f = 0; full = raw;
      if (!raw.startsWith('(') && mm && (CAST[mm[1]])) { who = mm[1]; f = +(mm[2] ?? 0); full = mm[3]; }
      if (who) { meet(who); const c = cast(who); name.textContent = c.name; name.style.background = c.color; name.hidden = false; const el = who === 'me' ? left : right; put(el, face(who, f)); left.classList.toggle('dim', who !== 'me'); right.classList.toggle('dim', who === 'me'); } else { name.hidden = true; left.classList.add('dim'); right.classList.add('dim'); }
      text.classList.toggle('aside', !who); full = full.replace(/^\(([\s\S]*)\)$/, '$1'); more.hidden = true;
      if (!app.meta.opts.motion) { text.textContent = full; after(); return; }
      let k = 0; text.textContent = ''; typing = window.setInterval(() => { k += 2; text.textContent = full.slice(0, k); if (k >= full.length) { clearInterval(typing); typing = 0; after(); } }, 16);
    };
    const after = () => { if (i === o.lines.length - 1 && o.choices) { more.hidden = true; if (opts.childElementCount) return; opts.replaceChildren(...o.choices.map((c, k) => h('button', { disabled: !!c.off, onclick: click(e => { e.stopPropagation(); end(k); }) }, h('b', {}, c.text), c.off || c.note ? h('small', {}, c.off ?? c.note) : null))); ($('button:not([disabled])', opts))?.focus(); } else more.hidden = false; };
    const key = (e: KeyboardEvent) => { if (document.querySelector('.veil')) return; if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLButtonElement && opts.contains(e.target))) { e.preventDefault(); e.stopPropagation(); next(); } else if (e.key === 'Tab') { const b = [...opts.querySelectorAll<HTMLElement>('button:not([disabled])')]; e.preventDefault(); if (b.length) { const q = b.indexOf(document.activeElement as HTMLElement); b[(q + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); } } };
    root.addEventListener('click', () => { audio.unlock(); if (!(opts.childElementCount && !typing)) next(); }); addEventListener('keydown', key, true); document.body.append(root); put(left, face('me')); left.classList.add('dim'); next();
  });
}

/** Hands over a gift and returns a sentence that says what changed. */
export function give(g: Gift | undefined): string {
  const run = app.run; if (!g || !run) return ''; const out: string[] = [];
  if (g.lev) { const b = run.leverage; run.leverage = Math.max(0, Math.min(10, b + g.lev)); const d = run.leverage - b; if (d) out.push(`${d > 0 ? 'Gained' : 'Lost'} ${Math.abs(d)} Leverage.`); else if (g.lev > 0) out.push('You already hold 10 Leverage.'); }
  if (g.money) { run.money = Math.max(0, run.money + g.money); out.push(`${g.money > 0 ? 'Gained' : 'Paid'} $${Math.abs(g.money)}.`); }
  if (g.standing) { const top = PERSON[run.person].standing + 2, b = run.standing; run.standing = Math.min(top, b + g.standing); if (run.standing !== b) out.push(`${run.standing > b ? 'Gained' : 'Lost'} ${Math.abs(run.standing - b)} Standing.`); }
  if (g.drift) { const b = run.drift; run.drift = Math.max(0, b + g.drift); if (run.drift !== b) out.push(`Drift is now ${run.drift}.`); }
  if (g.favor) { if (run.favors.some(f => f.id === g.favor)) { run.leverage = Math.min(10, run.leverage + 2); out.push('You already have that favor, so you gained 2 Leverage.'); } else if (run.favors.length >= 3) { run.leverage = Math.min(10, run.leverage + 2); out.push('Three people already owe you, so you gained 2 Leverage.'); } else { run.favors.push({ id: g.favor, used: false }); out.push('Gained a favor.'); } }
  if (out.length) audio.sound.coin(); return out.join(' ');
}

export function nextScene(id: string): Scene | null {
  const r = REGULAR[id], seen = app.meta.flags; return r.scenes.find((s, i) => !seen[`${id}#${i}`] && (!s.needs || seen[s.needs])) ?? null;
}
let lastPop = 0;
/** Arriving at a door. Regulars can be visited, and everyone else says a line on the way past. Returns the miles spent. */
export async function doorScene(s: Stop, allowance: number): Promise<number> {
  const run = app.run!, meta = app.meta;
  if (!s.regular) {
    if (s.person === undefined || meta.opts.speed >= 6) return 0; const now = performance.now(); if (now - lastPop < 1500) return 0; lastPop = now;
    const L = CUSTOMER_LINES[s.person]; document.querySelectorAll('.pop').forEach(p => p.remove()); const el = h('div', { class: 'pop', 'aria-hidden': 'true' }, h('div', { class: 'pop-face' }, img(CUSTOMER_ART[s.person])), h('div', {}, h('b', {}, s.name), h('p', {}, L[(run.depth + s.id) % L.length]))); document.body.append(el); setTimeout(() => el.classList.add('gone'), 2300); setTimeout(() => el.remove(), 2600); return 0;
  }
  const r = REGULAR[s.regular], first = !meta.bond[r.id]; meet(r.id); await wait(250);
  const miles = run.person === 'arthur' ? 0 : r.miles * Math.max(.45, 1 - run.act * .13) * Math.min(1, allowance / 14);
  const k = await talk({ bg: r.bg, lines: [r.greet[Math.min(r.greet.length - 1, first ? 0 : 1 + ((meta.bond[r.id] + run.depth) % Math.max(1, r.greet.length - 1)))], `(${r.ask})`], choices: [{ text: r.stay, note: miles ? `Costs ${mi(miles)} miles` : 'Costs nothing. You are a good listener.' }, { text: r.leave, note: 'Costs nothing' }] });
  if (k !== 0) return 0;
  const sc = nextScene(r.id); const lines = sc ? sc.lines : [r.after[(meta.bond[r.id] ?? 0) % r.after.length]]; meta.bond[r.id] = (meta.bond[r.id] ?? 0) + 1;
  let gift: Gift = { lev: 1, ...(sc?.gift ?? {}) }; if (sc) { meta.flags[`${r.id}#${r.scenes.indexOf(sc)}`] = 1; if (sc.flag) meta.flags[sc.flag] = 1; }
  if (r.id === 'edna') { app.feat('coffee'); if (meta.bond.edna >= 10) { meta.flags.confidant = 1; app.feat('confidant'); } }
  const said = give(gift); await talk({ bg: r.bg, lines: [...lines, `(${[gift.text, said].filter(Boolean).join(' ')})`] }); app.save(); return miles;
}
export async function phoneScene(s: Stop) {
  const L = ['Pick up a pencil. {} just called. They want a brush, and they want it today. Your allowance already covers it.', 'It is me. {} heard you were in the neighborhood. Add them in and carry on.', '{} called. I said that you were practically at the door. Do not make a liar of me.'];
  await talk({ bg: 'bg_office', lines: ['marge:0 ' + L[app.run!.depth % L.length].replace('{}', s.name)] });
}
export { slotsOf };
