import type { Meta } from './core/meta';
import { FEATS, loadMeta, saveMeta, saveRun } from './core/meta';
import type { Run } from './core/run';
import type { Time } from './data/script';
import { h, toast } from './ui/dom';
import * as audio from './audio';

export type Screen = 'title' | 'depot' | 'run';
/** The one shared state object. Screens read it, change it, and ask for the next screen. */
export const app = {
  meta: loadMeta() as Meta, run: null as Run | null, root: null as unknown as HTMLElement, leave: null as (() => void) | null,
  /** The hour in the story. It decides how every place is lit. */
  time: 'day' as Time,
  go: (() => {}) as (s: Screen) => void,
  save() { saveMeta(app.meta); if (app.run) saveRun(app.run); },
  show(...els: Node[]) { app.leave?.(); app.leave = null; app.root.replaceChildren(...els); },
  feat(id: string) {
    if (app.meta.feats.includes(id)) return; app.meta.feats.push(id); saveMeta(app.meta);
    const f = FEATS.find(x => x.id === id)!; (globalThis as { steam?: { achieve(id: string): void } }).steam?.achieve(id);
    const el = h('div', { class: 'feat', role: 'status' }, h('b', {}, f.name), h('span', {}, f.text)); document.body.append(el); setTimeout(() => el.remove(), 4600); audio.sound.win();
  },
  seen(id: string) { if (app.meta.seen.includes(id)) return true; app.meta.seen.push(id); return false; },
  toast,
};
/** Wraps a handler with the click sound. */
export const click = (f: (e: Event) => void) => (e: Event) => { audio.unlock(); audio.sound.click(); f(e); };
