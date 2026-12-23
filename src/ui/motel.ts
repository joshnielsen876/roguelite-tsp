import { app, click } from '../app';
import * as audio from '../audio';
import { saveMeta } from '../core/meta';
import { RESIDENT, RESIDENTS } from '../data/depot';
import type { Line } from '../data/script';
import { ARRIVE, clues, lines as beats, OFFICE } from '../data/opening';
import { KEEPSAKES, LOOK, type Look } from '../data/motel';
import { CAST } from '../data/cast';
import { OVERHEARD, WELCOME } from '../data/overheard';
import { h, wait } from './dom';
import { Roam, type Spot, type Stage } from './roam';
import { card, meet, talk, words } from './scenes';
import { dateOf } from './time';
import { chooseFirst } from './firstcase';

type Place = 'lot' | 'office' | 'diner' | 'room' | 'yard';
const STAGES: Record<Place, Stage> = {
  lot: { art: 'st_lot', ratio: 2560 / 922, top: .1, bottom: 1, feet: .885, person: .245, from: .015, to: .985, outdoors: true },
  office: { art: 'st_office', ratio: 1536 / 922, top: .06, bottom: 1, feet: .9, person: .5, from: .05, to: .97 },
  diner: { art: 'st_diner', ratio: 1536 / 922, top: 0, bottom: .92, feet: .87, person: .46, from: .05, to: .97 },
  room: { art: 'st_room', ratio: 1536 / 922, top: .06, bottom: 1, feet: .87, person: .47, from: .06, to: .95 },
  yard: { art: 'st_yard', ratio: 1536 / 922, top: .06, bottom: 1, feet: .86, person: .345, from: .02, to: .97, outdoors: true },
};
const BODY: Record<string, { art: string; h: number }> = {
  marge: { art: 'body1-0', h: 713 }, dutch: { art: 'body1-1', h: 678 }, toby: { art: 'body1-2', h: 719 }, priya: { art: 'body2-0', h: 700 }, gus: { art: 'body2-1', h: 690 }, odalys: { art: 'body2-2', h: 700 },
  meander: { art: 'body3-0', h: 600 }, ignatius: { art: 'body3-1', h: 730 }, wendell: { art: 'body3-2', h: 712 }, winona: { art: 'body4-0', h: 700 }, sterling: { art: 'body4-1', h: 735 }, finch: { art: 'body4-2', h: 700 },
};
/** Where people spend the day, and where they are once the sun is down. */
const DAYTIME: Record<string, [Place, number, boolean?]> = { marge: ['office', .44], priya: ['office', .79], dutch: ['diner', .56], toby: ['lot', .77, true], gus: ['yard', .655], odalys: ['lot', .29], meander: ['yard', .9], ignatius: ['office', .2, true], wendell: ['diner', .3], winona: ['diner', .4, true], sterling: ['lot', .16], finch: ['diner', .82] };
const EVENING: Record<string, [Place, number, boolean?]> = { ...DAYTIME, meander: ['lot', .41], odalys: ['diner', .2], ignatius: ['office', .2, true] };
const PLACE: Record<string, Place> = { bg_diner: 'diner', bg_office: 'office', bg_depot: 'lot', bg_yard: 'yard' };
const SEAT: Record<Place, number> = { lot: .64, office: .56, diner: .7, room: .5, yard: .3 };

const holds = (needs?: string) => { const m = app.meta; return !needs || (needs === 'win' ? m.wins > 0 : !!m.flags[needs]); };
/** The next talk that this person has not had with the player. */
const chatOf = (id: string) => RESIDENT[id].chats.findIndex((c, i) => !app.meta.flags[`chat:${id}#${i}`] && app.meta.runs >= (c.runs ?? 0) && holds(c.needs));
export const workedDays = () => app.meta.flags.days ?? 0;
/** The scene that is waiting at the motel tonight, if there is one. */
export function tonight() {
  const m = app.meta, day = workedDays();
  return RESIDENTS.flatMap(r => r.evenings.map((e, i) => ({ e, who: r.id, key: `eve:${r.id}#${i}` }))).filter(x => !m.flags[x.key] && x.e.after <= day && holds(x.e.needs) && !(x.e.unless?.split(' ') ?? []).some(k => m.flags[k])).sort((a, b) => a.e.after - b.e.after)[0] ?? null;
}

