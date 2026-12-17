"""Toy run of layered morphological search (LMS): art direction for Last Mile.

Usage: python3 lms_toy.py <step>
Steps: screen, start, realize, judge, propose, final, status
State, images, and a cost ledger live in tools/lms/results/toy/.
"""
import base64, io, itertools, json, os, random, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
RUN = os.environ.get("LMS_RUN", "")
OUT = HERE.parent / "results" / ("toy" + (f"-{RUN}" if RUN else ""))
IMG = OUT / "img"
OUT.mkdir(parents=True, exist_ok=True); IMG.mkdir(exist_ok=True)
CFG = json.loads((HERE / (f"config-{RUN}.json" if RUN else "config.json")).read_text())
P = CFG["parameters"]
NP, NV = len(P), [len(p["values"]) for p in P]
D = sum(NV)
OFF = np.cumsum([0] + NV[:-1])
TEXT_MODEL, IMAGE_MODEL = "gpt-5.4-mini", "gpt-image-2.6-flare"
BUDGET = 10.0
STATE = OUT / "state.json"
LEDGER = OUT / "ledger.jsonl"


def load():
    return json.loads(STATE.read_text()) if STATE.exists() else {"artifacts": [], "verdicts": [], "excluded": [], "strained": [], "rounds": []}


def save(s):
    STATE.write_text(json.dumps(s, indent=1))


def spent(this_run_only=False):
    """Spend across every toy run, because the 10-dollar limit covers all of them."""
    files = [LEDGER] if this_run_only else sorted((HERE.parent / "results").glob("toy*/ledger.jsonl"))
    return sum(json.loads(l)["usd"] for f in files if f.exists() for l in f.read_text().splitlines())


def post(path, body, tries=4):
    if spent() > BUDGET - 0.25:
        sys.exit(f"Budget guard: spent {spent():.2f} of {BUDGET} dollars")
    req = urllib.request.Request(f"https://api.openai.com/v1/{path}", data=json.dumps(body).encode(),
                                 headers={"Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}", "Content-Type": "application/json"})
    for i in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.loads(r.read())
        except Exception as e:
            err = e.read().decode()[:400] if hasattr(e, "read") else str(e)
            print("retry", i, err, flush=True)
            time.sleep(4 * (i + 1))
    raise RuntimeError("request failed")


def record(kind, usd, usage):
    with open(LEDGER, "a") as f:
        f.write(json.dumps({"t": time.time(), "kind": kind, "usd": usd, "usage": usage}) + "\n")


def chat(kind, system, content, schema=None, effort="low"):
    body = {"model": TEXT_MODEL, "input": [{"role": "system", "content": system}, {"role": "user", "content": content}],
            "reasoning": {"effort": effort}}
    if schema:
        body["text"] = {"format": {"type": "json_schema", "name": "out", "schema": schema, "strict": True}}
    r = post("responses", body)
    u = r.get("usage", {})
    cached = u.get("input_tokens_details", {}).get("cached_tokens", 0)
    usd = (u.get("input_tokens", 0) - cached) * 0.75e-6 + cached * 0.075e-6 + u.get("output_tokens", 0) * 4.5e-6
    record(kind, usd, u)
    text = "".join(c.get("text", "") for o in r.get("output", []) if o.get("type") == "message" for c in o.get("content", []))
    return json.loads(text) if schema else text


def image(kind, prompt, path):
    r = post("images/generations", {"model": IMAGE_MODEL, "prompt": prompt, "size": "1024x1024", "quality": "medium", "n": 1})
    u = r.get("usage", {}); det = u.get("input_tokens_details", {})
    usd = det.get("text_tokens", u.get("input_tokens", 0)) * 5e-6 + det.get("image_tokens", 0) * 8e-6 + u.get("output_tokens", 0) * 30e-6
    record(kind, usd, u)
    raw = base64.b64decode(r["data"][0]["b64_json"])
    path.write_bytes(raw)
    from PIL import Image
    im = Image.open(io.BytesIO(raw)).convert("RGB"); im.thumbnail((512, 512))
    im.save(path.with_suffix(".jpg"), quality=85)


def describe(c):
    return "; ".join(f"{p['name']}: {p['values'][v]}" for p, v in zip(P, c))


