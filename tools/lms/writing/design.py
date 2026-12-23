"""Round 0: twelve versions that cover every pair of options once or more (a strength-2 covering array)."""
import itertools, json, math, random, pathlib
H = pathlib.Path(__file__).parent
B = json.loads((H / 'box.json').read_text())
P, N, V = len(B['parameters']), 12, 3
R = random.Random(4)

def missing(rows):
    seen = {(i, j, r[i], r[j]) for r in rows for i, j in itertools.combinations(range(P), 2)}
    return math.comb(P, 2) * V * V - len(seen)

def search():
    while True:
        rows = [[R.randrange(V) for _ in range(P)] for _ in range(N)]
        cost, t = missing(rows), 1.0
        for _ in range(40000):
            r, c = R.randrange(N), R.randrange(P)
            old = rows[r][c]; rows[r][c] = R.randrange(V)
            new = missing(rows)
            if new <= cost or R.random() < math.exp((cost - new) / t): cost = new
            else: rows[r][c] = old
            t = max(.12, t * .9998)
            if cost == 0: return rows

rows = search()
# Six versions per writing model, split so that no option leans on one writer.
def lean(s): return sum((sum(1 if k in s else -1 for k in range(N) if rows[k][i] == v)) ** 2 for i in range(P) for v in range(V))
best = min(itertools.combinations(range(N), N // 2), key=lambda s: lean(set(s)))
ids = R.sample('ABCDEFGHJKLM', N)
out = [{'id': ids[k], 'x': rows[k], 'writer': 'opus' if k in best else 'sonnet'} for k in range(N)]
out.sort(key=lambda d: d['id'])
(H / 'design.json').write_text('[\n' + ',\n'.join(json.dumps(d) for d in out) + '\n]\n')
print('pairs missing:', missing(rows), 'writer imbalance:', lean(set(best)))
for d in out: print(d['id'], d['writer'], [p['values'][v]['short'] for p, v in zip(B['parameters'], d['x'])])
