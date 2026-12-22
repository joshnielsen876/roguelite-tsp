/** All music and sound is synthesized while the game runs, so there are no audio files to load. */
let ac: AudioContext | null = null, master: GainNode, music: GainNode, sfx: GainNode, room: ConvolverNode;
const vol = { music: 0.6, sfx: 0.8 };
export function setVolume(kind: 'music' | 'sfx', v: number) { vol[kind] = v; if (ac) (kind === 'music' ? music : sfx).gain.setTargetAtTime(v * (kind === 'music' ? .5 : .8), ac.currentTime, .05); }
export function unlock() {
  if (ac) { if (ac.state === 'suspended') void ac.resume(); return; }
  try { ac = new AudioContext(); } catch { return; }
  master = ac.createGain(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -12; master.connect(lim).connect(ac.destination);
  music = ac.createGain(); sfx = ac.createGain(); music.connect(master); sfx.connect(master);
  const n = ac.sampleRate * 1.6, b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
  room = ac.createConvolver(); room.buffer = b; const wet = ac.createGain(); wet.gain.value = .22; room.connect(wet).connect(master);
  setVolume('music', vol.music); setVolume('sfx', vol.sfx); setInterval(schedule, 120);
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

/* ---- Music: a small lounge trio that grows stranger with each act ---- */
interface Tune { bpm: number; chords: number[][]; scale: number[]; density: number; swing: number; drums: boolean; pad: boolean }
const TUNES: Record<string, Tune> = {
  title: { bpm: 74, chords: [[48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 62, 65, 71]], scale: [72, 74, 76, 79, 81, 83, 84], density: .3, swing: .62, drums: false, pad: true },
  depot: { bpm: 88, chords: [[41, 64, 67, 69], [46, 62, 65, 69], [43, 62, 65, 70], [36, 64, 67, 70]], scale: [72, 74, 76, 77, 79, 81, 84], density: .38, swing: .64, drums: true, pad: false },
  piano: { bpm: 63, chords: [[41, 60, 64, 67], [38, 60, 65, 69], [43, 59, 62, 65], [36, 59, 64, 67], [45, 60, 64, 67], [38, 57, 60, 65], [43, 58, 62, 65], [36, 60, 64, 67]], scale: [72, 74, 76, 79, 81, 84], density: .22, swing: .5, drums: false, pad: false },
  guitar: { bpm: 78, chords: [[45, 60, 64, 69], [41, 60, 65, 69], [48, 60, 64, 67], [43, 59, 62, 67]], scale: [69, 72, 74, 76, 79], density: .26, swing: .56, drums: false, pad: true },
  off: { bpm: 60, chords: [], scale: [], density: 0, swing: .5, drums: false, pad: false },
  a0: { bpm: 104, chords: [[48, 64, 67, 71], [45, 64, 67, 72], [50, 65, 69, 72], [43, 65, 69, 71], [52, 62, 67, 71], [45, 61, 64, 67], [50, 65, 69, 72], [43, 62, 65, 71]], scale: [72, 74, 76, 79, 81, 83, 84, 86], density: .42, swing: .64, drums: true, pad: false },
  a1: { bpm: 112, chords: [[45, 60, 64, 67], [50, 60, 65, 69], [43, 59, 65, 69], [48, 64, 67, 71], [41, 60, 64, 69], [47, 62, 65, 69], [40, 62, 68, 71], [45, 60, 64, 67]], scale: [69, 72, 74, 76, 79, 81, 84], density: .45, swing: .62, drums: true, pad: false },
  a2: { bpm: 96, chords: [[50, 65, 69, 72], [50, 65, 69, 74], [46, 62, 65, 69], [48, 64, 67, 70], [50, 65, 69, 76], [43, 62, 65, 70]], scale: [69, 72, 74, 76, 77, 81, 84], density: .36, swing: .58, drums: true, pad: true },
  a3: { bpm: 84, chords: [[41, 65, 69, 71], [43, 65, 69, 71], [40, 64, 67, 71], [45, 64, 67, 72]], scale: [71, 73, 77, 79, 81, 83, 85], density: .34, swing: .55, drums: true, pad: true },
  a4: { bpm: 66, chords: [[36, 67, 71, 74], [44, 67, 70, 72], [41, 64, 69, 72], [43, 62, 67, 72]], scale: [72, 74, 79, 81, 84, 86, 91], density: .3, swing: .5, drums: false, pad: true },
};
/** What the radio in the player's room can play at the motel. */
export const STATIONS = ['depot', 'piano', 'guitar', 'off'];
let dial = 'depot'; export const station = () => dial;
export function tuneTo(id: string) { dial = id; playTune('depot'); }
let tune = TUNES.title, beat = 0, nextT = 0, last = 4;
export function playTune(id: string) { const t = TUNES[id === 'depot' ? dial : id] ?? TUNES.off; if (t !== tune) { tune = t; beat = 0; } }
function schedule() {
  if (!ac || ac.state !== 'running' || vol.music === 0 || !tune.chords.length) return;
  if (nextT < ac.currentTime) nextT = ac.currentTime + .1;
  while (nextT < ac.currentTime + .4) {
    const T = tune, q = 60 / T.bpm, eighth = beat % 2, bar = Math.floor(beat / 8), ch = T.chords[bar % T.chords.length], b8 = beat % 8, t = nextT;
    if (b8 === 0) tone(ch[0], t, q * 1.8, .34, 'triangle', music, .01); if (b8 === 4) tone(ch[0] + (bar % 2 ? 7 : 4 + (ch[1] % 12 === (ch[0] + 3) % 12 ? -1 : 0)), t, q * 1.5, .26, 'triangle', music, .01);
    if (b8 === 7 && Math.random() < .3) tone(T.chords[(bar + 1) % T.chords.length][0] - 1, t, q * .5, .18, 'triangle', music, .01);
    if (b8 === (bar % 2 ? 3 : 1) || (b8 === 6 && Math.random() < .4)) ch.slice(1).forEach((m, i) => vibe(m, t + i * .012, .05, music));
    if (T.pad && b8 === 0) ch.slice(1).forEach(m => tone(m - 12, t, q * 4.2, .035, 'sine', music, .8, 6));
    if (T.drums) { if (!eighth) noise(t, .16, .035, 5200, .6, music); else noise(t, .05, .028, 8000, 1, music); if (b8 === 2 || b8 === 6) noise(t, .22, .05, 2600, .5, music); }
    if (Math.random() < T.density * (eighth ? .8 : 1) && bar % 4 !== 3) { last = Math.max(0, Math.min(T.scale.length - 1, last + Math.floor(Math.random() * 5) - 2)); vibe(T.scale[last], t, .1, music); }
    nextT += eighth ? q * (1 - T.swing) : q * T.swing; beat++;
  }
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
