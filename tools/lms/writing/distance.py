"""How far each version sits from the bad features. Rejected anchors X and Y are scored the same way."""
import json, re, pathlib, statistics as S
H = pathlib.Path(__file__).parent
key = json.loads((H/'readers/key.json').read_text())
marks = [json.loads((H/f'readers/marks-{i}.json').read_text()) for i in (1, 2)]
basics = json.loads((H/'readers/basics.json').read_text())
box = json.loads((H/'box.json').read_text()); design = {d['id']: d for d in json.loads((H/'design.json').read_text())}
STOCK = re.compile(r"\b(somehow|gentle|quiet|a kind of|something like|the way that|and yet|sweetheart|always think|if you ask me|there's always|there is always)\b", re.I)

def patterns(lines):
    n = 0
    for l in lines:
        t = re.sub(r'^(MARGE|JUNE):\s*', '', l)
        n += len(re.findall(r"\b(?:isn't|wasn't|not|don't)\b[^.?!]{2,40}[.,] (?:it's|it was|it is|just|but)\b", t, re.I))
        n += len(re.findall(r"\b\w+, (?:\w+ )?\w+,? and \w+", t))
        n += len(STOCK.findall(t))
        s = [x.split() for x in re.split(r'(?<=[.?!]) ', t)]
        n += sum(1 for a, b in zip(s, s[1:]) if a[0] == b[0] and a[0].lower() not in ('i', 'you', 'the', 'we') and abs(len(a) - len(b)) < 2)
    return n / len(lines)

def words(lines): return sum(len(re.sub(r'^(MARGE|JUNE):', '', l).split()) for l in lines)

rows = {}
for n, name in key.items():
    f = H/('anchors' if name in 'XY' else 'scenes')/f'{name}.txt'
    lines = [l for l in f.read_text().splitlines() if l.strip()]
    rate = lambda k: S.mean(len(m[n][k]) for m in marks) / len(lines)
    rows[name] = {
        'unexplained': rate('unexplained'),
        'missing_basics': sum(basics[n][q] == 0 for q in ('job', 'sells', 'marge', 'motel', 'came', 'tomorrow')) / 6,
        'no_sense': rate('no_sense'), 'pointless': rate('pointless'),
        'clever': rate('clever'), 'quirk': rate('quirk'), 'button': S.mean(bool(m[n]['button']) for m in marks),
        'same_voice': S.mean(m[n]['same_voice'] for m in marks) / 3,
        'patterns': patterns(lines), 'density': words(lines) / len(lines),
        'human': S.mean(m[n]['human'] for m in marks),
        'fidelity': None if name in 'XY' else sum(basics[n][p['key']] == v for p, v in zip(box['parameters'], design[name]['x'])) / 6,
        'missed': [] if name in 'XY' else [p['key'] for p, v in zip(box['parameters'], design[name]['x']) if basics[n][p['key']] != v],
    }
G = [('unexplained', 'missing_basics'), ('no_sense', 'pointless'), ('clever', 'quirk', 'button', 'same_voice'), ('patterns',), ('density',)]
ks = [k for g in G for k in g]; top = {k: max(r[k] for r in rows.values()) or 1 for k in ks}
for r in rows.values(): r['bad'] = S.mean(S.mean(r[k] / top[k] for k in g) for g in G)
anchor = min(rows['X']['bad'], rows['Y']['bad']); cut = .7 * anchor
for r in rows.values(): r['far_enough'] = r['bad'] <= cut
(H/'distance.json').write_text(json.dumps({'cutoff': round(cut, 3), 'scenes': {k: {a: round(b, 3) if isinstance(b, float) else b for a, b in v.items()} for k, v in rows.items()}}, indent=1) + '\n')
print('cutoff', round(cut, 3))
for k, r in sorted(rows.items(), key=lambda t: t[1]['bad']):
    print(k, 'bad %.2f' % r['bad'], 'human %.1f' % r['human'], *(f'{a}:{r[a]:.2f}' for a in ks), 'fid', r['fidelity'], r['missed'], '' if r['far_enough'] else 'TOO CLOSE')
