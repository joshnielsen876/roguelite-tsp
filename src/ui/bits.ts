import type { Held } from '../core/types';
import { FAVOR, PRODUCT, VEHICLE } from '../data/products';
import { CAST } from '../data/cast';
import { nodeOf, PERSON, slotsOf, type NodeType, type Run } from '../core/run';
import type { AuditId, CondId } from '../core/types';
import { app, click } from '../app';
import { h, img, tip } from './dom';
import { openSettings } from './settings';

export const RARITY = { common: 'Everyday', uncommon: 'Select', rare: 'Unlisted' };
export function productCard(id: string, held?: Held, lvl = held?.lvl ?? 0) {
  const p = PRODUCT[id];
  return h('div', { class: `card r-${p.rarity}` }, h('div', { class: 'card-art' }, img(p.icon)), h('div', { class: 'card-name' }, p.name, lvl ? h('span', { class: 'plus' }, '+'.repeat(lvl)) : null),
    h('p', {}, p.text(p.v[lvl], held)), h('small', {}, `${RARITY[p.rarity]} goods from ${CAST[p.by]?.name ?? 'the Depot'}`));
}
export function favorCard(id: string) { const f = FAVOR[id]; return h('div', { class: 'card r-favor' }, h('div', { class: 'card-art' }, img(f.icon)), h('div', { class: 'card-name' }, f.name), h('p', {}, f.text), h('small', {}, `Costs ${f.cost} Leverage${f.drift ? ` and adds ${f.drift} Drift` : ''}. Once per territory.`)); }

