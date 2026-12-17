"""Synthetic check for layered morphological search (LMS).

A planted utility over a discrete design space stands in for a judge's taste.
Judges only compare two artifacts at a time, with Bradley-Terry noise.
Three searches get the same budget of pairwise judgments:
  random sampling, a genetic algorithm, and model-guided search
  (covering start + Bayesian logistic preference model + Thompson sampling
  + adaptive choice of comparisons).
Each method reports its best *evaluated* artifact; we record the true
regret (optimum utility minus utility of that artifact) as the budget is spent.
"""
import itertools, json, sys
import numpy as np
from scipy.optimize import minimize

N_PARAMS, N_VALUES = 6, 4
COMBOS = np.array(list(itertools.product(range(N_VALUES), repeat=N_PARAMS)))
D = N_PARAMS * N_VALUES


def onehot(c):
    x = np.zeros((len(c), D)) if c.ndim == 2 else np.zeros(D)
    if c.ndim == 2:
        for p in range(N_PARAMS):
            x[np.arange(len(c)), p * N_VALUES + c[:, p]] = 1
    else:
        for p in range(N_PARAMS):
            x[p * N_VALUES + c[p]] = 1
    return x


X_ALL = onehot(COMBOS)


class World:
    """Planted taste: main effects plus three pairwise interactions."""

    def __init__(self, rng, interaction=1.0, noise=1.0):
        self.w = rng.normal(0, 1, D)
        self.inter = []
        for _ in range(3):
            p, q = rng.choice(N_PARAMS, 2, replace=False)
            self.inter.append((p, rng.integers(N_VALUES), q, rng.integers(N_VALUES), interaction * rng.choice([-1, 1]) * 1.5))
        self.noise = noise
        u = self.utility(COMBOS)
        self.best, self.worst = u.max(), u.min()

    def utility(self, c):
        c = np.atleast_2d(c)
        u = onehot(c) @ self.w
        for p, a, q, b, s in self.inter:
            u = u + s * ((c[:, p] == a) & (c[:, q] == b))
        return u

    def judge(self, a, b, rng):
        """True if a beats b. Two orders averaged is folded into the noise level."""
        d = (self.utility(a) - self.utility(b))[0] / self.noise
        return rng.random() < 1 / (1 + np.exp(-d))


def fit_bt(n, pairs, l2=0.5):
    """Bradley-Terry ratings for n artifacts from (winner, loser) pairs."""
    if not pairs:
        return np.zeros(n)
    W = np.array(pairs)

    def f(r):
        d = r[W[:, 0]] - r[W[:, 1]]
        val = np.sum(np.logaddexp(0, -d)) + l2 * r @ r
        s = 1 / (1 + np.exp(d))
        g = 2 * l2 * r
        np.add.at(g, W[:, 0], -s)
        np.add.at(g, W[:, 1], s)
        return val, g

    return minimize(f, np.zeros(n), jac=True, method="L-BFGS-B").x


class Tracker:
    def __init__(self, world, budget):
        self.world, self.budget = world, budget
        self.arts, self.pairs, self.curve = [], [], []

    @property
    def used(self):
        return len(self.pairs)

    def add(self, c):
        self.arts.append(np.array(c))
        return len(self.arts) - 1

    def compare(self, i, j, rng):
        if self.used >= self.budget:
            return False
        if self.world.judge(self.arts[i], self.arts[j], rng):
            self.pairs.append((i, j))
        else:
            self.pairs.append((j, i))
        return True

    def record(self, scores):
        best = self.arts[int(np.argmax(scores))]
        regret = (self.world.best - self.world.utility(best)[0]) / (self.world.best - self.world.worst)
        self.curve.append((self.used, regret))


def compare_new(t, new_ids, rng, k=4, pool=None):
    for i in new_ids:
        others = [j for j in (pool if pool is not None else range(len(t.arts))) if j != i]
        for j in rng.choice(others, min(k, len(others)), replace=False):
            t.compare(i, int(j), rng)


def run_random(world, budget, rng, batch=6, k=4):
    t = Tracker(world, budget)
    seen = set()
    while t.used < budget:
        new = []
        while len(new) < batch:
            c = tuple(rng.integers(N_VALUES, size=N_PARAMS))
            if c not in seen:
                seen.add(c)
                new.append(t.add(c))
        compare_new(t, new, rng, k)
        t.record(fit_bt(len(t.arts), t.pairs))
    return t.curve