def onehot(c):
    x = np.zeros(D)
    for i, v in enumerate(c):
        x[OFF[i] + v] = 1
    return x


def feasible(c, s):
    for (i, a, j, b) in s["excluded"]:
        if c[i] == a and c[j] == b:
            return False
    return True


# ---------- screening ----------
def screen():
    s = load()
    sch = {"type": "object", "additionalProperties": False, "required": ["pairs"], "properties": {"pairs": {"type": "array", "items": {
        "type": "object", "additionalProperties": False, "required": ["a", "b", "verdict", "reason"],
        "properties": {"a": {"type": "integer"}, "b": {"type": "integer"}, "verdict": {"type": "string", "enum": ["yes", "strained", "no"]}, "reason": {"type": "string"}}}}}}
    jobs = list(itertools.combinations(range(NP), 2))

    def one(ij):
        i, j = ij
        lst = "\n".join(f"a={a} ({P[i]['values'][a]}), b={b} ({P[j]['values'][b]})" for a in range(NV[i]) for b in range(NV[j]))
        return ij, chat("screen", "You are an art director. Answer strictly.",
                        f"Goal: {CFG['goal']}\n\nFor each pair of choices below, one from '{P[i]['name']}' (a) and one from '{P[j]['name']}' (b), "
                        f"say whether the two can coexist in one coherent art style: yes, strained, or no. Use no only for real contradictions.\n{lst}", sch)

    with ThreadPoolExecutor(8) as ex:
        for (i, j), r in ex.map(one, jobs):
            for p in r["pairs"]:
                key = [i, p["a"], j, p["b"]]
                if p["verdict"] == "no":
                    s["excluded"].append(key + [p["reason"]])
                elif p["verdict"] == "strained":
                    s["strained"].append(key + [p["reason"]])
    save(s)
    n = sum(feasible(c, {"excluded": [e[:4] for e in s["excluded"]]}) for c in itertools.product(*[range(k) for k in NV]))
    print(f"excluded {len(s['excluded'])}, strained {len(s['strained'])}, feasible {n} of {int(np.prod(NV))}; spent {spent():.3f}")


def excl(s):
    return {"excluded": [e[:4] for e in s["excluded"]]}


# ---------- starting design ----------
def covering(s, n=16, seed=7):
    rng = np.random.default_rng(seed)
    pairs = lambda c: {(p, q, c[p], c[q]) for p in range(NP) for q in range(p + 1, NP)}
    best, best_cov = None, -1
    for _ in range(30):
        chosen = []
        while len(chosen) < n:
            cands = [tuple(int(rng.integers(k)) for k in NV) for _ in range(40)]
            cands = [c for c in cands if feasible(c, excl(s))]
            cov = set().union(*[pairs(c) for c in chosen]) if chosen else set()
            chosen.append(max(cands, key=lambda c: len(pairs(c) - cov)))
        cov = len(set().union(*[pairs(c) for c in chosen]))
        if cov > best_cov:
            best, best_cov = chosen, cov
    total = sum(NV[p] * NV[q] for p in range(NP) for q in range(p + 1, NP))
    print(f"covering design covers {best_cov} of {total} value pairs")
    return best


def add_artifacts(s, combos, rnd):
    for c in combos:
        s["artifacts"].append({"id": len(s["artifacts"]), "chromosome": list(map(int, c)), "round": rnd, "brief": None, "image": None})


def start():
    s = load()
    assert not s["artifacts"]
    add_artifacts(s, covering(s), 0)
    s["rounds"].append({"round": 0, "kind": "covering design", "ids": [a["id"] for a in s["artifacts"]]})
    s["artifacts"].append({"id": len(s["artifacts"]), "chromosome": None, "round": None, "baseline": True, "brief": None, "image": None})
    save(s)


