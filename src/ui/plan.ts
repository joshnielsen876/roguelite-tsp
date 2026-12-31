import { app, click } from '../app';
import * as audio from '../audio';
import { allowanceOf, graceOf, kitOf, nodeOf, PERSON, ringPhone, settle, skipsOf, useFavor, type Settlement } from '../core/run';
import { earnings, evaluate, lateFees, type Kit } from '../core/evaluate';
import { bestRoute, nearestDoor, search } from '../core/solver';
import { Rng } from '../core/rng';
import { matrix, type Matrix } from '../core/territory';
import type { Evaluation } from '../core/types';
import { FAVOR, PRODUCT, VEHICLE } from '../data/products';
import { AUDIT, caseRow, COND, describe, favorCard, topBar } from './bits';
import { $, far, h, hideTip, img, local, measure, mi, plural, tip, toast, wait } from './dom';
import { bestChange, betterDay, keepingPromises, reviewCopy, reviewRoute, swapped, type Outcome, type ReviewRoute } from '../core/advice';
import { BET, lines as beats } from '../data/opening';
import { along, HOOD_COLORS, beside, MapView, plen, preload } from './map';
import { modal } from './settings';
import { card, doorScene, firstLeverage, phoneScene, talk } from './scenes';
import { hourOfWalk } from './time';

const FACES_LEFT = new Set(['sedan', 'duster', 'ferry', 'rocket']);
const RIDE_ART: Record<string, string> = { bicycle: 'ic_e-9', moped: 'ic_e-10', sedan: 'ic_e-11', milk: 'ic_f-0', duster: 'ic_f-1', tube: 'ic_f-2', ferry: 'ic_f-3', coat: 'ic_f-4', rocket: 'ic_f-5', ajar: 'ic_f-6' };

