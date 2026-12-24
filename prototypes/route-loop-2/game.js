// The screen for the second route-loop prototype. The rules are in core.js and the pictures are in draw.js.
{
const C = Core, D = Draw, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* The page also works without storage. */ } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let S, busy = false, fast = false, hold = null, over = 0, view = 'best', sound = store.get('route-loop-sound') !== false, record = store.get('route-loop-2-record') || { day: 0, best: 0 };
const save = () => store.set('route-loop-2-run', S), money = n => (n < 0 ? '−$' : '$') + Math.abs(n), some = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const find = id => S.stops.find(s => s.id === id), who = s => s.name ? `the ${s.name} house` : 'the van';

// ---- sound
let audio;
function blip(freq, len = .09, type = 'triangle', vol = .11) {
  if (!sound) return;
  try { audio ??= new AudioContext(); const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len); } catch { /* Sound is optional. */ }
}
const note = i => 262 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5));

// ---- the map
function drawMap() {
  const m = $('#map'), plan = S.phase === 'plan', here = new Set(S.stops.map(s => s.id)); m.setAttribute('viewBox', `0 -20 ${C.W} ${C.H + 20}`); m.setAttribute('class', plan && !busy ? '' : 'quiet');
  let s = D.ground(S) + S.houses.filter(h => !here.has(h.id)).map(h => D.away(S, h)).join('');
  const r = S.result, day = r ? (view === 'best' && r.gap ? r.top : r.mine) : S.route.length ? C.walk(S, S.route, true) : null, ids = r ? (view === 'best' && r.gap ? r.best : r.route) : S.route, color = r && view === 'best' && r.gap ? '#12a594' : '#e8362f';
  if (r && !busy) s += `<rect x="-900" y="-400" width="${C.W + 1800}" height="${C.H + 800}" fill="#2b2470" opacity=".42"/>`;
  s += r && !busy ? D.thread(S, ids, color) : D.thread(S, ids, color, { open: 1, pull: plan });
  s += '<g id="feel"></g>' + D.motel(S);
  s += S.stops.slice().sort((a, b) => D.xy(S, a.n)[1] - D.xy(S, b.n)[1]).map(p => D.stop(S, p, { order: ids.indexOf(p.id) + 1, color, gift: day?.given[p.id], late: day?.legs.some(l => l.id === p.id && l.lost === 'late'), name: r && !busy && r.note.includes(` ${p.name} `) ? p.name : '' })).join('');
  if (S.event === 'parcels' && plan) s += S.parcels.map(([a, b], i) => { const p = D.xy(S, find(a).n), q = D.xy(S, find(b).n), x = p[0] + D.HX - 22, y = p[1] + D.HY - 28, u = q[0] + D.HX - 18, v = q[1] + D.HY - 34; return `<path d="M${x} ${y}Q${(x + u) / 2} ${Math.min(y, v) - 60} ${u} ${v}" fill="none" stroke="#1d1420" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" pointer-events="none"/>`; }).join('');
  m.innerHTML = s + '<g id="fx" pointer-events="none"></g>';
}
/** Draws the walk to the house under the pointer before the player commits to it. */
function feel() {
  const g = $('#feel'); if (!g) return; g.innerHTML = ''; const s = over && find(over); if (!s || busy || S.phase !== 'plan' || S.route.includes(over) || hold?.leg !== undefined) return;
  const from = S.route.length ? find(S.route.at(-1)).n : S.home, p = C.path(S, from, s.n).map(n => D.xy(S, n)), d = C.distance(S, from, s.n), m = p[p.length >> 1], q = p[(p.length >> 1) - 1] || m;
  g.innerHTML = `<path d="M${p.map(a => a.join(' ')).join('L')}" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="1 11" stroke-linecap="round" stroke-linejoin="round"/>` + D.tag(some(d, 'block'), (m[0] + q[0]) / 2, (m[1] + q[1]) / 2 + 1, '#fff', '#1d1420', 17);
}
function tip(id) {
  const t = $('#tip'), s = id && find(id); if (!s || busy || S.phase === 'walk') { t.classList.remove('on'); return; }
  const i = S.route.indexOf(id), thing = s.what && (C.PRODUCTS[s.what] || C.CREWS[s.what]), prod = thing ? `<div class="prod"><img src="art/${s.what}.webp" alt=""><p>${s.kind === 'house' ? `<b>${thing.name}.</b> ` : ''}${thing.text}</p></div>` : '';
  let h = '';
  if (s.kind === 'house') { const due = S.due[s.id], pc = S.parcels.find(p => p.includes(id)); h = `<h2><span>${s.name}</span><span>pays $${s.pay}</span></h2>${due ? `<p>You must be here by block ${due}.</p>` : ''}${pc ? `<p>${pc[0] === id ? `Has a parcel for ${who(find(pc[1]))}.` : `Waits for a parcel from ${who(find(pc[0]))}.`}</p>` : ''}${prod}`; }
  if (s.kind === 'new') h = `<h2><span>${s.name}</span><span>new</span></h2><p>They buy nothing today. If you stop and say hello, they pay $${s.pay} from tomorrow on.</p>`;
  if (s.kind === 'van') h = `<h2><span>${thing.name}</span><span>costs $${s.price}</span></h2><p>The next house you visit without a product keeps this one. It works from tomorrow on.</p>${prod}`;
  if (s.kind === 'crew') h = `<h2><span>${thing.name}</span><span>costs $${s.price}</span></h2>${prod}`;
  if (i >= 0 && S.phase === 'plan') h += `<p style="margin-top:6px"><b>Stop ${i + 1}.</b> Click to take it off the route.</p>`;
  t.innerHTML = h; const a = $(`[data-s="${id}"] .hit`).getBoundingClientRect(), b = $('#town').getBoundingClientRect(), w = 236, H = t.offsetHeight;
  let x = a.right - b.left + 6, y = a.top - b.top - 10; if (x + w > b.width - 6) x = a.left - b.left - w - 22; t.style.left = Math.max(6, x) + 'px'; t.style.top = Math.max(6, Math.min(y, b.height - H - 8)) + 'px'; t.classList.add('on');
}