# ---------- realization ----------
def realize():
    s = load()
    todo = [a for a in s["artifacts"] if not a["image"]]

    def one(a):
        if a.get("brief") is None:
            if a.get("baseline"):
                brief = chat("baseline", "You are an expert art director for games.",
                             f"{CFG['goal']}\n\nWrite the single best art direction you can for this game, as a 150-word style brief "
                             "that an illustrator could follow. Choose the era of reference, medium, palette, line quality, character proportion, and texture yourself.", effort="high")
            else:
                brief = chat("brief", "You are an art director for games. Write concrete, visual language only.",
                             f"{CFG['goal']}\n\nWrite a 150-word style brief for this game that commits fully to these choices:\n{describe(a['chromosome'])}\n"
                             "Describe palette, line, shapes, texture, lighting, and how faces are drawn." + CFG.get("brief_rule", ""))
            a["brief"] = brief
        image(f"image-{a['id']}", f"Style brief:\n{a['brief']}\n\nScene to illustrate in exactly this style:\n{CFG['test_subject']}\n"
              "No text, no logos, no borders." + CFG.get("image_rule", "").replace("{settings}", describe(a["chromosome"]) if a.get("chromosome") else ""), IMG / f"a{a['id']:03d}.png")
        a["image"] = f"img/a{a['id']:03d}.jpg"
        return a

    with ThreadPoolExecutor(6) as ex:
        for a in ex.map(one, todo):
            s["artifacts"][a["id"]] = a
            save(s)
            print("realized", a["id"], f"{spent():.2f}", flush=True)


# ---------- judging ----------
def personas():
    return json.loads((OUT / "personas.json").read_text())["personas"]


JSCH = {"type": "object", "additionalProperties": False, "required": ["criteria", "overall", "reason"], "properties": {
    "criteria": {"type": "array", "items": {"type": "string", "enum": ["A", "B", "tie"]}},
    "overall": {"type": "string", "enum": ["A", "B"]}, "reason": {"type": "string"}}}


def img_part(a):
    b64 = base64.b64encode((OUT / a["image"]).read_bytes()).decode()
    return {"type": "input_image", "image_url": f"data:image/jpeg;base64,{b64}", "detail": "low"}


def judge_pair(s, persona, i, j, criteria=None, kind="judge"):
    crit = criteria or CFG["rubric"]
    A, B = s["artifacts"][i], s["artifacts"][j]
    content = [{"type": "input_text", "text": "Two possible art styles for a game you might play. The game: " + CFG["goal"] +
                "\n\nImage A:"}, img_part(A), {"type": "input_text", "text": "Image B:"}, img_part(B),
               {"type": "input_text", "text": "For each criterion in order, answer A, B, or tie:\n" + "\n".join(f"{k+1}. {c}" for k, c in enumerate(crit)) +
                "\nThen say which art style you personally prefer overall, and give one sentence of reason in your own voice."}]
    system = persona["card"] if persona else "You are a careful, neutral judge of game art."
    return chat(kind, system, content, JSCH, effort="low")


def run_pairs(s, pairs, judges=None, criteria=None, kind="judge"):
    """Each pair is judged in both orders by every persona."""
    judges = judges if judges is not None else personas()
    jobs = [(pi, p, i, j, order) for (i, j) in pairs for pi, p in enumerate(judges) for order in (0, 1)]

    def one(job):
        pi, p, i, j, order = job
        a, b = (i, j) if order == 0 else (j, i)
        r = judge_pair(s, p, a, b, criteria, kind)
        win = a if r["overall"] == "A" else b
        crit = [(a if c == "A" else b if c == "B" else None) for c in r["criteria"]]
        return {"persona": p["name"] if p else "neutral", "pair": [i, j], "shown": [a, b], "winner": win, "criteria": crit, "reason": r["reason"], "kind": kind}

    with ThreadPoolExecutor(8) as ex:
        out = list(ex.map(one, jobs))
    s["verdicts"].extend(out)
    save(s)
    return out


def fit(s, persona, prior=1.0):
    """Bayesian logistic preference model on one-hot differences (Laplace posterior)."""
    rows = [v for v in s["verdicts"] if v["persona"] == persona and v["kind"] == "judge"]
    X = []
    for v in rows:
        i, j = v["pair"]; w = v["winner"]; l = j if w == i else i
        X.append(onehot(s["artifacts"][w]["chromosome"]) - onehot(s["artifacts"][l]["chromosome"]))
    X = np.array(X) if X else np.zeros((0, D))
    w = np.zeros(D)
    for _ in range(30):
        p = 1 / (1 + np.exp(-X @ w)) if len(X) else np.zeros(0)
        g = X.T @ (1 - p) - w / prior
        H = (X * (p * (1 - p))[:, None]).T @ X + np.eye(D) / prior
        step = np.linalg.solve(H, g); w += step
        if np.abs(step).max() < 1e-7:
            break
    return w, np.linalg.inv(H)