/** The six (or five, or seven) slots of the sample case. */
export function caseRow(run: Run, on?: (i: number) => void) {
  const row = h('div', { class: 'case', 'aria-label': 'Sample case' });
  let from = -1;
  for (let i = 0; i < slotsOf(run); i++) {
    const p = run.products[i];
    const b = h('button', { class: 'slot' + (p ? ` r-${PRODUCT[p.id].rarity}` : ' empty'), 'data-slot': i, draggable: p ? 'true' : undefined, 'aria-label': p ? `${PRODUCT[p.id].name}. ${PRODUCT[p.id].text(PRODUCT[p.id].v[p.lvl], p)}` : 'Empty slot', onclick: click(() => p && on?.(i)) }, p ? [img(PRODUCT[p.id].icon), p.lvl ? h('i', { class: 'plus' }, '+'.repeat(p.lvl)) : null] : null);
    if (p) tip(b, () => productCard(p.id, p.id === 'ledger' ? { ...p, n: run.money } : p));
    b.addEventListener('dragstart', () => { from = i; }); b.addEventListener('dragover', e => { if (from >= 0) e.preventDefault(); });
    b.addEventListener('drop', () => { if (from < 0 || from === i) return; const [m] = run.products.splice(from, 1); run.products.splice(Math.min(i, run.products.length), 0, m); from = -1; row.dispatchEvent(new CustomEvent('reorder', { bubbles: true })); });
    row.append(b);
  }
  return row;
}
export const COND: Record<CondId, { name: string; text: string; icon: string }> = {
  appointments: { name: 'Appointments', icon: 'ic_c-7', text: 'A door marked “by 4” must be one of the first 4 that you visit. Arriving later costs a late fee of 3 miles.' },
  parcels: { name: 'Parcels', icon: 'ic_d-8', text: 'A door marked “parcel from Hollis” must come after Hollis. Going there first costs 4 miles, because you will have to be sorry about it.' },
  tolls: { name: 'Toll bridges', icon: 'ic_e-0', text: 'Each bridge adds its toll, in miles, every time you cross it.' },
  rail: { name: 'Rail line', icon: 'ic_e-9', text: 'The teal line is a train. Boarding costs 1 mile, and each mile aboard costs about a fifth of a mile. Your route takes it whenever it is the shorter way.' },
  phone: { name: 'A call is expected', icon: 'ic_d-11', text: 'One more order will be phoned in while you are out, somewhere inside the dashed circle. Your allowance already covers it.' },
  parade: { name: 'Parade', icon: 'ic_c-4', text: 'Streets full of confetti cost 60% more to travel.' },
  expansion: { name: 'The Expansion', icon: 'ic_f-10', text: 'Every leg you travel makes all of the later legs a little longer. Long legs are cheaper when you take them early.' },
};
export const AUDIT: Record<AuditId, { name: string; who: string; text: string }> = {
  quarterly: { name: 'The Quarterly Review', who: 'priya', text: 'Head office bills your longest leg twice.' },
  race: { name: 'Straightline Direct', who: 'sterling', text: 'Sterling Vance works the same doors in the order shown. Any door that he reaches before you costs 2 miles to win back.' },
  toll: { name: 'The Toll Authority', who: 'lorraine', text: 'Any stretch of road that you use a second time is billed twice.' },
  stretch: { name: 'The Stretch', who: 'odom', text: 'The map is expanding much faster than usual. Every leg makes the later ones longer.' },
  closing: { name: 'The Closing', who: 'customer', text: 'Your longest leg is billed twice, and every leg makes the later ones longer. The Customer would like you to stay.' },
};
export const NODE: Record<NodeType, { name: string; icon: string; text: string }> = {
  territory: { name: 'Territory', icon: 'map_a-1', text: 'Visit every door and return. Then choose a product.' }, rush: { name: 'Rush order', icon: 'ic_c-7', text: 'A harder territory. It pays $6 more and offers better products.' },
  shop: { name: 'Commissary', icon: 'ic_f-7', text: 'Spend Commission on products and favors.' }, event: { name: 'Somebody on the road', icon: 'map_b-9', text: 'Meet someone and make a choice.' },
  rest: { name: 'Diner', icon: 'map_a-7', text: 'Recover 1 Standing or tune up a product.' }, audit: { name: 'Audit', icon: 'ic_d-7', text: 'The last territory of the act, with a rule of its own.' },
};
const stat = (icon: string, val: string, label: string, text: string, cls = '') => tip(h('div', { class: 'stat ' + cls, tabindex: 0, 'aria-label': `${label}: ${val}` }, img(icon), h('b', {}, val)), () => h('div', { class: 'tipbox' }, h('b', {}, label), h('p', {}, text)));
export function topBar(run: Run) {
  const v = VEHICLE[run.vehicle], full = PERSON[run.person].standing;
  return h('header', { class: 'topbar' },
    tip(h('div', { class: 'stat standing', tabindex: 0, 'aria-label': `Standing: ${run.standing} of ${full}` }, Array.from({ length: Math.max(full, run.standing) }, (_, i) => h('span', { class: i < run.standing ? 'shoe' : 'shoe off' }, img('ic_f-9')))), () => h('div', { class: 'tipbox' }, h('b', {}, `Standing: ${run.standing}`), h('p', {}, 'You lose 1 Standing for every 10% that you run over the allowance, up to 3 at a time. At zero, head office lets you go.'))),
    stat('ic_f-7', '$' + run.money, 'Commission', 'Money for the Commissary. You earn it from sales, gold accounts, thrift and wagers.'),
    stat('ic_f-8', run.leverage + '', 'Leverage', 'Goodwill you can call on. It pays for favors, which change the map. You gain 1 for each territory finished within its allowance and 1 for each gold account. You can hold 10.'),
    run.drift || run.act > 1 ? stat('ic_f-10', run.drift + '', 'Drift', `The damage your favors have done to distance. Every road is ${(run.drift * 1.5).toFixed(1)}% longer than the atlas says.`, run.drift > 5 ? 'hot' : '') : null,
    run.person !== 'calvin' ? stat(v.icon, v.name, v.name, v.id === 'foot' ? v.text : `Each leg costs ${v.start} to start, plus ${v.rate} for each mile${v.crow ? ' in a straight line' : ''}. When walking is cheaper, you walk. ${v.text}`, 'wide') : null,
    h('div', { class: 'grow' }), h('div', { class: 'where' }, `Act ${run.act + 1}${run.circuit ? `, circuit ${run.circuit + 1}` : ''}`), h('button', { class: 'quiet', onclick: click(() => openSettings()) }, 'Menu'));
}
export const actName = ['The Route', 'The Region', 'The Discrepancy', 'The Expansion', 'The Last Mile'];
export function describe(src: string, run: Run): string {
  const [k, v] = src.split(':'); const nm = (i: string) => run.t?.stops[+i]?.name ?? '';
  switch (k) {
    case 'slot': return run.products[+v] ? PRODUCT[run.products[+v].id].name : 'Product'; case 'vehicle': return VEHICLE[v].name; case 'toll': return 'Toll';
    case 'audit': return v === 'toll' ? 'Road used again' : 'Billed twice'; case 'favor': return 'Long Morning'; case 'person': return 'Good shoes'; case 'late': return `Late at ${nm(v)}`; case 'parcel': return `No parcel at ${nm(v)}`; case 'rival': return `Sterling beat you to ${nm(v)}`;
    case 'sales': return 'Sales'; case 'gold': return 'Gold accounts'; case 'thrift': return 'Thrift bonus'; case 'wager': return 'Wager won'; case 'rush': return 'Rush order'; case 'audit$': return 'Audit passed'; case 'territory': return 'Finished within allowance'; default: return k;
  }
}
export const ART_ACT = ['bg_porch', 'bg_toll', 'bg_bridge', 'bg_shelf', 'bg_orbit'];
export { app, nodeOf };
