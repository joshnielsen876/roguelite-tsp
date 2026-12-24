import { app, click } from '../app';
import * as audio from '../audio';
import type { Stop } from '../core/types';
import { PERSON, slotsOf } from '../core/run';
import { CAST, CUSTOMER_ART, CUSTOMER_FIRST, CUSTOMER_LINES, TROUBLED } from '../data/cast';
import { REGULAR, type Gift, type Scene } from '../data/regulars';
import type { Line, Time } from '../data/script';
import { PHONE } from '../data/story';
import { $, far, h, img, wait } from './dom';
import { litArt, pie, supper } from './time';
import { LEVERAGE_CARD, SALES, lines as beats } from '../data/opening';
import { modal } from './settings';
import { firstPick } from './firstcase';

/** June before she has the job, in her own clothes and without a sample case. */
const ATHOME = [0, 1, 2].map(i => `junehome-${i}`);
export const cast = (id: string) => { if (id !== 'me') return CAST[id]; const p = PERSON[app.run?.person ?? app.meta.person] ?? PERSON.june; return { ...CAST.me, name: p.name.split(' ')[0], art: p.art !== 'rookie' ? [p.art] : app.meta.flags.opening || app.meta.runs ? CAST.me.art : ATHOME }; };
export const face = (id: string, f = 0) => { const a = cast(id).art; return a[Math.min(f, a.length - 1)] ?? a[0]; };
export function meet(id: string) { if (id === 'me' || id === 'buyer' || id === 'mother' || app.meta.met.includes(id)) return; app.meta.met.push(id); if (app.meta.met.length >= 25) app.feat('rolodex'); }

/** The first name of whoever the player is playing. */
const myName = () => PERSON[app.run?.person ?? app.meta.person]?.name.split(' ')[0] ?? 'June';
/** Fills in the words that depend on the day or on what the player has done. */
export const fill = (s: string) => s.replace(/\{(\w+)\}/g, (all, k: string) => k === 'name' ? myName() : k === 'supper' ? supper() : k === 'pie' ? pie() : words[k] ?? all);
export const words: Record<string, string> = {};
/** How long the voice rests after a character, in ticks. People breathe at commas and stop at full stops. */
const rest = (text: string, k: number) => { const c = text[k - 1], n = text[k]; if (n !== undefined && !/[\s”’)]/.test(n)) return 0; return /[.!?…]/.test(c) ? 16 : /[,;:]/.test(c) ? 7 : 0; };
interface TalkOptions { bg: string; lines: Line[]; choices?: { text: string; note?: string; off?: string }[]; title?: string; who?: string; time?: Time; /** Leaves the place behind the talk on the screen. */ over?: boolean }

