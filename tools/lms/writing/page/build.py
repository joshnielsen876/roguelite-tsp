"""Put the scenes that passed the distance check, unlabeled, into one page."""
import base64, io, json, itertools, pathlib, random
from PIL import Image
H = pathlib.Path(__file__).parent; W = H.parent
box = json.loads((W/'box.json').read_text()); design = json.loads((W/'design.json').read_text())
ok = json.loads((W/'distance.json').read_text())['scenes']
read = lambda p: [l.strip() for l in p.read_text().splitlines() if l.strip()]
items = [{'id': d['id'], 'x': d['x'], 'w': int(d['writer'] == 'sonnet'), 't': read(W/f"scenes/{d['id']}.txt")} for d in design if ok[d['id']]['far_enough']]
# The first pairs show every version once, and pair versions that differ on as many settings as possible.
R = random.Random(2); best = None
for _ in range(4000):
    o = items[:]; R.shuffle(o); pr = list(zip(o[::2], o[1::2]))
    s = sum(sum(a != b for a, b in zip(p['x'], q['x'])) for p, q in pr)
    if not best or s > best[0]: best = (s, [[p['id'], q['id']] for p, q in pr])
im = Image.open(W.parents[2]/'public/art/bg_office.webp').convert('RGB'); im = im.resize((1400, im.height * 1400 // im.width)); h = im.height
im = im.crop((0, int(h*.18), 1400, int(h*.18) + 330)); b = io.BytesIO(); im.save(b, 'JPEG', quality=74)
data = {'box': box, 'items': items, 'old': {'id': 'Y', 't': read(W/'anchors/Y.txt')}, 'first': best[1]}
html = (H/'template.html').read_text().replace('__BG__', 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()).replace('__DATA__', json.dumps(data).replace('<', '\\u003c'))
(H/'index.html').write_text(html); print(len(html) // 1024, 'KB', best)