// ---- the week, the purse and the desk
function drawWeek() {
  const first = S.day > C.DAYS ? S.day - 7 : 1;
  $('#week').innerHTML = `<h1>Door to Door</h1><div class="days">${Array.from({ length: 15 }, (_, i) => { const d = first + i, e = C.eventOn(S, d); return `<div class="day ${d < S.day ? 'gone' : d === S.day ? 'now' : ''} ${e ? 'odd' : ''}" title="Day ${d}. The motel bill is $${C.bill(d)}.${e ? ` ${C.EVENTS[e].name}: ${C.EVENTS[e].text}` : ''}"><small>${d}</small>$${C.bill(d)}</div>`; }).join('')}</div><button class="icon" data-a="sound" aria-label="Sound ${sound ? 'on' : 'off'}" title="Sound ${sound ? 'on' : 'off'}"><svg width="24" height="24" viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="${sound ? 'M16 8q4 4 0 8M18.500 5q7 7 0 14' : 'M16 9l6 6M22 9l-6 6'}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button><div class="purse" title="Your purse">${money(S.purse)}</div>`;
}
function dutch() {
  const n = S.route.length, w = n ? C.walk(S, S.route, true) : null, r = S.result, e = S.event && C.EVENTS[S.event];
  if (r) { return r.gap ? `There was a better order for those same stops, worth $${r.gap} more. ${r.note}` : `${n > 2 ? 'I looked for a better order for those stops and could not find one.' : 'That was a short day.'} ${r.note}`; }
  if (w?.loose.length) return 'You have picked up a product, and nobody is getting it yet. Go to a house without a product after the van.';
  if (w?.idle) return 'A crew needs two houses to work with. Put two houses after it on your route.';
  if (n > 3 && S.purse + w.net < C.bill(S.day)) return `That route leaves you short of tonight's motel bill, which is $${C.bill(S.day)}. If you can't pay it, you are done here.`;
  if (e && !n) return `<b>${e.name} today.</b> ${e.text}`;
  if (S.day === 1) return n < 2 ? 'Good morning! These folks are at home today, and each one buys something when you call. Click the houses in the order that you want to visit them.' : 'Every block that you walk costs you a dollar in shoe leather, so look for the shortest way around. Click a house again to take it off.';
  if (S.day === 2) return n < 2 ? 'The blue tags are people we have never met. They buy nothing today, but if you stop and say hello, they are customers from tomorrow on.' : 'If you forgot a house, take hold of the red line and pull it over to that house.';
  if (S.day === 3) return 'There is a supplier in town today with a van. Buy a product from the van, and the next house on your route keeps it. Point at the van to see what it does.';
  if (S.day === 4) return n < 2 ? 'If you want a quick start, press Closest next. That is my own way of working: I always walk to the closest house next. It is rarely the best route, but you can fix it.' : 'To trade two stops, drag one number onto the other.';
  if (S.day === 7 && !n) return 'The blue truck is a work crew. A crew changes the town itself overnight. Point at the truck to see how.';
  if (!n) return `${some(S.stops.filter(s => s.kind === 'house').length, 'customer')} at home today. Tonight's motel bill is $${C.bill(S.day)}.`;
  return w.twice ? `You walk ${some(w.twice, 'block')} twice on that route. Sometimes there is a way around it.` : 'You never walk the same block twice on that route. That is usually a good sign.';
}
function drawDesk() {
  const r = S.result, w = r ? (view === 'best' && r.gap ? r.top : r.mine) : C.walk(S, S.route, true), bill = C.bill(S.day), end = (r ? r.was : S.purse) + w.net - bill;
  const sum = `<div class="sum"><span>$${r ? r.was : S.purse}<small>purse</small></span><i>+</i><span>$${w.sales}<small>sales</small></span><i>−</i><span>$${w.shoes}<small>shoe leather</small></span>${w.spent ? `<i>−</i><span>$${w.spent}<small>bought</small></span>` : ''}<i>−</i><span>$${bill}<small>motel bill</small></span><i>=</i><span class="end ${end < 0 ? 'bad' : ''}">${money(end)}<small>${r && view === 'best' && r.gap ? 'would be left' : r ? 'in your purse' : 'left tonight'}</small></span></div>`;
  let acts;
  if (S.phase === 'plan') acts = `${S.day >= 4 ? `<button data-a="near" title="Add the houses that are left, always going to the closest one next">Closest next</button>` : ''}<button data-a="undo" ${S.route.length ? '' : 'disabled'}>Undo</button><button data-a="clear" ${S.route.length ? '' : 'disabled'}>Clear</button><button class="go" data-a="walk" ${S.route.length ? '' : 'disabled'}>Walk it</button>`;
  else acts = `${r.gap ? `<div class="pair"><button data-a="mine" aria-pressed="${view === 'mine'}">Your order</button><button data-a="best" aria-pressed="${view === 'best'}">Better order</button></div>` : ''}<button class="go" data-a="next">${S.phase === 'evening' ? 'Next morning' : 'See how it ended'}</button>`;
  $('#desk').innerHTML = `<div class="says"><img src="art/dutch-face.webp" alt="Dutch"><p>${dutch()}</p></div>${sum}<div class="acts">${acts}</div>`;
}
function render() { const a = document.activeElement, k = a?.dataset?.a, s = a?.dataset?.s; drawWeek(); drawMap(); drawDesk(); feel(); if (k) $(`[data-a="${k}"]:not(:disabled)`)?.focus(); else if (s) $(`[data-s="${s}"]`)?.focus({ preventScroll: true }); }

