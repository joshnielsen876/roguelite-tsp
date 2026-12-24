// Draws the town, its houses and the thread as SVG. Nothing in here changes the state of the game.
{
const C = Core, INK = '#1d1420';
const xy = (S, n) => S.at[n];
const HX = 47, HY = -42; // Each house stands on the lawn above and to the right of its corner.
const noise = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const GRASS = ['#a6d13a', '#94c72f', '#b4d948', '#8bbd34'];

function tree(x, y, s, k) {
  const c = ['#5fa32a', '#3f8f3a', '#7ab52c'][k % 3];
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="7" cy="15" rx="17" ry="5" fill="${INK}" opacity=".22"/><path d="M-3 14L-1 -4H3L5 14Z" fill="#7a4a2b" stroke="${INK}" stroke-width="2.4"/><path d="M-15 -4C-22 -16 -12 -26 -5 -25C0 -35 17 -31 15 -21C25 -17 21 -2 11 -3C5 4 -8 4 -15 -4Z" fill="${c}" stroke="${INK}" stroke-width="2.6"/><path d="M-6 -15q5 -6 9 -1M4 -11q5 -5 8 0" fill="none" stroke="${INK}" stroke-width="1.8" opacity=".55"/></g>`;
}
function ground(S) {
  const gone = new Set(S.gone); let s = `<rect x="-900" y="-400" width="${C.W + 1800}" height="${C.H + 800}" fill="${GRASS[0]}"/>`;
  for (let r = -1; r < C.ROWS; r++) for (let c = -1; c < C.COLS; c++) { // Lawns
    const p = (i, j) => { const cc = Math.min(C.COLS - 1, Math.max(0, i)), rr = Math.min(C.ROWS - 1, Math.max(0, j)), q = S.at[rr * C.COLS + cc]; return [q[0] + (i - cc) * 130, q[1] + (j - rr) * 130]; };
    s += `<polygon points="${[p(c, r), p(c + 1, r), p(c + 1, r + 1), p(c, r + 1)].map(q => q.join()).join(' ')}" fill="${GRASS[Math.floor(noise(c + 3, r + 5) * 4)]}"/>`;
  }
  let a = '', b = '', d = ''; for (const [u, v, made] of S.edges) { const l = `M${xy(S, u).join(' ')}L${xy(S, v).join(' ')}`; if (made) d += l; else { a += l; } b += l; }
  s += `<path d="${b}" stroke="${INK}" stroke-width="33" stroke-linecap="round"/><path d="${a}" stroke="#9c8bc4" stroke-width="27" stroke-linecap="round"/>${d ? `<path d="${d}" stroke="#ff86a8" stroke-width="27" stroke-linecap="round"/>` : ''}<path d="${b}" stroke="#fff6d8" stroke-width="2" stroke-dasharray="9 10" opacity=".55"/>`;
  S.parks.forEach(({ n, pond }, i) => { const [x, y] = xy(S, n);
    s += pond ? `<path d="M${x - 62} ${y + 4}C${x - 66} ${y - 42} ${x - 12} ${y - 47} ${x + 14} ${y - 38}C${x + 62} ${y - 45} ${x + 70} ${y + 6} ${x + 46} ${y + 26}C${x + 20} ${y + 52} ${x - 52} ${y + 44} ${x - 62} ${y + 4}Z" fill="#54bdf2" stroke="${INK}" stroke-width="4"/><path d="M${x - 34} ${y - 8}q9 -8 18 0t18 0M${x - 6} ${y + 16}q9 -8 18 0t18 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`
      : `<ellipse cx="${x}" cy="${y + 2}" rx="60" ry="46" fill="#7ab52c" stroke="${INK}" stroke-width="4"/>` + tree(x - 24, y - 4, 1.15, i) + tree(x + 23, y + 3, 1.3, i + 1) + tree(x - 3, y + 26, .95, i + 2); });
  // Trees fill the lawns where nobody lives. A house that arrives later takes the place of its tree.
  const homes = new Set([...S.houses, ...S.stops].map(h => h.n).concat(S.home));
  S.at.forEach(([x, y], n) => { if (homes.has(n) || gone.has(n) || C.col(n) === C.COLS - 1) return; const k = noise(n, 9); if (k < .3) return; const m = gone.has(n + 1) || gone.has(n - C.COLS) || gone.has(n - C.COLS + 1); if (m) return; s += tree(x + 41 + k * 12, y - 38 - k * 7, .8 + k * .4, n); if (k > .72) s += tree(x + 66, y - 30, .62, n + 1); });
  if (S.phase === 'plan' || S.phase === 'walk') {
    if (S.event === 'oneway') for (const [u, v] of S.edges) { const w = C.arrow(u, v); if (!w) continue; const [p, q] = w > 0 ? [xy(S, u), xy(S, v)] : [xy(S, v), xy(S, u)], g = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI; s += `<path transform="translate(${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2}) rotate(${g})" d="M-13 -3.5H2V-10L15 0L2 10V3.5H-13Z" fill="#ffd92f" stroke="${INK}" stroke-width="2.4"/>`; }
    if (S.event === 'parade') for (const [u, v] of S.edges) if (C.row(u) === S.parade && C.row(v) === S.parade) { const p = xy(S, u), q = xy(S, v), l = `M${p.join(' ')}L${q.join(' ')}`; s += `<path d="${l}" stroke="#ffd92f" stroke-width="27"/><path d="${l}" stroke="#ff5f8d" stroke-width="27" stroke-dasharray="11 11"/>`; for (let i = 1; i < 7; i++) s += `<circle cx="${p[0] + (q[0] - p[0]) * i / 7}" cy="${p[1] + (q[1] - p[1]) * i / 7 + (i % 2 ? -7 : 7)}" r="4" fill="${['#54bdf2', '#fff', '#35b8a6'][i % 3]}" stroke="${INK}" stroke-width="1.6"/>`; }
  }
  return s;
}

