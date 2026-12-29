import type { Held } from '../core/types';
import { FAVOR, PRODUCT, VEHICLE } from '../data/products';
import { CAST } from '../data/cast';
import { nodeOf, PERSON, slotsOf, type NodeType, type Run } from '../core/run';
import type { AuditId, CondId } from '../core/types';
import { app, click } from '../app';
import { h, img, local, tip } from './dom';
import { openSettings } from './settings';

export const RARITY = { common: 'Everyday', uncommon: 'Select', rare: 'Unlisted' };
export function productCard(id: string, held?: Held, lvl = held?.lvl ?? 0) {
  const p = PRODUCT[id];
  return h('div', { class: `card r-${p.rarity}` }, h('div', { class: 'card-art' }, img(p.icon)), h('div', { class: 'card-name' }, p.name, lvl ? h('span', { class: 'plus' }, '+'.repeat(lvl)) : null),
    h('p', {}, local(p.text(p.v[lvl], held))), h('small', {}, `From ${CAST[p.by]?.name ?? 'the Depot'}`));
}
export function favorCard(id: string) { const f = FAVOR[id]; return h('div', { class: 'card r-favor' }, h('div', { class: 'card-art' }, img(f.icon)), h('div', { class: 'card-name' }, f.name), h('p', {}, local(f.text)), h('small', {}, `Costs ${f.cost} Leverage${f.drift ? ` and adds ${f.drift} Drift` : ''} each time`)); }

