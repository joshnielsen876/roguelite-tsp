"""Persona construction protocol, steps 3 to 6 (see the LMS spec).

3. Split: every fifth review of each segment (by position, after a seeded shuffle) is held out.
4. Synthesize: a fixed prompt writes a persona card from the remaining reviews, citing review ids.
5. Validate: for each held-out review of its own segment, the persona sees it beside a held-out
   review from each other segment and picks the one written by "a player like you".
   The persona passes at 70 percent.
6. Freeze: card, prompt, model, date, and scores are saved together.
"""
import json, random, time, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import lms_toy as L

PROMPT_VERSION = "persona-v1"
SYNTH = ("Below are real player reviews written by one audience segment of video game players. "
         "Write a persona card for one imagined person who represents this segment, in the second person ('You are ...'), "
         "so that the card can be used as a system prompt for a judge. Include: a short biography; the games and kinds of experiences you love; "
         "what you praise; what you complain about; what makes you quit a game; and how you react to art and visual style. "
         "Every claim must end with the review numbers that support it, like [3, 7]. Do not mention that you are based on reviews. "
         "About 300 words.\n\nReviews:\n")
VSCHEMA = {"type": "object", "additionalProperties": False, "required": ["choice"], "properties": {"choice": {"type": "string", "enum": ["A", "B"]}}}

corpus = json.loads((L.OUT / "corpus.json").read_text())["segments"]
rng = random.Random(42)
split = {}
for seg, revs in corpus.items():
    idx = list(range(len(revs))); rng.shuffle(idx)
    held = set(idx[::5])
    split[seg] = {"train": [revs[i] for i in sorted(set(idx) - held)], "held": [revs[i] for i in sorted(held)]}

cards = {}
for seg in corpus:
    lines = "\n".join(f"[{k+1}] ({r['game']}, {'recommended' if r['rec'] else 'not recommended'}, {r['hours']} hours) {r['text']}" for k, r in enumerate(split[seg]["train"]))
    cards[seg] = L.chat("persona", "You write precise, evidence-based audience personas.", SYNTH + lines, effort="medium")
    print("card", seg, len(cards[seg]), flush=True)

results = {}
for seg in corpus:
    others = [s for s in corpus if s != seg]
    trials, correct = 0, 0
    for k, own in enumerate(split[seg]["held"]):
        for o in others:
            other = split[o]["held"][k % len(split[o]["held"])]
            flip = rng.random() < 0.5
            A, B = (other, own) if flip else (own, other)
            r = L.chat("validate", cards[seg], f"Two reviews of games. Which one was written by a player like you? Answer A or B.\n\nA ({A['game']}): {A['text']}\n\nB ({B['game']}): {B['text']}", VSCHEMA)
            trials += 1; correct += (r["choice"] == ("B" if flip else "A"))
    results[seg] = {"trials": trials, "correct": correct, "agreement": round(correct / trials, 3), "passed": correct / trials >= 0.7}
    print(seg, results[seg], flush=True)

names = {"genre veteran": "The genre veteran", "story reader": "The story reader", "newcomer": "The newcomer"}
out = {"protocol": __doc__.strip(), "prompt_version": PROMPT_VERSION, "synthesis_prompt": SYNTH, "model": L.TEXT_MODEL,
       "date": time.strftime("%Y-%m-%d"), "split_seed": 42,
       "personas": [{"name": names[s], "segment": s, "card": cards[s], "train_ids": [r["id"] for r in split[s]["train"]],
                     "held_ids": [r["id"] for r in split[s]["held"]], "validation": results[s]} for s in corpus]}
(L.OUT / "personas.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
print("spent", round(L.spent(), 3))
