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