/** A card with the date, while the motel sleeps. */
export async function nextMorning() {
  const d = dateOf(workedDays() + 1); const card = h('div', { class: 'dateline' }, h('p', {}, d.toLocaleDateString('en-US', { weekday: 'long' })), h('small', {}, d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })));
  document.body.append(card); await wait(app.meta.opts.motion ? 1700 : 900); app.time = 'morning'; setTimeout(() => { card.classList.add('out'); setTimeout(() => card.remove(), 500); }, 150);
}

export interface MotelOptions {
  /** `base` is between runs. `evening` is the end of a day on the road. `visit` is a stroll before the next day's work. */
  mode: 'base' | 'evening' | 'visit';
  /** What the bed and Marge's map do. */
  leave: () => void; desk?: () => void; people?: () => void; machine?: () => void;
}
export function motel(o: MotelOptions) {
  const m = app.meta; const roam = new Roam(() => app.run?.person ?? m.person); let place: Place = 'lot';
  // Going to bed happens once, however many times it is pressed.
  let left = false; const leave = o.leave; const once = o.mode !== 'base' || !m.runs; o = { ...o, leave: () => { if (!once) return leave(); if (left) return; left = true; roam.hold(true); leave(); } };
  audio.playTune('depot'); const fresh = () => !m.flags.opening;

  const where = (): Record<string, [Place, number, boolean?]> => {
    const late = app.time === 'dusk' || app.time === 'night', map = { ...(late ? EVENING : DAYTIME) }; const t = o.mode === 'evening' ? tonight() : null;
    if (t) { const at = PLACE[t.e.bg ?? 'bg_diner'] ?? 'diner'; if (map[t.who][0] !== at) map[t.who] = [at, SEAT[at]]; }
    return map;
  };
  const newcomer = () => o.mode === 'base' && m.runs > 0 ? RESIDENTS.find(r => !m.met.includes(r.id) && chatOf(r.id) >= 0)?.id : undefined;
  const about = (id: string) => {
    if (['marge', 'dutch'].includes(id)) return true;
    // In the first week one new person turns up at a time. They come when their own scene does.
    if (!m.met.includes(id) && !(o.mode === 'evening' && tonight()?.who === id) && newcomer() !== id) return false;
    if (id === 'ignatius' && app.time === 'day' || id === 'ignatius' && app.time === 'morning') return chatOf(id) >= 0 && o.mode === 'base';
    return m.met.includes(id) || (o.mode === 'evening' ? tonight()?.who === id : chatOf(id) >= 0);
  };
  const say = (lines: Line[], bg = 'st_' + place, who?: string) => talk({ bg, lines, who, over: true });

  async function meetSomebody(id: string) {
    const r = RESIDENT[id], t = o.mode === 'evening' ? tonight() : null;
    if (t?.who === id) { if (t.e.flag === 'wallmap') words.clues = clues(!!m.flags['edna#0'], !!m.flags['gerald#0']); await say(t.e.lines, undefined, id); m.flags[t.key] = 1; if (t.e.flag) m.flags[t.e.flag] = 1; app.time = 'night'; app.save(); show(place, null); return; }
    const i = o.mode === 'base' ? chatOf(id) : -1, c = r.chats[i];
    if (!c) { m.flags.idle = (m.flags.idle ?? 0) + 1; await say([r.idle[m.flags.idle % r.idle.length]], undefined, id); return; }
    await say(c.lines, undefined, id); m.flags[`chat:${id}#${i}`] = 1; if (c.flag) m.flags[c.flag] = 1; if (c.tenure) { m.tenure += c.tenure; app.toast(`Gained ${c.tenure} dimes.`, 'good'); audio.sound.coin(); }
    if (id === 'dutch' && !i) await card('dutch-0', 'Dutch’s way', 'You can use this on the map from now on. The Nearest Door button draws a route that always goes to the closest house. It is a quick way to start, but look for a house that gets left for the end.');
    saveMeta(m); roam.refresh(spots(place));
  }
  const look = (id: string, x: number, label: string, y?: number, wide?: number): Spot => ({ id, x, label, y, wide, act: async () => { const k = 'look:' + id, L: Look = LOOK[id], n = m.flags[k] ?? 0; const ls = L(m, workedDays()); m.flags[k] = n + 1; await say(ls[Math.min(n % Math.max(1, ls.length), ls.length - 1)]); } });
  const door = (id: string, x: number, label: string, to: Place, at: number, y?: number, news = false): Spot => ({ id, x, label, y, door: true, news, wide: .035, act: async () => { audio.sound.door(0); await fade(() => show(to, at)); } });

  function spots(p: Place): Spot[] {
    const map = where(), out: Spot[] = [], firstNight = m.runs === 0 && !fresh(); const waiting = (q: Place) => !fresh() && Object.entries(map).some(([id, w]) => w[0] === q && about(id) && hasNews(id));
    if (p === 'lot') {
      out.push(door('office', .058, 'Office', 'office', .12, .54, fresh() || waiting('office')));
      if (!fresh()) out.push(door('back', .017, 'Around the back', 'yard', .06, .62, waiting('yard')), door('diner', .903, 'Diner', 'diner', .1, .54, waiting('diner')), door('four', .707, 'Your room', 'room', .13, .54));
      out.push(look('one', .204, 'Room 1', .54), look('two', .345, 'Room 2', .54), look('ice', .463, 'Ice machine', .56), look('three', .573, 'Room 3', .54), look('chair', .635, 'Folding chair', .7));
      out.push(o.machine && m.runs ? { id: 'soda', x: .517, label: 'Vending machine', y: .56, act: () => o.machine!() } : look('soda', .517, 'Soda machine', .56));
    } else if (p === 'office') {
      out.push(door('out', .07, 'Outside', 'lot', .075, .2), look('keys', .225, 'Keys', .3), look('wallmap', .4, 'Wall map', .2, .06), look('tube', .6, 'Brass pipe', .2));
      if (o.desk && m.runs) out.push({ id: 'desk', x: .54, label: 'Tomorrow’s map', y: .5, wide: .05, act: () => o.desk!() });
      if (o.people && m.runs) out.push({ id: 'rolodex', x: .71, label: 'Address cards', y: .42, act: () => o.people!() }); else out.push(look('cabinet', .71, 'Filing cabinet', .42));
      out.push(look('ledger', .9, 'The other desk', .5));
    } else if (p === 'diner') out.push(door('out', .065, 'Outside', 'lot', .885, .2), look('window', .24, 'Window booth', .5), look('pie', .6, 'Pie', .37), look('phone', .865, 'Telephone', .3), look('jigsaw', .92, 'Jigsaw', .54, .05));
    else if (p === 'room') {
      out.push(door('out', .08, 'Outside', 'lot', .69, .25), look('mirror', .21, 'Mirror', .3), look('ducks', .38, 'Picture', .28), look('view', .765, 'Window', .28), look('tap', .92, 'Bathroom', .3));
      out.push({ id: 'radio', x: .28, label: 'Radio', y: .5, act: radio }, { id: 'bed', x: .52, label: o.mode === 'base' && !firstNight ? 'Get an early start' : 'Go to bed', y: .56, wide: .09, news: firstNight ? !['dutch'].some(i => chatOf(i) >= 0) : o.mode === 'evening' && !tonight(), act: () => o.leave() });
    } else out.push(door('back', .02, 'Out front', 'lot', .03, .45), look('ladder', .09, 'Ladder', .25), look('laundry', .28, 'Laundry', .45), look('moped', .76, 'Moped', .57), look('car', .47, 'The sedan', .5, .06), look('tree', .95, 'Tree', .4));
    for (const [id, [q, x, flip]] of Object.entries(map)) if (q === p && !fresh() && about(id)) out.push({ id, x, label: CAST[id].name.split(' ')[id === 'meander' || id === 'priya' || id === 'finch' ? 1 : 0], body: { ...BODY[id], flip }, news: hasNews(id), act: () => meetSomebody(id) });
    return out;
  }
  const hasNews = (id: string) => o.mode === 'evening' ? tonight()?.who === id : o.mode === 'base' && chatOf(id) >= 0;

  let tune = 0;
  async function radio() { const S = audio.STATIONS; tune = (S.indexOf(audio.station()) + 1) % S.length; audio.tuneTo(S[tune]); audio.sound.click(); app.toast(['Ballroom hour', 'Slow piano', 'Late night guitar', 'Off'][tune] ?? ''); m.flags.station = tune; saveMeta(m); }

  function show(p: Place, at: number | null) {
    const same = p === place && at === null, x = same ? roam.at : at ?? .5; place = p; const wet = fresh() || (m.runs === 0 && p === 'lot');
    const go = o.mode === 'evening' ? m.runs <= 1 && workedDays() <= 5 && tonight() ? null : h('button', { onclick: click(() => o.leave()) }, 'Turn in') : o.mode === 'visit' ? h('button', { onclick: click(() => o.leave()) }, 'Back to work') : m.runs ? h('button', { class: 'primary', onclick: click(() => o.desk?.()) }, 'Start a route') : null;
    roam.enter({ ...STAGES[p], rain: wet && !!STAGES[p].outdoors }, spots(p), x, go ? [go] : []);
    if (p === 'room') roam.dress(KEEPSAKES.filter(k => k.when(m)).map(k => ({ ...k, act: () => say(k.lines) })));
    const late = app.time === 'dusk' || app.time === 'night'; audio.ambience(p === 'lot' || p === 'yard' ? (wet ? 'rain' : late ? 'crickets' : 'birds') : p === 'diner' ? 'diner' : 'clock', wet && p !== 'lot'); setTimeout(() => void chatter(p));
    if (p === 'office' && fresh()) void (async () => { roam.hold(true); await wait(350); roam.cover('marge'); await talk({ bg: 'st_office', lines: beats(OFFICE.beats), who: 'marge', over: true }); await chooseFirst('st_office'); roam.cover(null); m.flags.opening = 1; meet('marge'); saveMeta(m); roam.hold(false); roam.refresh(spots(p)); })();
  }
  /** People talk to each other while the player is nearby. A new place or a real conversation cuts them off. */
  let visit = 0;
  async function chatter(p: Place) {
    const mine = ++visit, on = () => mine === visit && roam.el.isConnected;
    const say = async (who: string, words: string) => { roam.speak(who, words); for (let t = 0, n = 1300 + words.length * 52; t < n && on(); t += 100) { await wait(100); if (!roam.free) break; } roam.speak(who, null); return on() && roam.free; };
    const quiet = async (ms: number) => { for (let t = 0; t < ms && on(); t += 100) { await wait(100); if (!roam.free) t = 0; } return on(); };
    const how = (['', 'lost', 'left', 'won'] as const)[m.flags.back ?? 0];
    if (how && p === 'office' && o.mode === 'base') { if (!await quiet(500)) return; const L = WELCOME[how]; delete m.flags.back; saveMeta(m); await say('marge', L[m.runs % L.length]); }
    while (await quiet(3200)) {
      const map = where(), late = app.time === 'dusk' || app.time === 'night', here = (id: string) => map[id][0] === p && about(id);
      const can = OVERHEARD.map((x, i) => ({ x, i })).filter(({ x }) => (!x.when || (x.when === 'evening') === late) && x.says.every(([id]) => here(id) && m.met.includes(id))); if (!can.length || fresh() || workedDays() < 3 && m.runs <= 1) return;
      // The one that was heard longest ago comes next.
      const { x, i } = can.sort((a, b) => (m.flags['heard' + a.i] ?? 0) - (m.flags['heard' + b.i] ?? 0))[0]; m.flags.heard = (m.flags.heard ?? 0) + 1; m.flags['heard' + i] = m.flags.heard;
      for (const [id, words] of x.says) if (!await say(id, words) || !await quiet(250)) break;
      if (!await quiet(5000)) return;
    }
  }
  async function fade(f: () => void) { const v = h('div', { class: 'blink' }); document.body.append(v); await wait(170); f(); v.classList.add('out'); setTimeout(() => v.remove(), 240); }

  /** The player comes home near whoever is waiting, so the marker is in view. */
  function homeward() { const t = tonight(); if (!t) return .62; const [q, x] = where()[t.who]; return q === 'lot' ? Math.max(.1, x - .09) : q === 'diner' ? .8 : .17; }
  if (fresh()) app.time = 'dusk'; show(fresh() ? 'lot' : o.mode === 'evening' ? 'lot' : m.runs === 0 ? 'room' : 'office', fresh() ? .3 : o.mode === 'evening' ? homeward() : .3); roam.open();
  if (fresh()) { roam.hold(true); void talk({ bg: 'st_lot', lines: beats(ARRIVE.beats), over: true }).then(() => roam.hold(false)); }
}
