import { app, click } from '../app';
import * as audio from '../audio';
import { CASE, FIRST_THREE, KEY, lines } from '../data/opening';
import { PRODUCT } from '../data/products';
import { h, img, wait } from './dom';
import { talk } from './scenes';

/** The brush that the player chose on the first evening. */
export const firstPick = () => FIRST_THREE[(app.meta.flags.first ?? 1) - 1].id;

/** Marge opens the empty sample case. The player tries three brushes and puts one of them in the first pocket. */
export async function chooseFirst(bg: string) {
  await talk({ bg, lines: lines(CASE.beats), who: 'marge', over: true });
  await new Promise<void>(done => {
    const tried = new Set<string>(); const pocket = h('div', { class: 'pocket' });
    const title = h('h1', {}, 'Your sample case'), say = h('p', { 'aria-live': 'polite' }, 'Pick up a brush to try it.');
    const shelf = h('div', { class: 'three' }), root = h('div', { class: 'veil firstcase' }, h('section', { role: 'dialog', 'aria-label': 'Your sample case' }, h('div', { class: 'bigcase' }, img('case_open'), pocket), h('div', { class: 'side' }, title, say, shelf)));
    const draw = () => shelf.replaceChildren(...FIRST_THREE.map(f => h('button', { class: 'brush' + (tried.has(f.id) ? ' tried' : ''), 'data-brush': f.id, onclick: click(() => void pick(f)) }, img(PRODUCT[f.id].icon), h('div', {}, h('b', {}, PRODUCT[f.id].name), h('small', {}, f.line)))));
    const pick = async (f: typeof FIRST_THREE[number]) => {
      root.remove();
      const again = tried.has(f.id); tried.add(f.id);
      const k = await talk({ bg, who: 'marge', over: true, lines: again ? [`marge:0 The ${PRODUCT[f.id].name} again? It's a good one.`] : lines(f.try), choices: [{ text: 'This is the one', note: 'Put it in your sample case.' }, { text: 'Let me look at the others' }] });
      if (k !== 0) { document.body.append(root); draw(); (shelf.querySelector(`[data-brush="${f.id}"]`) as HTMLElement).focus(); return; }
      app.meta.flags.first = FIRST_THREE.indexOf(f) + 1; document.body.append(root); shelf.remove(); say.textContent = `The ${PRODUCT[f.id].name} goes in the first pocket.`; pocket.replaceChildren(img(PRODUCT[f.id].icon)); audio.sound.win();
      await wait(app.meta.opts.motion ? 1500 : 700); await new Promise<void>(r => { const b = h('button', { class: 'primary big', onclick: click(() => r()) }, 'Close the case'); root.querySelector('.side')!.append(b); b.focus(); });
      root.remove(); await talk({ bg, who: 'marge', over: true, lines: [...lines(f.took), ...lines(KEY.beats)] }); done();
    };
    draw(); document.body.append(root); audio.sound.page(); (shelf.querySelector('button') as HTMLElement).focus();
  });
}
