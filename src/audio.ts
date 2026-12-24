/** All music and sound is synthesized while the game runs, so there are no audio files to load. */
let ac: AudioContext | null = null, master: GainNode, music: GainNode, sfx: GainNode, room: ConvolverNode;
const vol = { music: 0.6, sfx: 0.8 };
export function setVolume(kind: 'music' | 'sfx', v: number) { vol[kind] = v; if (ac) (kind === 'music' ? music : sfx).gain.setTargetAtTime(v * (kind === 'music' ? .8 : .8), ac.currentTime, .05); }
export function unlock() {
  if (ac) { if (ac.state === 'suspended') void ac.resume(); return; }
  try { ac = new AudioContext(); } catch { return; }
  master = ac.createGain(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; master.connect(lim).connect(ac.destination);
  music = ac.createGain(); sfx = ac.createGain(); music.connect(master); sfx.connect(master);
  const n = ac.sampleRate * 1.6, b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
  room = ac.createConvolver(); room.buffer = b; const wet = ac.createGain(); wet.gain.value = .22; room.connect(wet).connect(master);
  setVolume('music', vol.music); setVolume('sfx', vol.sfx); setInterval(() => { schedule(); bits(); }, 120);
  document.addEventListener('visibilitychange', () => { if (ac) void (document.hidden ? ac.suspend() : ac.resume()); });
}
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
function tone(m: number, t: number, dur: number, g: number, type: OscillatorType, out: AudioNode, a = .005, detune = 0) {
  const o = ac!.createOscillator(), e = ac!.createGain(); o.type = type; o.frequency.value = hz(m); o.detune.value = detune;
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(e).connect(out); o.start(t); o.stop(t + dur + .05); return e;
}
function vibe(m: number, t: number, g: number, out: AudioNode) { const e = tone(m, t, 1.9, g, 'sine', out); e.connect(room); tone(m + 24, t, .35, g * .28, 'sine', out); tone(m + 39, t, .08, g * .12, 'sine', out); }
let noiseBuf: AudioBuffer | null = null;
function noise(t: number, dur: number, g: number, f: number, q: number, out: AudioNode, type: BiquadFilterType = 'bandpass') {
  if (!noiseBuf) { noiseBuf = ac!.createBuffer(1, ac!.sampleRate, ac!.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac!.createBufferSource(), fl = ac!.createBiquadFilter(), e = ac!.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl).connect(e).connect(out); s.start(t, Math.random()); s.stop(t + dur + .02);
}

/* ---- Music: written tunes for a small lounge band. The theme is heard on the title, at the motel and, slowed down, among the stars. ---- */
type Voice = 'vibe' | 'reed' | 'piano' | 'guitar';
/** `bars` pairs a chord with a melody. Each mark lasts an eighth note: a pitch starts a note, "." holds it, and "-" is silence. */
interface Tune { bpm: number; swing: number; beats: 3 | 4; leads: (Voice | null)[]; comp: Voice; drums: boolean; pad: boolean; bass: boolean; bars: [string, string][] }
const THEME_A: [string, string][] = [['Fmaj7', 'c5 . . a4 c5 . d5 .'], ['Dm7', 'f5 . . . . . - -'], ['Gm7', 'd5 . . a#4 d5 . f5 .'], ['C7', 'g5 . . . e5 . - -'], ['Am7', 'a5 . g5 . e5 . c5 .'], ['D7', 'f#5 . . e5 d5 . - -'], ['Gm7', 'a#4 . d5 . f5 . g5 .'], ['Fmaj7', 'f5 . . . . . - -']];
const THEME_B: [string, string][] = [['A#maj7', 'd5 . . . a5 . . .'], ['A#m6', 'g5 . . f5 c#5 . . .'], ['Am7', 'e5 . . . c5 . a4 .'], ['D7', 'c5 . . . . . - -'], ['Gm7', 'a#4 . c5 . d5 . f5 .'], ['G7', 'a5 . . . g5 . f5 .'], ['Gm7', 'd5 . . . f5 . . .'], ['C7', 'e5 . . . - - - -']];
const THEME = [...THEME_A, ...THEME_A, ...THEME_B, ...THEME_A];
const TUNES: Record<string, Tune> = {
  title: { bpm: 76, swing: .6, beats: 4, leads: ['vibe', 'reed', null], comp: 'piano', drums: false, pad: true, bass: true, bars: THEME },
  depot: { bpm: 92, swing: .64, beats: 4, leads: ['reed', null, 'vibe', null], comp: 'guitar', drums: true, pad: false, bass: true, bars: THEME },
  piano: { bpm: 84, swing: .5, beats: 3, leads: ['piano', 'piano', null], comp: 'piano', drums: false, pad: false, bass: true, bars: [
    ['Cmaj7', 'g5 . . . e5 .'], ['Am7', 'c5 . . . . .'], ['Dm7', 'f5 . . . d5 .'], ['G7', 'b4 . . . . .'], ['Em7', 'e5 . g5 . b5 .'], ['A7', 'a5 . . . c#5 .'], ['Dm7', 'd5 . f5 . a4 .'], ['G7', 'b4 . . . - -'],
    ['Fmaj7', 'a4 . c5 . e5 .'], ['Fm6', 'd5 . . . g#4 .'], ['Em7', 'g4 . b4 . d5 .'], ['A7', 'c#5 . . . . .'], ['Dm7', 'f5 . e5 . d5 .'], ['G7', 'd5 . . . b4 .'], ['Cmaj7', 'c5 . . . . .'], ['Cmaj7', '- - - - - -']] },
  guitar: { bpm: 84, swing: .54, beats: 4, leads: ['guitar', null, 'guitar'], comp: 'guitar', drums: false, pad: false, bass: true, bars: [
    ['C', 'e5 . . d5 c5 . . .'], ['F', 'a4 . c5 . . . - -'], ['C', 'g4 . c5 . e5 . d5 .'], ['G', 'd5 . . . . . - -'], ['Am', 'c5 . . b4 a4 . c5 .'], ['F', 'a4 . f4 . a4 . . .'], ['G', 'b4 . c5 . d5 . b4 .'], ['C', 'c5 . . . . . - -']] },
  off: { bpm: 60, swing: .5, beats: 4, leads: [null], comp: 'piano', drums: false, pad: false, bass: false, bars: [] },
  a0: { bpm: 112, swing: .64, beats: 4, leads: ['vibe', null, 'reed', null], comp: 'guitar', drums: true, pad: false, bass: true, bars: [
    ['C6', 'e5 . g5 . . a5 g5 .'], ['Am7', 'e5 . c5 . . . - -'], ['Dm7', 'd5 . f5 . . g5 f5 .'], ['G7', 'd5 . b4 . . . - -'], ['Em7', 'g5 . . e5 g5 . b5 .'], ['A7', 'a5 . . . c#5 . - -'], ['Dm7', 'f5 . e5 . d5 . a4 .'], ['G7', 'b4 . . . d5 . - -'],
    ['Fmaj7', 'c5 . . a4 c5 . d5 .'], ['Fm6', 'f5 . . . . . g#5 .'], ['Em7', 'g5 . . . . . - -'], ['A7', 'e5 . . g5 e5 . c#5 .'], ['Dm7', 'd5 . f5 . a5 . . .'], ['G7', 'g5 . . f5 d5 . b4 .'], ['C6', 'c5 . . . . . . .'], ['C6', '- - - - - - - -']] },
  a1: { bpm: 118, swing: .62, beats: 4, leads: ['guitar', null, 'vibe', null], comp: 'piano', drums: true, pad: false, bass: true, bars: [
    ['Am7', 'a4 . c5 . e5 . . .'], ['D7', 'f#5 . e5 . c5 . - -'], ['Am7', 'a4 . c5 . e5 . g5 .'], ['D7', 'f#5 . . . . . - -'], ['Fmaj7', 'e5 . . c5 a4 . c5 .'], ['E7', 'b4 . . . g#4 . - -'], ['Am7', 'a4 . . . . . . .'], ['E7', '- - - - - - - -'],
    ['Dm7', 'f5 . . d5 f5 . a5 .'], ['G7', 'g5 . . . . . - -'], ['Cmaj7', 'e5 . . c5 e5 . g5 .'], ['Fmaj7', 'a5 . . . . . - -'], ['Bm7b5', 'd5 . f5 . a5 . f5 .'], ['E7', 'e5 . . d5 b4 . g#4 .'], ['Am7', 'a4 . . . . . . .'], ['E7', '- - - - - - - -']] },
  a2: { bpm: 126, swing: .5, beats: 3, leads: ['reed', null, 'vibe'], comp: 'guitar', drums: true, pad: true, bass: true, bars: [
    ['Dm7', 'd5 . . . f5 .'], ['A#maj7', 'a5 . . . . .'], ['Gm7', 'a#5 . a5 . g5 .'], ['A7', 'e5 . . . . .'], ['Dm7', 'f5 . . . d5 .'], ['G7', 'b4 . . . d5 .'], ['Cmaj7', 'e5 . . . . .'], ['A7', 'c#5 . . . - -'],
    ['Fmaj7', 'c5 . a4 . c5 .'], ['C7', 'e5 . . . g5 .'], ['A#maj7', 'd5 . a#4 . d5 .'], ['Fmaj7', 'f5 . . . . .'], ['Gm7', 'a#5 . . . g5 .'], ['Dm7', 'a5 . . . f5 .'], ['A7', 'e5 . c#5 . e5 .'], ['Dm7', 'd5 . . . - -']] },
  a3: { bpm: 88, swing: .55, beats: 4, leads: ['vibe', null, 'reed', null], comp: 'vibe', drums: true, pad: true, bass: true, bars: [
    ['Fmaj7', 'c5 . . a4 c5 . d5 .'], ['G7', 'b4 . . . . . - -'], ['Fmaj7', 'c5 . . a4 e5 . f5 .'], ['G7', 'd5 . . . . . - -'], ['Em7', 'g5 . . e5 b5 . . .'], ['Am7', 'a5 . . . . . - -'], ['Fmaj7', 'e5 . . c5 a4 . . .'], ['G7', 'b4 . . . - - - -']] },
  a4: { bpm: 54, swing: .5, beats: 4, leads: ['vibe', null], comp: 'vibe', drums: false, pad: true, bass: false, bars: [...THEME_A, ...THEME_B, ...THEME_A] },
};
const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const QUALITY: Record<string, number[]> = { '': [4, 7, 12], m: [3, 7, 12], '6': [4, 7, 9], m6: [3, 7, 9], '7': [4, 7, 10], m7: [3, 7, 10], maj7: [4, 7, 11], m7b5: [3, 6, 10] };
/** The low note and three middle notes of a chord. */
export function chord(name: string) { const [, r, q] = /^([A-G]#?)(.*)$/.exec(name)!, root = NAMES.indexOf(r.toLowerCase()), low = root + (root < 4 ? 48 : 36); return { low, fifth: low + QUALITY[q][1], mid: QUALITY[q].map(k => { let m = root + k + 48; while (m < 57) m += 12; while (m > 69) m -= 12; return m; }).sort((a, b) => a - b) }; }
export const pitch = (n: string) => { const [, p, o] = /^([a-g]#?)(\d)$/.exec(n)!; return NAMES.indexOf(p) + 12 * (Number(o) + 1); };
export const tunes = TUNES;
function play(v: Voice, m: number, t: number, dur: number, g: number) {
  if (v === 'vibe') return vibe(m, t, g, music);
  if (v === 'piano') { const e = tone(m, t, Math.max(.7, dur * 1.3), g * 1.05, 'triangle', music, .006); e.connect(room); tone(m + 12, t, .5, g * .22, 'sine', music); return; }
  const o = ac!.createOscillator(), e = ac!.createGain(), f = ac!.createBiquadFilter(); f.type = 'lowpass'; o.frequency.value = hz(m); o.connect(f).connect(e); e.connect(music); e.connect(room);
  if (v === 'guitar') { o.type = 'sawtooth'; f.Q.value = 1; f.frequency.setValueAtTime(2300, t); f.frequency.exponentialRampToValueAtTime(420, t + .35); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * .8, t + .006); e.gain.exponentialRampToValueAtTime(.0001, t + 1.1); o.start(t); o.stop(t + 1.2); return; }
  // A soft reed: it swells in, and a slow waver arrives on long notes.
  o.type = 'square'; f.frequency.value = 900 + m * 6; const w = ac!.createOscillator(), wg = ac!.createGain(); w.frequency.value = 5.1; wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(dur > .5 ? 9 : 0, t + Math.max(.4, dur * .7)); w.connect(wg).connect(o.detune);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g * .5, t + .05); e.gain.setValueAtTime(g * .5, t + Math.max(.06, dur - .08)); e.gain.linearRampToValueAtTime(0, t + dur + .06); for (const x of [o, w]) { x.start(t); x.stop(t + dur + .1); }
}
/** What the radio in the player's room can play at the motel. */
export const STATIONS = ['depot', 'piano', 'guitar', 'off'];
let dial = 'depot'; export const station = () => dial;
/** Sets the radio without playing it. Used when a saved game opens. */
export function setDial(id: unknown) { if (typeof id === 'string' && STATIONS.includes(id)) dial = id; }
export function tuneTo(id: string) { dial = id; playTune('depot'); }
let tune = TUNES.title, beat = 0, nextT = 0;
export function playTune(id: string) { const t = TUNES[id === 'depot' ? dial : id] ?? TUNES.off; if (t !== tune) { tune = t; beat = 0; if (ac) nextT = Math.max(nextT, ac.currentTime + .5); } }
function schedule() {
  if (!ac || ac.state !== 'running' || vol.music === 0 || !tune.bars.length) return;
  if (nextT < ac.currentTime) nextT = ac.currentTime + .1;
  while (nextT < ac.currentTime + .4) {
    const T = tune, q = 60 / T.bpm, n = T.beats * 2, bar = Math.floor(beat / n), at8 = beat % n, off = beat % 2, t = nextT, N = T.bars.length, [name, line] = T.bars[bar % N], ch = chord(name), next = chord(T.bars[(bar + 1) % N][0]);
    // The leads take turns, and some rounds leave the melody out.
    const lead = T.leads[Math.floor(bar / N) % T.leads.length], soft = lead ? 1 : .8;
    if (T.bass) { if (at8 === 0) tone(ch.low, t, q * 1.8, .3 * soft, 'triangle', music, .01); if (T.beats === 4 && at8 === 4) tone(ch.fifth > 52 ? ch.fifth - 12 : ch.fifth, t, q * 1.5, .23 * soft, 'triangle', music, .01); if (at8 === n - 1 && bar % 4 === 3 && T.swing > .55) tone(next.low - 1, t, q * .5, .14, 'triangle', music, .01); }
    else if (at8 === 0) tone(ch.low, t, q * 4, .16, 'sine', music, .3);
    if (T.beats === 3 ? at8 === 2 || at8 === 4 : T === TUNES.guitar ? at8 > 0 && at8 !== 4 : at8 === (bar % 2 ? 3 : 2) || (bar % 4 === 1 && at8 === 6)) { if (T === TUNES.guitar) play('guitar', ch.mid[at8 % 3], t, q, .05); else ch.mid.forEach((m, i) => play(T.comp, m, t + i * .012, q * .8, .04)); }
    if (T.pad && at8 === 0) ch.mid.forEach(m => tone(m, t, q * (T.beats + .2), .024, 'sine', music, .6, 6));
    if (T.drums) { if (!off) noise(t, .16, .026, 5200, .6, music); else if (T.swing > .55) noise(t, .05, .02, 8000, 1, music); if (T.beats === 4 ? at8 === 2 || at8 === 6 : at8 === 2) noise(t, .2, .036, 2600, .5, music); }
    if (lead) { const L = line.split(' '), x = L[at8]; if (x !== '.' && x !== '-') { let len = 1; while (L[at8 + len] === '.') len++; play(lead, pitch(x), t + Math.random() * .012, len * q / 2, .105 + (at8 ? 0 : .015)); } }
    nextT += off ? q * (1 - T.swing) : q * T.swing; beat++;
  }
}

/* ---- The sound of a place ---- */
export type Place = 'rain' | 'crickets' | 'birds' | 'diner' | 'clock' | null;
let place: Place = null, nextBit = 0, bed: { f: BiquadFilterNode; g: GainNode } | null = null, muffled = false;
/** Sets the quiet sound underneath everything. Rain can also be heard through a wall. */
export function ambience(p: Place, rainOutside = false) { if (p !== place) nextBit = 0; place = p; muffled = rainOutside; tuneBed(); }
function tuneBed() {
  if (!ac) return;
  if (!bed) { noise(ac.currentTime, .01, .0001, 400, 1, sfx); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'lowpass'; g.gain.value = 0; s.connect(f).connect(g).connect(sfx); s.start(); bed = { f, g }; }
  const [freq, gain] = muffled ? [420, .05] : place === 'rain' ? [2600, .045] : place === 'diner' ? [260, .035] : place === 'birds' || place === 'crickets' ? [320, .016] : [200, 0];
  bed.f.frequency.setTargetAtTime(freq, ac.currentTime, .3); bed.g.gain.setTargetAtTime(gain, ac.currentTime, .4);
}
function bits() {
  if (!ac || ac.state !== 'running' || !place) return; if (!bed) tuneBed(); const t = ac.currentTime; if (t < nextBit) return; const r = Math.random;
  if (place === 'crickets') { const m = 98 + Math.floor(r() * 2); for (let i = 0; i < 3; i++) tone(m, t + i * .055, .045, .012, 'sine', sfx, .01); nextBit = t + .55 + r() * .5; }
  else if (place === 'birds') { const m = 91 + Math.floor(r() * 7), n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const e = tone(m + (i % 2 ? 3 : 0), t + i * .11, .08, .014, 'sine', sfx, .02); e.connect(room); } nextBit = t + 2.5 + r() * 6; }
  else if (place === 'diner') { const m = 96 + Math.floor(r() * 6); tone(m, t, .12, .014, 'triangle', sfx); if (r() < .5) tone(m + 2, t + .09, .1, .01, 'triangle', sfx); nextBit = t + 1.5 + r() * 5; }
  else if (place === 'clock') { noise(t, .02, .03, 1900, 4, sfx); noise(t + 1, .02, .024, 1500, 4, sfx); nextBit = t + 2; }
}

/* ---- Sound effects ---- */
const PENTA = [0, 2, 4, 7, 9];
const at = (f: (t: number) => void) => { if (ac && ac.state === 'running') f(ac.currentTime); };
export const sound = {
  click: () => at(t => { noise(t, .03, .16, 2400, 1.5, sfx); tone(76, t, .04, .05, 'square', sfx); }),
  add: (k = 0) => at(t => vibe(60 + PENTA[k % 5] + 12 * Math.floor(k / 5), t, .18, sfx)),
  remove: () => at(t => { tone(60, t, .1, .12, 'triangle', sfx); tone(55, t + .05, .12, .1, 'triangle', sfx); }),
  /** The doorbell climbs one step for every door, so a long route becomes a melody. */
  door: (k: number) => at(t => { const m = 64 + PENTA[k % 5] + 12 * Math.floor(k / 5); vibe(m + 4, t, .24, sfx); vibe(m, t + .16, .24, sfx); }),
  save: (i: number) => at(t => tone(79 + PENTA[i % 5] + 12 * Math.floor(i / 5 % 2), t, .14, .1, 'square', sfx)),
  step: () => at(t => noise(t, .04, .07, 700, 1.2, sfx)),
  coin: () => at(t => { tone(88, t, .08, .1, 'square', sfx); tone(93, t + .07, .28, .1, 'square', sfx); }),
  stamp: () => at(t => { noise(t, .18, .9, 160, .8, sfx, 'lowpass'); tone(38, t, .2, .5, 'sine', sfx); noise(t, .05, .3, 1800, .7, sfx); }),
  bad: () => at(t => { [55, 54, 51].forEach((m, i) => tone(m, t + i * .16, .3, .16, 'sawtooth', sfx)); }),
  win: () => at(t => { [60, 64, 67, 72, 76, 79].forEach((m, i) => vibe(m, t + i * .09, .24, sfx)); }),
  phone: () => at(t => { for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) tone(i % 2 ? 88 : 84, t + k * .8 + i * .04, .06, .12, 'square', sfx); }),
  cosmic: () => at(t => { [36, 43, 50, 57, 64, 71].forEach((m, i) => { const e = tone(m, t + i * .06, 2.4, .1, 'sine', sfx, .2, i * 5); e.connect(room); }); noise(t, 1.4, .1, 500, .7, sfx); }),
  bind: () => at(t => { [48, 55, 60, 64, 67, 72, 76, 79, 84].forEach((m, i) => vibe(m, t + i * .05, .16, sfx)); }),
  page: () => at(t => noise(t, .14, .16, 3200, .6, sfx)),
};
