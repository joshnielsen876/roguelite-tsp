// The screen for the route-loop prototype. The rules are in core.js.
{
const C = Core, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], fmt = C.fmt;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* The page also works without storage. */ } } };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const COLORS = ['#17808a', '#c8452f', '#3f62c4', '#b86a10'];
let S, busy = false, fast = false, tab = 0, hover = 0, ghost = null, dealt = new Set(), sound = store.get('route-loop-sound') !== false;
let record = store.get('route-loop-record') || { round: 0, big: 0, runs: 0 };
const save = () => store.set('route-loop-run', S);
const mult = n => '×' + (n >= 100 ? Math.round(n) : n.toFixed(1));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// ---- sound
let audio, labels = '';
function blip(freq, len = .09, type = 'triangle', vol = .12) {
  if (!sound) return;
  try {
    audio ??= new AudioContext(); const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  } catch { /* Sound is optional. */ }
}
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const note = i => SCALE[Math.min(i, SCALE.length - 1)];

// ---- map
function region(i) {
  let poly = [[0, 0], [C.W, 0], [C.W, C.H], [0, C.H]]; const a = S.centers[i];
  S.centers.forEach((b, j) => {
    if (i === j) return; const f = p => (p[0] - (a.x + b.x) / 2) * (b.x - a.x) + (p[1] - (a.y + b.y) / 2) * (b.y - a.y), out = [];
    poly.forEach((p, k) => { const q = poly[(k + 1) % poly.length], u = f(p), v = f(q); if (u <= 0) out.push(p); if (u * v < 0) { const t = u / (u - v); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
    poly = out;
  });
  return poly;
}
const zoom = () => { const r = $('#mapbox').getBoundingClientRect(); return Math.max(1, .62 / (Math.min(r.width / C.W, r.height / C.H) || 1)); };
const HOUSE = 'M-17 15V-5L0 -20L17 -5V15Z';
function ground() {
  let s = '<defs>';
  S.centers.forEach((c, i) => { s += `<pattern id="st${i}" width="46" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(${[9, -14, 21, -6][i]})"><path d="M0 1H46M1 0V34" stroke="#0f1033" stroke-opacity=".17" stroke-width="3"/></pattern>`; });
  s += '</defs>';
  S.centers.forEach((c, i) => { const p = region(i).map(q => q.map(Math.round).join()).join(' '); s += `<polygon points="${p}" fill="${COLORS[i]}"/><polygon points="${p}" fill="url(#st${i})" stroke="#0f1033" stroke-width="5"/>`; });
  S.centers.forEach((c, i) => { const y = c.y < 300 ? 28 : 588, right = c.x > 500; s += `<text x="${right ? 988 : 12}" y="${y}" style="text-anchor:${right ? 'end' : 'start'}" font-size="21" fill="#fff" fill-opacity=".8">${C.QUARTERS[i]}</text>`; });
  if (S.boss === 'oneway' && S.phase === 'play') for (let y = 95; y < 580; y += 135) for (let x = 70; x < 980; x += 172) s += `<path d="M${x} ${y}h44m-13 -11l13 11l-13 11" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="6"/>`;
  for (const [a, b] of S.links) { const p = S.houses[a], q = S.houses[b]; if (!p.gone && !q.gone) s += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="#0f1033" stroke-width="13"/><line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="#ff9df0" stroke-width="7" stroke-dasharray="4 6"/>`; }
  return s;
}
function path(route, style, k, legs) {
  const pts = [0, ...route, 0].map(i => S.houses[i]); let s = '<g class="legs">';
  const seg = (a, b, w, c, dash = '') => `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${c}" stroke-width="${w * k}" stroke-linecap="round" ${dash}/>`;
  const lab = [];
  const last = style === 'open' ? pts.length - 1 : pts.length;
  for (let i = 1; i < pts.length; i++) s += seg(pts[i - 1], pts[i], style === 'best' ? 9 : 13, '#0f1033', i >= last ? 'stroke-opacity=".45"' : '');
  for (let i = 1; i < pts.length; i++) s += seg(pts[i - 1], pts[i], style === 'best' ? 5 : 7, style === 'best' ? '#8ff5e4' : '#ffb52e', style === 'best' ? `stroke-dasharray="${12 * k} ${10 * k}"` : i >= last ? `stroke-dasharray="${2 * k} ${13 * k}"` : '');
  if (legs) for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = legs[i - 1].d, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; if (Math.hypot(a.x - b.x, a.y - b.y) > 62 * k) lab.push(`<g pointer-events="none" transform="translate(${x} ${y}) scale(${k})"><circle r="13" fill="#0f1033"/><text y="5" font-size="15" fill="#fff">${d}</text></g>`); }
  labels = lab.join(''); return s + '</g>';
}
function pin(i, o, k) {
  const h = S.houses[i], bg = o.order ? '#ffb52e' : '#fff1d6';
  const low = h.y + 40 * k > C.H;
  if (!i) return `<g class="pin dead" transform="translate(${h.x} ${h.y}) scale(${k})"><rect x="-30" y="-17" width="60" height="34" rx="5" fill="#0f1033" stroke="#ffb52e" stroke-width="3"/><text y="6" font-size="17" fill="#ffb52e">Motel</text></g>`;
  if (o.faint) return `<circle cx="${h.x}" cy="${h.y}" r="${6 * k}" fill="#0f1033" fill-opacity=".45"/>`;
  return `<g class="pin ${o.dead ? 'dead' : ''}" ${o.dead ? '' : `tabindex="0" role="button" aria-label="${h.name}, ${h.sales} in sales${o.order ? ', stop ' + o.order : ''}"`} data-h="${i}" data-k="h${i}" transform="translate(${h.x} ${h.y}) scale(${k})"><circle r="29" fill="transparent"/><g class="body"><path class="ring" d="${HOUSE}" fill="${bg}" stroke="#0f1033" stroke-width="3.5" stroke-linejoin="round"/><text y="10" font-size="17" fill="#0f1033">${h.sales}</text>${o.order ? `<circle cx="17" cy="-17" r="11" fill="#0f1033" stroke="#ffb52e" stroke-width="2.5"/><text x="17" y="-12" font-size="14" fill="#ffb52e">${o.order}</text>` : ''}</g>${o.quiet ? '' : `<text class="halo" y="${low ? -25 : 33}" font-size="15" fill="#fff">${h.name}</text>`}${o.flag ? `<g transform="translate(0 ${low ? -50 : -33})"><rect x="${-o.flag.length * 4.3 - 6}" y="-12" width="${o.flag.length * 8.6 + 12}" height="20" rx="4" fill="#fff" stroke="#0f1033" stroke-width="2"/><text y="4" font-size="14" fill="#a3231a">${o.flag}</text></g>` : ''}</g>`;
}
const parcelOf = (list, i) => { const n = list.findIndex(p => p.includes(i)); return n < 0 ? null : { letter: 'ABCD'[n], up: list[n][0] === i, other: list[n][list[n][0] === i ? 1 : 0] }; };
const flagOf = (i, due, parcels) => { if (due[i]) return `by ${due[i]}`; const p = parcelOf(parcels, i); return p ? `${p.letter} ${p.up ? 'pickup' : 'drop-off'}` : ''; };
function strings(list) { return list.map(([a, b]) => { const p = S.houses[a], q = S.houses[b], x = (p.x * .35 + q.x * .65), y = (p.y * .35 + q.y * .65), r = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI; return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke="#fff" stroke-opacity=".75" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/><path transform="translate(${x} ${y}) rotate(${r})" d="M-9 -9L9 0L-9 9Z" fill="#fff"/>`; }).join(''); }

function drawMap() {
  const k = zoom(), all = C.deck(S); let s = ground();
  if (S.phase === 'play') {
    const w = S.route.length && C.walk(C.context(S), S.route, []);
    s += all.filter(i => !S.hand.includes(i)).map(i => pin(i, { faint: 1 }, k)).join('');
    if (S.boss === 'parcel') s += strings(S.parcels);
    s += '<g id="feeler"></g>';
    if (w) s += path(S.route, 'open', k, w.legs);
    s += pin(0, {}, k) + S.hand.map(i => pin(i, { order: S.route.indexOf(i) + 1, flag: flagOf(i, S.due, S.parcels) }, k)).join('') + (w ? labels : '') + '<g id="walker"></g>';
  } else if (S.phase === 'review') {
    const r = S.log[tab]; s += all.filter(i => !r.hand.includes(i)).map(i => pin(i, { faint: 1 }, k)).join('');
    s += path(r.route, 'mine', k * 1.25) + (r.pct === 100 ? '' : path(r.best, 'best', k)) + pin(0, {}, k) + r.hand.map(i => pin(i, { dead: 1, order: r.route.indexOf(i) + 1, flag: flagOf(i, r.due, r.parcels) }, k)).join('');
  } else {
    const j = S.shop.job, kk = k * .82; s += pin(0, {}, kk);
    s += all.map(i => pin(i, { dead: !j || j.id === 'add', order: j && j.id !== 'add' && j.picks.includes(i) ? '✓' : 0, quiet: !j && k > 1.4 }, kk)).join('');
    if (j?.id === 'add') j.offers.forEach((h, n) => { s += `<g class="pin" tabindex="0" role="button" aria-label="${h.name}, ${h.sales} in sales" data-o="${n}" data-k="o${n}" transform="translate(${h.x} ${h.y}) scale(${k * 1.15})"><circle r="33" fill="#8ff5e4" fill-opacity=".35"/><g class="body"><path class="ring" d="${HOUSE}" fill="${j.picks[0] === n ? '#ffb52e' : '#8ff5e4'}" stroke="#0f1033" stroke-width="3.5"/><text y="10" font-size="17" fill="#0f1033">${h.sales}</text></g><text class="halo" y="34" font-size="15" fill="#fff">${h.name}</text></g>`; });
    s += '<g id="ghost"></g>';
  }
  $('#map').innerHTML = s;
}
/** Shows how far the next house is before the player commits to it. */
function feeler() {
  const g = $('#feeler'); if (!g) return;
  if (!hover || busy || S.route.includes(hover) || S.route.length >= limit()) { g.innerHTML = ''; return; }
  const from = S.route.at(-1) || 0, a = S.houses[from], b = S.houses[hover], k = zoom(), d = C.blocks(S, from, hover);
  g.innerHTML = `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#fff" stroke-width="${4 * k}" stroke-dasharray="1 ${9 * k}" stroke-linecap="round"/><g transform="translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) scale(${k})"><circle r="14" fill="#fff"/><text y="5" font-size="15" fill="#0f1033">${d}</text></g>`;
}
const limit = () => S.products.some(p => p.id === 'case') ? 6 : 5;

// ---- panels
function bossLine() {
  if (S.boss && S.phase !== 'shop') { const b = C.BOSSES[S.boss]; return `<div class="boss"><h3>${b.name}</h3><p>${b.text}</p></div>`; }
  const now = S.phase === 'shop' ? S.round + 1 : S.round, at = now + 2 - now % 3, b = C.BOSSES[C.bossOf(S, at)], n = at - now;
  return `<p class="next">${n ? `In ${plural(n, 'round')}` : 'Next round'}: ${b.name}</p>`;
}
function drawSide() {
  const w = S.phase === 'play' && S.route.length ? C.walk(C.context(S), S.route, []) : null;
  const shown = S.phase === 'review' ? S.log[tab].mine : w;
  $('#side').innerHTML = `<div class="roundline"><h2>Round ${S.round + 1}${S.round < C.ROUNDS ? ` of ${C.ROUNDS}` : ''}</h2>${S.boss && S.phase !== 'shop' ? '' : bossLine()}</div>${S.boss && S.phase !== 'shop' ? bossLine() : ''}
  <div class="score"><b id="score">${fmt(S.score)}</b><span class="soft">of ${fmt(S.target)} needed</span><div class="bar"><i style="transform:scaleX(${Math.min(1, S.score / S.target)})"></i></div></div>
  <div><div class="sum"><div><b id="sales">${shown ? shown.sales : 0}</b><small>sales</small></div><span>times</span><div><b id="mult">${mult(S.phase === 'review' ? shown.score / Math.max(1, shown.sales) : shown ? shown.base : 1 + S.daylight / 10)}</b><small>multiplier</small></div></div>
  <p class="small soft" style="margin-top:6px;text-align:center"><span id="blocks">${shown ? shown.walked : 0}</span> blocks walked</p></div>
  <div class="facts"><div>Routes <b>${S.routes}</b></div><div>Swaps <b>${S.swaps}</b></div><div class="wide">Cash <b class="cash">$${S.cash}</b></div><div class="wide">Deck <b>${C.deck(S).length}</b></div></div>
  ${S.log.length && S.phase !== 'shop' ? `<ul class="log">${S.log.map((l, i) => `<li><span class="soft">Route ${i + 1}</span><span><b>${fmt(l.mine.score)}</b> <span class="soft">${l.pct}% of best</span></span></li>`).join('')}</ul>` : ''}
  <div class="foot"><button class="plain" data-a="help" data-k="help">How it works</button><button class="plain" data-a="sound" data-k="sound" aria-pressed="${sound}">Sound ${sound ? 'on' : 'off'}</button></div>`;
}
function ready() {
  if (S.phase !== 'play' || !S.route.length) return new Set();
  const w = C.walk(C.context(S), S.route, []); return new Set([...w.legs.flatMap(l => l.fire), ...w.after].map(f => f[0]));
}
const words = p => p.id === 'medal' ? `${C.product(p.id).text} Now ${'×' + p.n.toFixed(2)}.` : C.product(p.id).text;
function drawShelf() {
  const on = ready(); let s = S.products.map(p => `<div class="prod ${on.has(p.id) ? 'ready' : ''}" data-p="${p.id}"><img src="art/${p.id}.webp" alt=""><div><h3>${C.product(p.id).name}</h3><p>${words(p)}</p></div>${S.phase === 'shop' && !S.shop.job ? `<button data-a="sell" data-id="${p.id}" data-k="sell${p.id}">Sell for $${C.resale(p.id)}</button>` : ''}</div>`).join('');
  for (let i = S.products.length; i < C.SLOTS; i++) s += `<div class="prod empty">${i === S.products.length ? 'Room for a product' : ''}</div>`;
  $('#shelf').className = S.products.length ? '' : 'bare'; $('#shelf').innerHTML = s;
}
function hint() {
  const n = S.route.length, last = S.log.at(-1);
  if (!n && last) return last.pct === 100 ? `That route made ${fmt(last.mine.score)}, and nothing better was possible.` : `That route made ${fmt(last.mine.score)}, which is ${last.pct}% of the best possible.`;
  if (!n && S.round === 0) return `Choose up to ${limit()} houses. You walk to them in that order, then back to the motel.`;
  if (!n) return `Choose up to ${limit()} houses to visit, or cards to swap.`;
  if (S.round < 2 && n < 3 && !S.log.length) return 'Every block you walk takes 0.1 off the multiplier. More houses bring more sales.';
  if (S.round < 2 && n >= 3) return 'Drag one numbered house onto another to trade their places.';
  return `${plural(n, 'house')} chosen.`;
}
function drawTray() {
  const T = $('#tray');
  if (S.phase === 'play') {
    const n = S.route.length;
    T.innerHTML = `<div class="top"><p>${hint()}</p><button data-a="clear" data-k="clear" ${n ? '' : 'disabled'}>Clear</button><button data-a="swap" data-k="swap" ${n && S.swaps ? '' : 'disabled'}>Swap ${n ? plural(n, 'card') : 'cards'}</button><button class="go" data-a="walk" data-k="walk" ${n ? '' : 'disabled'}>Walk this route</button></div><div class="hand">${S.hand.map((i, x) => {
      const h = S.houses[i], o = S.route.indexOf(i) + 1, p = S.boss === 'parcel' && parcelOf(S.parcels, i), extra = S.due[i] ? `by block ${S.due[i]}` : p ? (p.up ? `pickup for ${S.houses[p.other].name}` : `needs ${S.houses[p.other].name} first`) : '';
      const fresh = !dealt.has(i); return `<button class="card ${o ? 'on' : ''} ${fresh ? 'new' : ''}" style="animation-delay:${fresh ? x * 35 : 0}ms" data-a="card" data-h="${i}" data-k="c${i}" aria-pressed="${!!o}">${o ? `<span class="ord">${o}</span>` : ''}<span class="q" style="background:${COLORS[h.q]}">${C.QUARTERS[h.q]}</span><b>${h.sales}</b><span class="n">${h.name}</span>${extra ? `<span class="note">${extra}</span>` : ''}</button>`;
    }).join('')}</div>`;
    dealt = new Set(S.hand);
  } else if (S.phase === 'review') drawReview(T); else drawShop(T);
}
function drawReview(T) {
  const r = S.log[tab], m = r.mine, b = r.bestWalk, full = S.log.reduce((a, l) => a + l.bestWalk.score, 0), end = S.won && S.round === C.ROUNDS - 1;
  const row = (n, x, y) => `<tr><td>${n}</td><td>${x}</td><td>${y}</td></tr>`, all = w => mult(w.score / Math.max(1, w.sales));
  const head = end ? 'You finished all nine rounds' : S.won ? 'Target reached' : `The run ends in round ${S.round + 1}`;
  const sub = S.won ? (end ? `Your best route made ${fmt(S.big)}, and ${plural(S.perfect, 'route')} could not have been better.` : '') : `You were ${fmt(S.target - S.score)} short. ${full >= S.target ? `The best routes through these same cards would have made ${fmt(full)}, which is enough.` : `Even the best routes through these cards would have made ${fmt(full)}, so this round needed stronger products or better swaps.`}`;
  T.innerHTML = `<div class="review"><div><h2>${head}</h2>${sub ? `<p style="margin-top:4px">${sub}</p>` : ''}<div class="tabs">${S.log.map((l, i) => `<button data-a="tab" data-i="${i}" data-k="tab${i}" aria-pressed="${i === tab}">Route ${i + 1}<br><span class="small">${l.pct}% of best</span></button>`).join('')}</div><p>${r.note}</p></div>
  <div><table><tr><th></th><th class="you">Yours</th><th class="top1">Best</th></tr>${row('Sales', m.sales, b.sales)}${row('Blocks walked', m.walked, b.walked)}${row('Multiplier', all(m), all(b))}${row('Score', fmt(m.score), fmt(b.score))}</table></div>
  <div>${S.won ? `<ul class="pay">${S.pay.map(p => `<li><span>${p[0]}</span><b class="cash">$${p[1]}</b></li>`).join('')}</ul><button class="go" data-a="shop" data-k="shop">${end ? 'Keep going' : 'Go to the shop'}</button>${end ? '<button data-a="new" data-k="new">New run</button>' : ''}` : `<button class="go" data-a="new" data-k="new">New run</button><p class="small soft">Farthest so far: round ${record.round}<br>Best single route: ${fmt(record.big)}</p>`}</div></div>`;
}
const PROMPT = { add: 'Choose one of the three bright houses to add to your deck.', strike: 'Choose up to two houses to remove from your deck.', order: 'Choose two houses. Each one will pay 10 more.', move: 'Choose a house to pick up.', link: 'Choose two houses to join with a shortcut.' };
function drawShop(T) {
  const j = S.shop.job;
  if (j) {
    const n = j.picks.length, need = C.service(j.id).picks, ok = j.id === 'strike' ? n > 0 : j.id === 'link' || j.id === 'order' ? n === 2 : n === 1;
    T.innerHTML = `<div class="top"><p><b>${C.service(j.id).name}.</b> ${j.id === 'move' && n ? `Now click the spot on the map where ${S.houses[j.picks[0]].name} should go.` : PROMPT[j.id]}${need > 1 ? ` ${n} of ${need} chosen.` : ''}</p><button data-a="cancel" data-k="cancel">Go back</button>${j.id === 'move' ? '' : `<button class="go" data-a="done" data-k="done" ${ok ? '' : 'disabled'}>Pay $${C.jobPrice(S, j.id)}</button>`}</div>`; return;
  }
  const nx = S.round + 1, full = S.products.length >= C.SLOTS;
  const good = (id, x, price, cls, no) => `<div class="good ${cls}"><img src="art/${id}.webp" alt=""><div><h3>${x.name}</h3><p>${x.text}</p></div><button data-a="${cls ? 'job' : 'buy'}" data-id="${id}" data-k="buy${id}" ${no || S.cash < price ? 'disabled' : ''}>${no || (S.cash < price ? `$${price}, too much for now` : `Buy for $${price}`)}</button></div>`;
  const pad = (a, n) => a + '<div class="good none"></div>'.repeat(n);
  T.innerHTML = `<div class="top"><h2>Shop</h2><p>You have <b class="cash">$${S.cash}</b>. The next target is <b>${fmt(C.target(nx))}</b>${C.bossOf(S, nx) ? `, with ${C.BOSSES[C.bossOf(S, nx)].name.toLowerCase()}` : ''}.</p><button data-a="reroll" data-k="reroll" ${S.cash < S.shop.reroll ? 'disabled' : ''}>New stock, $${S.shop.reroll}</button><button class="go" data-a="next" data-k="next">Start round ${nx + 1}</button></div>
  <div class="shop">${pad(S.shop.goods.map(id => good(id, C.product(id), C.product(id).price, '', full && 'Sell one first')).join(''), 3 - S.shop.goods.length)}${pad(S.shop.jobs.map(id => good(id, C.service(id), C.jobPrice(S, id), 'job')).join(''), 2 - S.shop.jobs.length)}</div>`;
}
function render(keep = true) {
  const k = keep && document.activeElement?.dataset?.k;
  drawSide(); drawShelf(); drawTray(); drawMap(); feeler();
  if (k) document.querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true });
}

// ---- the walk
const wait = ms => new Promise(r => setTimeout(r, calm.matches || fast ? Math.min(ms, 25) : ms));
const slide = (el, a, b, ms) => new Promise(done => {
  const k = zoom(), t0 = performance.now(), end = t0 + (calm.matches ? 0 : ms);
  const put = f => el.setAttribute('transform', `translate(${a.x + (b.x - a.x) * f} ${a.y + (b.y - a.y) * f}) scale(${k})`);
  const step = now => { const f = fast || now >= end ? 1 : Math.max(0, (now - t0) / (end - t0)); put(f); f < 1 ? requestAnimationFrame(step) : done(); };
  // A hidden tab stops drawing frames, so the walk finishes at once there.
  if (document.hidden) { put(1); done(); } else requestAnimationFrame(step);
});
const set = (id, v) => { const e = $(id); e.textContent = v; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
function fire(f) {
  const el = $(`[data-p="${f[0]}"]`); if (!el) return;
  el.classList.remove('fire'); void el.offsetWidth; el.classList.add('fire', 'ready'); el.querySelector('.tag')?.remove(); el.insertAdjacentHTML('beforeend', `<span class="tag">${f[1]}</span>`);
}
async function walkRoute() {
  if (busy || !S.route.length || S.phase !== 'play') return;
  busy = true; fast = false; hover = 0; feeler(); $$('#tray button').forEach(b => b.disabled = true); $('.hand').classList.add('busy'); $$('.prod').forEach(p => p.classList.remove('ready'));
  const light = S.daylight, r = C.settle(S), m = r.mine; tab = S.log.length - 1; save();
  const g = $('#walker'); g.innerHTML = '<circle r="13" fill="#fff" stroke="#0f1033" stroke-width="4"/><circle r="5" fill="#c8452f"/>';
  let at = S.houses[0], pitch = 0, add = 0, times = 1;
  const base = raw => 1 + Math.max(0, light - raw) / 10, show = raw => set('#mult', mult((base(raw) + add) * times));
  const bump = f => { const v = f[1]; if (v[0] === '×' && !v.includes('sales')) times *= f[0] === 'medal' ? m.times / times : +v.slice(1); else if (/^\+\d+$/.test(v)) add += +v; };
  set('#sales', 0); set('#blocks', 0); $('#mult').textContent = mult(base(0));
  for (const [i, l] of m.legs.entries()) {
    const to = S.houses[l.to]; await slide(g, at, to, Math.max(130, 300 - i * 24)); at = to; $('#blocks').textContent = l.raw;
    for (const f of l.fire) { fire(f); bump(f); }
    show(l.raw);
    if (l.to) { set('#sales', l.sales); l.lost ? blip(150, .2, 'sawtooth', .06) : blip(note(pitch++)); if (l.lost) g.insertAdjacentHTML('beforeend', `<text class="halo" y="-24" font-size="18" fill="#ff6a5e">${l.lost}</text>`); }
    await wait(l.fire.length ? 210 : l.lost ? 420 : 70);
  }
  for (const f of m.after) { fire(f); bump(f); if (f[0] === 'odometer') $('#blocks').textContent = m.walked; show(f[0] === 'odometer' || m.walked !== m.raw ? m.walked : m.raw); blip(note(pitch++), .14); await wait(300); }
  $('#blocks').textContent = m.walked; set('#mult', mult(m.score / Math.max(1, m.sales))); await wait(160);
  $('#toast').innerHTML = `<div><b>${fmt(m.score)}</b>${r.pct === 100 ? 'The best route possible' : `${r.pct}% of the best route`}</div>`; $('#toast').classList.add('on');
  $('#score').textContent = fmt(S.score); $('.bar i').style.transform = `scaleX(${Math.min(1, S.score / S.target)})`;
  [0, 4, 7].forEach((n, i) => setTimeout(() => blip(330 * 2 ** (n / 12) * (r.pct === 100 ? 1.5 : 1), .3), i * 60));
  await wait(1050); $('#toast').classList.remove('on');
  if (S.phase === 'review') {
    record = { round: Math.max(record.round, S.round + 1), big: Math.max(record.big, S.big), runs: record.runs + (S.won ? 0 : 1) }; store.set('route-loop-record', record);
    tab = S.log.reduce((a, l, i) => l.pct < S.log[a].pct ? i : a, 0);
  }
  busy = false; fast = false; render(false); $(S.phase === 'review' ? '#tray .go' : '.card')?.focus({ preventScroll: true, focusVisible: false });
}

// ---- actions
function toggle(i) {
  if (busy || S.phase !== 'play' || !S.hand.includes(i)) return;
  const at = S.route.indexOf(i);
  if (at >= 0) { S.route.splice(at, 1); blip(220, .05); } else if (S.route.length < limit()) { S.route.push(i); blip(note(S.route.length), .06); } else { blip(140, .1); return; }
  hover = 0; save(); render();
}
function pick(i) {
  const j = S.shop?.job; if (!j) return; const p = j.picks, at = p.indexOf(i), need = C.service(j.id).picks;
  if (at >= 0) p.splice(at, 1); else { if (p.length >= need) p.shift(); p.push(i); }
  blip(note(p.length)); ghost = null; render();
}
const act = {
  card: d => toggle(+d.h), clear() { S.route = []; render(); }, walk: walkRoute,
  swap() { if (C.swap(S, S.route.slice())) { blip(196, .08, 'square', .05); save(); render(); } },
  tab(d) { tab = +d.i; render(); },
  shop() { C.openShop(S); save(); render(false); }, next() { C.nextRound(S); dealt.clear(); save(); render(false); scrollTo(0, 0); },
  new() { start(C.newRun(Math.random() * 2 ** 31 | 0)); scrollTo(0, 0); },
  buy(d) { if (C.buy(S, d.id)) { blip(660, .12); save(); render(); } }, sell(d) { C.sell(S, d.id); blip(294, .1); save(); render(); },
  job(d) { if (C.startJob(S, d.id)) { blip(523, .1); save(); render(); } }, reroll() { if (C.reroll(S)) { blip(392, .08); save(); render(); } },
  cancel() { S.shop.job = null; ghost = null; save(); render(); }, done() { C.finishJob(S); blip(660, .15); save(); render(); },
  help() { $('#help').showModal(); }, sound() { sound = !sound; store.set('route-loop-sound', sound); blip(523); render(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled && !busy) act[b.dataset.a](b.dataset); else if (b && ['help', 'sound'].includes(b.dataset.a) && !busy) act[b.dataset.a](); });

const map = $('#map'), spot = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(map.getScreenCTM().inverse()); return { x: Math.round(p.x), y: Math.round(p.y) }; };
const over = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.pin');
let held = 0;
map.addEventListener('pointerdown', e => {
  if (busy) { fast = true; return; }
  const p = e.target.closest('.pin');
  const j = S.shop?.job; if (j?.id === 'move' && j.picks.length && S.phase === 'shop' && !p) { place(spot(e)); return; }
  if (!p) return;
  if (p.dataset.o) { j.picks = [+p.dataset.o]; blip(440); render(); return; }
  held = +p.dataset.h; e.preventDefault(); if (e.pointerType !== 'mouse') hover = 0;
});
addEventListener('pointerup', e => {
  if (!held) return; const i = held; held = 0; if (busy) return; const q = over(e), to = q && +q.dataset.h, line = $('#drag'); line?.remove();
  if (S.phase === 'shop') { if (to === i) pick(i); return; }
  const a = S.route.indexOf(i), b = S.route.indexOf(to);
  if (to && to !== i && a >= 0 && b >= 0) { [S.route[a], S.route[b]] = [S.route[b], S.route[a]]; blip(494, .08); save(); render(); }
  else if (to === i) toggle(i);
});
addEventListener('pointercancel', () => { held = 0; $('#drag')?.remove(); });
map.addEventListener('pointermove', e => {
  if (busy) return;
  if (held && S.phase === 'play' && S.route.includes(held)) {
    const h = S.houses[held], p = spot(e); if (Math.hypot(p.x - h.x, p.y - h.y) < 20) return;
    $('#drag') || map.insertAdjacentHTML('beforeend', '<g id="drag" pointer-events="none"></g>'); $('#drag').innerHTML = `<line x1="${h.x}" y1="${h.y}" x2="${p.x}" y2="${p.y}" stroke="#fff" stroke-width="5" stroke-dasharray="2 9" stroke-linecap="round"/><circle cx="${p.x}" cy="${p.y}" r="15" fill="none" stroke="#fff" stroke-width="5"/>`; return;
  }
  const j = S.shop?.job;
  if (S.phase === 'shop' && j?.id === 'move' && j.picks.length) { const p = spot(e), ok = C.free(S, p, 50, S.houses[j.picks[0]]); $('#ghost').innerHTML = `<g transform="translate(${p.x} ${p.y})" pointer-events="none"><path d="${HOUSE}" fill="${ok ? '#8ff5e4' : '#ff6a5e'}" stroke="#0f1033" stroke-width="3.5"/></g>`; return; }
  if (e.pointerType !== 'mouse') return;
  const i = +(e.target.closest('.pin')?.dataset.h || 0); if (i !== hover) { hover = i; feeler(); }
});
function place(p) {
  const j = S.shop.job, h = S.houses[j.picks[0]];
  if (!C.free(S, p, 50, h)) { blip(140, .15); $('#tray p').textContent = 'That spot is too close to another house or to the edge. Try a little farther away.'; return; }
  C.finishJob(S, p); blip(660, .15); save(); render();
}
map.addEventListener('mouseleave', () => { hover = 0; feeler(); });
addEventListener('mouseover', e => { const c = e.target.closest?.('.card'); const i = c ? +c.dataset.h : 0; if (!e.target.closest?.('#map') && i !== hover) { hover = i; feeler(); } });
addEventListener('keydown', e => {
  if ($('#help').open || e.ctrlKey || e.metaKey || e.altKey) return;
  const p = e.target.closest?.('.pin');
  if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (p.dataset.o) { S.shop.job.picks = [+p.dataset.o]; render(); } else S.phase === 'shop' ? pick(+p.dataset.h) : toggle(+p.dataset.h); return; }
  if (busy) { fast = true; return; }
  if (S.phase !== 'play') return;
  if (/^[1-8]$/.test(e.key) && S.hand[e.key - 1]) toggle(S.hand[e.key - 1]);
  else if (e.key === 'Backspace' && S.route.length) { e.preventDefault(); S.route.pop(); save(); render(); }
  else if (e.key === 'Enter' && !(e.target.closest?.('button') && !e.target.closest('.card'))) { e.preventDefault(); walkRoute(); }
  else if (e.key.toLowerCase() === 's' && S.route.length) act.swap();
});
const watch = new ResizeObserver(() => { if (S && !busy) { drawMap(); feeler(); } }); watch.observe($('#mapbox'));

function start(state) { S = state; busy = false; tab = 0; hover = 0; dealt = new Set(); if (S.phase === 'review') tab = S.log.reduce((a, l, i) => l.pct < S.log[a].pct ? i : a, 0); save(); render(false); }
const boot = data => { const s = data?.v === 1 ? data : store.get('route-loop-run'); start(s?.v === 1 ? s : C.newRun(Math.random() * 2 ** 31 | 0)); };
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
globalThis.RouteLoop = { get state() { return S; }, start, render };
}