def run_ga(world, budget, rng, pop=12, k=4, mut=0.1):
    t = Tracker(world, budget)
    popn = [t.add(rng.integers(N_VALUES, size=N_PARAMS)) for _ in range(pop)]
    compare_new(t, popn, rng, k, pool=popn)
    while t.used < budget:
        r = fit_bt(len(t.arts), t.pairs)
        t.record(r)
        ranked = sorted(popn, key=lambda i: -r[i])
        elites = ranked[:2]
        parents = []
        for _ in range(pop):
            a, b = rng.choice(popn, 2, replace=False)
            parents.append(a if r[a] > r[b] else b)
        children = []
        for _ in range(pop - 2):
            pa, pb = t.arts[rng.choice(parents)], t.arts[rng.choice(parents)]
            mask = rng.random(N_PARAMS) < 0.5
            child = np.where(mask, pa, pb)
            m = rng.random(N_PARAMS) < mut
            child[m] = rng.integers(N_VALUES, size=m.sum())
            children.append(t.add(child))
        popn = elites + children
        compare_new(t, children, rng, k, pool=popn + list(range(len(t.arts) - len(children))))
    t.record(fit_bt(len(t.arts), t.pairs))
    return t.curve


def covering_start(rng, n=16, tries=400):
    """Greedy random search for n designs covering as many value pairs as possible."""
    best, best_cov = None, -1
    for _ in range(tries // 20):
        chosen = [rng.integers(N_VALUES, size=N_PARAMS)]
        while len(chosen) < n:
            cands = rng.integers(N_VALUES, size=(20, N_PARAMS))
            covered = {(p, q, c[p], c[q]) for c in chosen for p in range(N_PARAMS) for q in range(p + 1, N_PARAMS)}
            gains = [sum((p, q, c[p], c[q]) not in covered for p in range(N_PARAMS) for q in range(p + 1, N_PARAMS)) for c in cands]
            chosen.append(cands[int(np.argmax(gains))])
        cov = len({(p, q, c[p], c[q]) for c in chosen for p in range(N_PARAMS) for q in range(p + 1, N_PARAMS)})
        if cov > best_cov:
            best, best_cov = chosen, cov
    return best


def fit_pref(t, prior=1.0):
    """Bayesian logistic model on one-hot differences; Laplace posterior."""
    X = np.array([onehot(t.arts[a]) - onehot(t.arts[b]) for a, b in t.pairs])
    w = np.zeros(D)
    for _ in range(25):
        p = 1 / (1 + np.exp(-X @ w))
        g = X.T @ (1 - p) - w / prior
        H = (X * (p * (1 - p))[:, None]).T @ X + np.eye(D) / prior
        step = np.linalg.solve(H, g)
        w += step
        if np.abs(step).max() < 1e-6:
            break
    return w, np.linalg.inv(H)


def run_guided(world, budget, rng, batch=6, k=4, n_start=16):
    t = Tracker(world, budget)
    start = [t.add(c) for c in covering_start(rng, n_start)]
    compare_new(t, start, rng, 3, pool=start)
    seen = {tuple(a) for a in t.arts}
    while t.used < budget:
        w, S = fit_pref(t)
        L = np.linalg.cholesky(S + 1e-9 * np.eye(D))
        t.record(onehot(np.array(t.arts)) @ w)
        new = []
        for _ in range(batch):  # Thompson sampling: build the best combo under a posterior draw
            ws = w + L @ rng.normal(size=D)
            for idx in np.argsort(-(X_ALL @ ws)):
                c = tuple(COMBOS[idx])
                if c not in seen:
                    seen.add(c)
                    new.append(t.add(c))
                    break
        # adaptive judging: compare each new artifact with the current leaders whose outcome is most uncertain
        w, S = fit_pref(t)
        Xa = onehot(np.array(t.arts))
        mean = Xa @ w
        leaders = [int(i) for i in np.argsort(-mean)[:12]]
        for i in new:
            cands = [j for j in leaders if j != i]
            unc = [abs(mean[i] - mean[j]) / np.sqrt((Xa[i] - Xa[j]) @ S @ (Xa[i] - Xa[j]) + 1e-9) for j in cands]
            for j in np.array(cands)[np.argsort(unc)[:k]]:
                t.compare(i, int(j), rng)
    w, _ = fit_pref(t)
    t.record(onehot(np.array(t.arts)) @ w)
    return t.curve


def interp(curve, grid):
    xs = np.array([c[0] for c in curve]); ys = np.array([c[1] for c in curve])
    return np.array([ys[xs <= g][-1] if (xs <= g).any() else np.nan for g in grid])


if __name__ == "__main__":
    seeds = int(sys.argv[1]) if len(sys.argv) > 1 else 40
    budget = 480
    grid = np.arange(48, budget + 1, 24)
    out = {"grid": grid.tolist(), "methods": {}}
    for name, fn in [("Random sampling", run_random), ("Genetic algorithm", run_ga), ("Model-guided search", run_guided)]:
        runs = []
        for s in range(seeds):
            world = World(np.random.default_rng(1000 + s))
            runs.append(interp(fn(world, budget, np.random.default_rng(s)), grid))
        R = np.array(runs)
        out["methods"][name] = {"mean": np.nanmean(R, 0).tolist(), "lo": np.nanpercentile(R, 25, 0).tolist(), "hi": np.nanpercentile(R, 75, 0).tolist()}
        print(name, np.round(np.nanmean(R, 0)[[0, 4, 8, -1]], 3), flush=True)
    json.dump(out, open(sys.argv[2] if len(sys.argv) > 2 else "sim_results.json", "w"), indent=1)
