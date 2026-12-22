import '@fontsource/jost/latin-400.css'; import '@fontsource/jost/latin-600.css'; import '@fontsource/jost/latin-700.css'; import '@fontsource/jost/latin-800.css'; import '@fontsource/yellowtail/latin-400.css';
import './ui/style.css';
import { app } from './app';
import { loadRun } from './core/meta';
import { depot, runScreen, title } from './ui/screens';
import { applyOptions } from './ui/settings';
import * as audio from './audio';

app.root = document.getElementById('app')!;
app.go = s => { if (s === 'title') title(loadRun()); else if (s === 'depot') depot(); else runScreen(); };
addEventListener('pointerdown', () => audio.unlock()); addEventListener('keydown', () => audio.unlock());
document.addEventListener('keydown', e => { if (e.key === 'F11' && !('desktop' in globalThis)) { e.preventDefault(); void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()); } });
applyOptions(); await document.fonts.ready.catch(() => null); app.go('title');
if (import.meta.env.DEV || location.hash === '#test') (globalThis as Record<string, unknown>).app = app;