/** Plays lines over a background, visual novel style. Resolves with the index of the chosen option, or -1 when there are no options. */
export function talk(o: TalkOptions): Promise<number> {
  return new Promise(res => {
    const back = document.activeElement as HTMLElement | null;
    const queue = o.lines.slice(), said: { who: string; text: string; face: number }[] = [];
    const left = h('div', { class: 'actor left' }), right = h('div', { class: 'actor right' });
    const name = h('div', { class: 'who' }), text = h('p', { class: 'say' }), more = h('div', { class: 'more', 'aria-hidden': 'true' }, '▼'), opts = h('div', { class: 'opts' });
    const box = h('div', { class: 'box' }, name, text, opts, more);
    // After a click with the mouse, the Enter key goes back to moving the talk along.
    const letGo = (e: MouseEvent) => { if (e.detail) (e.currentTarget as HTMLElement | null ?? backButton).blur(); };
    const quiet = (label: string, f: () => void) => h('button', { onclick: (e: MouseEvent) => { e.stopPropagation(); f(); letGo(e); } }, label);
    /** Which earlier line is on the screen, or -1 when it is the newest one. */
    let view = -1; const backButton = h('button', { disabled: true, title: 'Left arrow key', onclick: (e: MouseEvent) => { e.stopPropagation(); turn(-1); letGo(e); } }, 'Back');
    const tools = h('div', { class: 'vn-tools' }, backButton, quiet('Everything so far', () => look()), quiet('Skip', () => skip()));
    const root = h('div', { class: 'vn' + (o.over ? ' over' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title ?? 'Conversation' }, o.over ? null : img(litArt(o.bg, o.time), 'vn-bg'), left, right, o.title ? h('h2', { class: 'vn-title' }, o.title) : null, tools, box);
    let typing = 0, full = '', done = false, log: HTMLElement | null = null;

    const end = (r: number) => { if (done) return; done = true; clearInterval(typing); removeEventListener('keydown', key, true); root.classList.add('out'); setTimeout(() => root.remove(), 180); back?.focus?.(); res(r); };
    const put = (el: HTMLElement, art: string) => { if ($('img', el)?.getAttribute('data-a') === art) return; const n = img(art); n.setAttribute('data-a', art); el.replaceChildren(n); };
    const parse = (raw: string) => {
      const m = /^(\w+)(?::(\d))?:? ([\s\S]*)$/.exec(raw), who = !raw.startsWith('(') && m && CAST[m[1]] ? m[1] : '';
      return { who, face: +(who && m![2] || 0), text: fill(who ? m![3] : raw.replace(/^\(([\s\S]*)\)$/, '$1')) };
    };
    /** Puts a line that has already been said on the screen. */
    const paint = (l: { who: string; text: string; face: number }) => {
      if (l.who) { const c = cast(l.who); name.textContent = c.name; name.style.background = c.color; put(l.who === 'me' ? left : right, face(l.who, l.face)); left.classList.toggle('dim', l.who !== 'me'); right.classList.toggle('dim', l.who === 'me'); }
      name.hidden = !l.who; text.classList.toggle('aside', !l.who); text.textContent = l.text;
    };
    /** Goes back to read a line again, or forward to where the talk was. */
    const turn = (d: number) => {
      if (log) return; if (typing) finishLine(); const at = (view < 0 ? said.length - 1 : view) + d; if (at < 0 || at >= said.length) return;
      view = at === said.length - 1 ? -1 : at; paint(said[at]); const past = view >= 0; box.classList.toggle('past', past); opts.hidden = past; more.hidden = !past && !!opts.childElementCount; backButton.disabled = at === 0;
      if (past) audio.sound.page(); else $('button:not([disabled])', opts)?.focus();
    };
    const finishLine = () => { clearInterval(typing); typing = 0; text.textContent = full; after(); };
    const next = () => {
      if (view >= 0) return turn(1);
      if (typing) return finishLine();
      if (opts.childElementCount) return;
      const raw = queue.shift();
      if (raw === undefined) { if (!o.choices) end(-1); return; }
      if (typeof raw !== 'string') { queue.unshift(raw); return after(); }
      const l = parse(raw); full = l.text; said.push({ who: l.who, text: full, face: l.face }); backButton.disabled = said.length < 2;
      if (l.who) {
        meet(l.who); const c = cast(l.who); name.textContent = c.name; name.style.background = c.color;
        put(l.who === 'me' ? left : right, face(l.who, l.face)); left.classList.toggle('dim', l.who !== 'me'); right.classList.toggle('dim', l.who === 'me');
      }
      name.hidden = !l.who; text.classList.toggle('aside', !l.who); more.hidden = true;
      if (!app.meta.opts.motion) return finishLine();
      let k = 0, hold = 0; text.textContent = '';
      typing = window.setInterval(() => { if (hold-- > 0) return; text.textContent = full.slice(0, ++k); hold = rest(full, k); if (k >= full.length) finishLine(); }, 18);
    };
    const offer = (buttons: HTMLElement[]) => { more.hidden = true; if (opts.childElementCount) return; opts.replaceChildren(...buttons); ($('button:not([disabled])', opts))?.focus(); };
    const after = () => {
      const up = queue[0];
      if (up && typeof up !== 'string') {
        opts.classList.add('replies');
        offer(up.pick.map(p => h('button', { onclick: click(e => { e.stopPropagation(); queue.shift(); queue.unshift(...p.then); said.push({ who: 'me', text: p.say, face: 0 }); opts.replaceChildren(); opts.classList.remove('replies'); put(left, face('me')); next(); }) }, p.say)));
      } else if (!queue.length && o.choices) offer(o.choices.map((c, k) => h('button', { disabled: !!c.off, onclick: click(e => { e.stopPropagation(); end(k); }) }, h('b', {}, c.text), c.off || c.note ? h('small', {}, c.off ?? c.note) : null)));
      else more.hidden = false;
    };
    /** Jumps to the end, or to the last line when a decision is waiting there. */
    const skip = () => { while (view >= 0) turn(1); if (!o.choices) return end(-1); const last = queue.filter(l => typeof l === 'string').pop(); clearInterval(typing); typing = 0; if (last) { opts.replaceChildren(); opts.classList.remove('replies'); queue.splice(0, queue.length, last); next(); } if (typing) finishLine(); };
    const look = () => {
      if (log) { log.remove(); log = null; return; }
      log = h('div', { class: 'vn-log', onclick: (e: Event) => e.stopPropagation() }, said.map(s => h('p', { class: s.who ? '' : 'aside' }, s.who ? h('b', {}, cast(s.who).name.split(' ')[0]) : null, s.text)));
      root.append(log); log.scrollTop = log.scrollHeight;
    };
    const key = (e: KeyboardEvent) => {
      if (document.querySelector('.veil')) return; const target = e.target as HTMLElement, onButton = target instanceof HTMLButtonElement && root.contains(target);
      if (e.key === 'Escape' && log) { e.stopPropagation(); look(); }
      else if ((e.key === 'Enter' || e.key === ' ') && !onButton) { e.preventDefault(); e.stopPropagation(); if (log) look(); else next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); turn(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); if (view >= 0) turn(1); }
      else if (e.key === 'Tab') { const b = [...root.querySelectorAll<HTMLElement>('button:not([disabled])')].sort((p, q) => +opts.contains(q) - +opts.contains(p)); e.preventDefault(); const q = b.indexOf(document.activeElement as HTMLElement); b[(q + (e.shiftKey ? -1 : 1) + b.length) % b.length]?.focus(); }
    };
    root.addEventListener('click', () => { audio.unlock(); if (log) look(); else next(); });
    addEventListener('keydown', key, true); document.body.append(root); (document.activeElement as HTMLElement | null)?.blur(); if (!o.over && !o.lines.every(l => typeof l === 'string' && l.startsWith('('))) { put(left, face('me')); left.classList.add('dim'); } if (o.who) put(right, face(o.who)); next();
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
  const r = REGULAR[id], seen = app.meta.flags; 
  // A scene that was waiting for something else to happen comes first, once it has happened.
  const left = r.scenes.filter((s, i) => !seen[`${id}#${i}`] && (!s.needs || s.needs.split(' ').every(k => seen[k]))); return left.find(s => s.needs) ?? left[0] ?? null;
}
let lastPop = 0;
/** Which of the townspeople buys the first thing that the player sells. */
export const FIRST_BUYER = 2;
/** The first house of the first day. The player makes the sale by hand, once. */
async function firstSale(s: Stop) {
  CAST.buyer.name = `Mrs. ${s.name}`; app.meta.flags.sale = 1; await wait(250);
  await talk({ bg: 'bg_porch', lines: beats(SALES[firstPick()].beats) }); audio.sound.coin(); app.save();
}
/** Explains Leverage on a card, the first time that the player has any. */
export async function firstLeverage() {
  if (!app.run || app.run.leverage <= 0 || app.meta.runs > 1 || app.seen('intro-leverage')) return;
  await card('ic_f-8', LEVERAGE_CARD.name, LEVERAGE_CARD.text); app.save();
}
/** A card that says one new thing. Resolves when the player has read it. */
export const card = (icon: string, name: string, text: string, button = 'All right') => new Promise<void>(r => { audio.sound.win(); modal('intro', close => [img(icon, 'intro-art'), h('h2', {}, name), h('p', {}, text), h('button', { class: 'primary', 'data-first': true, onclick: click(() => { close(); r(); }) }, button)], false); });
/** Arriving at a door. Regulars can be visited, and everyone else says a line on the way past. Returns the miles spent. */
export async function doorScene(s: Stop, allowance: number): Promise<number> {
  const run = app.run!, meta = app.meta;
  if (!s.regular) {
    if (s.person === undefined) return 0;
    if (!meta.flags.sale && meta.runs <= 1 && !run.act) { if (s.person === FIRST_BUYER) await firstSale(s); return 0; }
    if (meta.opts.speed >= 6) return 0; const now = performance.now(); if (now - lastPop < 1500) return 0; lastPop = now;
    // The first time, people say why they sent a card. After that they talk about whatever is going on.
    const known = 'cust' + s.person, n = meta.flags[known] ?? 0, day = (meta.flags.days ?? 0) + 1, L = CUSTOMER_LINES[s.person].slice(0, meta.flags.later ? undefined : TROUBLED), line = n ? L[(n - 1) % L.length] : CUSTOMER_FIRST[s.person]; 
    // An order takes a few days to arrive, so nobody talks about it the next morning.
    if (n && day - (meta.flags[known + 'day'] ?? -9) < 3) return 0; meta.flags[known] = n + 1; meta.flags[known + 'day'] = day;
    document.querySelectorAll('.pop').forEach(p => p.remove()); const el = h('div', { class: 'pop', 'aria-hidden': 'true' }, h('div', { class: 'pop-face' }, img(CUSTOMER_ART[s.person])), h('div', {}, h('b', {}, s.name), h('p', {}, line))); document.body.append(el); const hold = 1500 + line.length * 28; setTimeout(() => el.classList.add('gone'), hold); setTimeout(() => el.remove(), hold + 300); return 0;
  }
  const r = REGULAR[s.regular], first = !meta.bond[r.id]; meet(r.id); await wait(250);
  const cost = r.miles * Math.max(.45, 1 - run.act * .13) * Math.min(1, allowance / 14), miles = run.person === 'arthur' ? 0 : run.act ? cost : Math.ceil(cost);
  const k = await talk({ bg: r.bg, lines: [r.greet[Math.min(r.greet.length - 1, first ? 0 : 1 + ((meta.bond[r.id] + run.depth) % Math.max(1, r.greet.length - 1)))], `(${r.ask})`], choices: [{ text: r.stay, note: miles ? `Adds ${far(miles)} to today` : 'Costs nothing. You are a good listener.' }, { text: r.leave, note: 'Adds nothing' }] });
  if (k !== 0) return 0;
  const sc = nextScene(r.id); const lines = sc ? sc.lines : r.after[(meta.bond[r.id] ?? 0) % r.after.length]; meta.bond[r.id] = (meta.bond[r.id] ?? 0) + 1;
  let gift: Gift = { lev: 1, ...(sc?.gift ?? {}) }; if (sc) { meta.flags[`${r.id}#${r.scenes.indexOf(sc)}`] = 1; if (sc.flag) meta.flags[sc.flag] = 1; }
  if (r.id === 'edna') { app.feat('coffee'); if (meta.bond.edna >= 10) { meta.flags.confidant = 1; app.feat('confidant'); } }
  if (r.id === 'gerald') meta.flags.sawgerald = 1;
  const said = give(gift); await talk({ bg: r.bg, who: r.id, time: sc?.time, lines: [...lines, `(${[gift.text, said].filter(Boolean).join(' ')})`] }); app.save(); await firstLeverage(); return miles;
}
export async function phoneScene(s: Stop) {
  const lines = PHONE[app.run!.depth % PHONE.length].map(l => typeof l === 'string' ? l.replaceAll('{customer}', s.name) : l);
  await talk({ bg: 'bg_office', lines });
}
export { slotsOf };