const WALLS = ['#fff6d8', '#ff9d5c', '#35b8a6', '#ff86a8', '#54bdf2', '#ffd92f'], ROOFS = ['#e8362f', '#5a3f8f', '#a63a2b', '#2f5fb3', '#7a4a2b', '#0d7b6d'], DOORS = ['#2f5fb3', '#fff6d8', '#e8362f', '#0d7b6d', '#ffd92f', '#e8362f'];
/** A crooked little house. Nobody is home in a gray one. */
function house(look, home = true) {
  const w = home ? WALLS[look] : '#86a552', r = home ? ROOFS[look] : '#6d8c45', d = home ? DOORS[look] : '#6d8c45', g = home ? '#fffbe6' : '#6d8c45', k = home ? INK : '#4c6632', t = look % 3;
  const body = ['M-21 18L-19 -9H20L22 18Z', 'M-19 18L-22 -10H19L20 18Z', 'M-22 18L-20 -7H21L19 18Z'][t], roof = ['M-27 -7L-13 -29L16 -27L28 -7Z', 'M-28 -8L-2 -33L26 -8Z', 'M-27 -5L-17 -24L1 -33L19 -23L27 -5Z'][t];
  return `<path d="M10 -36h8v14h-8z" fill="${r}" stroke="${k}" stroke-width="2.6"/><path d="${body}" fill="${w}" stroke="${k}" stroke-width="3" stroke-linejoin="round"/><path d="${roof}" fill="${r}" stroke="${k}" stroke-width="3" stroke-linejoin="round"/><path d="M-6 18V-1Q1 -6 7 -1V18Z" fill="${d}" stroke="${k}" stroke-width="2.4"/><rect x="-17" y="-3" width="8" height="9" fill="${g}" stroke="${k}" stroke-width="2"/><rect x="10" y="-3" width="8" height="9" fill="${g}" stroke="${k}" stroke-width="2"/>${home ? `<circle cx="4" cy="9" r="1.5" fill="${INK}"/>` : ''}`;
}
const van = (c, icon) => `<path d="M-27 13V-13Q-27 -18 -22 -18H9Q12 -18 14 -14L25 -4Q28 -2 28 2V13Z" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M12 -12L21 -4H12Z" fill="#dff4ff" stroke="${INK}" stroke-width="2.2"/><path d="M-27 1H28" stroke="${INK}" stroke-width="2"/><circle cx="-14" cy="14" r="6.5" fill="${INK}"/><circle cx="15" cy="14" r="6.5" fill="${INK}"/><circle cx="-14" cy="14" r="2.4" fill="#fff"/><circle cx="15" cy="14" r="2.4" fill="#fff"/><circle cx="-6" cy="-25" r="19" fill="#fffbe6" stroke="${INK}" stroke-width="2.8"/><image href="art/${icon}.webp" x="-20" y="-39" width="28" height="28"/>`;
const tag = (t, x, y, bg, fg = INK, s = 17) => { const w = String(t).length * s * .43 + 11; return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-s * .62}" width="${w}" height="${s * 1.22}" rx="5" fill="${bg}" stroke="${INK}" stroke-width="2.2"/><text y="${s * .34}" font-size="${s}" fill="${fg}">${t}</text></g>`; };

