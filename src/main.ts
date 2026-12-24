import '@fontsource/jost/latin-400.css'; import '@fontsource/jost/latin-600.css'; import '@fontsource/jost/latin-700.css'; import '@fontsource/jost/latin-800.css'; import '@fontsource/yellowtail/latin-400.css';
import './ui/style.css';
import { app } from './app';
import { loadRun } from './core/meta';
import { depot, runScreen, title } from './ui/screens';
import { applyOptions } from './ui/settings';
import * as audio from './audio';
import { h, inline } from './ui/dom';

app.root = document.getElementById('app')!;
app.go = s => { if (s === 'title') title(loadRun()); else if (s === 'depot') depot(); else runScreen(); };
addEventListener('pointerdown', () => audio.unlock()); addEventListener('keydown', () => audio.unlock());
document.addEventListener('keydown', e => { if (e.key === 'F11' && !('desktop' in globalThis)) { e.preventDefault(); void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()); } });
if (import.meta.env.MODE === 'page') await loadPacks();
applyOptions(); await document.fonts.ready.catch(() => null); app.go('title');
if (import.meta.env.DEV || location.hash === '#test') (globalThis as Record<string, unknown>).app = app;

/** Loads the packed art of the one-page build and shows honest progress while it arrives. */
async function loadPacks() {
  const bar = h('i'), note = h('p', {}, 'Lacing up'); app.root.replaceChildren(h('main', { class: 'loading' }, h('h1', {}, 'Door to Door'), h('div', { class: 'bar' }, bar), note)); let done = 0;
  try {
    await Promise.all([1, 2, 3, 4, 5].map(async i => { const r = await fetch(`./art-${i}.json`); if (!r.ok) throw new Error(String(r.status)); const art = await r.json() as Record<string, string>; for (const [k, v] of Object.entries(art)) inline[k] = URL.createObjectURL(new Blob([Uint8Array.from(atob(v), c => c.charCodeAt(0))], { type: 'image/webp' })); bar.style.width = `${++done * 20}%`; }));
  } catch { note.textContent = 'The artwork did not arrive. Please reload the page.'; await new Promise(() => {}); }
}
