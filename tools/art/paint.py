"""Paints a batch of images with GPT Image and keeps a cost ledger with a hard limit.
Usage: python paint.py <work_dir> <batch.json> [names...]   (batch: {style, items:[{name, prompt, size, refs}]})
An item with `refs` (paths to PNG or WebP files) repaints or follows those pictures."""
import json, os, ssl, sys, base64, threading, urllib.request, urllib.error, uuid, pathlib
from concurrent.futures import ThreadPoolExecutor

LIMIT = 3.00  # Josh approved up to 3 dollars on 2026-12-22
RESERVE = 0.09
work = pathlib.Path(sys.argv[1]); work.mkdir(parents=True, exist_ok=True)
batch = json.loads(pathlib.Path(sys.argv[2]).read_text())
only = set(sys.argv[3:])
ledger_path = pathlib.Path(__file__).with_name("ledger.json")
ledger = json.loads(ledger_path.read_text()) if ledger_path.exists() else []
lock = threading.Lock()
ca = os.path.expanduser("~/.ccr/ca-bundle.crt")
ctx = ssl.create_default_context(cafile=ca if os.path.exists(ca) else None)

def paint(item):
    out = work / (item["name"] + ".png")
    if out.exists(): return f"{item['name']}: already painted"
    with lock:
        if sum(e["cost"] for e in ledger) + RESERVE > LIMIT: return f"{item['name']}: skipped, spending limit"
        ledger.append({"label": "reserve-" + item["name"], "cost": RESERVE})
    style = batch[item["style"]] if item.get("style") else batch["style_cast"] if item.get("cast") else batch["style_scene"]
    body = {"model": "gpt-image-2.6-flare", "prompt": item["prompt"] + ("" if item.get("raw") else "\n\n" + style), "size": item.get("size", "1536x1024"),
            "quality": item.get("quality", "medium"), "n": 1}
    if item.get("cast"): body["background"] = "transparent"
    auth = {"Authorization": "Bearer " + os.environ["OPENAI_API_KEY"]}
    if item.get("refs"):
        cut = uuid.uuid4().hex; parts = [f'--{cut}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in body.items()]
        for r in map(pathlib.Path, item["refs"]):
            r = r if r.is_absolute() else work / r
            parts.append(f'--{cut}\r\nContent-Disposition: form-data; name="image[]"; filename="{r.name}"\r\nContent-Type: image/{r.suffix[1:]}\r\n\r\n'.encode() + r.read_bytes() + b"\r\n")
        req = urllib.request.Request("https://api.openai.com/v1/images/edits", b"".join(parts) + f"--{cut}--\r\n".encode(), auth | {"Content-Type": f"multipart/form-data; boundary={cut}"})
    else:
        req = urllib.request.Request("https://api.openai.com/v1/images/generations", json.dumps(body).encode(), auth | {"Content-Type": "application/json"})
    cost, msg = 0.0, ""
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=600) as r: res = json.load(r)
        u = res.get("usage", {}); det = u.get("input_tokens_details", {})
        cost = det.get("text_tokens", u.get("input_tokens", 0)) * 5e-6 + det.get("image_tokens", 0) * 8e-6 + u.get("output_tokens", 0) * 30e-6
        out.write_bytes(base64.b64decode(res["data"][0]["b64_json"]))
        msg = f"{item['name']}: {cost:.3f} dollars"
    except urllib.error.HTTPError as e:
        msg = f"{item['name']}: HTTP {e.code} {e.read().decode()[:300]}"
    except Exception as e:  # the request may still have been billed, so keep the reservation
        with lock: ledger_path.write_text(json.dumps(ledger, indent=1))
        return f"{item['name']}: {e} (reservation kept)"
    with lock:
        ledger[:] = [e for e in ledger if e["label"] != "reserve-" + item["name"]]
        if cost: ledger.append({"label": item["name"], "cost": round(cost, 4)})
        ledger_path.write_text(json.dumps(ledger, indent=1))
    return msg

items = [i for i in batch["items"] if not only or i["name"] in only]
with ThreadPoolExecutor(6) as ex:
    for m in ex.map(paint, items): print(m, flush=True)
print(f"total spent: {sum(e['cost'] for e in ledger):.3f} dollars")