function stop(S, s, o = {}) {
  const [x, y] = xy(S, s.n), hx = x + HX, hy = y + HY; let art = '', tags = '', label = '';
  if (s.kind === 'house') { art = house(s.look); tags = tag('$' + s.pay, 0, 26, '#fffbe6'); label = `${s.name}, pays $${s.pay}`; if (s.what) tags += `<circle cx="22" cy="-24" r="15" fill="#fffbe6" stroke="${INK}" stroke-width="2.6"/><image href="art/${s.what}.webp" x="11" y="-35" width="22" height="22"/>`; }
  if (s.kind === 'new') { art = `<g>${house(0)}</g>`; tags = tag('New', 0, 26, '#54bdf2'); label = `${s.name}, a new customer`; }
  if (s.kind === 'van') { art = van('#e8362f', s.what); tags = tag('costs $' + s.price, 0, 28, INK, '#fff', 15); label = `Van with a ${C.PRODUCTS[s.what].name}, costs $${s.price}`; }
  if (s.kind === 'crew') { art = van('#2f5fb3', s.what); tags = tag('costs $' + s.price, 0, 28, INK, '#fff', 15); label = `${C.CREWS[s.what].name}, costs $${s.price}`; }
  const due = S.due?.[s.id]; if (due) tags += tag('by ' + due, -14, -36, o.late ? '#e8362f' : '#ffd92f', o.late ? '#fff' : INK, 16);
  const pi = (S.parcels || []).findIndex(p => p.includes(s.id)); if (pi >= 0) { const from = S.parcels[pi][0] === s.id, c = ['#ffd92f', '#ff86a8', '#54bdf2', '#35b8a6'][pi]; tags += from ? `<g transform="translate(-22 -26)"><rect x="-11" y="-9" width="22" height="18" rx="2" fill="${c}" stroke="${INK}" stroke-width="2.6"/><path d="M0 -9V9M-11 -2H11" stroke="${INK}" stroke-width="2.2"/></g>` : tag('waits', -18, -32, c, INK, 15); }
  if (o.gift) tags += `<g opacity="${o.night ? 1 : .95}"><circle cx="22" cy="-24" r="15" fill="#ffd92f" stroke="${INK}" stroke-width="2.6" stroke-dasharray="4 3"/><image href="art/${o.gift}.webp" x="11" y="-35" width="22" height="22"/></g>`;
  if (o.name) tags += `<text x="0" y="-42" font-size="19" fill="#fff" stroke="${INK}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${o.name}</text>`;
  const n = o.order ? `<g transform="translate(${x} ${y})" class="mark"><circle r="14" fill="${o.color || '#e8362f'}" stroke="${INK}" stroke-width="3.2"/><text y="6.5" font-size="19" fill="#fff" font-weight="900">${o.order}</text></g>` : `<circle cx="${x}" cy="${y}" r="7" fill="#fff6d8" stroke="${INK}" stroke-width="2.6"/>`;
  return `<g class="stop" data-s="${s.id}" ${o.dead ? '' : 'tabindex="0" role="button"'} aria-label="${label}${o.order ? ', stop ' + o.order : ''}"><circle class="hit" cx="${hx}" cy="${hy}" r="38" fill="transparent"/><path d="M${x} ${y}L${hx} ${hy + 14}" stroke="${INK}" stroke-width="10"/><path d="M${x} ${y}L${hx} ${hy + 14}" stroke="#fff6d8" stroke-width="5.5"/>${n}<g transform="translate(${hx} ${hy})"><ellipse cx="5" cy="19" rx="28" ry="6" fill="${INK}" opacity=".2"/><g class="art" data-art="${s.id}">${art}${tags}</g></g></g>`;
}
const away = (S, h) => { const [x, y] = xy(S, h.n); return `<g transform="translate(${x + HX} ${y + HY}) scale(.86)">${house(h.look, false)}</g>`; };
function motel(S) {
  const [x, y] = xy(S, S.home);
  return `<g class="stop motel" data-s="0"><path d="M${x} ${y}L${x + HX} ${y + HY + 12}" stroke="${INK}" stroke-width="12"/><path d="M${x} ${y}L${x + HX} ${y + HY + 12}" stroke="#fff6d8" stroke-width="7"/><g transform="translate(${x + HX} ${y + HY})"><path d="M-30 20V-2H30V20Z" fill="#35b8a6" stroke="${INK}" stroke-width="3"/><path d="M-35 -1L-30 -9H31L35 -1Z" fill="#fff6d8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${[-20, -4, 12].map(i => `<rect x="${i}" y="4" width="8" height="16" fill="#e8362f" stroke="${INK}" stroke-width="2"/>`).join('')}<path d="M-26 -10V-20M26 -10V-20" stroke="${INK}" stroke-width="4"/><path d="M-36 -22L-30 -40L33 -43L37 -20Z" fill="#e8362f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><text y="-24" font-size="20" fill="#ffd92f" font-weight="900" transform="rotate(-1)">Motel</text></g><circle cx="${x}" cy="${y}" r="12" fill="#ffd92f" stroke="${INK}" stroke-width="3.2"/></g>`;
}

