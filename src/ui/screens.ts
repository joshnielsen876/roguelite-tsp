import { app, click } from '../app';
import * as audio from '../audio';
import { AIDS, FEATS, PACKS, poolOf, saveMeta, saveRun } from '../core/meta';
import { buy, enter, fairLimit, favorPool, gain, MAX_FAVORS, newRun, nextAct, nextCircuit, nodeOf, PEOPLE, PERSON, reachable, rngFor, rollProducts, sell, sellPrice, slotsOf, stockShop, tenureOf, toChart, toReward, type MapNode, type Run, type Settlement } from '../core/run';
import { CAST, CUSTOMER_ART } from '../data/cast';
import { HELLO, PITCH } from '../data/principals';
import { EVENTS, FELLOWS } from '../data/road';
import { ACT_INTRO, BOSS, HOME, WIN } from '../data/story';
import { litArt } from './time';
import { motel, nextMorning, tonight } from './motel';
import { FAVOR, PRODUCT, VEHICLE } from '../data/products';
import { REGULAR, REGULARS, type Gift } from '../data/regulars';
import type { Evaluation } from '../core/types';
import { actName, ART_ACT, AUDIT, caseRow, COND, favorCard, NODE, productCard, RARITY, topBar } from './bits';
import { $, far, h, hideTip, img, local, measure, mi, plural, tip } from './dom';
import { CHOOSE, FINCH, lines as beats, STANDING, STANDING_CARD, SUPPLIERS, told, WALLMAP } from '../data/opening';
import { NAMES } from '../data/names';
import { prologue } from './lesson';
import { planScreen } from './plan';
import { firstPick } from './firstcase';
import { DEMO } from '../data/demos';
import { card, face, fill, FIRST_BUYER, firstLeverage, give, meet, nextScene, talk, words } from './scenes';
import { modal, openSettings } from './settings';

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const page = (cls: string, bg: string, ...kids: (Node | null)[]) => h('main', { class: 'screen ' + cls }, img(litArt(bg), 'bg'), ...kids);
const pickOf = <T,>(xs: T[], k: number) => xs[((k % xs.length) + xs.length) % xs.length];

export function title(saved: Run | null) {
  audio.playTune('title'); audio.ambience(null);
  app.show(page('title', 'keyart',
    h('div', { class: 'logo' }, h('h1', {}, 'Door to Door'), h('p', {}, 'Visit every house. Take the shortest way home.')),
    h('nav', {}, saved && saved.phase !== 'over' ? h('button', { class: 'primary', 'data-first': true, onclick: click(() => { app.run = saved; app.go('run'); }) }, 'Continue', h('small', {}, `${PERSON[saved.person].name.split(' ')[0]} is in ${actName[saved.act].replace(/^The /, 'the ')}`)) : null,
      h('button', { class: saved && saved.phase !== 'over' ? '' : 'primary', onclick: click(() => app.go('depot')) }, app.meta.flags.prologue ? 'Go to the Depot' : 'Begin'), h('button', { onclick: click(() => openSettings()) }, 'Settings'), (globalThis as { desktop?: { quit(): void } }).desktop ? h('button', { onclick: () => (globalThis as { desktop?: { quit(): void } }).desktop!.quit() }, 'Quit') : null)));
  ($('.primary') as HTMLElement)?.focus();
}

