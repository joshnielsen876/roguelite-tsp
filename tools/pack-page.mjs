// Packs the art of the one-page build into a few JSON files, so that the page can be hosted with very few files.
import fs from 'node:fs';
const dir = 'dist-page/art', files = fs.readdirSync(dir).filter(f => f.endsWith('.webp')).map(f => ({ f, n: fs.statSync(`${dir}/${f}`).size })).sort((a, b) => b.n - a.n);
const packs = Array.from({ length: 5 }, () => ({ n: 0, art: {} }));
for (const { f, n } of files) { const p = packs.reduce((a, b) => b.n < a.n ? b : a); p.n += n; p.art[f.slice(0, -5)] = fs.readFileSync(`${dir}/${f}`).toString('base64'); }
packs.forEach((p, i) => fs.writeFileSync(`dist-page/art-${i + 1}.json`, JSON.stringify(p.art)));
fs.rmSync(dir, { recursive: true });
console.log(packs.map(p => `${(p.n / 1e6).toFixed(1)} MB`).join(', '));