/** Lays the thread along the right-hand side of each street, so that a street walked twice shows two lines. */
function lanes(S, ids) {
  const at = [S.home, ...ids.map(i => S.stops.find(s => s.id === i).n), S.home], used = {}, legs = [];
  for (let i = 1; i < at.length; i++) {
    const p = C.path(S, at[i - 1], at[i]), segs = [];
    for (let k = 1; k < p.length; k++) {
      const a = xy(S, p[k - 1]), b = xy(S, p[k]), id = p[k - 1] * 100 + p[k], lane = used[id] = (used[id] || 0) + 1, o = Math.min(6 + (lane - 1) * 5, 12), l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
      segs.push({ a: [a[0] - uy * o + ux * 13, a[1] + ux * o + uy * 13], b: [b[0] - uy * o - ux * 13, b[1] + ux * o - uy * 13], c: b });
    }
    legs.push(segs);
  }
  return legs;
}
const line = (legs, from = 0, to = legs.length) => { let d = '', last = null; for (let i = from; i < to; i++) for (const s of legs[i]) { d += last ? `Q${last.c.join(' ')} ${s.a.join(' ')}` : `M${s.a.join(' ')}`; d += `L${s.b.join(' ')}`; last = s; } return d; };
function thread(S, ids, color, o = {}) {
  if (!ids.length) return ''; const L = lanes(S, ids), n = L.length, w = 6.5; let s = '<g fill="none" stroke-linecap="round" stroke-linejoin="round">';
  const main = line(L, 0, o.open ? n - 1 : n), home = o.open ? line(L, n - 1, n) : '';
  if (home) s += `<path d="${home}" stroke="${INK}" stroke-width="${w + 5}" opacity=".5"/><path d="${home}" stroke="${color}" stroke-width="${w - 1}" stroke-dasharray="1 13"/>`;
  s += `<path d="${main}" stroke="${INK}" stroke-width="${w + 5}"/><path class="${o.cls || ''}" d="${main}" stroke="${color}" stroke-width="${w}" ${o.dash ? `stroke-dasharray="${o.dash}"` : ''}/></g>`;
  // A small arrow in the middle of each walk shows which way it goes.
  for (const l of L) { const g = l[l.length >> 1]; if (!g) continue; const a = Math.atan2(g.b[1] - g.a[1], g.b[0] - g.a[0]) * 180 / Math.PI; s += `<path transform="translate(${(g.a[0] + g.b[0]) / 2} ${(g.a[1] + g.b[1]) / 2}) rotate(${a})" d="M-6 -7L7 0L-6 7Z" fill="#fff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" pointer-events="none"/>`; }
  if (o.pull) s += L.map((l, i) => `<path class="pull" data-leg="${i}" d="${line(L, i, i + 1)}"/>`).join('');
  return s;
}
const june = '<g class="june"><ellipse cy="3" rx="13" ry="4" fill="#1d1420" opacity=".3"/><g class="bob"><path d="M-5 1V-9M5 1V-9" stroke="#b86a45" stroke-width="5"/><path d="M-9 2h7M2 2h7" stroke="#1d1420" stroke-width="5" stroke-linecap="round"/><path d="M-12 -7L-8 -20H8L12 -7Z" fill="#1f5b45" stroke="#1d1420" stroke-width="2.6"/><path d="M-11 -14Q-12 -29 0 -29Q12 -29 11 -14Z" fill="#f5a81c" stroke="#1d1420" stroke-width="2.6"/><path d="M12 -15h12v11h-12z" fill="#7a4a2b" stroke="#1d1420" stroke-width="2.4"/><path d="M15 -15v-4h6v4" fill="none" stroke="#1d1420" stroke-width="2.2"/><circle cx="5" cy="-57" r="10" fill="#2a1a20" stroke="#1d1420" stroke-width="2.4"/><path d="M-16 -39C-18 -57 16 -59 16 -39C17 -27 -16 -27 -16 -39Z" fill="#2a1a20" stroke="#1d1420" stroke-width="2.4"/><path d="M-12 -38C-9 -48 11 -47 13 -37C13 -23 -12 -23 -12 -38Z" fill="#c9764a" stroke="#1d1420" stroke-width="2.4"/><ellipse cx="-3" cy="-37" rx="4" ry="5" fill="#fff" stroke="#1d1420" stroke-width="1.5"/><ellipse cx="7" cy="-37" rx="4" ry="5" fill="#fff" stroke="#1d1420" stroke-width="1.5"/><circle cx="-1.5" cy="-36" r="1.8" fill="#1d1420"/><circle cx="8.500" cy="-36" r="1.8" fill="#1d1420"/><path d="M-1 -30Q3 -26 7 -30" fill="none" stroke="#1d1420" stroke-width="2" stroke-linecap="round"/></g></g>';

globalThis.Draw = { ground, stop, away, motel, thread, lanes, june, tag, xy, HX, HY };
}