def judge_new(ids, k=4, rng_seed=0):
    s = load()
    rng = random.Random(rng_seed)
    names = [p["name"] for p in personas()]
    evaluated = [a["id"] for a in s["artifacts"] if any(v["kind"] == "judge" and a["id"] in v["pair"] for v in s["verdicts"]) and not a.get("baseline")]
    pairs = set()
    if not evaluated:  # starting design: each artifact meets 3 others, spread evenly
        ids = list(ids)
        for r in range(3):
            perm = ids[:]; rng.shuffle(perm)
            for a, b in zip(perm[::2], perm[1::2]):
                pairs.add(tuple(sorted((a, b))))
    else:
        fits = [fit(s, n) for n in names]
        X = {a["id"]: onehot(a["chromosome"]) for a in s["artifacts"] if not a.get("baseline")}
        mean = {i: np.mean([X[i] @ w for w, _ in fits]) for i in X}
        leaders = sorted(evaluated, key=lambda i: -mean[i])[:10]
        for i in ids:
            def unc(j):
                d = X[i] - X[j]
                return np.mean([abs(d @ w) / np.sqrt(d @ S @ d + 1e-9) for w, S in fits])
            for j in sorted([j for j in leaders if j != i], key=unc)[:k]:
                pairs.add(tuple(sorted((i, j))))
    print(f"judging {len(pairs)} pairs x 2 orders x {len(names)} personas")
    run_pairs(s, sorted(pairs))
    print(f"spent {spent():.2f}")


# ---------- proposal ----------
def propose(n=6, seed=None):
    s = load()
    names = [p["name"] for p in personas()]
    fits = [fit(s, nm) for nm in names]
    rng = np.random.default_rng(seed if seed is not None else len(s["rounds"]))
    combos = [c for c in itertools.product(*[range(k) for k in NV]) if feasible(c, excl(s))]
    Xc = np.array([onehot(c) for c in combos])
    seen = {tuple(a["chromosome"]) for a in s["artifacts"] if not a.get("baseline")}
    new = []
    while len(new) < n:  # Thompson sampling with random persona weights for each proposal
        wts = rng.dirichlet(np.ones(len(names)))
        draw = sum(wt * (w + np.linalg.cholesky(S + 1e-9 * np.eye(D)) @ rng.normal(size=D)) for wt, (w, S) in zip(wts, fits))
        for idx in np.argsort(-(Xc @ draw)):
            if combos[idx] not in seen:
                seen.add(combos[idx]); new.append(combos[idx]); break
    rnd = len(s["rounds"])
    first = len(s["artifacts"])
    add_artifacts(s, new, rnd)
    s["rounds"].append({"round": rnd, "kind": "Thompson sampling", "ids": list(range(first, first + n))})
    save(s)
    for c in new:
        print(describe(c))


def effects():
    s = load()
    out = {}
    for p in personas():
        w, S = fit(s, p["name"])
        sd = np.sqrt(np.diag(S))
        out[p["name"]] = {P[i]["name"]: {P[i]["values"][v]: [round(float(w[OFF[i] + v]), 3), round(float(sd[OFF[i] + v]), 3)] for v in range(NV[i])} for i in range(NP)}
    (OUT / "effects.json").write_text(json.dumps(out, indent=1))
    return out


FSCH = None


