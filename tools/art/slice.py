"""Cuts painted sheets into game sprites. Usage: python slice.py <painted_dir> <public/art>"""
import sys, pathlib
import numpy as np
from PIL import Image
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
def bbox(a):
    ys, xs = np.where(a > 24); return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
def cuts(a, n):
    """Columns with the least ink near each expected boundary."""
    ink = (a > 24).sum(0).astype(float); w = len(ink); r = [0]
    for i in range(1, n):
        c = w * i // n; lo, hi = c - w // (n * 3), c + w // (n * 3); seg = ink[lo:hi]; m = seg.min(); idx = np.where(seg <= m + 1)[0]
        r.append(lo + int(idx[np.argmin(abs(idx - (c - lo)))]))
    return r + [w]
def save(im, name, h, q=88):
    b = bbox(np.asarray(im)[..., 3]); im = im.crop(b); s = h / im.height
    if s < 1: im = im.resize((max(1, round(im.width * s)), h), Image.LANCZOS)
    im.save(out / f"{name}.webp", quality=q, method=6)
for f in sorted(src.glob("*.png")):
    n = f.stem
    if n.startswith(("walk_", "body")):  # full figures keep the scale of their sheet, so that a seated person stays shorter than a standing one
        im = Image.open(f).convert("RGBA"); a = np.asarray(im)[..., 3]; b = bbox(a); k = 720 / (b[3] - b[1]); c = cuts(a, 4 if n.startswith("walk_") else 3)
        for i in range(len(c) - 1):
            q = im.crop((c[i], 0, c[i + 1], im.height)); x = bbox(np.asarray(q)[..., 3]); q = q.crop((x[0], x[1], x[2], x[3])); q = q.resize((round(q.width * k), round(q.height * k)), Image.LANCZOS)
            q.save(out / f"{n}-{i}.webp", quality=88, method=6); print(n, i, q.size, "above floor", round((b[3] - x[3]) * k))
        continue
    if n.startswith("st_"):  # stages lose the empty strip under the floor
        im = Image.open(f).convert("RGB"); im.crop((0, 0, im.width, round(im.height * .9))).save(out / f"{n}.webp", quality=88, method=6); continue
    if n.startswith("bg_") or n == "keyart":
        Image.open(f).convert("RGB").save(out / f"{n}.webp", quality=86, method=6); continue
    im = Image.open(f).convert("RGBA"); a = np.asarray(im)[..., 3]
    if n.startswith(("ic_", "map_")):
        rows = np.asarray(cuts(a.T, 3)); k = 0
        for r in range(3):
            row = im.crop((0, rows[r], im.width, rows[r + 1])); c = cuts(np.asarray(row)[..., 3], 4)
            for i in range(4): save(row.crop((c[i], 0, c[i + 1], row.height)), f"{n}-{k}", 150 if n.startswith("map_") else 190); k += 1
    else:
        c = cuts(a, 6 if n == "pawns" else 3)
        for i in range(len(c) - 1): save(im.crop((c[i], 0, c[i + 1], im.height)), f"{n}-{i}", 220 if n == "pawns" else 900)
