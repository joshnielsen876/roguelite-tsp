"""Paid run: GPT-6.3 Astra writes animated scenes and GPT Image paints portraits.
Reads OPENAI_API_KEY from the environment and keeps a cost ledger with a hard limit.
Usage: python astra_run.py <work_dir> scene|portrait <direction> [character]"""
import json, os, ssl, sys, base64, urllib.request, pathlib

LIMIT = 4.50
work = pathlib.Path(sys.argv[1]); work.mkdir(parents=True, exist_ok=True)
ledger_path = work / "ledger.json"
ledger = json.loads(ledger_path.read_text()) if ledger_path.exists() else []
spent = lambda: sum(e["cost"] for e in ledger)

ca = os.path.expanduser("~/.ccr/ca-bundle.crt")
ctx = ssl.create_default_context(cafile=ca if os.path.exists(ca) else None)

def post(path, body):
    if spent() >= LIMIT:
        sys.exit(f"Spending limit reached: {spent():.2f} dollars")
    req = urllib.request.Request("https://api.openai.com/v1/" + path, json.dumps(body).encode(),
        {"Authorization": "Bearer " + os.environ["OPENAI_API_KEY"], "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, context=ctx, timeout=900) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode()[:800]}")

def record(label, cost, usage):
    ledger.append({"label": label, "cost": round(cost, 4), "usage": usage})
    ledger_path.write_text(json.dumps(ledger, indent=1))
    print(f"{label}: {cost:.3f} dollars, total {spent():.3f}")

WORLD = """The game is a roguelite puzzle about the traveling salesman problem. The player is a door-to-door
salesperson who draws the shortest route through every house on a map and returns to the depot. The tone starts
mundane (suburbs, brushes, expense reports) and slowly becomes cosmic: an entity called the Long Way is widening
the distance between all places. The catalog is supplied by eternal beings called Principals who sincerely adore
one household product each."""

DIRECTIONS = {
 "a": "ATLAS OFFSET. A mid-century road atlas and sales brochure, offset-printed in three spot inks (teal, vermilion, mustard) plus dark brown on cream paper, with halftone dots and paper grain. The supernatural shows up as printing errors: ink plates slipping out of register, halftone dots swelling, colors leaving their outlines.",
 "b": "TRIPLICATE. Everything is paperwork on a wooden desk: a mileage claim form in carbon-blue ink with typewriter type, the map drawn in ballpoint pen on graph paper, red rubber stamps, handwritten margin notes, pink and yellow carbon copies underneath. The supernatural shows up as ink that moves by itself and handwriting that was not there before.",
 "c": "VACANCY. Night under motel neon: deep navy and violet, pink, cyan and amber neon, the route as a glowing amber thread, visited houses with a lit window, and a sky with too many stars. The supernatural shows up as the starfield bleeding into the map and space visibly stretching.",
 "d": "THREAD TABLE. A tactile miniature on a round green felt table: brass pegs topped with tiny paper houses, a real thread pulled from a brass spool and wrapped peg to peg, warm lamp light, shallow depth of field. The supernatural shows up as the table itself slowly widening and pegs sliding apart, pulling thread off the spool.",
}

CHARACTERS = {
 "finch": "Philippa Finch, the Principal of brushes. She is the first Tidying, an eternal being in the form of a brisk, exacting woman of about sixty with red hair in a tight bun and round spectacles, holding up a hearth brush with enormous sincere pride.",
 "voss": "Nilda Voss, the Principal of vacuum cleaners. She is the Void, the nothing that existed before the first place, in the form of a soft-spoken, calm woman in a dark dress whose silhouette contains deep starless black, standing beside an upright 1950s vacuum cleaner that she is clearly delighted with.",
}

def scene(d):
    prompt = f"""{WORLD}

Write one self-contained HTML file (inline CSS and JavaScript, no external resources, no network requests, no
external fonts) that fills a fixed 1600 by 1000 pixel stage with an animated mock-up of the game's map screen in
this visual direction:

{DIRECTIONS[d]}

The scene: a suburb called Maple Hollow with a depot and eight houses. Over a seamless loop of exactly 10 seconds,
the route is drawn from the depot through the houses one leg at a time and each house reacts when reached, a
small readout shows miles spent against an allowance of 58.0, and in the second half of the loop the direction's
supernatural effect intrudes and then recedes. Drive all animation from a single function
window.renderAt(seconds) that draws the frame for that time, and also call it from requestAnimationFrame so the
page plays by itself. Aim for the craft of a shipped indie game, with your own art direction choices inside the
brief. Reply with only the HTML file."""
    r = post("responses", {"model": "gpt-6.3-astra", "input": prompt, "max_output_tokens": 14000})
    u = r.get("usage", {})
    record(f"scene-{d}", u.get("input_tokens", 0) * 8e-6 + u.get("output_tokens", 0) * 40e-6, u)
    text = "".join(c.get("text", "") for o in r.get("output", []) if o.get("type") == "message" for c in o.get("content", []))
    if "```" in text:
        text = text.split("```", 2)[1].split("\n", 1)[1].rsplit("```", 1)[0] if text.count("```") >= 2 else text
    (work / f"scene-{d}.html").write_text(text)
    print("status", r.get("status"), r.get("incomplete_details"), "chars", len(text))

def portrait(d, c):
    prompt = f"""Character portrait for a video game conversation screen, waist up, facing the viewer, plain
background that suits the style, no text or lettering anywhere. Character: {CHARACTERS[c]} Visual style: {DIRECTIONS[d].split('The supernatural')[0]} The portrait must look as if it belongs natively in that style and has the charm and
personality of a beloved recurring game character."""
    r = post("images/generations", {"model": "gpt-image-2.6-flare", "prompt": prompt, "size": "1024x1024", "quality": "medium", "n": 1})
    u = r.get("usage", {})
    det = u.get("input_tokens_details", {})
    cost = det.get("text_tokens", u.get("input_tokens", 0)) * 5e-6 + det.get("image_tokens", 0) * 8e-6 + u.get("output_tokens", 0) * 30e-6
    record(f"portrait-{d}-{c}", cost, u)
    (work / f"portrait-{d}-{c}.png").write_bytes(base64.b64decode(r["data"][0]["b64_json"]))

def finish(d):
    """Continues a scene file that stopped at the output limit."""
    f = work / f"scene-{d}.html"
    partial = f.read_text()
    prompt = ("The HTML file below was cut off at an output limit. Write only the remaining text, starting at exactly "
              "the next character after the cut, with no repetition, no commentary and no code fence. Finish the "
              "current function, keep every remaining feature compact, make sure window.renderAt(seconds) and the "
              "requestAnimationFrame loop exist, and close the script and html tags. Use well under 6000 tokens.\n\n" + partial)
    r = post("responses", {"model": "gpt-6.3-astra", "input": prompt, "max_output_tokens": 9000, "reasoning": {"effort": "low"}})
    u = r.get("usage", {})
    record(f"finish-{d}", u.get("input_tokens", 0) * 8e-6 + u.get("output_tokens", 0) * 40e-6, u)
    text = "".join(c.get("text", "") for o in r.get("output", []) if o.get("type") == "message" for c in o.get("content", []))
    (work / f"scene-{d}.partial.html").write_text(partial)
    (work / f"scene-{d}.rest.txt").write_text(text)
    f.write_text(partial + text)
    print("status", r.get("status"), r.get("incomplete_details"), "chars", len(text))

if sys.argv[2] == "finish":
    finish(sys.argv[3])
elif sys.argv[2] == "scene":
    scene(sys.argv[3])
else:
    portrait(sys.argv[3], sys.argv[4])