/* ---- The Depot ---- */
/** The motel between runs. The player walks around it, and Marge's map starts the next route. */
export function depot() {
  const m = app.meta; app.run = null; if (!m.runs && !m.flags.prologue) { void prologue().then(depot); return; }
  if (m.flags.opening) app.time = m.runs ? 'day' : 'dusk';
  const begin = () => void setOut(PERSON[m.person] && m.unlocked.includes(m.person) ? m.person : 'june', false);
  motel({ mode: 'base', leave: () => m.runs ? starting() : begin(), desk: starting, people: rolodex, machine: vending }); saveMeta(m);
  if (m.wins >= 3 && m.flags.homekey && !m.flags.home) void (async () => { await talk({ bg: 'bg_last', lines: HOME }); m.flags.home = 1; app.feat('home'); saveMeta(m); })();
}
async function setOut(who: string, daily: boolean) {
  const m = app.meta; m.person = who; m.runs++; if (daily) m.daily[today()] = 0; await nextMorning();
  app.run = newRun({ seed: daily ? 'daily-' + today() : Math.random().toString(36).slice(2, 9), person: daily ? 'june' : who, clause: daily ? 0 : m.clause, daily, pool: daily ? Object.keys(PRODUCT) : poolOf(m) }); if (m.runs === 1) firstWeek(app.run); app.save(); app.go('run');
}
/** The first trip starts with nothing that has not been explained, and leaves out the stranger stops along the way. */
function firstWeek(run: Run) {
  run.leverage = 0; run.money = 0; run.products = []; run.chart.forEach(n => { if (n.type === 'event') n.type = 'shop'; });
}
/** Marge's desk: who is going out, and on what terms. */
function starting() {
  const m = app.meta; let who = PEOPLE.some(p => p.id === m.person && m.unlocked.includes(p.id)) ? m.person : 'june';
  modal('starting', close => {
    const box = h('section', { class: 'start' });
    const draw = () => {
      const p = PERSON[who], own = m.unlocked.includes(p.id), daily = today(), done = m.daily[daily] !== undefined;
      box.replaceChildren(h('div', { class: 'picker' }, h('button', { class: 'arrow', 'aria-label': 'Previous salesperson', onclick: click(() => { who = pickOf(PEOPLE, PEOPLE.indexOf(p) - 1).id; draw(); }) }, '‹'), h('div', { class: 'bust' + (own ? '' : ' locked') }, img(p.art === 'rookie' ? 'rookie-0' : p.art)), h('button', { class: 'arrow', 'aria-label': 'Next salesperson', onclick: click(() => { who = pickOf(PEOPLE, PEOPLE.indexOf(p) + 1).id; draw(); }) }, '›')),
        h('div', { class: 'about' }, h('h2', {}, p.name), h('small', {}, p.title), h('p', {}, p.text),
          m.wins ? h('div', { class: 'clause' }, tip(h('span', { tabindex: 0 }, `Small print: ${m.clause}`), () => h('div', { class: 'tipbox' }, h('b', {}, 'Clauses'), h('p', {}, 'Each line makes the job harder and adds 15% more dimes. They stack.'), h('ol', {}, CLAUSES.map((c, i) => h('li', { class: i < m.clause ? 'on' : '' }, c))))), h('button', { disabled: !m.clause, 'aria-label': 'Fewer clauses', onclick: click(() => { m.clause--; draw(); }) }, '−'), h('button', { disabled: m.clause >= Math.min(CLAUSES.length, m.flags.maxclause ?? 1), 'aria-label': 'More clauses', onclick: click(() => { m.clause++; draw(); }) }, '+')) : null,
          own ? h('div', { class: 'row' }, h('button', { class: 'primary big', 'data-first': true, onclick: click(() => { close(); void setOut(who, false); }) }, 'Start a route'), m.runs > 1 ? tip(h('button', { disabled: done, onclick: click(() => { close(); void setOut(who, true); }) }, done ? `Today: ${m.daily[daily]} days` : 'Daily route'), () => h('div', { class: 'tipbox' }, h('b', {}, 'Daily route'), h('p', {}, 'Everyone gets the same maps and the same offers today. You have one try. June walks it, with every product available.'))) : null)
            : h('button', { class: 'primary', disabled: m.tenure < p.cost, onclick: click(() => { m.tenure -= p.cost; m.unlocked.push(p.id); saveMeta(m); audio.sound.win(); draw(); }) }, `Telephone them. ${p.cost} dimes`)));
    };
    draw(); return [box, h('div', { class: 'row' }, h('button', { class: 'quiet', onclick: click(close) }, 'Not yet'))];
  });
}
export const CLAUSES = ['Your limit is 3% lower.', 'You start with 1 less Standing.', 'Your limit is 5% lower on reviews.', 'The Commissary charges 25% more.', 'Your limit is another 4% lower.', 'Every new stretch of road begins with 1 more Drift.'];
function vending() {
  const m = app.meta; modal('vending', close => {
    const grid = h('div', { class: 'vend' }); const count = h('b', {}, '');
    const draw = () => { count.textContent = `${m.tenure} dimes`; grid.replaceChildren(...[...AIDS.map(a => ({ ...a, items: [] as string[] })), ...PACKS].map(p => { const own = m.unlocked.includes(p.id); return h('div', { class: 'vitem' + (own ? ' own' : '') }, h('div', { class: 'vart' }, p.items.length ? p.items.map(i => tip(h('span', { tabindex: 0 }, img(PRODUCT[i].icon)), () => productCard(i))) : img(p.icon)), h('h3', {}, p.name), h('p', {}, p.text), own ? h('small', {}, 'Dispensed') : h('button', { disabled: m.tenure < p.cost, onclick: click(() => { m.tenure -= p.cost; m.unlocked.push(p.id); saveMeta(m); audio.sound.coin(); draw(); }) }, `${p.cost} dimes`)); })); };
    draw(); return [h('div', { class: 'row head' }, h('h2', {}, 'The vending machine'), count, h('button', { 'data-first': true, onclick: click(close) }, 'Close')), h('p', { class: 'soft' }, 'It should not stock most of this. Everything you buy stays available from now on.'), grid]; });
}
function rolodex() {
  const m = app.meta; modal('rolodex', close => {
    const ids = Object.keys(CAST).filter(i => i !== 'me' && i !== 'buyer'); const card = h('div', { class: 'rcard' });
    const show = (id: string) => { const c = CAST[id], r = REGULAR[id], known = m.met.includes(id); card.replaceChildren(known ? img(face(id)) : h('div', { class: 'blank' }), h('div', {}, h('h3', {}, known ? c.name : 'Somebody you have not met'), h('small', {}, known ? c.role : ''), h('p', {}, known ? c.bio : 'Keep knocking.'), known && r ? h('p', { class: 'soft' }, `${plural(m.bond[id] ?? 0, 'visit')}. ${r.scenes.filter((_, i) => m.flags[`${id}#${i}`]).length} of ${r.scenes.length} stories heard. ${nextScene(id) ? 'There is more to hear.' : r.scenes.some((_, i) => !m.flags[`${id}#${i}`]) ? 'Something elsewhere has to happen first.' : 'You know them well.'}`) : null)); };
    show(ids.find(i => m.met.includes(i)) ?? 'marge');
    return [h('div', { class: 'row head' }, h('h2', {}, 'Rolodex'), h('b', {}, `${m.met.length} of ${ids.length} people`), h('button', { 'data-first': true, onclick: click(close) }, 'Close')), card, h('div', { class: 'faces' }, ids.map(i => h('button', { class: m.met.includes(i) ? '' : 'unknown', 'aria-label': m.met.includes(i) ? CAST[i].name : 'Not met yet', onclick: click(() => show(i)) }, m.met.includes(i) ? img(face(i)) : '?'))),
      h('h3', {}, 'Commendations'), h('ul', { class: 'feats' }, FEATS.map(f => h('li', { class: m.feats.includes(f.id) ? 'on' : '' }, h('b', {}, f.name), ' ', f.text)))]; });
}

/* ---- The run ---- */
export function runScreen() {
  const run = app.run!; hideTip(); app.save(); measure.word = run.act > 1 || run.circuit ? 'mile' : 'block';
  switch (run.phase) {
    case 'chart': return app.meta.flags.tonight && run.at ? evening() : void chart(); case 'plan': case 'settle': if (run.phase === 'settle') { afterSettle(); return; } return void territory();
    case 'reward': return reward(); case 'shop': return shop(); case 'event': return void event(); case 'rest': return rest(); case 'garage': return garage(); case 'victory': return void victory(); case 'over': return over();
  }
}
/** Audits open and close with the auditor. Every territory reports its results here. */
async function territory() {
  const run = app.run!, m = app.meta, boss = run.t!.audit ? BOSS[run.t!.audit] : null, key = 'boss-' + run.t!.audit;
  if (!run.walked) app.time = 'morning';
  if (boss && !run.walked && !run.route.length) { app.show(page('blank', boss.bg)); await talk({ bg: boss.bg, title: AUDIT[run.t!.audit!].name, lines: m.flags[key] ? boss.again[run.depth % boss.again.length] : boss.first }); m.flags[key] = 1; }
  const done = (s: Settlement, ev: Evaluation) => { const m = app.meta, n = nodeOf(run); app.feat('first'); if (ev.total <= s.allowance / 2) app.feat('half'); if (n.type === 'audit' && s.ok) { if (run.act === 0) app.feat('review'); if (run.t!.audit === 'race') m.flags.beatsterling = 1; } m.bestDepth = Math.max(m.bestDepth, run.records.length); if (run.daily) m.daily[run.seed.slice(6)] = run.records.length; app.go('run'); };
  void planScreen(async (s, ev) => { const said = s.ok ? boss?.pass : run.standing > 0 ? boss?.fail : undefined; if (boss && said?.length) await talk({ bg: boss.bg, lines: said }); done(s, ev); });
}
function afterSettle() {
  const run = app.run!, m = app.meta; m.flags.days = (m.flags.days ?? 0) + 1; app.time = 'dusk'; if (m.flags.days >= ORDINARY_DAYS) m.flags.later = 1;
  // Somebody is up every evening in the first week, and every other evening after that. Nobody has to wait to talk about Gerald.
  if (nodeOf(run).type !== 'audit' && (m.flags.days <= 7 || m.flags.days % 2 === 0 || m.flags['gerald#0'] && !m.flags.wallmap) && tonight()) m.flags.tonight = 1;
  toReward(run);
  // The first night Miss Finch pays for the brush that the player already carries. After that the gifts are ones that explain themselves on the next map.
  if (m.runs <= 1 && run.records.length === 2) run.offers = ['mat', 'paring', 'windup'];
  else if (m.runs <= 1 && run.records.length === 3) { const r = rngFor(run, 'gentle' + run.at), have = run.products.map(p => p.id); run.offers = r.shuffle(GENTLE.filter(id => !have.includes(id))).slice(0, 3); }
  app.save(); runScreen();
}
const GENTLE = ['mat', 'paring', 'windup', 'bottle', 'lint', 'knocker'];
/** The motel at the end of a day. The bed brings the next morning. */
function evening() { app.time = 'dusk'; motel({ mode: 'evening', leave: () => void nextMorning().then(() => { delete app.meta.flags.tonight; app.save(); runScreen(); }) }); }
/** How many days of work go by before anything strange happens. It comes to about an hour of play. */
const ORDINARY_DAYS = 8;
/** People whose stories give away that the ground is growing. They wait until those days are over. */
const STRANGE = ['gerald', 'dunmore', 'lorraine', 'customer'];
function regularsFor(run: Run, n: MapNode): { id: string; name: string }[] {
  if (n.type === 'audit' && run.act < 4) return []; const m = app.meta, r = rngFor(run, 'reg' + n.id);
  const pool = REGULARS.filter(x => (m.flags.later || !STRANGE.includes(x.id)) && x.acts.includes(run.act) && !run.metThisRun.includes(x.id) && (x.id !== 'customer' || run.act > 0 || run.circuit > 0)); if (!pool.length) return [];
  const w = (x: typeof pool[number]) => (nextScene(x.id) ? 3 : 1) * (x.id === 'edna' ? 3 : 1) * (x.id === 'stefan' ? 3 : 1) * (x.id === 'halina' && m.flags.letter && !m.flags.reply ? 6 : 1);
  if (m.runs === 1 && run.act === 0 && run.records.length < 3) {
    const id = m.bond.edna ? '' : 'edna'; if (!id) return []; run.metThisRun.push(id); return [{ id, name: REGULAR[id].door }];
  }
  if (!m.bond.edna && run.act === 0 && run.depth === 0) { run.metThisRun.push('edna'); return [{ id: 'edna', name: REGULAR.edna.door }]; }
  // Once the ordinary days are over, Gerald is the first person who needs help with something that is not ordinary.
  if (m.flags.later && !m.bond.gerald && pool.some(x => x.id === 'gerald')) { run.metThisRun.push('gerald'); return [{ id: 'gerald', name: REGULAR.gerald.door }]; }
  if (run.depth > 0 && r.chance(.25)) return []; const a = r.weighted(pool, w); run.metThisRun.push(a.id); return [{ id: a.id, name: a.door }];
}
async function chart() {
  const run = app.run!, m = app.meta; app.time = 'morning'; const key = `act${run.circuit}-${run.act}-${run.seed}`;
  audio.playTune('a' + run.act); audio.ambience(null); const root = page(`chart act${run.act}`, ART_ACT[run.act], h('div', { class: 'hud-top' }, topBar(run))); app.show(root);
  const X = (n: MapNode) => 9 + n.col * 16.4, Y = (n: MapNode) => 50 + (n.lane - 1) * 33; const open = reachable(run), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
  const been = run.chart.filter(n => n.done); let lines = '';
  for (const n of run.chart) for (const i of n.to) { const q = run.chart[i]; const on = n.done && (q.done || (n.id === run.at && open.includes(q))); lines += `<line x1="${X(n)}" y1="${Y(n)}" x2="${X(q)}" y2="${Y(q)}" class="${on ? 'on' : ''}" vector-effect="non-scaling-stroke"/>`; } svg.innerHTML = lines; void been;
  const board = h('div', { class: 'board' }, svg, run.chart.map(n => { const can = open.includes(n), N = NODE[n.type], au = n.type === 'audit' ? AUDIT[(['quarterly', 'race', 'toll', 'stretch', 'closing'] as const)[run.act]] : null;
    const b = h('button', { class: `node ${n.type}${can ? ' can' : ''}${n.done ? ' done' : ''}`, style: `left:${X(n)}%;top:${Y(n)}%`, disabled: !can, 'data-node': n.id, 'aria-label': `${N.name}. ${au ? au.text : N.text}`, onclick: click(() => { if (run.phase !== 'chart') return; enter(run, n, ['territory', 'rush', 'audit'].includes(n.type) ? regularsFor(run, n) : []); if (m.runs === 1 && !run.act && run.t && ['territory', 'rush', 'audit'].includes(n.type)) fairLimit(run); app.save(); runScreen(); }) }, n.type === 'audit' ? img(face(au!.who)) : img(N.icon), h('span', {}, au ? au.name : N.name), ['territory', 'rush', 'audit'].includes(n.type) && (n.conds.length || n.gold) ? h('i', {}, n.conds.map(c => img(COND[c].icon)), n.gold ? h('em', {}, `$${n.gold > 1 ? '×' + n.gold : ''}`) : null) : null);
    return tip(b, () => h('div', { class: 'tipbox' }, h('b', {}, au ? au.name : N.name), h('p', {}, au ? au.text : N.text), n.stops && ['territory', 'rush', 'audit'].includes(n.type) ? h('p', {}, `${n.stops} houses to visit${n.gold ? `, and ${plural(n.gold, 'more')} that you can skip`.replace(' mores', ' more') : ''}.`) : null, !['territory', 'rush', 'audit'].includes(n.type) ? null : n.conds.map(c => h('p', {}, h('b', {}, COND[c].name + '. '), local(COND[c].text))))); }));
  root.append(h('div', { class: 'chart-title' }, h('h1', {}, actName[run.act]), run.circuit ? h('p', {}, `Year ${run.circuit + 1}`) : null), board, h('div', { class: 'hud-bottom chart-case' }, h('button', { onclick: click(() => motel({ mode: 'visit', leave: () => runScreen() })) }, 'Walk around the motel'), h('div', { class: 'tray' }, h('label', {}, 'Sample case. You can drag things to change their order. They work from left to right.'), caseRow(run, i => sellDialog(i)))));
  ($('.node.can', root))?.focus({ preventScroll: true });
  if (!m.flags[key]) { m.flags[key] = 1; for (const k of Object.keys(m.flags)) if (k.startsWith('act') && k !== key) delete m.flags[k]; if (!m.flags['intro' + run.act]) { m.flags['intro' + run.act] = 1; if (run.act) { m.flags.introday = m.flags.days ?? 0; }
      // On the coast Marge talks about the streets, so the player has to have seen her wall map by then.
      if (run.act > 1) { m.flags.later = 1; if (!m.flags.wallmap) { words.clues = told(m.flags); await talk({ bg: 'bg_office', time: 'dusk', lines: beats(WALLMAP.beats) }); m.flags.wallmap = 1; } }
      await talk({ bg: ACT_INTRO[run.act].bg, lines: ACT_INTRO[run.act].lines, title: actName[run.act] }); } saveMeta(m); }
  if (m.runs === 1 && run.records.length === 1 && !m.flags.choose) {
    if (!m.flags.shoes) { await talk({ bg: 'bg_office', lines: beats(STANDING.beats) }); await standingCard(run); m.flags.shoes = 1; app.save(); $('.hud-top', root).replaceChildren(topBar(run)); }
    m.flags.choose = 1; await talk({ bg: 'bg_office', lines: beats(CHOOSE.beats) }); app.save(); }
  // On the very first morning Marge has already chosen the streets.
  if (m.runs === 1 && !run.at && !run.act) { const n = open.find(q => q.type === 'territory') ?? open[0]; n.stops = 5; n.gold = 0; n.conds = []; enter(run, n, regularsFor(run, n)); run.t!.name = actName[0]; const S = run.t!.stops; if (!S.some(q => q.person === FIRST_BUYER && !q.regular)) { const q = S.find(q => q.id && !q.regular)!; q.person = FIRST_BUYER; q.name = NAMES[0][FIRST_BUYER]; q.letter = q.name[0]; } app.save(); return runScreen(); }
}
/** The card that Marge fills in for the player, and the list that says how many shoes each mistake costs. */
const standingCard = (run: Run) => new Promise<void>(done => modal('shoes', close => [
  h('div', { class: 'filecard' }, h('small', {}, 'Harmon Household Supply'), h('b', {}, PERSON[run.person].name), h('div', { class: 'stat standing' }, Array.from({ length: PERSON[run.person].standing }, () => h('span', { class: 'shoe' }, img('ic_f-9'))))),
  h('h2', {}, STANDING_CARD.name),
  h('table', {}, h('tbody', {}, STANDING_CARD.rows.map(([n, text]) => h('tr', {}, h('th', { scope: 'row' }, text), h('td', { 'aria-label': n ? plural(n, 'shoe') : 'No shoes' }, n ? Array.from({ length: n }, () => h('span', { class: 'shoe' }, img('ic_f-9'))) : 'Nothing'))))),
  h('p', {}, STANDING_CARD.text),
  h('button', { class: 'primary', 'data-first': true, onclick: click(() => { close(); done(); }) }, 'I understand')], false));
function sellDialog(i: number, then?: () => void) { const run = app.run!, p = run.products[i]; modal('small', close => [productCard(p.id, p), h('div', { class: 'row' }, h('button', { class: 'danger', onclick: click(() => { close(); sell(run, i); audio.sound.coin(); app.save(); then ? then() : runScreen(); }) }, `Sell for $${sellPrice(p)}`), h('button', { class: 'primary', 'data-first': true, onclick: click(close) }, 'Keep it'))]); }

/** Supper. The people who make the goods offer the player something for the sample case. */
async function reward(): Promise<void> {
  const early = app.meta.runs <= 1 ? app.run!.records.length : 0, told = 'supper' + early, scene = early === 1 ? FINCH : early === 2 ? SUPPLIERS : null;
  words.first = PRODUCT[firstPick()].name.toLowerCase();
  if (scene && !app.meta.flags[told]) { app.show(page('blank', 'bg_diner')); await talk({ bg: 'bg_diner', lines: beats(scene.beats) }); app.meta.flags[told] = 1; app.save(); }
  if (early === 1) {
    const run = app.run!, id = firstPick(), p = PRODUCT[id]; if (!run.products.some(q => q.id === id)) gain(run, id); app.save();
    await card(p.icon, `The label on the ${p.name}`, `“${local(p.text(p.v[0]))}” A trip is the walk from one stop to the next, and the walk home is a trip, too. From tomorrow on, the map takes this off for you.`, 'Put it back in the case');
    toChart(run); app.save(); return runScreen();
  }
  const run = app.run!, r = rngFor(run, 'pitch' + run.at); const root = page('reward', 'bg_diner', h('div', { class: 'hud-top' }, topBar(run))); app.show(root);
  const leave = () => { run.offers.forEach(id => meet(PRODUCT[id].by)); app.save(); toChart(run); app.save(); runScreen(); };
  const take = (id: string) => { const own = run.products.some(h => h.id === id); if (gain(run, id)) { audio.sound.win(); if (run.products.length === slotsOf(run)) app.feat('full'); leave(); } else modal('swap', close => [h('h2', {}, 'Your sample case is full'), h('p', {}, `Choose a product to sell and make room for the ${PRODUCT[id].name}.`), h('div', { class: 'cards mini' }, run.products.map((q, i) => h('button', { class: 'pick', onclick: click(() => { close(); sell(run, i); gain(run, id); audio.sound.coin(); leave(); }) }, productCard(q.id, q), h('b', {}, `Sell for $${sellPrice(q)}`)))), h('button', { onclick: click(close) }, 'Go back')]); void own; };
  /** The first time, the maker shows what it does before the player decides. */
  const show = async (id: string) => {
    const key = 'demo:' + id; if (!DEMO[id] || app.meta.flags[key]) return take(id); app.meta.flags[key] = 1; meet(PRODUCT[id].by); app.save();
    if (await talk({ bg: 'bg_diner', lines: DEMO[id], choices: [{ text: 'I would like to carry this', note: local(PRODUCT[id].text(PRODUCT[id].v[0])) }, { text: 'Let me look at the others' }] }) === 0) take(id);
  };
  root.append(h('div', { class: 'headline' }, h('h1', {}, 'What will you carry?'), h('p', {}, app.meta.runs <= 1 ? 'Choose somebody, and they will show you what they have brought.' : 'Choose one for your sample case. Its maker pays for part of your walking.')),
    h('div', { class: 'offers' }, run.offers.map((id, i) => { const p = PRODUCT[id], own = run.products.find(h => h.id === id); return h('button', { class: 'offer', style: `--c:${CAST[p.by].color};animation-delay:${i * 80}ms`, onclick: click(() => void show(id)) }, h('div', { class: 'portrait' }, img(face(p.by, r.chance(.4) ? 1 : 0))), h('div', { class: 'offer-body' }, h('h2', {}, CAST[p.by].name), h('q', {}, fill(app.meta.met.includes(p.by) || !HELLO[p.by] ? PITCH[id] : HELLO[p.by])), productCard(id, own ? { ...own, lvl: Math.min(2, own.lvl + 1) } : undefined, own ? Math.min(2, own.lvl + 1) : run.person === 'ingrid' ? 1 : 0), own ? h('b', { class: 'tuneup' }, 'Improves the one that you have') : null)); })),
    h('div', { class: 'foot' }, h('div', { class: 'tray' }, h('label', {}, `Sample case, ${run.products.length} of ${slotsOf(run)}`), caseRow(run)), h('button', { onclick: click(() => { run.money += 3; audio.sound.coin(); leave(); }) }, 'No, thank you. I’ll take $3 instead')));
}
function shop() {
  const run = app.run!; const root = page('shop', 'bg_office'); app.show(root);
  if (app.meta.runs <= 1 && run.shop.some(x => x.kind === 'favor') && !app.seen('intro-favor')) void card('ic_f-8', 'You can buy a favor', 'Toby sells things for your sample case, and he also sells favors. A favor is help that somebody gives you on the map, once a day. You buy it here with money. Each time you ask for the help, you spend Leverage.').then(() => app.save());
  const draw = () => { hideTip(); root.replaceChildren(img(litArt('bg_office'), 'bg'), h('div', { class: 'hud-top' }, topBar(run)), h('div', { class: 'keeper' }, img(face('toby')), h('q', {}, pickOf(['You came! Everything on this shelf is for sale.', 'Marge picked the prices. I just wrote them down.', 'You can pick things up and look at them. I don’t mind.'], run.depth + run.rerolls))),
    h('div', { class: 'headline' }, h('h1', {}, 'The Commissary')),
    h('div', { class: 'shelf' }, run.shop.map(it => { const extra = it.kind === 'tuneup' ? h('div', { class: 'card' }, h('div', { class: 'card-art' }, img('ic_a-6')), h('div', { class: 'card-name' }, 'Workbench'), h('p', {}, 'Choose something in your sample case, and Toby will improve it.'), h('small', {}, 'Toby has a tiny hammer')) : it.kind === 'standing' ? h('div', { class: 'card' }, h('div', { class: 'card-art' }, img('ic_f-9')), h('div', { class: 'card-name' }, 'Shoe Shine'), h('p', {}, 'Recover 1 Standing.'), h('small', {}, 'New laces too')) : it.kind === 'postcard' ? h('div', { class: 'card' }, h('div', { class: 'card-art' }, img('ic_d-4')), h('div', { class: 'card-name' }, 'Postcards Home'), h('p', {}, 'Lose 3 Drift. People feel closer when they get a letter.'), h('small', {}, 'Stamps are included')) : null;
      const own = it.kind === 'product' ? run.products.find(p => p.id === it.id) : undefined;
      return h('div', { class: 'ware' + (it.sold ? ' sold' : '') }, extra ?? (it.kind === 'favor' ? favorCard(it.id) : productCard(it.id, own, own ? Math.min(2, own.lvl + 1) : run.person === 'ingrid' ? 1 : 0)), own && !it.sold ? h('b', { class: 'tuneup' }, 'Improves yours') : null, h('button', { class: 'price', disabled: it.sold, 'aria-disabled': String(run.money < it.price), onclick: click(() => { if (it.kind === 'tuneup' && run.money >= it.price) { tunePick(run, i => { buy(run, it, i); audio.sound.win(); app.save(); draw(); }); return; } const err = buy(run, it); if (err) { app.toast(err, 'bad'); audio.sound.bad(); } else { audio.sound.coin(); app.save(); draw(); } }) }, it.sold ? 'Sold' : '$' + it.price)); })),
    h('div', { class: 'foot' }, h('div', { class: 'tray' }, h('label', {}, 'Sample case. Click a product to sell it.'), caseRow(run, i => sellDialog(i, draw))), h('div', { class: 'tray' }, h('label', {}, `Favors, ${run.favors.length} of ${MAX_FAVORS}`), h('div', { class: 'favors' }, run.favors.map((f, i) => tip(h('button', { class: 'fav', 'aria-label': FAVOR[f.id].name, onclick: click(() => modal('small', close => [favorCard(f.id), h('div', { class: 'row' }, h('button', { class: 'danger', onclick: click(() => { run.favors.splice(i, 1); run.money += 3; close(); draw(); }) }, 'Let them off for $3'), h('button', { class: 'primary', 'data-first': true, onclick: click(close) }, 'Keep it'))])) }, img(FAVOR[f.id].icon), h('i', {}, FAVOR[f.id].cost)), () => favorCard(f.id))))),
      h('div', { class: 'row' }, h('button', { onclick: click(() => { const c = 2 + run.rerolls; if (run.money < c) { app.toast(`New stock costs $${c}.`, 'bad'); return; } run.money -= c; run.rerolls++; stockShop(run); audio.sound.page(); app.save(); draw(); }) }, `New stock, $${2 + run.rerolls}`), h('button', { class: 'primary big', onclick: click(() => { toChart(run); runScreen(); }) }, 'Back on the road')))); };
  draw();
}
async function event() {
  const run = app.run!, r = rngFor(run, 'event' + run.at); const pool = EVENTS.filter(e => e.acts.includes(run.act) && !run.metThisRun.includes('ev-' + e.id)); const e = r.pick(pool.length ? pool : EVENTS);
  app.show(page('blank', e.bg)); const ok = (c: typeof e.choices[number]) => { const n = c.need ?? {}; return (n.money ?? 0) > run.money ? `You need $${n.money}` : (n.lev ?? 0) > run.leverage ? `You need ${n.lev} Leverage` : (n.standing ?? 0) > run.standing ? `You need ${n.standing} Standing` : (n.products ?? 0) > run.products.length ? 'Your case is too empty' : undefined; };
  const k = await talk({ bg: e.bg, title: e.title, time: e.time, lines: e.lines, choices: e.choices.map(c => ({ text: c.text, note: c.note, off: ok(c) })) }); run.metThisRun.push('ev-' + e.id);
  const c = e.choices[k], g = { ...c.gift } as Gift & { product?: string; lose?: boolean }; const out: string[] = [];
  if (g.lose && run.products.length) { const [x] = run.products.splice(0, 1); out.push(`Lost ${PRODUCT[x.id].name}.`); }
  if (g.tune) for (let q = 0; q < (g.text === 'two' ? 2 : 1); q++) { const cs = run.products.filter(p => p.lvl < 2); if (cs.length) { const x = r.pick(cs); x.lvl++; out.push(`Tuned up ${PRODUCT[x.id].name}.`); } }
  if (g.product) { const id = g.product === 'rare' ? (rollProducts(run, r, 3, true).sort((a, b) => 'cur'.indexOf(PRODUCT[b].rarity[0]) - 'cur'.indexOf(PRODUCT[a].rarity[0]))[0]) : g.product; if (gain(run, id)) out.push(`Gained ${PRODUCT[id].name}.`); else { run.money += 6; out.push(`Your case is full, so you sold the ${PRODUCT[id].name} for $6.`); } }
  if (g.text === 'bet') { const won = r.chance(.5); if (won) g.money = 10; out.push(won ? 'You won the hand.' : 'You lost the hand.'); }
  out.push(give(g)); await talk({ bg: e.bg, time: e.time, lines: [...c.result, `(${out.filter(Boolean).join(' ') || 'You go on your way.'})`] }); toChart(run); app.save(); runScreen();
}
/** Shows every product as it would be after a tune-up, and reports the one that the player chose. */
function tunePick(run: Run, then: (i: number) => void, free = true) {
  modal('swap', close => [h('h2', {}, 'Choose what to improve'), h('div', { class: 'cards mini' }, run.products.map((p, i) => h('button', { class: 'pick', disabled: p.lvl >= 2, onclick: click(() => { close(); then(i); }) }, productCard(p.id, p, Math.min(2, p.lvl + 1))))), free ? h('button', { onclick: click(close) }, 'Go back') : h('span')], free);
}
function rest() {
  if (app.meta.runs <= 1) return quietRest();
  const run = app.run!, f = pickOf(FELLOWS, run.depth + run.seed.length + run.seed.charCodeAt(0)); app.show(page('blank', 'bg_diner')); const full = run.standing >= PERSON[run.person].standing, canTune = run.products.some(p => p.lvl < 2);
  void (async () => {
    const k = await talk({ bg: 'bg_diner', title: 'The Diner', who: f.id, lines: f.lines, choices: [{ text: 'Sit down for a while', note: 'Recover 1 Standing.', off: full ? 'You are fully rested' : undefined }, { text: 'Work on your samples', note: 'Choose a product to tune up.', off: canTune ? undefined : 'Nothing to tune up' }, { text: CAST[f.id].name, note: f.note }] });
    const done = async (s: string) => { await talk({ bg: 'bg_diner', lines: [`(${s})`] }); toChart(run); app.save(); runScreen(); };
    if (k === 0) return done(give({ standing: 1 })); if (k === 2) return done(give(f.gift));
    tunePick(run, i => { run.products[i].lvl++; audio.sound.win(); void done(`Tuned up ${PRODUCT[run.products[i].id].name}.`); }, false);
  })();
}
/** The first trip has nobody strange at the counter. It is only a place to rest or to work on the case. */
function quietRest() {
  const run = app.run!, full = run.standing >= PERSON[run.person].standing, canTune = run.products.some(p => p.lvl < 2); app.show(page('blank', 'bg_diner'));
  void (async () => {
    const done = async (s: string) => { await talk({ bg: 'bg_diner', lines: [`(${s})`] }); toChart(run); app.save(); runScreen(); };
    const k = await talk({ bg: 'bg_diner', title: 'An hour off', lines: ['(You have an hour before your next walk. The diner is quiet, and there is fresh coffee.)'], choices: [{ text: 'Rest your feet', note: 'You get 1 Standing back.', off: full ? 'You have all of your Standing' : undefined }, { text: 'Work on your samples', note: 'Choose something in your sample case to improve.', off: canTune ? undefined : 'You have nothing to improve' }, { text: 'Do nothing at all', note: 'You move on.' }] });
    if (k === 0) return done(give({ standing: 1 })); if (k !== 1) return done('It was a very good day.');
    tunePick(run, i => { run.products[i].lvl++; audio.sound.win(); void done(`Your ${PRODUCT[run.products[i].id].name} works better now.`); }, false);
  })();
}
function garage() {
  const run = app.run!; const root = page('garage', 'bg_depot', h('div', { class: 'hud-top' }, topBar(run))); app.show(root); audio.sound.win();
  root.append(h('div', { class: 'headline' }, h('h1', {}, 'You have been promoted'), h('p', {}, 'Gus is holding two sets of keys. You can take one.')), h('div', { class: 'keeper' }, img(face('gus')), h('q', {}, 'Bring it back with the same number of wheels.')),
    h('div', { class: 'offers two' }, run.garage.map(id => { const v = VEHICLE[id], ex = (L: number) => Math.min(L, v.start + v.rate * L); return h('button', { class: 'offer', style: '--c:#6cb6ff', onclick: click(() => { run.vehicle = id; nextAct(run); app.save(); runScreen(); }) }, h('div', { class: 'ride' }, img(v.icon)), h('div', { class: 'offer-body' }, h('h2', {}, v.name), h('p', {}, local(v.text)), h('p', {}, local(`Each ride counts as ${v.start} miles to start, plus ${v.rate} for every mile${v.crow ? ' in a straight line' : ''}.`)), h('small', {}, local(`A 5 mile trip counts as ${mi(ex(5))}. A 20 mile trip counts as ${mi(ex(20))}.`)))); })),
    h('div', { class: 'foot' }, h('button', { onclick: click(() => { nextAct(run); app.save(); runScreen(); }) }, `Keep ${run.vehicle === 'foot' ? 'walking' : 'the ' + VEHICLE[run.vehicle].name}`), h('button', { class: 'quiet', onclick: click(() => { run.phase = 'over'; app.go('run'); }) }, 'Go home for good')));
}
async function victory() {
  const run = app.run!, m = app.meta; app.show(page('blank', 'bg_last')); audio.playTune('title');
  if (!m.flags['v' + run.seed + run.circuit]) { m.flags['v' + run.seed + run.circuit] = 1; m.wins++; m.flags.maxclause = Math.min(CLAUSES.length, Math.max(m.flags.maxclause ?? 1, run.clause + 1)); m.bestCircuit = Math.max(m.bestCircuit, run.circuit + 1); app.feat('circuit'); if (run.circuit) app.feat('circuit2'); if (run.person === 'calvin') app.feat('walker'); saveMeta(m); await talk({ bg: 'bg_last', lines: WIN, title: 'Home' }); }
  app.show(page('ending', 'keyart', h('div', { class: 'headline' }, h('h1', {}, 'The day is done'), h('p', {}, 'The world will hold until spring. In spring, somebody has to go around again.')), h('div', { class: 'row center' }, h('button', { class: 'primary big', onclick: click(() => { nextCircuit(run); app.save(); runScreen(); }) }, 'Set out again in the spring'), h('button', { onclick: click(() => { over(true); }) }, 'Retire with honors'))));
}
function over(won = false) {
  const run = app.run!, m = app.meta, ten = tenureOf({ ...run, phase: won ? 'victory' : 'over' }); m.tenure += ten; m.bestDepth = Math.max(m.bestDepth, run.records.length); if (run.daily) m.daily[run.seed.slice(6)] = run.records.length;
  m.flags.back = won ? 3 : run.standing > 0 ? 2 : 1; saveRun(null); app.run = null; saveMeta(m); audio.playTune('depot');
  const worst = run.records.slice().sort((a, b) => (b.total - b.best) - (a.total - a.best))[0];
  app.show(page('over', won ? 'keyart' : 'bg_office', h('section', { class: 'panel final' }, h('h1', {}, won ? 'Retired with honors' : run.standing > 0 ? 'You handed in your case' : 'The company has let you go'), h('p', {}, won ? 'Marge has kept your peg on the wall.' : 'You ran out of Standing. Marge will hire you back in the morning, and you will start again with a new map.'),
    h('div', { class: 'grid4' }, [['Days', run.records.length], ['Furthest', actName[run.act] + (run.circuit ? `, year ${run.circuit + 1}` : '')], ['In your pocket', '$' + run.money], ['Dimes', '+' + ten]].map(([a, b]) => h('div', {}, h('b', {}, b), h('small', {}, a)))),
    run.records.length ? h('div', { class: 'spark', 'aria-label': 'Share of the allowance used on each day' }, run.records.map(r => tip(h('i', { tabindex: 0, class: r.lost ? 'bad' : r.type === 'audit' ? 'audit' : '', style: `height:${Math.min(100, r.total / r.allowance * 72)}%` }), () => h('div', { class: 'tipbox' }, h('b', {}, r.name), h('p', {}, `You walked ${mi(r.total)}. The limit was ${mi(r.allowance)}, and the shortest way was ${mi(r.best)}.`)))), h('u', {})) : null,
    worst && worst.total - worst.best > .3 ? h('p', { class: 'soft' }, `Your hardest day was in ${worst.name}. There was a way that was ${far(worst.total - worst.best)} shorter.`) : null,
    h('div', { class: 'tray' }, h('label', {}, 'What you carried'), h('div', { class: 'case' }, run.products.map(p => tip(h('span', { class: `slot r-${PRODUCT[p.id].rarity}`, tabindex: 0 }, img(PRODUCT[p.id].icon)), () => productCard(p.id, p))))),
    h('div', { class: 'row' }, h('button', { class: 'primary big', onclick: click(() => app.go('depot')) }, 'Back to the Depot')))));
}
void firstLeverage; void favorPool; void RARITY; void CUSTOMER_ART;