def fidelity():
    """Check that each image visibly shows its settings: a neutral viewer names, for each parameter, which value it sees."""
    s = load()
    sch = {"type": "object", "additionalProperties": False, "required": ["seen"], "properties": {"seen": {"type": "array", "items": {"type": "integer"}}}}
    todo = [a for a in s["artifacts"] if a.get("image") and not a.get("baseline") and "fidelity" not in a]

    def one(a):
        q = "\n".join(f"{k+1}. {p['name']}: " + "; ".join(f"{v}={val}" for v, val in enumerate(p["values"])) for k, p in enumerate(P))
        r = chat("fidelity", "You describe images accurately and literally.",
                 [{"type": "input_text", "text": "For each numbered question, give the number of the option that best describes this image, as a list of integers in order.\n" + q}, img_part(a)], sch)
        seen = (r["seen"] + [-1] * NP)[:NP]
        return a["id"], seen

    with ThreadPoolExecutor(8) as ex:
        for i, seen in ex.map(one, todo):
            a = s["artifacts"][i]
            a["fidelity"] = {"seen": seen, "match": [int(x == y) for x, y in zip(seen, a["chromosome"])]}
    save(s)
    A = [a for a in s["artifacts"] if "fidelity" in a]
    for k, p in enumerate(P):
        print(f"{p['name']}: {sum(a['fidelity']['match'][k] for a in A)}/{len(A)} rendered as asked")
    print("images with at least 4 of 6 settings visible:", sum(sum(a["fidelity"]["match"]) >= 4 for a in A), "of", len(A), f"; spent {spent():.2f}")


def diversity():
    """Colour statistics of each batch: warmth (red minus blue), saturation, and mean pairwise distance of colour histograms."""
    from PIL import Image
    s = load(); out = []
    for r in s["rounds"]:
        ims = [np.asarray(Image.open(OUT / s["artifacts"][i]["image"]).convert("RGB").resize((128, 128)), dtype=np.float32) for i in r["ids"]]
        warm = np.mean([(im[..., 0] - im[..., 2]).mean() for im in ims])
        hsv = [np.asarray(Image.fromarray(im.astype(np.uint8)).convert("HSV"), dtype=np.float32) for im in ims]
        sat = np.mean([h[..., 1].mean() / 255 for h in hsv])
        H = [np.histogramdd(im.reshape(-1, 3), bins=(4, 4, 4), range=[(0, 256)] * 3)[0].ravel() / (128 * 128) for im in ims]
        dist = np.mean([0.5 * np.abs(a - b).sum() for a, b in itertools.combinations(H, 2)])
        out.append({"round": r["round"], "warmth": round(float(warm), 1), "saturation": round(float(sat), 3), "histogram_distance": round(float(dist), 3)})
        print(out[-1])
    (OUT / "diversity.json").write_text(json.dumps(out, indent=1))


def status():
    s = load()
    print(f"artifacts {len(s['artifacts'])}, verdicts {len(s['verdicts'])}, rounds {len(s['rounds'])}, spent {spent():.3f} dollars")


def leaders(s, n=4):
    names = [p["name"] for p in personas()]
    fits = [fit(s, nm) for nm in names]
    ids = [a["id"] for a in s["artifacts"] if not a.get("baseline") and a.get("image")]
    return sorted(ids, key=lambda i: -np.mean([onehot(s["artifacts"][i]["chromosome"]) @ w for w, _ in fits]))[:n]


def final(top=None):
    """Round robin of the leaders and the single-attempt baseline, by the panel and by a neutral held-out judge."""
    s = load()
    top = top or leaders(s)
    base = [a["id"] for a in s["artifacts"] if a.get("baseline")][0]
    ids = list(top) + [base]
    pairs = list(itertools.combinations(ids, 2))
    run_pairs(s, pairs, kind="final")
    s = load()
    run_pairs(s, pairs, judges=[None], criteria=CFG["held_out"], kind="heldout")
    s = load()
    tally = {}
    for v in s["verdicts"]:
        if v["kind"] in ("final", "heldout"):
            key = "panel" if v["kind"] == "final" else "held-out judge (overall)"
            tally.setdefault(key, {}).setdefault(v["winner"], 0)
            tally[key][v["winner"]] += 1
            if v["kind"] == "heldout":
                for c, w in zip(CFG["held_out"], v["criteria"]):
                    if w is not None:
                        tally.setdefault("held-out: " + c, {}).setdefault(w, 0)
                        tally["held-out: " + c][w] += 1
    (OUT / "final.json").write_text(json.dumps({"ids": ids, "baseline": base, "wins": tally}, indent=1))
    print(json.dumps(tally, indent=1)); print(f"spent {spent():.2f}")


if __name__ == "__main__":
    step = sys.argv[1]
    if step == "judge":
        s = load(); r = s["rounds"][-1]["ids"]; judge_new(r)
    elif step == "propose":
        propose()
    else:
        globals()[step]()
