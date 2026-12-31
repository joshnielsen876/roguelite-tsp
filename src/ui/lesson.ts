import { app, click } from '../app';
import * as audio from '../audio';
import { nearestDoor } from '../core/solver';
import { evaluate } from '../core/evaluate';
import { generate, matrix } from '../core/territory';
import { VEHICLE } from '../data/products';
import { FIRST_MAP, KNOCK, lines, MOTHER, OFFER, RIDE } from '../data/opening';
import { far, h, img, measure, mi, wait } from './dom';
import { HOOD_COLORS, beside, MapView, preload } from './map';
import { modal } from './settings';
import { talk, words } from './scenes';
import { litArt } from './time';

const KIT = { products: [], vehicle: VEHICLE.foot, leverage: 0, money: 0, drift: 0, wager: 0 };
const PLACES = ['Your house', 'Goldfarb', 'Hollis', 'Lombardi', 'Coleman'];
/** Dutch's afternoon: four houses, and his own way around them. The Colemans are the last house on his list, on the far side of town. */
function dutchsMap() {
  const t = generate({ seed: 'porch1440', act: 0, stops: 4, gold: 0, hoods: 3, conds: [], growth: 0 }), m = matrix(t), his = nearestDoor(t, m, []);
  const names = PLACES.slice(1); t.stops[0].name = PLACES[0]; his.forEach((id, i) => { t.stops[id].name = names[i]; t.stops[id].letter = names[i][0]; });
  return { t, m, his };
}

/** The story before the job. Somebody knocks, and the player helps him. Resolves when June has moved to the Depot. */
export async function prologue() {
  app.time = 'day'; audio.playTune('title'); audio.ambience(null);
  const date = h('p', {}, 'A Tuesday in March'), hall = h('main', { class: 'screen hall' }, h('div', { class: 'dateline still' }, date, h('small', {}, '1968'))); app.show(hall); await wait(app.meta.opts.motion ? 1900 : 700);
  audio.sound.door(0); await new Promise<void>(r => {
    const knock = window.setInterval(() => audio.sound.door(0), 3800);
    hall.replaceChildren(h('div', { class: 'dateline still' }, h('p', {}, 'Knock, knock, knock.'), h('small', {}, 'Somebody is at your front door.'), h('div', {}, h('button', { class: 'primary big', 'data-first': true, onclick: click(() => { clearInterval(knock); r(); }) }, 'Open the door')))); (hall.querySelector('button') as HTMLElement).focus();
  });
  audio.ambience('birds'); app.show(h('main', { class: 'screen blank' }, img(litArt('bg_porch', 'day'), 'bg')));
  await talk({ bg: 'bg_porch', time: 'day', lines: lines(KNOCK.beats) });
  const saved = await firstMap(); words.saved = String(saved);
  app.show(h('main', { class: 'screen blank' }, img(litArt('bg_porch', 'day'), 'bg')));
  await talk({ bg: 'bg_porch', time: 'day', lines: lines(OFFER.beats) });
  app.time = 'dusk'; audio.ambience('crickets'); app.show(h('main', { class: 'screen blank' }, img(litArt('bg_porch', 'dusk'), 'bg')));
  await talk({ bg: 'bg_porch', time: 'dusk', lines: lines(MOTHER.beats) });
  audio.ambience('rain'); app.show(h('main', { class: 'screen blank' }, img('bg_bus', 'bg'))); await talk({ bg: 'bg_bus', lines: lines(RIDE.beats) });
  app.meta.flags.prologue = 1; app.save();
}

