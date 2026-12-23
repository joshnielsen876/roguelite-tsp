import { PRODUCTS } from '../data/products';
import type { Run } from './run';

/** Everything that survives the end of a run. */
export interface Meta {
  v: 1; script?: number; tenure: number; runs: number; wins: number; bestDepth: number; bestCircuit: number; clause: number; person: string;
  unlocked: string[]; seen: string[]; talk: Record<string, number>; bond: Record<string, number>; met: string[]; flags: Record<string, number>;
  daily: Record<string, number>; feats: string[]; bestRating: number;
  opts: { music: number; sfx: number; speed: number; motion: boolean; text: number };
}
/** The edition of the dialogue. A save from an older edition keeps its unlocks, meets everybody again, and starts at the first scene. A route in progress cannot carry over, because its distances were in miles. */
const SCRIPT = 3;
export const fresh = (): Meta => ({
  v: 1, script: SCRIPT, tenure: 0, runs: 0, wins: 0, bestDepth: 0, bestCircuit: 0, clause: 0, person: 'june', unlocked: ['june'], seen: [], talk: {}, bond: {}, met: [], flags: {}, daily: {}, feats: [], bestRating: 0,
  opts: { music: .6, sfx: .8, speed: 1, motion: !matchMedia('(prefers-reduced-motion: reduce)').matches, text: 1 },
});
const read = <T>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as T; } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* Private windows refuse storage. The game still runs. */ } };
export const loadMeta = (): Meta => { const f = fresh(), m = read<Partial<Meta>>('lastmile.meta'); if (!m) return f;
  const kept = { ...f, ...m, opts: { ...f.opts, ...m.opts } }; if (m.script === SCRIPT) return kept;
  try { localStorage.removeItem('lastmile.run'); } catch { /* Nothing was saved. */ }
  const flags = Object.fromEntries(Object.entries(kept.flags).filter(([k]) => ['maxclause', 'beatsterling'].includes(k))); return { ...kept, script: SCRIPT, runs: 0, seen: [], talk: {}, bond: {}, met: [], flags };
};
export const saveMeta = (m: Meta) => write('lastmile.meta', m);
export const loadRun = () => read<Run>('lastmile.run');
export const saveRun = (r: Run | null) => r ? write('lastmile.run', r) : localStorage.removeItem('lastmile.run');

/** Products that a new player starts without. Each pack is bought once with Tenure and joins every later run. */
export const PACKS: { id: string; name: string; cost: number; items: string[]; text: string; icon: string }[] = [
  { id: 'crossed', name: 'The Crossed Wires Line', cost: 5, items: ['compact', 'compass', 'dustbag'], icon: 'ic_d-1', text: 'Goods for people who tangle their thread on purpose.' },
  { id: 'housewares', name: 'The Housewarming Line', cost: 6, items: ['sealed', 'party', 'casserole'], icon: 'ic_c-5', text: 'Goods for finishing one neighborhood before starting the next.' },
  { id: 'reference', name: 'The Reference Shelf', cost: 7, items: ['volume', 'index', 'ruler'], icon: 'ic_b-3', text: 'Goods for salespeople who read the doorplates.' },
  { id: 'longhaul', name: 'The Long Haul Line', cost: 8, items: ['postcard', 'cleaver', 'odometer'], icon: 'ic_d-4', text: 'Goods for maps with a great deal of nothing in them.' },
  { id: 'devotions', name: 'The Quiet Devotions', cost: 9, items: ['candle', 'beads', 'shrine'], icon: 'ic_c-11', text: 'Goods for people who keep something in reserve.' },
  { id: 'impossible', name: 'The Unlisted Catalog', cost: 12, items: ['mirror', 'vacuum', 'revolving', 'hourglass'], icon: 'ic_b-5', text: 'Goods that the printers decline to describe.' },
];
export const AIDS = [
  { id: 'tidy', name: 'Tidy Up', cost: 4, icon: 'ic_a-7', text: 'Miss Finch’s habit. Twice a day, it makes the single best improvement to your route.' },
  { id: 'opinion', name: 'Second Opinion', cost: 6, icon: 'ic_a-9', text: 'Once a day, Miss Gokhale tells you how far your plan is above the best route that her surveyors can find.' },
];
const locked = new Set(PACKS.flatMap(p => p.items));
export const poolOf = (m: Meta) => PRODUCTS.filter(p => p.by !== 'priya' || m.flags.metgokhale).map(p => p.id).filter(id => !locked.has(id) || PACKS.some(p => m.unlocked.includes(p.id) && p.items.includes(id)));

export const FEATS: { id: string; name: string; text: string }[] = [
  { id: 'first', name: 'Foot in the Door', text: 'Finish your first day.' }, { id: 'review', name: 'Meets Expectations', text: 'Pass your first review.' },
  { id: 'half', name: 'Suspiciously Thrifty', text: 'Finish a day using half of its allowance or less.' }, { id: 'par', name: 'Shortest Way Home', text: 'Match the surveyors’ best route on a map with 8 or more doors.' },
  { id: 'coffee', name: 'Stayed for Coffee', text: 'Accept Edna’s coffee for the first time.' }, { id: 'confidant', name: 'The Far End', text: 'Hear ten of Edna’s stories.' },
  { id: 'cosmic', name: 'Form 27-B', text: 'Move a house without asking the people inside.' }, { id: 'drift', name: 'Load-Bearing Error', text: 'Reach 8 Drift on one trip.' },
  { id: 'circuit', name: 'Closing', text: 'Go all the way and home again.' }, { id: 'circuit2', name: 'Same Time Next Year', text: 'Go all the way round twice in one trip.' },
  { id: 'walker', name: 'Self-Starter, Own Shoes', text: 'Go all the way and home again as Calvin, on foot.' }, { id: 'full', name: 'Full Sample Case', text: 'Fill every slot in your sample case.' },
  { id: 'rolodex', name: 'People Person', text: 'Meet 25 people.' }, { id: 'home', name: 'Somebody Is Home', text: 'Reach the last address on the dispatch slip.' },
];
