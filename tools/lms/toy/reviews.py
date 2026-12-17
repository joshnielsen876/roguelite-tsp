"""Collect the persona source corpus from Steam's public reviews feed, by a fixed rule.

Rule: English reviews sorted by helpfulness, 5 positive and 5 negative per game,
at least 200 characters long, with the stated minimum playtime at time of review.
"""
import json, time, urllib.parse, urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "results" / "toy"
SEGMENTS = {
    "genre veteran": {"min_minutes": 600, "games": {"Hades": 1145360, "Slay the Spire": 646570, "Inscryption": 1092790}},
    "story reader": {"min_minutes": 600, "games": {"Disco Elysium": 632470, "Citizen Sleeper": 1578650, "Kentucky Route Zero": 231200}},
    "newcomer": {"min_minutes": 120, "games": {"Stardew Valley": 413150, "A Short Hike": 1055540, "Unpacking": 1135690}},
}


def fetch(appid, kind, cursor="*"):
    q = urllib.parse.urlencode({"json": 1, "filter": "all", "language": "english", "review_type": kind, "purchase_type": "all", "num_per_page": 100, "cursor": cursor})
    with urllib.request.urlopen(f"https://store.steampowered.com/appreviews/{appid}?{q}", timeout=60) as r:
        return json.loads(r.read())


corpus = {}
for seg, cfg in SEGMENTS.items():
    corpus[seg] = []
    for game, appid in cfg["games"].items():
        for kind in ("positive", "negative"):
            got, cursor = [], "*"
            for _ in range(5):
                d = fetch(appid, kind, cursor)
                for r in d.get("reviews", []):
                    if len(r["review"]) >= 200 and r["author"].get("playtime_at_review", 0) >= cfg["min_minutes"] and len(got) < 5:
                        got.append({"id": r["recommendationid"], "game": game, "appid": appid, "recommended": r["voted_up"],
                                    "minutes": r["author"].get("playtime_at_review"), "helpful": r["votes_up"], "text": r["review"][:1500]})
                if len(got) >= 5 or not d.get("reviews"):
                    break
                cursor = d["cursor"]; time.sleep(1)
            corpus[seg].extend(got)
            print(seg, game, kind, len(got), flush=True)
(OUT / "corpus.json").write_text(json.dumps({"rule": __doc__.strip(), "retrieved": time.strftime("%Y-%m-%d"), "segments": corpus}, indent=1))