/** A map with nothing on it except the houses and the way that Dutch would go. It is finished when the player has found a shorter one. */
function firstMap(): Promise<number> {
  measure.word = 'block'; const { t, m, his } = dutchsMap(); const cost = (o: number[]) => evaluate(t, m, KIT, o, false).total, goal = cost(his);
  const put = (s: string, yours = 0) => s.replaceAll('{his}', mi(goal)).replaceAll('{yours}', mi(yours)).replaceAll('{saved}', far(goal - yours));
  return new Promise(done => void (async () => {
    let route: number[] = [], tried = false;
    const u = () => parseFloat(getComputedStyle(document.documentElement).fontSize), tall = () => innerWidth <= 900 && innerHeight > innerWidth;
    const side = h('aside', { class: 'report lesson', 'aria-label': 'The map' });
    const mv = new MapView(() => ({ l: u(), t: u() * 2, r: tall() ? u() : beside(side, u()), b: tall() ? u() * 21 : u() * 2 }), () => side); mv.motion = app.meta.opts.motion;
    await preload([...Array.from({ length: 12 }, (_, i) => `map_a-${i}`), ...Array.from({ length: 12 }, (_, i) => `map_b-${i}`)]);
    mv.set(t, m); mv.homeArt = 'map_a-0'; mv.homeSize = 1.5; mv.ghost = his; mv.ghostColor = '#ff5a4d'; mv.ghostBy = -4;
    const root = h('main', { class: 'screen plan act0 first' }, mv.el, side); app.show(root); mv.start(); app.leave = () => mv.stop();
    const draw = () => {
      const ev = evaluate(t, m, KIT, route), full = !ev.missing.length, c = ev.total, won = full && c < goal - .01; if (full) tried = true;
      mv.ev = ev; mv.order = route; mv.redraw();
      const next = ev.missing.slice().sort((a, b) => Math.hypot(mv.pos(a).x - mv.pos(0).x, mv.pos(a).y - mv.pos(0).y) - Math.hypot(mv.pos(b).x - mv.pos(0).x, mv.pos(b).y - mv.pos(0).y))[0];
      mv.coach = !route.length && !tried ? { from: mv.pos(0), to: mv.pos(next), drag: false, t0: performance.now() } : null;
      side.replaceChildren(h('h2', {}, FIRST_MAP.title), h('p', {}, put(FIRST_MAP.text)),
        h('div', { class: 'versus' }, h('div', { class: 'his' }, h('i'), h('span', {}, 'Dutch’s way'), h('b', {}, far(goal))), h('div', { class: 'yours' + (won ? ' won' : '') }, h('i'), h('span', {}, full ? 'Your way' : 'Your way so far'), h('b', {}, route.length ? far(full ? c : c - ev.legs[ev.legs.length - 1].len) : '…'))),
        h('ol', { class: 'legs' }, route.map((id, i) => h('li', {}, h('span', { class: 'num', style: `background:${HOOD_COLORS[t.stops[id].hood % 5]}` }, i + 1), h('span', { class: 'nm' }, t.stops[id].name), h('span', { class: 'cost' }, mi(ev.legs[i].len)))), full ? h('li', {}, h('span', { class: 'num' }, '⌂'), h('span', { class: 'nm' }, 'Back to the bus stop'), h('span', { class: 'cost' }, mi(ev.legs[route.length].len))) : null),
        h('p', { class: 'verdict' + (won ? ' good' : ''), 'aria-live': 'polite' }, !full ? route.length ? `${ev.missing.length} more to go.` : '' : put(won ? FIRST_MAP.shorter : Math.abs(c - goal) < .01 ? FIRST_MAP.same : FIRST_MAP.longer, c)),
        h('div', { class: 'go row' }, h('button', { class: full && !won ? 'primary pulse' : '', disabled: !route.length, onclick: click(() => { route = []; audio.sound.remove(); draw(); }) }, 'Clear'), h('button', { class: 'primary big' + (won ? ' pulse' : ''), disabled: !won, onclick: click(() => { mv.stop(); done(Math.round((goal - c) * 10) / 10); }) }, 'Give the map back')));
      if (won) audio.sound.win();
    };
    const at = (e: PointerEvent) => { const r = mv.el.getBoundingClientRect(); return mv.stopAt(e.clientX - r.left, e.clientY - r.top); };
    mv.el.addEventListener('pointermove', e => { const s = at(e); mv.hover = s > 0 ? s : -1; mv.el.style.cursor = s > 0 ? 'pointer' : 'default'; mv.preview = s > 0 && !route.includes(s) ? [route[route.length - 1] ?? 0, s] : null; });
    mv.el.addEventListener('pointerup', e => { const s = at(e); if (s <= 0) return; mv.preview = null; if (route.includes(s)) { route = route.filter(x => x !== s); audio.sound.remove(); } else { route = [...route, s]; audio.sound.add(route.length); } draw(); });
    draw();
    modal('intro', close => [img('ic_d-3', 'intro-art'), h('h2', {}, FIRST_MAP.title), h('p', {}, put(FIRST_MAP.text)), h('button', { class: 'primary', 'data-first': true, onclick: click(close) }, 'Look at the map')], false);
    if (import.meta.env.DEV || location.hash === '#test') (globalThis as Record<string, unknown>).lesson = { t, his, set: (o: number[]) => { route = o; draw(); }, cost, mv };
  })());
}