/** The heart of the game: plan a route on the map, set out, and settle the bill. */
export async function planScreen(onDone: (s: Settlement, ev: Evaluation) => void) {
  const run = app.run!, t = run.t!, node = nodeOf(run), meta = app.meta;
  let m: Matrix = matrix(t), ev!: Evaluation, busy = false, paused = false, sel = -1, favor: { id: string; step: number; a?: number } | null = null;
  // The first map shows only the doors and the thread. Everything else arrives when there is a reason for it.
  const novice = meta.runs <= 1 && !run.act && !run.circuit, firstMap = novice && run.records.length === 0;
  // Dutch explains this one at supper, so it is not here until the player has sat down with him.
  const canNear = !!meta.flags['chat:dutch#0'];
  const undo: string[] = [], redo: string[] = []; const aids = { tidy: 2, opinion: 1 };
  const report = h('aside', { class: 'report', 'aria-label': 'Today’s walk' });
  const mv = new MapView(() => { const u = parseFloat(getComputedStyle(document.documentElement).fontSize), tall = innerWidth <= 900 && innerHeight > innerWidth; return { l: u, t: u * 6.4, r: tall ? u : beside(report, u), b: u * (tall ? 25 : 9.2) }; }, () => report); mv.motion = meta.opts.motion; mv.crowRides = !!VEHICLE[run.vehicle].crow;
  await preload([...Array.from({ length: 12 }, (_, i) => `map_a-${i}`), ...Array.from({ length: 12 }, (_, i) => `map_b-${i}`), ...Array.from({ length: 6 }, (_, i) => `pawns-${i}`), ...(RIDE_ART[run.vehicle] ? [RIDE_ART[run.vehicle]] : [])]);
  mv.set(t, m); if (run.walked) { app.time = hourOfWalk(run.walked, t.stops.length); mv.sun = Math.max(0, 1 - Math.max(0, run.walked / t.stops.length - .45) * 1.9); }
  const snap = () => JSON.stringify({ t: run.t, route: run.route, lev: run.leverage, drift: run.drift, fav: run.favors, wager: run.wager, used: run.used });
  const push = () => { undo.push(snap()); if (undo.length > 80) undo.shift(); redo.length = 0; };
  const restore = (s: string) => { const o = JSON.parse(s); const T = run.t!; Object.keys(T).forEach(k => delete (T as never)[k]); Object.assign(T, o.t); run.route = o.route; run.leverage = o.lev; run.drift = o.drift; run.favors = o.fav; run.wager = o.wager; run.used = o.used; m = matrix(t); mv.set(t, m); sel = -1; favor = null; refresh(); };
  const doUndo = () => { if (busy || !undo.length) return; redo.push(snap()); restore(undo.pop()!); audio.sound.remove(); };
  const doRedo = () => { if (busy || !redo.length) return; undo.push(snap()); restore(redo.pop()!); audio.sound.add(3); };
  const edit = (route: number[]) => { push(); run.route = route; refresh(); };

  /* ---- Panels ---- */
  const top = h('div', { class: 'hud-top' }), bottom = h('div', { class: 'hud-bottom' }), hint = h('div', { class: 'hint', 'aria-live': 'polite' });
  const title = h('div', { class: 'terr' }, h('h1', {}, t.name), h('div', { class: 'conds' }));
  const root = h('main', { class: `screen plan act${run.act}${firstMap ? ' first' : ''}` }, mv.el, top, title, report, bottom, hint);
  app.show(root); mv.start(); audio.playTune('a' + run.act); audio.ambience(run.act < 3 ? 'birds' : null);
  const chips = $('.conds', title);
  const chip = (name: string, text: string, icon: string, cls = '') => tip(h('span', { class: 'chip ' + cls, tabindex: 0 }, img(icon), name), () => h('div', { class: 'tipbox' }, h('b', {}, name), h('p', {}, local(text))));
  if (t.audit) chips.append(chip(AUDIT[t.audit].name === t.name ? 'Audit rule' : AUDIT[t.audit].name, AUDIT[t.audit].text, 'ic_d-7', 'hot'));
  for (const c of t.conds) chips.append(chip(COND[c].name, c === 'expansion' ? `${COND.expansion.text} Here, each trip adds ${(t.growth * 100).toFixed(1)}%.` : COND[c].text, COND[c].icon));

  const allowance = () => allowanceOf(run, ev.allowPct);
  const ready = () => ev.missing.length <= skipsOf(run) && run.route.length > 0;
  function refresh() {
    hideTip(); run.route = run.route.filter(i => !t.stops[i]?.waived); ev = evaluate(t, m, kitOf(run), run.route);
    mv.ev = ev; mv.order = run.route; mv.walked = run.walked; mv.selected = sel; mv.showChords = run.products.some(p => PRODUCT[p.id].tag === 'cross' || p.id === 'hearth'); mv.doneIds = new Set(run.route.slice(0, run.walked));
    mv.targets = null; if (favor) { const f = FAVOR[favor.id]; mv.targets = f.id === 'depot' ? [0] : favor.step && f.target !== 'two' ? null : t.stops.filter(s => s.kind !== 'depot' && !s.waived && s.id !== favor!.a && !mv.doneIds.has(s.id)).map(s => s.id); }
    top.replaceChildren(topBar(run)); drawReport(); drawBottom(); drawHint(); teach(); app.save();
  }
  /** Acts out the next move for a new player, and stops as soon as they have done it themselves. */
  function teach() {
    mv.coach = null; if (busy || run.walked || meta.seen.includes('did-drag') && !firstMap) return; const now = performance.now();
    if (firstMap && run.route.length < 2 && ev.missing.length) {
      const last = mv.pos(run.route[run.route.length - 1] ?? 0), id = ev.missing.slice().sort((a, b) => Math.hypot(mv.pos(a).x - last.x, mv.pos(a).y - last.y) - Math.hypot(mv.pos(b).x - last.x, mv.pos(b).y - last.y))[0]; mv.coach = { from: last, to: mv.pos(id), drag: false, t0: now };
    } else if (!meta.seen.includes('did-drag') && !ev.missing.length && run.route.length > 3 && meta.runs <= 2) {
      const base = ev.total, tried = (o: number[]) => evaluate(t, m, kitOf(run), o, false).total; let win = base * .97, move: { leg: number; id: number } | null = null;
      run.route.forEach((id, i) => { const rest = run.route.filter(x => x !== id); for (let k = 0; k <= rest.length; k++) { if (k === i) continue; const c = tried([...rest.slice(0, k), id, ...rest.slice(k)]); if (c < win) { win = c; move = { leg: k < i ? k : k + 1, id }; } } });
      const mm = move as { leg: number; id: number } | null; if (mm) { const P = mv.legPath(mm.leg); mv.coach = { from: along(P, plen(P) / 2) ?? P[0], to: mv.pos(mm.id), drag: true, t0: now }; }
    }
  }
  function drawHint() {
    const left = ev.missing.length, f = favor && FAVOR[favor.id];
    hint.className = 'hint' + (f ? ' favor' : sel > 0 || run.walked ? '' : ' none'); hint.textContent = f ? f.hint[favor!.step] + ' Press Escape to put the favor away.' : sel > 0 ? `${t.stops[sel].name} is selected. Click another house to swap the two, click on a street in your route to move it there, or click it again to take it off.`
      : run.walked ? 'You can change the rest of your route, and then carry on.' : novice || left ? '' : '';
  }
  function drawReport() {
    const al = allowance(), tot = ev.total + run.visitMiles, pct = run.route.length ? tot / al : 0, over = tot > al * (1 + graceOf(run)) + 1e-6, full = ev.missing.length <= skipsOf(run);
    const save = (l: Evaluation['legs'][number]) => l.steps.reduce((s, x) => s + (x.src === 'toll' ? 0 : x.delta), 0);
    const rows = ev.legs.map((l, k) => { if (!run.route.length) return null; const to = t.stops[l.to], sv = save(l);
      const li = h('li', { class: (k < run.walked ? 'done' : '') + (l.ride ? ' ride' : ''), 'data-leg': k, tabindex: 0 }, h('span', { class: 'num', style: to.hood >= 0 ? `background:${HOOD_COLORS[to.hood % 5]}` : '' }, l.to ? k + 1 : '⌂'), h('span', { class: 'nm' }, l.to ? to.name : 'Home'), l.ride ? img(VEHICLE[run.vehicle].icon, 'veh') : null, h('span', { class: 'cost' + (sv > .04 ? ' worse' : '') }, Math.abs(sv) > .04 && !firstMap ? h('s', {}, mi(l.len + l.toll)) : null, mi(l.cost)));
      li.addEventListener('pointerenter', () => { mv.hoverLeg = k; }); li.addEventListener('pointerleave', () => { mv.hoverLeg = -1; });
      return tip(li, () => h('div', { class: 'tipbox bill' }, h('b', {}, `${t.stops[l.from].name} to ${t.stops[l.to].name}`), line('Distance', l.len), l.steps.map(s => line(describe(s.src, run), s.delta, true)), line('What counts today', l.cost, false, 'sum')));
    });
    report.replaceChildren(...[
      h('div', { class: 'rep-head' }, h('h2', {}, 'Today’s walk')),
      tip(h('div', { class: 'gauge ' + (!run.route.length ? '' : over ? 'over' : pct > .92 ? 'near' : 'under') }, h('div', { class: 'big' }, h('b', {}, mi(tot)), h('span', {}, ` of ${far(al)}`)), h('div', { class: 'bar' }, h('i', { style: `width:${Math.min(100, pct * 100)}%` }), h('u', {})),
        over && run.route.length && !firstMap ? h('div', { class: 'lose', 'aria-label': 'This route would cost you Standing' }, Array.from({ length: Math.min(3, Math.ceil((tot / al - 1) * 10 - 1e-6)) }, () => img('ic_f-9'))) : null, h('small', {}, !run.route.length ? 'This is your limit for today.' : over ? `${far(tot - al)} over the limit` : full ? `${far(al - tot)} to spare` : `${plural(ev.missing.length, 'more house')} to go`)), () => h('div', { class: 'tipbox' }, h('b', {}, 'Going over the limit'), h('p', {}, firstMap ? 'Nothing happens today, because it is your first day. Tomorrow it starts to count.' : 'Up to 10% over costs 1 Standing. Up to 20% over costs 2. Anything more costs 3.'))),
      h('ol', { class: 'legs' }, rows),
      ev.extra.length || run.visitMiles ? h('div', { class: 'extras' }, ev.extra.map(x => line(describe(x.src, run), x.delta, true)), run.visitMiles ? line('Time spent visiting', run.visitMiles, true) : null) : null,
      wagerBox(),
      h('div', { class: 'go' }, h('button', { class: 'primary big' + (novice && ready() && !busy && !run.walked && !over && !mv.coach ? ' pulse' : ''), disabled: !ready() || busy, onclick: click(() => void walk()) }, run.walked ? 'Carry on' : 'Set out')),
    ].filter(x => x !== null));
    const list = $('.legs', report); list.scrollTop = run.walked ? Math.max(0, (run.walked - 3) * 26) : list.scrollHeight;
  }
  function line(name: string, d: number, sign = false, cls = '') { return h('div', { class: `line ${cls} ${sign ? d < 0 ? 'good' : 'bad' : ''}` }, h('span', {}, name), h('span', {}, (sign && d > 0 ? '+' : '') + mi(d, 2))); }
  function wagerBox() {
    if (run.walked || novice || !meta.flags.bet) return null;
    return tip(h('div', { class: 'wager' }, h('span', {}, 'Dutch’s bet'), h('div', { class: 'seg' }, ['No', '$5', '$11'].map((x, i) => h('button', { 'aria-pressed': String(run.wager === i), onclick: click(() => { push(); run.wager = i; refresh(); }) }, x)))), () => h('div', { class: 'tipbox' }, h('b', {}, 'Dutch’s bet'), h('p', {}, 'Your limit goes down for today, by 6% for $5 or by 12% for $11. If you stay within the lower limit, Dutch pays you. If you go over it, you lose Standing as usual.')));
  }
  function drawBottom() {
    const c = caseRow(run); c.addEventListener('reorder', () => refresh());
    const fav = h('div', { class: 'favors' }, [0, 1, 2].map(i => { const f = run.favors[i]; if (!f) return h('button', { class: 'fav empty', disabled: true, 'aria-label': 'No favor' }); const d = FAVOR[f.id]; const b = h('button', { class: 'fav' + (f.used ? ' used' : '') + (favor?.id === f.id ? ' on' : '') + (d.cosmic ? ' cosmic' : ''), 'aria-label': d.name, 'aria-disabled': String(f.used || run.leverage < d.cost), onclick: click(() => pickFavor(f.id)) }, img(d.icon), h('i', {}, d.cost)); return tip(b, () => favorCard(f.id)); }));
    const aid = (id: string, name: string, icon: string, n: string, text: string, f: () => void, off = false) => tip(h('button', { class: 'aid', disabled: off, 'aria-label': name, onclick: click(f) }, h('span', { class: 'mug' }, img(icon)), h('span', {}, name), n ? h('i', {}, n) : null), () => h('div', { class: 'tipbox' }, h('b', {}, name), h('p', {}, text)));
    bottom.replaceChildren(
      ...[firstMap ? null : h('div', { class: 'tray' }, h('label', {}, 'Sample case'), c), run.favors.length ? h('div', { class: 'tray' }, h('label', {}, 'Favors'), fav) : null].filter(x => x !== null),
      h('div', { class: 'tray aids' }, !canNear ? null : h('label', {}, 'Help'), h('div', { class: 'aidrow' + (meta.unlocked.includes('tidy') || meta.unlocked.includes('opinion') ? ' many' : '') },
        !canNear ? null : aid('near', 'Nearest Door', 'dutch-0', '', 'Dutch’s way. It finishes your route by always going to the closest house that is left. Check the end of it, because that is where it goes wrong.', () => { edit(nearestDoor(t, m, run.route)); audio.sound.add(4); }, !ev.missing.length),
        meta.unlocked.includes('tidy') ? aid('tidy', 'Tidy Up', 'finch-0', aids.tidy + '', 'Miss Finch’s habit. It makes the single best improvement to your route.', tidy, !aids.tidy || run.route.length < 3) : null,
        meta.unlocked.includes('opinion') ? aid('opinion', 'Second Opinion', 'priya-0', aids.opinion + '', 'Miss Gokhale’s surveyors compare your route with the best one that they can find.', opinion, !aids.opinion || !ready()) : null,
        h('div', { class: 'pair' }, h('button', { class: 'aid mini', disabled: !undo.length, onclick: click(doUndo) }, 'Undo'), h('button', { class: 'aid mini', disabled: run.route.length <= run.walked, onclick: click(() => { sel = -1; edit(run.route.slice(0, run.walked)); }) }, 'Clear')))));
  }
  function tidy() { const base = run.route, c = (o: number[]) => evaluate(t, m, kitOf(run), o, false).total; let b = base, bc = c(base); const fix = run.walked; const n = base.length;
    const tryR = (q: number[]) => { const v = c(q); if (v < bc - 1e-6) { bc = v; b = q; } };
    for (let i = fix; i < n - 1; i++) for (let j = i + 1; j < n; j++) tryR([...base.slice(0, i), ...base.slice(i, j + 1).reverse(), ...base.slice(j + 1)]);
    for (let i = fix; i < n; i++) for (let j = fix; j < n; j++) if (i !== j) { const q = base.slice(), [x] = q.splice(i, 1); q.splice(j, 0, x); tryR(q); }
    if (b === base) toast('Miss Finch finds nothing to tidy. She is almost smiling.'); else { const sv = c(base) - bc; aids.tidy--; edit(b); toast(`Tidied. The route is ${far(sv)} shorter.`, 'good'); audio.sound.win(); } }
  function opinion() { const b = bestRoute(t, m, kitOf(run), 5, undefined, run.route.slice(0, run.walked)); const d = ev.total - Math.min(b.cost, ev.total); aids.opinion--; drawBottom(); toast(d < .05 ? 'Miss Gokhale’s surveyors cannot find a shorter route. She has checked twice.' : `Miss Gokhale says that there is a route that is ${far(d)} shorter. She will not say where.`); }
  function pickFavor(id: string) {
    const f = FAVOR[id], held = run.favors.find(x => x.id === id)!; if (busy) return; if (favor?.id === id) { favor = null; mv.foldLine = null; refresh(); return; }
    if (held.used) { toast('You have already asked for that today.'); return; } if (run.leverage < f.cost) { toast(`${f.name} costs ${f.cost} Leverage, and you hold ${run.leverage}.`); return; }
    if (f.target === 'none') { applyFavor(id); return; } favor = { id, step: 0 }; sel = -1; refresh();
  }
  function applyFavor(id: string, a?: number, p?: { x: number; y: number; stop?: number }) {
    const before = snap(), was = ev.total, err = useFavor(run, id, a, p); if (err) { toast(err, 'bad'); audio.sound.bad(); restore(before); return; }
    undo.push(before); redo.length = 0; favor = null; mv.foldLine = null; m = matrix(t); mv.set(t, m); refresh(); if (FAVOR[id].cosmic) { app.feat('cosmic'); audio.sound.cosmic(); if (meta.opts.motion) { root.classList.add('shake'); setTimeout(() => root.classList.remove('shake'), 500); } } else audio.sound.win();
    if (run.drift >= 8) app.feat('drift'); if (run.route.length > 1 && was - ev.total > .05) toast(`${FAVOR[id].name}: your route is ${far(was - ev.total)} shorter.`, 'good');
  }

  /* ---- Map input ---- */
  let down: { x: number; y: number; stop: number; leg: number } | null = null;
  const xy = (e: PointerEvent | MouseEvent) => { const r = mv.el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  mv.el.addEventListener('pointerdown', e => { audio.unlock(); if (busy || e.button) return; const p = xy(e); down = { ...p, stop: mv.stopAt(p.x, p.y), leg: -1 }; if (down.stop < 0 && !favor) down.leg = mv.legAt(p.x, p.y); mv.el.setPointerCapture(e.pointerId); });
  mv.el.addEventListener('pointermove', e => {
    if (busy) return; const p = xy(e), s = mv.stopAt(p.x, p.y);
    if (down && down.leg >= 0 && Math.hypot(p.x - down.x, p.y - down.y) > 8) { mv.drag = { leg: down.leg, x: p.x, y: p.y, over: s > 0 ? s : -1 }; return; }
    mv.hover = s; mv.hoverLeg = s < 0 && !favor ? mv.legAt(p.x, p.y) : -1; mv.el.style.cursor = s >= 0 || mv.hoverLeg >= 0 || favor?.step ? 'pointer' : 'default';
    if (favor?.id === 'fold' && favor.step === 1) { const w = mv.world(p.x, p.y), x = mv.pos(favor.a!).x; mv.foldLine = { x, left: w.x < x }; }
    mv.preview = null; if (s > 0 && !favor && !run.route.includes(s) && !t.stops[s].waived) mv.preview = [run.route[run.route.length - 1] ?? 0, s];
  });
  mv.el.addEventListener('pointerup', e => {
    if (!down || busy) { down = null; return; } const p = xy(e), d = down; down = null;
    if (mv.drag) { const { leg, over } = mv.drag; mv.drag = null; if (over > 0 && !t.stops[over].waived && !run.route.slice(0, run.walked).includes(over)) { const q = run.route.slice(), o = q.indexOf(over); let at = leg; if (o >= 0) { q.splice(o, 1); if (o < at) at--; } q.splice(at, 0, over); audio.sound.add(at); app.seen('did-drag'); edit(q); } return; }
    const s = mv.stopAt(p.x, p.y);
    if (favor) { favorClick(s, mv.world(p.x, p.y)); return; }
    if (s > 0 && s === d.stop) clickStop(s); else if (d.leg >= 0 && sel > 0) { const q = run.route.slice(), o = q.indexOf(sel); let at = d.leg; q.splice(o, 1); if (o < at) at--; q.splice(at, 0, sel); sel = -1; audio.sound.add(at); edit(q); } else if (sel > 0) { sel = -1; refresh(); }
  });
  mv.el.addEventListener('contextmenu', e => { e.preventDefault(); if (busy) return; const p = xy(e), s = mv.stopAt(p.x, p.y); if (s > 0) drop(s); });
  const locked = (s: number) => run.route.slice(0, run.walked).includes(s);
  const drop = (s: number) => { if (run.route.includes(s) && !locked(s)) { sel = -1; audio.sound.remove(); edit(run.route.filter(x => x !== s)); } };
  function clickStop(s: number) {
    if (t.stops[s].waived) return; if (locked(s)) { toast('You have already visited that house.'); return; }
    const i = run.route.indexOf(s), j = run.route.indexOf(sel);
    if (i < 0) { audio.sound.add(run.route.length); mv.preview = null; if (j >= 0) { const q = run.route.slice(); q.splice(j + 1, 0, s); sel = -1; edit(q); } else edit([...run.route, s]); return; }
    if (sel === s) { drop(s); return; } if (j >= 0) { const q = run.route.slice(); q[i] = sel; q[j] = s; sel = -1; audio.sound.add(i); edit(q); return; } sel = s; audio.sound.click(); refresh();
  }
  function favorClick(s: number, w: { x: number; y: number }) {
    const f = FAVOR[favor!.id];
    if (!favor!.step) { if (s < 0 || mv.targets && !mv.targets.includes(s)) { toast(f.hint[0]); return; } if (f.target === 'stop') { applyFavor(f.id, s); return; } favor!.a = s; favor!.step = 1; audio.sound.click(); refresh(); mv.selected = s; return; }
    if (f.target === 'two') { if (s < 0) { toast(f.hint[1]); return; } applyFavor(f.id, favor!.a, { ...w, stop: s }); } else applyFavor(f.id, favor!.a, w);
  }
  const keys = (e: KeyboardEvent) => {
    if ($('.veil') || (e.target as HTMLElement).tagName === 'INPUT') return; const k = e.key.toLowerCase();
    if (k === ' ' && busy) { paused = true; e.preventDefault(); return; } if (busy) return;
    if (k === 'z') doUndo(); else if (k === 'y') doRedo(); else if (k === 'c') { sel = -1; if (run.route.length > run.walked) edit(run.route.slice(0, run.walked)); } else if (k === 'n' && canNear && ev.missing.length) edit(nearestDoor(t, m, run.route)); else if (k === 'escape') { sel = -1; favor = null; mv.foldLine = null; refresh(); }
    else if (k === 'arrowright' || k === 'arrowleft') { const ids = t.stops.filter(x => x.id && !x.waived && !locked(x.id)).sort((p, q) => mv.pos(p.id).x - mv.pos(q.id).x).map(x => x.id), i = ids.indexOf(mv.hover); mv.hover = ids[(i + (k === 'arrowright' ? 1 : i < 0 ? 0 : -1) + ids.length) % ids.length]; e.preventDefault(); }
    else if (k === 'e' && mv.hover > 0) { if (favor && !favor.step) favorClick(mv.hover, mv.pos(mv.hover)); else clickStop(mv.hover); }
    else if (k === 'enter' && ready() && !(e.target instanceof HTMLButtonElement)) void walk();
  };
  addEventListener('keydown', keys); app.leave = () => { mv.stop(); removeEventListener('keydown', keys); hideTip(); };

  /* ---- The walk ---- */
  async function walk() {
    if (busy || !ready()) return; busy = true; mv.coach = null; paused = false; sel = -1; favor = null; mv.preview = null; root.classList.add('walking'); refresh();
    const speed = () => meta.opts.speed, V = VEHICLE[run.vehicle], person = PERSON[run.person];
    const start = mv.pos(run.walked ? run.route[run.walked - 1] : 0); mv.pawn = { x: start.x, y: start.y, face: 1, art: `pawns-${person.pawn}`, bob: 0, ride: null };
    const bar = h('div', { class: 'walkbar' }, h('button', { onclick: click(() => { paused = true; }) }, 'Pause at the next door'), h('button', { onclick: click(() => { meta.opts.speed = speed() === 1 ? 2 : speed() === 2 ? 6 : 1; label(); }) }, '')); const label = () => { bar.children[1].textContent = `Speed: ${speed() === 1 ? 'normal' : speed() === 2 ? 'fast' : 'instant'}`; }; label(); root.append(bar);
    let combo = 0;
    for (let k = run.walked; k < ev.legs.length; k++) {
      const l = ev.legs[k], P = mv.legPath(k), L = plen(P), p = mv.pawn!; p.ride = l.ride ? RIDE_ART[V.id] : null;
      const dur = Math.min(1500, 240 + L * 135) / speed() * (l.ride ? .7 : 1); let steps = 0; const t0 = performance.now();
      await new Promise<void>(res => { const tick = (now: number) => { if (!root.isConnected) return res(); const u = Math.min(1, (now - t0) / dur), q = along(P, u * L)!; p.x = q.x; p.y = q.y; if (Math.abs(q.dx) > .02) p.face = l.ride && !FACES_LEFT.has(V.id) ? -Math.sign(q.dx) : Math.sign(q.dx); p.bob += .32; mv.walkTrail = trail(P, u * L); if (Math.floor(u * L * 2) > steps) { steps++; if (!l.ride && speed() < 6) audio.sound.step(); } if (u < 1) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
      if (!root.isConnected) return; mv.walkTrail = []; app.time = hourOfWalk(k + 1, ev.legs.length); mv.sun = app.time === 'morning' ? 1 : Math.max(0, 1 - Math.max(0, (k + 1) / ev.legs.length - .45) * 1.9);
      if (run.act < 3) audio.ambience(app.time === 'dusk' ? 'crickets' : 'birds');
      if (l.to) { run.walked = k + 1; mv.walked = k + 1; mv.doneIds.add(l.to); audio.sound.door(k); } else mv.walked = k + 1;
      report.querySelectorAll('.legs li').forEach((li, i) => li.classList.toggle('done', i <= k)); report.querySelector(`[data-leg="${k}"]`)?.scrollIntoView({ block: 'nearest' });
      const at = mv.pos(l.to); for (const s of l.steps) if (s.src.startsWith('slot')) { const slot = s.src.split(':')[1]; const el = $(`[data-slot="${slot}"]`, bottom); el?.classList.remove('fire'); void el?.offsetWidth; el?.classList.add('fire'); mv.float(at.x, at.y - .25, mi(s.delta) + (measure.word === 'block' ? '' : ' mi'), s.delta < 0 ? '#8ff5e4' : '#ff9d8f'); audio.sound.save(combo++); if (speed() < 6) await wait(130 / speed()); }
      if (l.to) { const st = t.stops[l.to]; if (!l.steps.length) mv.float(at.x, at.y, st.kind === 'gold' ? 'Good customer!' : st.regular ? '' : meta.runs <= 1 && !meta.flags.sale ? 'Visited' : 'Signed', '#ffe3a1'); else if (st.kind === 'gold') mv.float(at.x, at.y - .5, 'Good customer!', '#ffd873', true);
        await wait(110 / speed()); app.save();
        const visit = await doorScene(st, allowance()); if (!root.isConnected) return; if (visit) { run.visitMiles += visit; refreshQuiet(); }
        if (t.phone?.stop && run.walked >= t.phone.after) { audio.sound.phone(); const s = ringPhone(run)!; await phoneScene(s); m = matrix(t); mv.set(t, m); stopHere(bar); return; }
        if (paused) { stopHere(bar); return; } }
      if (l.to && k === ev.legs.length - 2 && t.phone?.stop) { audio.sound.phone(); const s = ringPhone(run)!; await phoneScene(s); m = matrix(t); mv.set(t, m); stopHere(bar); return; }
    }
    bar.remove(); await finish();
  }
  function trail(P: { x: number; y: number }[], d: number) { const out = [P[0]]; for (let i = 1; i < P.length; i++) { const L = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); if (d <= L) { const u = L ? d / L : 0; out.push({ x: P[i - 1].x + (P[i].x - P[i - 1].x) * u, y: P[i - 1].y + (P[i].y - P[i - 1].y) * u }); break; } out.push(P[i]); d -= L; } return out; }
  function refreshQuiet() { const w = run.walked; refresh(); mv.walked = w; }
  function stopHere(bar: HTMLElement) { bar.remove(); busy = false; paused = false; undo.length = 0; root.classList.remove('walking'); refresh(); mv.pawn && (mv.pawn.ride = null); }
  async function finish() {
    // The closed loop pulls tight.
    audio.sound.bind(); if (meta.opts.motion) await new Promise<void>(r => { const t0 = performance.now(); const f = (n: number) => { mv.bind = Math.min(1, (n - t0) / 900); if (mv.bind < 1 && root.isConnected) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); mv.bind = -1;
    // Settlement changes the player's money, Leverage and some products. Review the kit they actually walked with.
    const kit = structuredClone(kitOf(run)), cost = keepingPromises(t, run.route, o => evaluate(t, m, kit, o, false).total);
    const best = reviewRoute(run.route, cost, new Rng(t.seed + 'day' + run.route.length));
    const s = settle(run, m, best.cost);
    // The first day is for practice, and Marge has said that she will not write anything down.
    if (firstMap && s.lost) { run.standing += s.lost; s.lost = 0; run.records[run.records.length - 1].lost = 0; run.phase = 'settle'; } document.querySelectorAll('.pop').forEach(p => p.remove()); app.save(); receipt(s, best, kit);
  }
  function receipt(s: Settlement, best: ReviewRoute, kit: Kit) {
    top.replaceChildren(topBar(run)); const gap = evaluate(t, m, kit, run.route, false).total - best.cost, tight = gap < .06; if (tight && run.route.length >= 8) app.feat('par');
    audio.sound.stamp();
    const review = h('div', { class: 'review' });
    const panel = h('div', { class: 'receipt ' + (s.ok ? 'ok' : 'no') },
      h('div', { class: 'stamp' }, s.graced ? 'Forgiven' : s.ok ? 'Within the limit' : 'Over the limit'),
      h('div', { class: 'big' }, h('b', {}, mi(s.total)), h('span', {}, ` of ${far(s.allowance)}`)),
      run.visitMiles ? h('p', { class: 'visits' }, `This includes ${far(run.visitMiles)} for the time that you spent visiting.`) : null, h('div', { class: 'cols' }, h('div', {}, s.money.map(x => h('div', { class: 'line' }, h('span', {}, x.src === 'audit' ? 'You passed the review' : describe(x.src, run)), h('span', {}, '+$' + x.delta)))), h('div', {}, s.leverage.map(x => h('div', { class: 'line' }, h('span', {}, describe(x.src, run)), h('span', {}, `+${x.delta} Leverage`))), s.lost ? h('div', { class: 'line bad' }, h('span', {}, 'You walked too far'), h('span', {}, `−${s.lost} Standing`)) : null, s.saved ? h('div', { class: 'line good' }, h('span', {}, 'Whole Life Policy pays out'), h('span', {}, 'No loss')) : null)),
      firstMap && !s.ok ? h('p', { class: 'visits' }, 'Today was for practice, so Marge does not write this down.') : null, review, h('button', { class: 'primary big', 'data-first': true, onclick: click(() => { mv.marks = []; onDone(s, ev); }) }, run.standing <= 0 ? 'Go and see Marge' : 'Go home'));
    report.replaceChildren(panel); bottom.querySelectorAll('.tray').forEach(x => x.classList.add('dim')); hint.textContent = ''; mv.pawn = null; mv.walked = 0; mv.doneIds.clear(); $('.primary', panel).focus(); if (s.ok) audio.sound.coin(); else audio.sound.bad();
    lookBack(review, best, kit, tight, s);
    void (async () => { if (s.lost && !app.seen('intro-standing')) { await wait(500); await card('ic_f-9', 'You lost some Standing', `You walked ${far(s.total - s.allowance)} more than the limit, so Marge had to cross out ${plural(s.lost, 'shoe')}. You have ${run.standing} left. You can get one back if you take a day off at the diner.`); } if (s.leverage.length) await firstLeverage(); app.save(); })();
  }
  /** Goes over the finished route with the player. Each step shows one change on the map and says why it is shorter. */
  function lookBack(box: HTMLElement, result: ReviewRoute, kit: Kit, tight: boolean, s: Settlement) {
    let bestOrder = result.order, best = result.cost;
    const rawCost = (o: number[]) => evaluate(t, m, kit, o, false).total, promised = lateFees(t, run.route), cost = keepingPromises(t, run.route, rawCost), nm = (i: number) => i ? t.stops[i].name : 'the Depot', names = (ids: number[]) => ids.map(nm).join(' and '), len = (a: number, b: number) => m.len[a][b];
    const timed = t.stops.some(s => s.by || s.after !== undefined) || t.audit === 'race', kept = timed ? h('p', { class: 'kept' }, promised ? 'It does not break any promises you kept.' : 'It keeps all of your appointments.') : null;
    let order = run.route.slice(), step = 0; const show = (o: number[]) => { order = o; mv.order = o; mv.ev = evaluate(t, m, kit, o); mv.marks = []; };
    const button = (label: string, f: () => void, cls = '') => h('button', { class: cls, onclick: click(f) }, label);
    const outcome = (o: number[]): Outcome => {
      const e = evaluate(t, m, kit, o); e.total += run.visitMiles; const al = allowanceOf(run, e.allowPct), lost = e.total <= al * (1 + graceOf(run)) + 1e-6 ? 0 : Math.min(3, Math.ceil((e.total / al - 1) * 10 - 1e-6)), pay = earnings(t, kit, e, o, al), sum = (xs: { delta: number }[]) => xs.reduce((a, x) => a + x.delta, 0);
      return { lost, money: sum(pay.money), leverage: sum(pay.leverage) };
    };
    // After the walk itself, the review looks at the choice of houses. Staying for a visit and going to a $ house are choices, so it says what they were worth.
    // Optional-house advice is a separate heuristic comparison, not an optimality certificate.
    const alternate = (ids: number[]) => {
      const found = search(ids, cost, new Rng(t.seed + 'day' + ids.length), ids.length > 11 ? 3 : 5, ids);
      return Number.isFinite(found.cost) ? found.order : null;
    };
    const went = run.route.filter(i => t.stops[i].kind === 'gold');
    const choice = (): Node[] => {
      const day = betterDay(t, tight ? run.route : bestOrder, alternate, outcome);
      if (day?.kind === 'add') { const extra = day.then.money - day.now.money, lev = day.then.leverage - day.now.leverage, gain = [extra > 0 ? `$${extra} more` : '', lev > 0 ? `${lev} more Leverage` : ''].filter(Boolean).join(' and ');
        return [h('p', { class: 'kept' }, `There was also room for ${names(day.houses)}. You would have earned ${gain}, and you would still have been within your limit.`), button('Show me that day', () => { show(day.order); box.replaceChildren(h('h3', {}, 'Here is one way to fit them in'), h('p', {}, `It goes to ${names(day.houses)} as well, and it comes to ${far(cost(day.order) + run.visitMiles)} of ${far(s.allowance)}.`)); })]; }
      if (day?.kind === 'drop') return [h('p', { class: 'kept' }, `Leaving out ${names(day.houses)} could have helped. We found a route without ${day.houses.length > 1 ? 'them' : 'it'} that ${day.then.lost ? 'costs less Standing' : 'stays within your limit'}.`)];
      if (!s.ok && run.visitMiles && s.total - run.visitMiles <= s.allowance) return [h('p', { class: 'kept' }, 'The time that you spent visiting took you over the limit. Some days that is worth it, and only you can say.')];
      if (s.ok && went.length) return [h('p', { class: 'kept' }, `You were right to go to ${names(went)}. You had room for it.`)];
      return [];
    };
    const copy = () => reviewCopy({ order: bestOrder, cost: best, proven: result.proven }, rawCost(run.route), far(best));
    if (tight) { const words = copy(); box.replaceChildren(h('h3', {}, words.title), h('p', {}, words.detail), ...choice()); return; }
    const saved = () => far(cost(order) - best);
    const start = () => box.replaceChildren(h('h3', {}, 'There was a shorter way'), h('p', {}, `You could have gone to all of the same houses and saved ${saved()}. Today is finished, so this is only to help you next time.`), ...(kept ? [kept] : []), button('Show me what to change', next, novice ? 'pulse' : ''));
    const end = () => { show(bestOrder); const words = copy(); box.replaceChildren(h('h3', {}, words.title), h('p', {}, words.detail), ...choice()); };
    function next() {
      const c = step < 3 ? bestChange(order, cost, { order: bestOrder, cost: best }, rawCost)
        : cost(order) - best >= .06 ? { kind: 'whole' as const, order: bestOrder, saves: cost(order) - best, door: 0, between: [0, 0] as [number, number], was: 0, now: 0, ...swapped(order, bestOrder) } : null;
      if (!c) { end(); return; } step++;
      const was = cost(order), now = cost(c.order), crossed = evaluate(t, m, kit, order).crossings.length > evaluate(t, m, kit, c.order).crossings.length; let title: string, why: string[];
      const off = c.off.reduce((a, [p, q]) => a + len(p, q), 0), on = c.on.reduce((a, [p, q]) => a + len(p, q), 0);
      if (c.kind === 'move') { const [a, b] = c.between; title = `Visit ${nm(c.door)} between ${nm(a)} and ${nm(b)}.`; why = c.now >= 0 && c.was > c.now ? [`In your route, going to ${nm(c.door)} added ${far(c.was)}.`, `${c.now < .06 ? `On the way from ${nm(a)} to ${nm(b)}, it adds nothing at all.` : `On the way from ${nm(a)} to ${nm(b)}, it adds only ${far(c.now)}.`}`] : [`It fits better there. The route is ${far(was - now)} shorter.`]; }
      else if (c.kind === 'turn') { const k = order.findIndex((x, i) => x !== c.order[i]), e = order.length - 1 - order.slice().reverse().findIndex((x, i) => x !== c.order[order.length - 1 - i]); title = e - k === 1 ? `Visit ${nm(order[e])} before ${nm(order[k])}.` : `Go from ${nm(order[k - 1] ?? 0)} to ${nm(order[e])} first, and do that part the other way around.`; why = [`The red streets add up to ${far(off)}. The green ones add up to ${far(on)}.`, ...(crossed ? ['Your route crossed over itself here. When a route does that, there is nearly always a shorter one.'] : [])]; }
      else { title = 'Go around in this order.'; why = [c.order.length > 5 ? 'Follow the green line, and leave out the red one.' : c.order.map(nm).join(', then ') + '.', on < off - .5 ? `The red streets add up to ${far(off)}. The green ones add up to ${far(on)}.` : crossed ? 'The streets are about as long, but this way the route does not cross itself.' : 'The streets are about as long, but the things in your sample case save you more this way.']; }
      mv.marks = [...c.off.map(([a, b]) => ({ a, b, good: false, text: mi(len(a, b)) })), ...c.on.map(([a, b]) => ({ a, b, good: true, text: mi(len(a, b)) }))].filter(x => len(x.a, x.b) > .05);
      box.replaceChildren(h('h3', {}, title), ...why.map(w => h('p', {}, w)), h('p', { class: 'swap' }, h('s', {}, mi(was)), ' ', h('b', {}, far(now))),
        button('Change it', () => { audio.sound.win(); show(c.order); if (now < best) { best = now; bestOrder = c.order; } if (cost(order) - best < .06) { end(); return; } box.replaceChildren(h('h3', {}, `Now it is ${far(cost(order))}`), h('p', {}, `There is still a way that is ${saved()} shorter.`), button('Show me the next change', next)); }, novice ? 'pulse' : ''));
      box.scrollIntoView({ block: 'nearest' });
    }
    start();
  }

  refresh();
  // A new idea is pointed out on the map itself, where it will be used.
  type Note = { icon: string; name: string; text: string; spot: { x: number; y: number; r?: number }[]; el?: string };
  const notes: Note[] = [], at = (id: number, r = 1.45) => ({ ...mv.pos(id), r }), doors = (f: (s: (typeof t.stops)[number]) => unknown) => t.stops.filter(s => s.id && f(s)).map(s => at(s.id));
  if (firstMap && !run.route.length && !app.seen('intro-limit')) notes.push({ icon: 'ic_d-5', name: `Today’s limit is ${far(allowance())}`, text: 'As you draw your route, this shows how long it is. Try to get to everybody and stay under it. Today is only for practice, so nothing happens if you go over.', spot: [], el: '.gauge' });
  if (firstMap && !run.route.length && !app.seen('intro-edna')) notes.push({ icon: 'edna-0', name: 'This is Edna’s house', text: `The others are people who want to buy something. If you stay for coffee here, leave a few blocks to spare.`, spot: doors(s => s.regular === 'edna') });
  if (!firstMap && novice && canNear && !meta.flags['chat:dutch#0'] && !app.seen('intro-near')) notes.push({ icon: 'dutch-0', name: 'Dutch’s way', text: 'This button draws the route that Dutch would take, always to the closest house. Use it when you want a place to start, and then make it better.', spot: [], el: '.aid:not(.mini)' });
  if (t.stops.some(s => s.kind === 'gold') && !app.seen('intro-gold')) notes.push({ icon: 'ic_f-7', name: 'You can skip this house', text: 'The houses with a $ did not send in a card, but they often buy something anyway. If you go there, you earn $5 and 1 Leverage. See if it is close enough to be worth it.', spot: doors(s => s.kind === 'gold') });
  for (const c of t.conds) if (!app.seen('intro-' + c)) {
    const by = t.stops.find(s => s.by), late = t.stops.find(s => s.after);
    const own = c === 'appointments' && by ? { name: `${by.name}, by ${by.by}`, text: `Some people can only see you early. ${by.name} has to be one of the first ${by.by} houses that you visit. If you come later, you have to wait for them, and it counts as 3 more miles.`, spot: [at(by.id)] }
      : c === 'parcels' && late ? { name: `Pick up at ${t.stops[late.after!].name}`, text: `Then take the parcel to ${late.name}. If you go to ${late.name} first, you have to go back, and it counts as 4 more miles.`, spot: [at(late.after!), at(late.id)] }
      : c === 'phone' && t.phone ? { name: 'Somebody will telephone', text: 'Marge expects one more card today. She will call you while you are out, and the house will be somewhere in this circle. Your limit already includes it.', spot: [{ x: t.phone.x, y: t.phone.y, r: 1.9 }] } : { name: COND[c].name, text: COND[c].text, spot: [] };
    notes.push({ icon: COND[c].icon, ...own });
  }
  if (run.favors.length && !app.seen('intro-favor')) notes.push({ icon: 'ic_f-8', name: 'You can ask for a favor', text: 'A favor costs Leverage, and it changes the map for you. You can use each one once a day. Try it, and press Undo if you don’t like what it did.', spot: [], el: '.fav:not(.empty)' });
  if (run.vehicle !== 'foot' && !app.seen('intro-vehicle')) notes.push({ icon: VEHICLE[run.vehicle].icon, name: VEHICLE[run.vehicle].name, text: 'It is worth it for the long stretches. Where your route is a solid line you ride, and where it is dotted you walk. You always do whichever is cheaper.', spot: [] });
  // Dutch offers his bet once the player knows how a day works, and never on the first morning in a new place.
  if (!novice && !meta.flags.bet && run.records.length && meta.flags.introday !== meta.flags.days && !run.route.length && !t.audit) { await talk({ bg: 'bg_office', time: 'morning', lines: beats(BET.beats) }); meta.flags.bet = 1; refresh(); notes.push({ icon: 'dutch-0', name: 'Dutch’s bet', text: 'Choose $5 or $11 here before you set out, and your limit will change. Leave it on No if you would like an ordinary day.', spot: [], el: '.wager' }); }
  app.save();
  if (t.audit && !run.route.length) { const a = AUDIT[t.audit]; notes.unshift({ icon: 'ic_d-7', name: a.name, text: a.text, spot: [] }); }
  for (const n of notes) await new Promise<void>(r => {
    mv.spot = n.spot; const lit = n.el ? $(n.el, root) : null; lit?.classList.add('lit');
    modal('note', close => [img(n.icon, 'intro-art'), h('div', {}, h('h2', {}, n.name), h('p', {}, local(n.text))), h('button', { class: 'primary', 'data-first': true, onclick: click(() => { close(); mv.spot = []; lit?.classList.remove('lit'); r(); }) }, 'All right')], false);
    const veil = [...document.querySelectorAll('.veil')].pop()!; veil.classList.add('clear'); if (n.spot.length) veil.classList.add('low'); if (lit || n.spot.some(q => mv.Y(q.y) > innerHeight * .6)) veil.classList.add('high');
  });
  void node;
  teach();
  if (import.meta.env.DEV || location.hash === '#test') (globalThis as Record<string, unknown>).plan = { mv, run, set: (o: number[]) => edit(o), best: () => bestRoute(t, m, kitOf(run), 3).order, walk };
}
