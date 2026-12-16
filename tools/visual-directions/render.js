// Renders the code-written visual directions to PNG files.
// Usage: node render.js <fonts_node_modules_dir> <output_dir>
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const fontsDir = process.argv[2];
const outDir = process.argv[3];

function font(pkg, file, family, weight = 400, style = 'normal') {
  const p = path.join(fontsDir, '@fontsource', pkg, 'files', file);
  const b64 = fs.readFileSync(p).toString('base64');
  return `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
}
const fontCss = [
  font('bebas-neue', 'bebas-neue-latin-400-normal.woff2', 'Bebas Neue'),
  font('dm-serif-display', 'dm-serif-display-latin-400-normal.woff2', 'DM Serif Display'),
  font('dm-serif-display', 'dm-serif-display-latin-400-italic.woff2', 'DM Serif Display', 400, 'italic'),
  font('josefin-sans', 'josefin-sans-latin-400-normal.woff2', 'Josefin Sans'),
  font('josefin-sans', 'josefin-sans-latin-700-normal.woff2', 'Josefin Sans', 700),
  font('special-elite', 'special-elite-latin-400-normal.woff2', 'Special Elite'),
  font('courier-prime', 'courier-prime-latin-400-normal.woff2', 'Courier Prime'),
  font('courier-prime', 'courier-prime-latin-700-normal.woff2', 'Courier Prime', 700),
  font('caveat', 'caveat-latin-600-normal.woff2', 'Caveat', 600),
  font('monoton', 'monoton-latin-400-normal.woff2', 'Monoton'),
  font('libre-baskerville', 'libre-baskerville-latin-400-italic.woff2', 'Libre Baskerville', 400, 'italic'),
].join('\n');

// ---------- shared scene data (map box is 1000 x 760) ----------
const depot = { x: 500, y: 650 };
const stops = [
  { x: 300, y: 570, n: 1 }, { x: 150, y: 430, n: 2 }, { x: 235, y: 250, n: 3 },
  { x: 420, y: 140, n: 4 }, { x: 630, y: 110, n: 5 }, { x: 830, y: 215, n: 6 },
  { x: 865, y: 430, n: 7 }, { x: 705, y: 555, n: 8 },
];
const keyAccount = { x: 560, y: 350 };
const routePts = [depot, ...stops, depot];
const committed = routePts.slice(0, 5);          // depot through stop 4
const planned = routePts.slice(4);               // stop 4 back to depot
const roads = [
  'M-20 480 C 180 420 260 300 240 240 S 380 120 440 130 S 700 60 1020 150',
  'M120 780 C 220 640 330 560 520 660 S 760 560 880 420 S 900 200 820 -20',
  'M-20 200 C 200 260 420 340 560 350 S 820 420 1020 470',
  'M430 -20 C 400 200 520 420 500 780',
];
const pts = a => a.map(p => `${p.x},${p.y}`).join(' ');
const house = (x, y, s) => `M${x - s} ${y + s * 0.8} V${y - s * 0.2} L${x} ${y - s} L${x + s} ${y - s * 0.2} V${y + s * 0.8} Z`;

const hud = {
  territory: 'Maple Hollow', act: 'Act 1 · The Route', cost: '41.2', allowance: '58.0', par: '44.6',
  pull: 6, commission: '$312', standing: 4,
};
const finchLine = 'Forty-two thousand bristles, and every one of them set by hand. You may tell Mrs. Kowalczyk that I counted.';
const offerName = 'Clean Sweep';
const offerText = 'Remove one crossing from your route.';
const offerCost = 'Costs 2 Pull.';

// A geometric portrait of Philippa Finch in a 300 x 360 box. Colors come from the direction.
function finch(c) {
  const sw = c.stroke ? `stroke="${c.stroke}" stroke-width="${c.sw || 3}" stroke-linejoin="round" stroke-linecap="round"` : '';
  return `
  <g ${sw}>
    <path d="M30 360 C 40 270 90 240 150 240 C 210 240 260 270 270 360 Z" fill="${c.coat}"/>
    <path d="M128 236 L150 290 L172 236 Z" fill="${c.blouse}"/>
    <rect x="132" y="196" width="36" height="52" fill="${c.skin}"/>
    <circle cx="150" cy="62" r="34" fill="${c.hair}"/>
    <path d="M88 150 C 80 80 120 70 150 70 C 180 70 220 80 212 150 C 208 120 190 104 150 104 C 110 104 92 120 88 150 Z" fill="${c.hair}"/>
    <path d="M96 140 C 96 106 120 96 150 96 C 180 96 204 106 204 140 C 204 186 180 214 150 214 C 120 214 96 186 96 140 Z" fill="${c.skin}"/>
    <circle cx="128" cy="146" r="17" fill="${c.lens}" ${c.stroke ? '' : `stroke="${c.frame}" stroke-width="5"`}/>
    <circle cx="172" cy="146" r="17" fill="${c.lens}" ${c.stroke ? '' : `stroke="${c.frame}" stroke-width="5"`}/>
    <path d="M145 146 H155" fill="none" stroke="${c.frame}" stroke-width="5"/>
    <path d="M136 186 Q 150 194 166 184" fill="none" stroke="${c.frame}" stroke-width="4" stroke-linecap="round"/>
    <!-- the hearth brush, held up with pride -->
    <g transform="rotate(-18 240 250)">
      <rect x="230" y="150" width="14" height="150" rx="6" fill="${c.handle}"/>
      <rect x="212" y="96" width="50" height="22" rx="4" fill="${c.handle}"/>
      <path d="M212 98 L206 40 L268 40 L262 98 Z" fill="${c.bristle}"/>
      <path d="M220 96 V44 M230 96 V42 M240 96 V42 M250 96 V42 M258 96 V44" fill="none" stroke="${c.frame}" stroke-width="2" opacity=".5"/>
    </g>
    <path d="M214 300 C 214 280 250 276 258 296 C 262 312 240 326 222 320 Z" fill="${c.skin}"/>
  </g>`;
}

// ---------- Direction A: Atlas Offset (mid-century print) ----------
function atlas() {
  const ink = '#272019', paper = '#f0e4cb', teal = '#1f6f72', red = '#e04e2b', mustard = '#e2a62e';
  const map = `
  <svg x="60" y="150" width="1000" height="760" viewBox="0 0 1000 760">
    <defs>
      <pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4.5" cy="4.5" r="1.9" fill="${teal}"/></pattern>
      <pattern id="dots2" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(60)"><circle cx="3.5" cy="3.5" r="1.3" fill="${mustard}"/></pattern>
      <clipPath id="mapclip"><rect width="1000" height="760" rx="6"/></clipPath>
    </defs>
    <g clip-path="url(#mapclip)">
      <rect width="1000" height="760" fill="#e7dcc0"/>
      <path d="M-20 -20 H420 C 380 160 300 260 120 300 L-20 340 Z" fill="url(#dots)" opacity=".55"/>
      <path d="M640 780 C 660 640 800 560 1020 540 V780 Z" fill="url(#dots)" opacity=".55"/>
      <path d="M600 250 C 700 220 780 300 740 380 C 700 450 590 440 560 370 C 540 310 560 262 600 250 Z" fill="url(#dots2)"/>
      <path d="M-20 620 C 120 600 220 660 300 780 H-20 Z" fill="${teal}" opacity=".9"/>
      ${roads.map(d => `<path d="${d}" fill="none" stroke="${paper}" stroke-width="20"/>`).join('')}
      ${roads.map(d => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="1.5" stroke-dasharray="10 8" opacity=".55"/>`).join('')}
      <!-- misregistered red plate: the first sign that distance is slipping -->
      <polyline points="${pts(planned)}" fill="none" stroke="${red}" stroke-width="7" stroke-dasharray="2 16" stroke-linecap="round"/>
      <polyline points="${pts(committed)}" fill="none" stroke="${mustard}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round" transform="translate(5 4)" style="mix-blend-mode:multiply"/>
      <polyline points="${pts(committed)}" fill="none" stroke="${red}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round" style="mix-blend-mode:multiply"/>
      <path d="M630 110 L560 350 L830 215" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="4 7"/>
      ${stops.map(s => `
        <path d="${house(s.x, s.y, 20)}" fill="${teal}" transform="translate(4 3)" style="mix-blend-mode:multiply"/>
        <path d="${house(s.x, s.y, 20)}" fill="${s.n <= 4 ? ink : paper}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
        <text x="${s.x}" y="${s.y + 11}" text-anchor="middle" font-family="Bebas Neue" font-size="22" fill="${s.n <= 4 ? paper : ink}">${s.n}</text>`).join('')}
      <g transform="translate(${keyAccount.x} ${keyAccount.y})">
        <circle r="30" fill="${mustard}"/><circle r="30" fill="none" stroke="${ink}" stroke-width="3"/>
        <path d="M0 -18 L5 -6 L18 -6 L8 3 L12 16 L0 8 L-12 16 L-8 3 L-18 -6 L-5 -6 Z" fill="${ink}"/>
        <text y="52" text-anchor="middle" font-family="Josefin Sans" font-weight="700" font-size="15" letter-spacing="2" fill="${ink}">KEY ACCOUNT +3 PULL</text>
      </g>
      <g transform="translate(${depot.x} ${depot.y})">
        <rect x="-44" y="-22" width="88" height="44" fill="${red}"/><rect x="-44" y="-22" width="88" height="44" fill="none" stroke="${ink}" stroke-width="3"/>
        <text y="9" text-anchor="middle" font-family="Bebas Neue" font-size="28" letter-spacing="3" fill="${paper}">DEPOT</text>
      </g>
      <g transform="translate(905 680)" font-family="Bebas Neue" fill="${ink}">
        <circle r="46" fill="none" stroke="${ink}" stroke-width="2"/><path d="M0 -40 L9 0 L0 40 L-9 0 Z" fill="${red}"/><path d="M-40 0 L0 -9 L40 0 L0 9 Z" fill="${ink}"/>
        <text y="-50" text-anchor="middle" font-size="20">N</text>
      </g>
    </g>
    <rect width="1000" height="760" rx="6" fill="none" stroke="${ink}" stroke-width="4"/>
  </svg>`;
  const panel = `
  <g transform="translate(1100 150)">
    <rect width="440" height="760" fill="${teal}"/>
    <rect x="12" y="12" width="416" height="736" fill="none" stroke="${paper}" stroke-width="2"/>
    <circle cx="220" cy="210" r="170" fill="${mustard}"/>
    <g transform="translate(70 40)">${finch({ coat: ink, blouse: paper, skin: paper, hair: red, lens: teal, frame: ink, handle: ink, bristle: red })}</g>
    <rect x="0" y="398" width="440" height="62" fill="${ink}"/>
    <text x="220" y="441" text-anchor="middle" font-family="Bebas Neue" font-size="42" letter-spacing="4" fill="${paper}">PHILIPPA FINCH</text>
    <text x="220" y="492" text-anchor="middle" font-family="Josefin Sans" font-weight="700" font-size="15" letter-spacing="3" fill="${mustard}">THE FIRST TIDYING · BRUSHES</text>
    <foreignObject x="34" y="508" width="372" height="130"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:'DM Serif Display';font-style:italic;font-size:21px;line-height:1.3;color:${paper}">“${finchLine}”</div></foreignObject>
    <rect x="34" y="648" width="372" height="84" fill="${paper}"/>
    <rect x="34" y="648" width="10" height="84" fill="${red}"/>
    <text x="60" y="682" font-family="Bebas Neue" font-size="30" letter-spacing="2" fill="${ink}">${offerName.toUpperCase()}</text>
    <text x="60" y="704" font-family="Josefin Sans" font-size="15" fill="${ink}">${offerText}</text><text x="60" y="723" font-family="Josefin Sans" font-weight="700" font-size="15" fill="${red}">${offerCost}</text>
  </g>`;
  const stat = (x, label, val, col) => `<g transform="translate(${x} 0)"><text font-family="Josefin Sans" font-weight="700" font-size="14" letter-spacing="3" fill="${ink}" opacity=".7">${label}</text><text y="44" font-family="Bebas Neue" font-size="50" fill="${col || ink}">${val}</text></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
    <defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .15  0 0 0 0 .12  0 0 0 0 .1  0 0 0 .22 0"/></filter></defs>
    <rect width="1600" height="1000" fill="${paper}"/>
    <text x="60" y="92" font-family="Bebas Neue" font-size="78" letter-spacing="4" fill="${ink}">${hud.territory.toUpperCase()}</text>
    <text x="64" y="124" font-family="Josefin Sans" font-weight="700" font-size="17" letter-spacing="5" fill="${red}">${hud.act.toUpperCase()} · SALES TERRITORY No. 3</text>
    <g transform="translate(600 52)">${stat(0, 'COST · MILES', hud.cost, red)}${stat(190, 'ALLOWANCE', hud.allowance)}${stat(380, 'PAR', hud.par)}${stat(520, 'PULL', hud.pull)}${stat(640, 'COMMISSION', hud.commission)}
      <g transform="translate(810 0)"><text font-family="Josefin Sans" font-weight="700" font-size="14" letter-spacing="3" fill="${ink}" opacity=".7">STANDING</text>${[0, 1, 2, 3, 4].map(i => `<rect x="${i * 26}" y="14" width="18" height="30" fill="${i < hud.standing ? ink : 'none'}" stroke="${ink}" stroke-width="2.5"/>`).join('')}</g>
    </g>
    ${map}${panel}
    <text x="60" y="958" font-family="Josefin Sans" font-size="15" letter-spacing="2" fill="${ink}" opacity=".7">HALLOWAY &amp; FINCH · FINE HOUSEHOLD BRUSHES · PRINTED IN THE MIDDLE DISTANCE</text>
    <rect width="1600" height="1000" filter="url(#grain)" style="mix-blend-mode:multiply"/>
  </svg>`;
}

// ---------- Direction B: Triplicate (carbon copy paperwork) ----------
function triplicate() {
  const blue = '#22408f', red = '#c2362b', paper = '#fbf3df', pink = '#f6cfd3', desk = '#6b4a32';
  const wob = 'filter="url(#wobble)"';
  const map = `
  <svg x="110" y="210" width="920" height="700" viewBox="0 0 1000 760">
    <defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0 H0 V40" fill="none" stroke="#9fc0d8" stroke-width="1"/></pattern></defs>
    <rect width="1000" height="760" fill="url(#grid)"/>
    <g ${wob} fill="none" stroke="${blue}" stroke-linecap="round" stroke-linejoin="round">
      ${roads.map(d => `<path d="${d}" stroke-width="1.6" opacity=".45"/>`).join('')}
      <polyline points="${pts(committed)}" stroke-width="5"/>
      <polyline points="${pts(committed)}" stroke-width="2" transform="translate(3 -2)" opacity=".5"/>
      <polyline points="${pts(planned)}" stroke-width="2.5" stroke-dasharray="12 10"/>
      ${stops.map(s => `<path d="${house(s.x, s.y, 22)}" stroke-width="3" fill="${paper}"/>${s.n <= 4 ? `<path d="M${s.x - 26} ${s.y + 6} l14 16 l30 -44" stroke="${red}" stroke-width="5"/>` : ''}`).join('')}
      <circle cx="${keyAccount.x}" cy="${keyAccount.y}" r="26" stroke-width="3"/>
      <circle cx="${keyAccount.x}" cy="${keyAccount.y}" r="34" stroke-width="1.5" stroke-dasharray="5 6"/>
      <rect x="${depot.x - 46}" y="${depot.y - 22}" width="92" height="44" stroke-width="4" fill="${paper}"/>
    </g>
    ${stops.map(s => `<text x="${s.x + 30}" y="${s.y - 18}" font-family="Caveat" font-size="34" fill="${blue}">${s.n}</text>`).join('')}
    <text x="${depot.x}" y="${depot.y + 9}" text-anchor="middle" font-family="Special Elite" font-size="22" fill="${blue}">DEPOT</text>
    <text x="${keyAccount.x + 44}" y="${keyAccount.y - 6}" font-family="Caveat" font-size="34" fill="${red}">big spender?</text>
    <text x="${keyAccount.x + 44}" y="${keyAccount.y + 24}" font-family="Caveat" font-size="28" fill="${red}">+3 pull, 9 mi out of the way</text>
    <text x="30" y="80" font-family="Caveat" font-size="30" fill="${blue}" transform="rotate(-3 30 80)">road was 12 mi yesterday. 13 today??</text>
  </svg>`;
  const field = (x, y, w, label, val, hand) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="62" fill="none" stroke="${blue}" stroke-width="1.5"/><text x="8" y="16" font-family="Courier Prime" font-weight="700" font-size="11" letter-spacing="1" fill="${blue}">${label}</text><text x="12" y="50" font-family="${hand ? 'Caveat' : 'Special Elite'}" font-size="${hand ? 38 : 28}" fill="${hand ? blue : '#1b1b1b'}">${val}</text></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
    <defs>
      <filter id="wobble"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
      <filter id="stamp"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.5" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter>
      <filter id="shadow"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-opacity=".35"/></filter>
      <filter id="fiber"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 .16 0"/></filter>
      <linearGradient id="wood" x1="0" x2="1"><stop offset="0" stop-color="#5d3f2a"/><stop offset=".5" stop-color="${desk}"/><stop offset="1" stop-color="#553824"/></linearGradient>
    </defs>
    <rect width="1600" height="1000" fill="url(#wood)"/>
    <!-- pink and yellow copies peeking out beneath the white copy -->
    <rect x="86" y="44" width="1000" height="930" fill="${pink}" transform="rotate(1.6 580 500)" filter="url(#shadow)"/>
    <rect x="74" y="40" width="1000" height="930" fill="#f5e59a" transform="rotate(-1.1 580 500)"/>
    <g filter="url(#shadow)"><rect x="70" y="34" width="1000" height="930" fill="${paper}"/></g>
    <text x="110" y="92" font-family="Special Elite" font-size="34" fill="${blue}">FORM 7-B · DAILY ROUTE AND MILEAGE CLAIM</text>
    <text x="110" y="116" font-family="Courier Prime" font-size="13" fill="${blue}">AMALGAMATED SYNDICATE OF ITINERANT SALESPEOPLE · WHITE COPY: CUSTOMER · YELLOW: DEPOT · PINK: HEAD OFFICE</text>
    ${field(110, 132, 250, 'TERRITORY', hud.territory)}${field(360, 132, 150, 'MILES CLAIMED', hud.cost, true)}${field(510, 132, 150, 'ALLOWANCE', hud.allowance)}${field(660, 132, 120, 'PAR', hud.par)}${field(780, 132, 110, 'PULL', hud.pull, true)}${field(890, 132, 140, 'COMMISSION', hud.commission, true)}
    <rect x="110" y="210" width="920" height="700" fill="none" stroke="${blue}" stroke-width="1.5"/>
    ${map}
    <text x="110" y="940" font-family="Courier Prime" font-size="13" fill="${blue}">STANDING WITH HEAD OFFICE:</text>
    ${[0, 1, 2, 3, 4].map(i => `<rect x="${340 + i * 30}" y="926" width="18" height="18" fill="none" stroke="${blue}" stroke-width="1.5"/>${i < hud.standing ? `<path d="M${342 + i * 30} 936 l5 7 l12 -18" stroke="${blue}" stroke-width="3" fill="none"/>` : ''}`).join('')}
    <g transform="rotate(-11 880 820)" filter="url(#stamp)"><rect x="760" y="778" width="250" height="84" fill="none" stroke="${red}" stroke-width="6"/><text x="885" y="838" text-anchor="middle" font-family="Bebas Neue" font-size="56" letter-spacing="4" fill="${red}">WITHIN ALLOWANCE</text></g>
    <rect x="70" y="34" width="1000" height="930" filter="url(#fiber)" style="mix-blend-mode:multiply"/>
    <!-- memo card with the Principal -->
    <g transform="rotate(2.2 1320 500)" filter="url(#shadow)">
      <rect x="1110" y="90" width="430" height="820" fill="#fffaf0"/>
      <rect x="1140" y="120" width="370" height="330" fill="#e9efe9" stroke="${blue}" stroke-width="1.5"/>
      <g transform="translate(1175 105)" filter="url(#wobble)">${finch({ coat: '#e9efe9', blouse: '#fffaf0', skin: '#e9efe9', hair: '#c9d4ee', lens: '#fffaf0', frame: blue, handle: '#e9efe9', bristle: '#c9d4ee', stroke: blue, sw: 3 })}</g>
      <text x="1140" y="492" font-family="Special Elite" font-size="30" fill="#1b1b1b">FINCH, PHILIPPA</text>
      <text x="1140" y="516" font-family="Courier Prime" font-size="14" fill="${blue}">PRINCIPAL · BRUSHES · ON FILE SINCE: ALWAYS</text>
      <foreignObject x="1140" y="536" width="370" height="170"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:'Special Elite';font-size:19px;line-height:1.45;color:#1b1b1b">“${finchLine}”</div></foreignObject>
      <rect x="1140" y="722" width="370" height="150" fill="none" stroke="${blue}" stroke-width="1.5" stroke-dasharray="6 5"/>
      <text x="1154" y="744" font-family="Courier Prime" font-weight="700" font-size="12" fill="${blue}">SAMPLE OFFERED (CHECK ONE)</text>
      <rect x="1156" y="764" width="22" height="22" fill="none" stroke="${blue}" stroke-width="2"/>
      <path d="M1158 776 l7 9 l16 -26" stroke="${blue}" stroke-width="4" fill="none"/>
      <text x="1192" y="784" font-family="Special Elite" font-size="24" fill="#1b1b1b">${offerName}</text>
      <text x="1156" y="822" font-family="Courier Prime" font-size="15" fill="#1b1b1b">Remove one crossing from your</text>
      <text x="1156" y="844" font-family="Courier Prime" font-size="15" fill="#1b1b1b">route. Costs 2 Pull.</text>
    </g>
    <g transform="translate(1290 70)"><path d="M0 0 v70 a16 16 0 0 0 32 0 v-58 a10 10 0 0 0 -20 0 v52" fill="none" stroke="#b9bcc2" stroke-width="5" stroke-linecap="round"/></g>
    <circle cx="990" cy="640" r="74" fill="none" stroke="#7a4a1e" stroke-width="7" opacity=".16"/>
  </svg>`;
}

// ---------- Direction C: Vacancy (motel neon nocturne) ----------
function vacancy() {
  const pink = '#ff4fa3', cyan = '#4de8ff', amber = '#ffc857', night = '#0a0d24';
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 260 }, () => `<circle cx="${(rnd() * 1600).toFixed(0)}" cy="${(rnd() * 1000).toFixed(0)}" r="${(rnd() * 1.4 + 0.3).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.7 + 0.15).toFixed(2)}"/>`).join('');
  const map = `
  <svg x="60" y="150" width="1000" height="760" viewBox="0 0 1000 760">
    <defs><clipPath id="mc"><rect width="1000" height="760" rx="18"/></clipPath>
      <radialGradient id="pool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${amber}" stop-opacity=".35"/><stop offset="1" stop-color="${amber}" stop-opacity="0"/></radialGradient></defs>
    <g clip-path="url(#mc)">
      <rect width="1000" height="760" fill="#0e1330" opacity=".82"/>
      ${roads.map(d => `<path d="${d}" fill="none" stroke="#2a3a78" stroke-width="16" opacity=".55"/>`).join('')}
      ${roads.map(d => `<path d="${d}" fill="none" stroke="${cyan}" stroke-width="1.2" stroke-dasharray="14 12" opacity=".45"/>`).join('')}
      ${stops.map(s => `<circle cx="${s.x}" cy="${s.y}" r="${s.n <= 4 ? 70 : 46}" fill="url(#pool)"/>`).join('')}
      <polyline points="${pts(planned)}" fill="none" stroke="${amber}" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round" opacity=".8"/>
      <g filter="url(#glow)"><polyline points="${pts(committed)}" fill="none" stroke="${amber}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></g>
      <polyline points="${pts(committed)}" fill="none" stroke="#fff6d8" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      ${stops.map(s => `
        <path d="${house(s.x, s.y, 20)}" fill="#141a3d" stroke="${s.n <= 4 ? amber : '#5b6bb5'}" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="${s.x - 7}" y="${s.y - 2}" width="14" height="14" fill="${s.n <= 4 ? amber : '#2c3670'}"/>
        <text x="${s.x + 30}" y="${s.y - 14}" font-family="Josefin Sans" font-weight="700" font-size="18" fill="${s.n <= 4 ? amber : '#8f9be0'}">${s.n}</text>`).join('')}
      <g transform="translate(${keyAccount.x} ${keyAccount.y})" filter="url(#glow)">
        <circle r="26" fill="none" stroke="${pink}" stroke-width="3"/>
        <path d="M0 -15 L4 -5 L15 -5 L6 2 L10 13 L0 6 L-10 13 L-6 2 L-15 -5 L-4 -5 Z" fill="${pink}"/>
      </g>
      <text x="${keyAccount.x}" y="${keyAccount.y + 54}" text-anchor="middle" font-family="Josefin Sans" font-weight="700" font-size="14" letter-spacing="3" fill="${pink}">KEY ACCOUNT +3 PULL</text>
      <g transform="translate(${depot.x} ${depot.y})">
        <rect x="-52" y="-24" width="104" height="48" rx="8" fill="#0e1330" stroke="${cyan}" stroke-width="3" filter="url(#glow)"/>
        <rect x="-52" y="-24" width="104" height="48" rx="8" fill="#0e1330" stroke="${cyan}" stroke-width="2"/>
        <text x="2" y="10" text-anchor="middle" font-family="Bebas Neue" font-size="30" letter-spacing="4" fill="#eaffff">DEPOT</text>
      </g>
    </g>
    <rect width="1000" height="760" rx="18" fill="none" stroke="#3b4aa0" stroke-width="2"/>
  </svg>`;
  const stat = (x, label, val, col) => `<g transform="translate(${x} 0)"><text font-family="Josefin Sans" font-weight="700" font-size="13" letter-spacing="3" fill="#8f9be0">${label}</text><text y="42" font-family="Bebas Neue" font-size="46" fill="${col}" filter="url(#softglow)">${val}</text></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000">
    <defs>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="softglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="blur60"><feGaussianBlur stdDeviation="70"/></filter>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070819"/><stop offset=".6" stop-color="${night}"/><stop offset="1" stop-color="#2a1245"/></linearGradient>
      <linearGradient id="rim" x1="0" x2="1"><stop offset="0" stop-color="${pink}"/><stop offset="1" stop-color="${cyan}"/></linearGradient>
    </defs>
    <rect width="1600" height="1000" fill="url(#sky)"/>
    <g filter="url(#blur60)" opacity=".55"><circle cx="1380" cy="200" r="220" fill="#7a2bd1"/><circle cx="200" cy="880" r="200" fill="#c2267c"/><circle cx="900" cy="80" r="120" fill="#1c6fd1"/></g>
    ${stars}
    <text x="60" y="100" font-family="Monoton" font-size="62" fill="${pink}" filter="url(#glow)">MAPLE HOLLOW</text>
    <text x="64" y="132" font-family="Josefin Sans" font-weight="700" font-size="15" letter-spacing="5" fill="${cyan}">${hud.act.toUpperCase()} · VACANCY</text>
    <g transform="translate(700 56)">${stat(0, 'COST · MILES', hud.cost, amber)}${stat(170, 'ALLOWANCE', hud.allowance, '#e8ecff')}${stat(330, 'PAR', hud.par, '#e8ecff')}${stat(450, 'PULL', hud.pull, pink)}${stat(550, 'COMMISSION', hud.commission, cyan)}
      <g transform="translate(720 0)"><text font-family="Josefin Sans" font-weight="700" font-size="13" letter-spacing="3" fill="#8f9be0">STANDING</text>${[0, 1, 2, 3, 4].map(i => `<circle cx="${10 + i * 26}" cy="30" r="9" fill="${i < hud.standing ? amber : 'none'}" stroke="${amber}" stroke-width="2" ${i < hud.standing ? 'filter="url(#softglow)"' : ''}/>`).join('')}</g>
    </g>
    ${map}
    <g transform="translate(1100 150)">
      <rect width="440" height="760" rx="18" fill="#0e1330" opacity=".9"/>
      <rect width="440" height="760" rx="18" fill="none" stroke="url(#rim)" stroke-width="2.5"/>
      <circle cx="220" cy="215" r="165" fill="none" stroke="${pink}" stroke-width="3" filter="url(#glow)"/>
      <circle cx="220" cy="215" r="165" fill="#1a1f4d"/>
      <g transform="translate(70 40)">${finch({ coat: '#0a0d24', blouse: '#243074', skin: '#2a3170', hair: '#0a0d24', lens: '#4de8ff55', frame: cyan, handle: '#0a0d24', bristle: pink })}</g>
      <g transform="translate(70 40)" fill="none" stroke-linecap="round" filter="url(#softglow)">
        <path d="M212 150 C 216 100 196 82 160 72" stroke="${pink}" stroke-width="3"/>
        <path d="M204 150 C 204 190 184 212 156 214" stroke="${pink}" stroke-width="2.5"/>
        <path d="M30 356 C 40 272 86 244 128 240" stroke="${cyan}" stroke-width="3"/>
        <path d="M96 140 C 96 110 116 98 140 96" stroke="${cyan}" stroke-width="2.5"/>
      </g>
      <text x="220" y="446" text-anchor="middle" font-family="Bebas Neue" font-size="46" letter-spacing="5" fill="#fff" filter="url(#softglow)">PHILIPPA FINCH</text>
      <text x="220" y="476" text-anchor="middle" font-family="Josefin Sans" font-weight="700" font-size="14" letter-spacing="4" fill="${pink}">THE FIRST TIDYING · BRUSHES</text>
      <foreignObject x="36" y="496" width="368" height="140"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:'Libre Baskerville';font-style:italic;font-size:18px;line-height:1.45;color:#dfe4ff">“${finchLine}”</div></foreignObject>
      <rect x="36" y="644" width="368" height="88" rx="10" fill="#141a3d" stroke="${amber}" stroke-width="2" filter="url(#softglow)"/>
      <text x="56" y="680" font-family="Bebas Neue" font-size="30" letter-spacing="3" fill="${amber}">${offerName.toUpperCase()}</text>
      <text x="56" y="702" font-family="Josefin Sans" font-size="15" fill="#dfe4ff">${offerText}</text><text x="56" y="721" font-family="Josefin Sans" font-weight="700" font-size="15" fill="${pink}">${offerCost}</text>
    </g>
    <text x="60" y="958" font-family="Josefin Sans" font-size="14" letter-spacing="3" fill="#8f9be0">THE DEPOT MOTOR LODGE · COLOR TV · ICE · ROOMS THAT HAVE NOT BEEN BUILT YET</text>
  </svg>`;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  for (const [name, fn] of [['a-atlas-offset', atlas], ['b-triplicate', triplicate], ['c-vacancy', vacancy]]) {
    await p.setContent(`<html><head><style>${fontCss} body{margin:0}</style></head><body>${fn()}</body></html>`);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(outDir, name + '.png') });
    console.log('wrote', name);
  }
  await b.close();
})();