// ---- the walk
const wait = ms => new Promise(r => setTimeout(r, calm.matches || fast ? Math.min(ms, 12) : ms));
const glide = (el, a, b, ms) => new Promise(done => {
  const t0 = performance.now(), end = t0 + (calm.matches ? 0 : ms), put = f => el.setAttribute('transform', `translate(${a[0] + (b[0] - a[0]) * f} ${a[1] + (b[1] - a[1]) * f}) scale(${b[0] < a[0] - 5 ? -1 : 1} 1)`);
  const step = now => { const f = fast || now >= end ? 1 : Math.max(0, (now - t0) / (end - t0)); put(f); f < 1 ? requestAnimationFrame(step) : done(); };
  if (document.hidden) { put(1); done(); } else requestAnimationFrame(step); // A hidden tab stops drawing frames.
});
function pop(id, text, bg, up = 0) { const s = find(id); if (!s) return; const [x, y] = D.xy(S, s.n), g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = `<g class="rise">${D.tag(text, x + D.HX, y + D.HY - 40 - up, bg, bg === '#1d1420' || bg === '#e8362f' ? '#fff' : '#1d1420', 26)}</g>`; $('#fx').append(g); setTimeout(() => g.remove(), 900); const art = $(`[data-art="${id}"]`); art?.classList.remove('hop'); void art?.getBoundingClientRect(); art?.classList.add('hop'); }
const count = v => { const p = $('.purse'); p.textContent = money(v); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); };
async function banner(big, small, ms) { const b = $('#banner'); b.innerHTML = `<div><b>${big}</b><span>${small}</span></div>`; b.classList.add('on'); await wait(ms); b.classList.remove('on'); }
async function walkIt() {
  if (busy || S.phase !== 'plan' || !S.route.length) return;
  busy = true; fast = false; over = 0; tip(0); $$('#desk button').forEach(b => b.disabled = true); $('#map').setAttribute('class', 'quiet'); $('#feel').innerHTML = '';
  $('#fx').innerHTML = `<g id="june">${D.june}</g>`; const g = $('#june'); g.setAttribute('transform', `translate(${D.xy(S, S.home).join(' ')})`); await new Promise(r => setTimeout(r, 40));
  const start = S.purse, route = S.route.slice(), r = C.settle(S), m = r.mine; save();
  const pace = Math.max(55, Math.min(150, 4200 / Math.max(1, m.legs.reduce((a, l) => a + l.d, 0)))); let at = S.home, purse = start, pitch = 0, paid = 0;
  for (const l of m.legs) {
    const to = l.id ? find(l.id).n : S.home, p = C.path(S, at, to); 
    for (let k = 1; k < p.length; k++) { await glide(g, D.xy(S, p[k - 1]), D.xy(S, p[k]), pace); if (paid < l.paid) { purse--; paid++; $('.purse').textContent = money(purse); } }
    if (paid !== l.paid) { purse -= l.paid - paid; paid = l.paid; } at = to; const s = l.id && find(l.id);
    if (s) {
      let up = 0; for (const f of l.fire) { pop(f[0], f[1], '#ffd92f', f[0] === l.id ? up : 0); if (f[0] === l.id) up += 34; }
      if (l.lost) { pop(l.id, l.lost, '#1d1420'); blip(140, .22, 'sawtooth', .06); } else if (s.kind === 'house') { purse += l.p; if (l.fire.length) await wait(170); pop(l.id, `+$${l.p}`, '#fffbe6', up); count(purse); blip(note(pitch++), .12); } else if (s.kind === 'new') { pop(l.id, 'Hello!', '#54bdf2'); blip(392, .1); } else { pop(l.id, C.PRODUCTS[s.what]?.name || C.CREWS[s.what].name, '#ff86a8'); blip(330, .1); }
      if (m.given[l.id]) { const v = S.stops.find(q => q.kind === 'van' && q.what === m.given[l.id]); purse -= v.price; count(purse); }
      await wait(l.fire.length ? 230 : 95);
    }
  }
  purse = start + m.net; count(purse); [0, 4, 7].forEach((n, i) => setTimeout(() => blip(330 * 2 ** (n / 12) * (r.gap ? 1 : 1.5), .3), i * 70));
  await banner(`${m.net < 0 ? '−' : '+'}$${Math.abs(m.net)}`, r.gap ? 'today' : route.length > 2 ? 'today, and no better order found' : 'today', 950);
  count(S.purse); blip(196, .16, 'square', .04); record = { day: Math.max(record.day, S.day), best: Math.max(record.best, m.net) }; store.set('route-loop-2-record', record);
  busy = false; fast = false; view = 'best'; render(); $('[data-a="next"]')?.focus({ focusVisible: false });
}

