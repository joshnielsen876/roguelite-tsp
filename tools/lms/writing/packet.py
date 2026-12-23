"""Shuffle the scenes and the two rejected anchors into one unlabeled packet for the readers."""
import json, random, pathlib
H = pathlib.Path(__file__).parent
files = sorted((H/'scenes').glob('*.txt')) + sorted((H/'anchors').glob('*.txt'))
R = random.Random(11); R.shuffle(files)
key, out = {}, []
for n, f in enumerate(files, 1):
    key[str(n)] = f.stem
    lines = [l.strip() for l in f.read_text().splitlines() if l.strip()]
    out.append(f'## Scene {n}\n\n' + '\n'.join(f'{i}. {l}' for i, l in enumerate(lines, 1)))
(H/'readers').mkdir(exist_ok=True)
(H/'readers/packet.md').write_text('\n\n'.join(out) + '\n')
(H/'readers/key.json').write_text(json.dumps(key, indent=1) + '\n')
