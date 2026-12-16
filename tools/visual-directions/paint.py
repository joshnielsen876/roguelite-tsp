"""Paints a batch of images with GPT Image and keeps a shared cost ledger with a hard limit.
Usage: python paint.py <work_dir> <batch.json>   (batch: list of {name, prompt, size})"""
import json, os, ssl, sys, base64, threading, urllib.request, pathlib
from concurrent.futures import ThreadPoolExecutor

LIMIT = 8.00  # raised after the owner lifted the first 5 dollar limit
work = pathlib.Path(sys.argv[1]); work.mkdir(parents=True, exist_ok=True)
batch = json.loads(pathlib.Path(sys.argv[2]).read_text())
ledger_path = work / "ledger.json"
ledger = json.loads(ledger_path.read_text()) if ledger_path.exists() else []
lock = threading.Lock()
ca = os.path.expanduser("~/.ccr/ca-bundle.crt")
ctx = ssl.create_default_context(cafile=ca if os.path.exists(ca) else None)

def paint(item):
    with lock:
        # reserve a worst-case 0.08 dollars per image before sending
        if sum(e["cost"] for e in ledger) + 0.08 > LIMIT:
            return f"{item['name']}: skipped, spending limit"
        ledger.append({"label": "reserve-" + item["name"], "cost": 0.08})
    body = {"model": "gpt-image-2.6-flare", "prompt": item["prompt"], "size": item.get("size", "1024x1024"), "quality": "medium", "n": 1}
    body.update(item.get("extra", {}))
    req = urllib.request.Request("https://api.openai.com/v1/images/generations", json.dumps(body).encode(),
        {"Authorization": "Bearer " + os.environ["OPENAI_API_KEY"], "Content-Type": "application/json"})
    cost, msg = 0.0, ""
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=600) as r:
            res = json.load(r)
        u = res.get("usage", {}); det = u.get("input_tokens_details", {})
        cost = det.get("text_tokens", u.get("input_tokens", 0)) * 5e-6 + det.get("image_tokens", 0) * 8e-6 + u.get("output_tokens", 0) * 30e-6
        (work / (item["name"] + ".png")).write_bytes(base64.b64decode(res["data"][0]["b64_json"]))
        msg = f"{item['name']}: {cost:.3f} dollars"
    except urllib.error.HTTPError as e:
        msg = f"{item['name']}: HTTP {e.code} {e.read().decode()[:300]}"
    with lock:
        ledger[:] = [e for e in ledger if e["label"] != "reserve-" + item["name"]]
        ledger.append({"label": item["name"], "cost": round(cost, 4)})
        ledger_path.write_text(json.dumps(ledger, indent=1))
    return msg

with ThreadPoolExecutor(4) as ex:
    for m in ex.map(paint, batch):
        print(m)
print(f"total spent: {sum(e['cost'] for e in ledger):.3f} dollars")