// ---- actions
const change = (route, f) => { S.route = route; over = 0; save(); blip(f || note(route.length), .07); render(); };
const act = {
  walk: walkIt, clear() { change([], 200); }, undo() { change(S.route.slice(0, -1), 220); }, near() { change(C.nearest(S, S.route), 523); },
  mine() { view = 'mine'; render(); }, best() { view = 'best'; render(); },
  sound() { sound = !sound; store.set('route-loop-sound', sound); blip(523); drawWeek(); },
  async next() { if (S.phase !== 'evening') { finish(); return; } C.nextDay(S); view = 'best'; save(); render(); const e = S.event && C.EVENTS[S.event]; blip(523, .12); await banner(`Day ${S.day}`, e ? e.name : `The motel bill is $${C.bill(S.day)}`, 700); },
  go() { $('#cover').className = ''; if (!S || S.phase === 'lost') start(C.newRun(Math.random() * 2 ** 31 | 0)); blip(392, .15); },
  again() { $('#cover').className = ''; start(C.newRun(Math.random() * 2 ** 31 | 0)); }, on() { $('#cover').className = ''; S.phase = 'evening'; act.next(); },
};
function finish() {
  const won = S.phase === 'won', r = S.result, close = !won && r.gap && S.purse + r.gap >= 0;
  $('#cover').innerHTML = `<div class="pic" role="img" aria-label="Dutch, delighted"></div><div class="txt"><h2>${won ? 'Three weeks, every bill paid!' : `You came up $${-S.purse} short on day ${S.day}`}</h2><p>${won ? `You have ${money(S.purse)} in your purse. You can stay in town as long as you can pay, and the bill keeps rising.` : close ? `The better order today was worth $${r.gap} more, and that would have paid the bill.` : 'Meeting new customers early and giving products to the right houses is what pays for the third week.'}</p><div class="stats"><div><b>${S.houses.length}</b>customers</div><div><b>$${S.best}</b>best day</div><div><b>${S.blocks}</b>blocks walked</div><div><b>${S.perfect} of ${S.day}</b>days in the best order found</div></div><div class="acts">${won ? '<button data-a="on">Stay in town</button>' : ''}<button class="go" data-a="again">Start again</button></div></div>`;
  $('#cover').className = 'on over'; $('#cover .go').focus({ focusVisible: false });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && (!busy || b.dataset.a === 'sound')) act[b.dataset.a](); });