/** The six (or five, or seven) slots of the sample case. */
export function caseRow(run: Run, on?: (i: number) => void) {
  const row = h('div', { class: 'case', 'aria-label': 'Sample case' });
  let from = -1;
  for (let i = 0; i < slotsOf(run); i++) {
    const p = run.products[i];
    const b = h('button', { class: 'slot' + (p ? ` r-${PRODUCT[p.id].rarity}` : ' empty'), 'data-slot': i, draggable: p ? 'true' : undefined, 'aria-label': p ? `${PRODUCT[p.id].name}. ${local(PRODUCT[p.id].text(PRODUCT[p.id].v[p.lvl], p))}` : 'Empty slot', onclick: click(() => p && on?.(i)) }, p ? [img(PRODUCT[p.id].icon), p.lvl ? h('i', { class: 'plus' }, '+'.repeat(p.lvl)) : null] : null);
    if (p) tip(b, () => productCard(p.id, p.id === 'ledger' ? { ...p, n: run.money } : p));
    b.addEventListener('dragstart', () => { from = i; }); b.addEventListener('dragover', e => { if (from >= 0) e.preventDefault(); });
    b.addEventListener('drop', () => { if (from < 0 || from === i) return; const [m] = run.products.splice(from, 1); run.products.splice(Math.min(i, run.products.length), 0, m); from = -1; row.dispatchEvent(new CustomEvent('reorder', { bubbles: true })); });
    row.append(b);
  }
  return row;
}
export const COND: Record<CondId, { name: string; text: string; icon: string }> = {
  appointments: { name: 'Appointments', icon: 'ic_c-7', text: 'Some people can only see you early. A house marked “by 4” must be one of the first 4 that you visit. Coming later counts as 3 more miles.' },
  parcels: { name: 'Parcels', icon: 'ic_d-8', text: 'You carry a parcel from one house to another. A house marked “parcel from Hollis” must come after Hollis. Going there first counts as 4 more miles.' },
  tolls: { name: 'Toll bridges', icon: 'ic_e-0', text: 'Each bridge adds its toll, in miles, every time you cross it.' },
  rail: { name: 'Rail line', icon: 'ic_f-10', text: 'The teal line is a train. Boarding costs 1 mile, and each mile aboard costs about a fifth of a mile. Your route takes it whenever it is the shorter way.' },
  phone: { name: 'A call is expected', icon: 'ic_d-11', text: 'Marge will call you while you are out with one more house to visit. It will be somewhere inside the dashed circle. Your limit already includes it.' },
  parade: { name: 'Parade', icon: 'ic_c-4', text: 'Streets full of people take longer. They count as 60% more.' },
  expansion: { name: 'The Expansion', icon: 'ic_f-10', text: 'The roads are growing while you walk. Every trip makes the later ones a little longer, so take the long ones early.' },
};
export const AUDIT: Record<AuditId, { name: string; who: string; text: string }> = {
  quarterly: { name: 'The Review', who: 'priya', text: 'Your longest walk between two houses counts twice.' },
  race: { name: 'Straightline Direct', who: 'sterling', text: 'Sterling Vance works the same doors in the order shown. Any house that he reaches before you counts as 2 more miles, because you have to win the customer back.' },
  toll: { name: 'The Toll Authority', who: 'lorraine', text: 'Any stretch of road that you use a second time counts twice.' },
  stretch: { name: 'The Stretch', who: 'odom', text: 'The map is expanding much faster than usual. Every trip makes the later ones longer.' },
  closing: { name: 'The Closing', who: 'customer', text: 'Your longest trip counts twice, and every trip makes the later ones longer. The Customer would like you to stay.' },
};
export const NODE: Record<NodeType, { name: string; icon: string; text: string }> = {
  territory: { name: 'Streets', icon: 'map_a-1', text: 'A day of visiting houses.' }, rush: { name: 'Rush order', icon: 'ic_c-7', text: 'A harder day. It pays $6 more, and the suppliers offer you better things at supper.' },
  shop: { name: 'Commissary', icon: 'ic_f-7', text: 'Toby’s store. Spend your money on things for your sample case.' }, event: { name: 'Somebody on the road', icon: 'map_b-9', text: 'You meet somebody on the way.' },
  rest: { name: 'Diner', icon: 'map_a-7', text: 'A day off. Get some Standing back, or improve something in your sample case.' }, audit: { name: 'Review', icon: 'ic_d-7', text: 'The last day here. It has a special rule.' },
};
const stat = (icon: string, val: string, label: string, text: string, cls = '') => tip(h('div', { class: 'stat ' + cls, tabindex: 0, 'aria-label': `${label}: ${val}` }, img(icon), h('b', {}, val)), () => h('div', { class: 'tipbox' }, h('b', {}, label), h('p', {}, text)));
export function topBar(run: Run) {
  const v = VEHICLE[run.vehicle], full = PERSON[run.person].standing;
  // Each of these turns up when the player first has some, and stays from then on.
  const known = (id: string, has: boolean) => { const s = app.meta.seen; if (app.meta.runs <= 1 && !run.records.length) return null; if (has && !s.includes('has-' + id)) { s.push('has-' + id); return 'fresh'; } return s.includes('has-' + id) ? '' : null; };
  const lost = known('standing', !!app.meta.flags.shoes || app.meta.runs > 1), cash = known('money', run.money > 0), owed = known('leverage', run.leverage > 0), drift = known('drift', run.drift > 0);
  return h('header', { class: 'topbar' },
    lost === null ? null : tip(h('div', { class: 'stat standing ' + lost, tabindex: 0, 'aria-label': `Standing: ${run.standing} of ${full}` }, Array.from({ length: Math.max(full, run.standing) }, (_, i) => h('span', { class: i < run.standing ? 'shoe' : 'shoe off' }, img('ic_f-9')))), () => h('div', { class: 'tipbox' }, h('b', {}, `Standing: ${run.standing}`), h('p', {}, 'How patient the company is with you. You lose some when you walk past your limit. When it runs out, Marge has to let you go.'))),
    cash === null ? null : stat('ic_f-7', '$' + run.money, 'Money', 'Your share of what you sell. You can spend it at the Commissary.', cash),
    owed === null ? null : stat('ic_f-8', run.leverage + '', 'Leverage', 'How many good turns people would do for you. You spend it when you ask for a favor. You can hold 10.', owed),
    drift === null ? null : stat('ic_f-10', run.drift + '', 'Drift', `Some favors pull the roads out of shape. Right now every road is ${(run.drift * 1.5).toFixed(1)}% longer than it should be.`, (run.drift > 5 ? 'hot ' : '') + drift),
    run.person !== 'calvin' && v.id !== 'foot' ? stat(v.icon, v.name, v.name, local(`Each ride counts as ${v.start} miles to start, plus ${v.rate} for every mile${v.crow ? ' in a straight line' : ''}. When walking is cheaper, you walk. ${v.text}`), 'wide') : null,
    h('div', { class: 'grow' }), h('button', { class: 'quiet', onclick: click(() => openSettings()) }, 'Menu'));
}
export const actName = ['Maple Hollow', 'The County', 'The Coast', 'The Far Country', 'The Last Mile'];
export function describe(src: string, run: Run): string {
  const [k, v] = src.split(':'); const nm = (i: string) => run.t?.stops[+i]?.name ?? '';
  switch (k) {
    case 'slot': return run.products[+v] ? PRODUCT[run.products[+v].id].name : 'Product'; case 'vehicle': return VEHICLE[v].name; case 'toll': return 'Toll';
    case 'audit': return v === 'toll' ? 'Road used again' : 'Counts twice'; case 'favor': return 'Long Morning'; case 'person': return 'Good shoes'; case 'late': return `Late at ${nm(v)}`; case 'parcel': return `No parcel at ${nm(v)}`; case 'rival': return `Sterling beat you to ${nm(v)}`;
    case 'sales': return 'Your share of the sales'; case 'gold': return 'The $ houses'; case 'thrift': return 'Bonus for a short walk'; case 'wager': return 'You won Dutch’s bet'; case 'rush': return 'Rush order'; case 'audit$': return 'Audit passed'; case 'territory': return 'You finished on time, and people noticed'; default: return k;
  }
}
export const ART_ACT = ['bg_porch', 'bg_toll', 'bg_bridge', 'bg_shelf', 'bg_orbit'];
export { app, nodeOf };
