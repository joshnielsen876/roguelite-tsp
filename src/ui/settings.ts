import { app, click } from '../app';
import { saveMeta, saveRun } from '../core/meta';
import * as audio from '../audio';
import { $, h } from './dom';

/** Opens a dialog over the current screen. Escape and the backdrop close it when `free` is true. */
export function modal(cls: string, content: (close: () => void) => Node | Node[], free = true): () => void {
  const back = document.activeElement as HTMLElement | null; const wrap = h('div', { class: 'veil', role: 'dialog', 'aria-modal': 'true' });
  const close = () => { wrap.remove(); removeEventListener('keydown', key, true); back?.focus?.(); };
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && free && wrap === [...document.querySelectorAll('.veil')].pop()) { e.stopPropagation(); close(); } if (e.key === 'Tab') { const f = [...wrap.querySelectorAll<HTMLElement>('button,input,select,[tabindex="0"]')].filter(x => !x.hasAttribute('disabled')); if (!f.length) return; const i = f.indexOf(document.activeElement as HTMLElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } };
  const c = content(close); const box = h('div', { class: 'modal ' + cls }, c); wrap.append(box); if (free) wrap.addEventListener('pointerdown', e => { if (e.target === wrap) close(); });
  document.body.append(wrap); addEventListener('keydown', key, true); ($('[data-first]', wrap) ?? $('button', wrap))?.focus(); return close;
}
export function applyOptions() { const o = app.meta.opts; audio.setDial(audio.STATIONS[Number(app.meta.flags.station) || 0]); audio.setVolume('music', o.music); audio.setVolume('sfx', o.sfx); document.documentElement.style.setProperty('--text', String(o.text)); document.documentElement.classList.toggle('still', !o.motion); }
export function openSettings() {
  const o = app.meta.opts; const save = () => { applyOptions(); saveMeta(app.meta); };
  const slider = (label: string, get: () => number, set: (v: number) => void) => h('label', { class: 'opt' }, label, h('input', { type: 'range', min: 0, max: 1, step: .05, value: get(), oninput: (e: Event) => { set(+(e.target as HTMLInputElement).value); save(); } }));
  const seg = <T,>(label: string, vals: [T, string][], get: () => T, set: (v: T) => void) => { const box = h('div', { class: 'seg' }); const draw = () => box.replaceChildren(...vals.map(([v, t]) => h('button', { 'aria-pressed': String(get() === v), onclick: click(() => { set(v); save(); draw(); }) }, t))); draw(); return h('div', { class: 'opt' }, label, box); };
  modal('settings', close => [
    h('h2', {}, 'Menu'), slider('Music', () => o.music, v => o.music = v), slider('Sound', () => o.sfx, v => o.sfx = v),
    seg('Walking speed', [[1, 'Normal'], [2, 'Fast'], [6, 'Instant']], () => o.speed, v => o.speed = v), seg('Text size', [[1, 'Normal'], [1.15, 'Large'], [1.3, 'Largest']], () => o.text, v => o.text = v),
    seg('Motion', [[true, 'Full'], [false, 'Reduced']], () => o.motion, v => o.motion = v),
    h('div', { class: 'opt' }, 'Window', h('button', { onclick: click(() => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()?.catch(() => app.toast('This window cannot go full screen.'))); }) }, 'Toggle full screen')),
    h('details', {}, h('summary', {}, 'Keyboard and mouse'), h('ul', {}, ['Click a door to add it to the end of your route.', 'Click a routed door, then another one, to swap them.', 'Right-click a door to take it off the route.', 'Drag a piece of the thread onto a door to insert it there.', 'The left and right arrow keys move between doors, and E adds or picks the door.', 'Z undoes, Y redoes, C clears, N uses Nearest Door, Enter sets out, Space pauses.'].map(x => h('li', {}, x)))),
    h('div', { class: 'row' }, app.run && app.run.phase !== 'over' ? h('button', { onclick: click(() => { close(); app.save(); app.run = null; app.go('title'); }) }, 'Save and leave') : null,
      app.run && app.run.phase !== 'over' ? h('button', { class: 'danger', onclick: click(e => { const b = e.target as HTMLElement; if (b.dataset.sure) { close(); app.run!.phase = 'over'; app.go('run'); saveRun(null); } else { b.dataset.sure = '1'; b.textContent = 'Click again to end this run'; } }) }, 'Resign from this run') : null,
      h('button', { class: 'primary', 'data-first': true, onclick: click(close) }, 'Back to work')),
  ]);
}