const map = $('#map'), spot = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(map.getScreenCTM().inverse()), under = e => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.stop'); return el ? +el.dataset.s : -1; };
/** One gesture covers it all: sweep across houses to draw, pull the line to a house, or drag one stop onto another. */
map.addEventListener('pointerdown', e => {
  if (busy) { fast = true; return; } if (S.phase !== 'plan' || e.button) return;
  const s = e.target.closest('.stop'), l = e.target.closest('.pull'); if (s) { const id = +s.dataset.s; hold = { id, on: S.route.indexOf(id), moved: false, sweep: false }; if (id && hold.on < 0) { hold.sweep = true; hold.fresh = id; change([...S.route, id]); if (e.pointerType === 'mouse' || find(id).what) tip(id); } } else if (l) hold = { leg: +l.dataset.leg };
  if (hold) e.preventDefault();
});
addEventListener('pointermove', e => {
  if (busy) return; const id = under(e);
  if (!hold) { if (e.pointerType === 'mouse') { const now = id > 0 ? id : 0; if (now !== over) { over = now; feel(); tip(over); } } return; }
  if (id > 0 && id !== hold.id) hold.moved = true;
  const last = S.route.at(-1), draws = hold.sweep || hold.id === 0 && !S.route.length || hold.id && hold.id === last;
  if (draws && id > 0 && !S.route.includes(id) && id !== hold.gone) { hold.sweep = true; tip(0); change([...S.route, id]); return; }
  if (hold.sweep) return;
  const p = spot(e), a = hold.leg !== undefined ? null : D.xy(S, hold.id ? find(hold.id).n : S.home), g = $('#feel');
  if (a) g.innerHTML = Math.hypot(a[0] - p.x, a[1] - p.y) > 22 ? `<path d="M${a.join(' ')}L${p.x} ${p.y}" stroke="#fff" stroke-width="6" stroke-dasharray="1 11" stroke-linecap="round"/><circle cx="${p.x}" cy="${p.y}" r="17" fill="none" stroke="#fff" stroke-width="5"/>` : '';
  else { const at = [S.home, ...S.route.map(i => find(i).n), S.home], u = D.xy(S, at[hold.leg]), v = D.xy(S, at[hold.leg + 1]); g.innerHTML = `<path d="M${u.join(' ')}L${p.x} ${p.y}L${v.join(' ')}" fill="none" stroke="#1d1420" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/><path d="M${u.join(' ')}L${p.x} ${p.y}L${v.join(' ')}" fill="none" stroke="#ff8a7a" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`; }
});
addEventListener('pointerup', e => {
  const h = hold; hold = null; if (!h || busy) return; const id = under(e), r = S.route.slice();
  if (h.leg !== undefined) { if (id > 0) { const was = r.indexOf(id); let to = h.leg; if (was >= 0) { r.splice(was, 1); if (was < to) to--; } r.splice(to, 0, id); change(r, 494); } else feel(); return; }
  if (h.sweep) return;
  const to = r.indexOf(id);
  if (id > 0 && id !== h.id) { if (h.on >= 0 && to >= 0) { [r[h.on], r[to]] = [r[to], r[h.on]]; change(r, 494); } else if (to < 0) { r.splice(h.on + 1, 0, id); change(r, 494); } else feel(); }
  else if (id === h.id && h.on >= 0 && !h.moved) { r.splice(h.on, 1); change(r, 220); tip(0); } else feel();
});
addEventListener('pointercancel', () => { hold = null; feel(); });
map.addEventListener('focusin', e => { const s = e.target.closest('.stop'); if (s && s.matches(':focus-visible')) { over = +s.dataset.s; feel(); tip(over); } });
addEventListener('keydown', e => {
  if ($('#cover').classList.contains('on') || e.ctrlKey || e.metaKey || e.altKey) return; if (busy) { fast = true; return; }
  const s = e.target.closest?.('.stop'); if (s && (e.key === 'Enter' || e.key === ' ') && S.phase === 'plan') { e.preventDefault(); const id = +s.dataset.s; change(S.route.includes(id) ? S.route.filter(i => i !== id) : [...S.route, id]); return; }
  if (S.phase === 'plan' && e.key === 'Backspace' && S.route.length) { e.preventDefault(); act.undo(); } else if (e.key === 'Enter' && !e.target.closest?.('button') && S.phase === 'plan') walkIt();
});
function start(state) { S = state; busy = false; view = 'best'; over = 0; save(); render(); }
function boot(data) {
  const s = data?.v === 2 ? data : store.get('route-loop-2-run'), on = s?.v === 2 && s.phase !== 'lost' && s.phase !== 'won'; start(on ? s : C.newRun(Math.random() * 2 ** 31 | 0));
  if (data?.v === 2) return;
  $('#cover').innerHTML = `<div class="pic" role="img" aria-label="Dutch and June on a front step, reading a map"></div><div class="row"><h1>Door to Door</h1><p>One town, one route a day. Every block costs you a dollar, and the motel costs more every night.${record.day ? ` Your longest stay is ${some(record.day, 'day')}.` : ''}</p><button class="go" data-a="go">${on && s.day > 1 ? `Carry on with day ${s.day}` : 'Start walking'}</button>${on && s.day > 1 ? '<button data-a="again">Start again</button>' : ''}</div>`;
  $('#cover').className = 'on title';
}
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
globalThis.RouteLoop = { get state() { return S; }, start, render, get busy() { return busy; } };
}
