import json, sys
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
d = json.load(open(sys.argv[1])); g = d["grid"]
fig, ax = plt.subplots(figsize=(7, 4), dpi=200)
colors = {"Random sampling": "#9aa0a6", "Genetic algorithm": "#d97706", "Model-guided search": "#2563eb"}
for name, m in d["methods"].items():
    ax.plot(g, m["mean"], color=colors[name], lw=2, label=name)
    ax.fill_between(g, m["lo"], m["hi"], color=colors[name], alpha=0.15, lw=0)
ax.set_xlabel("Pairwise judgments spent"); ax.set_ylabel("Regret of best artifact found\n(0 = true optimum, 1 = worst)")
ax.set_title("Model-guided search finds near-optimal designs with far fewer judgments", fontsize=10, loc="left")
for s in ("top", "right"): ax.spines[s].set_visible(False)
ax.legend(frameon=False); fig.tight_layout(); fig.savefig(sys.argv[2])
