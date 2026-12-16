"""GPT-6.3 Astra writes and revises a Blender script for a short character animation.
Usage: python astra_3d.py <work_dir> write <reference.jpg>
       python astra_3d.py <work_dir> revise <log.txt> <preview1.jpg> [preview2.jpg ...]"""
import json, os, ssl, sys, base64, urllib.request, pathlib

work = pathlib.Path(sys.argv[1]); work.mkdir(parents=True, exist_ok=True)
state_path = work / "state.json"
state = json.loads(state_path.read_text()) if state_path.exists() else {"spent": 0.0, "rounds": 0}
ca = os.path.expanduser("~/.ccr/ca-bundle.crt")
ctx = ssl.create_default_context(cafile=ca if os.path.exists(ca) else None)

BRIEF = """You are the technical artist on a game with a mid-century, 1960s retro-futurist printed-illustration look.
Write one complete Python script for Blender 5.3 (used headless as the `bpy` module, CPU only, Cycles renderer,
no add-ons, no external files, no network) that builds a stylized 3D character and renders a 3 second animation.

The character is Nilda Voss. She is the Void itself in the form of a glamorous, soft-spoken 1950s saleswoman:
voluminous dark curled hair, star-shaped earrings, a warm knowing smile, and a black dress whose fabric holds
faint tiny stars, as if it were a window into deep space. She is delighted with her upright vacuum cleaner, which
has a chrome body, a tangerine orange cloth bag, and an orange base. The attached image is the approved 2D
portrait. Translate it into appealing stylized 3D, like a hand-painted collectible figurine: simplified forms, a
clearly readable face, clean silhouette, saturated flat colors, a white backdrop with a blue orbit ring and orange
four-point starbursts behind her.

The shot: 72 frames at 24 frames per second, waist-up to mid-thigh framing, camera almost still with a slight
push in. She stands beside the vacuum with one hand on its handle, sweeps her open other hand toward it in a
presenting gesture, tilts her head, and the vacuum's bag gently puffs. The stars in the dress drift slowly. The
motion should ease in and out and should end in a held pose.

Technical requirements:
- Build everything procedurally from meshes, curves, modifiers, and node materials. Give the face real modeled
  or clearly constructed features (eyes with lashes and brows, nose, red lips); do not leave a blank head.
- Use only API names that exist in Blender 5.3. In the Principled BSDF use the inputs "Base Color", "Roughness",
  "Metallic", "Emission Color", and "Emission Strength". Do not use bpy.ops calls that need a window or 3D view.
- Read settings from the command line after a "--" separator, with these defaults when absent:
  --out <directory> (default "/tmp/voss"), --mode preview|final (default preview).
  In preview mode render only frames 1, 36, and 72 as PNG at 540 by 540 with 16 samples. In final mode render
  all 72 frames as PNG at 1080 by 1080 with 40 samples. Name files frame_0001.png and so on. Enable denoising.
- Keep light paths low so that one final frame renders in about 20 seconds on 4 processor cores.
- The script must run from start to finish without any human input and must not crash on a missing optional feature.
Reply with only the Python script."""

def img(path):
    return {"type": "input_image", "image_url": "data:image/jpeg;base64," + base64.b64encode(pathlib.Path(path).read_bytes()).decode()}

def call(content):
    body = {"model": "gpt-6.3-astra", "input": [{"role": "user", "content": content}], "max_output_tokens": 30000, "background": True}
    if state.get("response_id"):
        body["previous_response_id"] = state["response_id"]
    req = urllib.request.Request("https://api.openai.com/v1/responses", json.dumps(body).encode(),
        {"Authorization": "Bearer " + os.environ["OPENAI_API_KEY"], "Content-Type": "application/json"})
    # Long requests run in background mode and are polled, because a held connection can drop.
    import time
    def send(r):
        try:
            with urllib.request.urlopen(r, context=ctx, timeout=120) as f:
                return json.load(f)
        except urllib.error.HTTPError as e:
            sys.exit(f"HTTP {e.code}: {e.read().decode()[:800]}")
    res = send(req)
    while res.get("status") in ("queued", "in_progress"):
        time.sleep(15)
        res = send(urllib.request.Request("https://api.openai.com/v1/responses/" + res["id"],
            headers={"Authorization": "Bearer " + os.environ["OPENAI_API_KEY"]}))
    u = res.get("usage", {})
    cost = u.get("input_tokens", 0) * 8e-6 + u.get("output_tokens", 0) * 40e-6
    state["spent"] = round(state["spent"] + cost, 4); state["rounds"] += 1; state["response_id"] = res.get("id")
    state_path.write_text(json.dumps(state))
    text = "".join(c.get("text", "") for o in res.get("output", []) if o.get("type") == "message" for c in o.get("content", []))
    if text.lstrip().startswith("```"):
        text = text.split("\n", 1)[1].rsplit("```", 1)[0]
    (work / f"voss_v{state['rounds']}.py").write_text(text)
    print(f"round {state['rounds']}: {cost:.2f} dollars, total {state['spent']:.2f}, status {res.get('status')} {res.get('incomplete_details')}, usage {u.get('output_tokens')} out, chars {len(text)}")

if sys.argv[2] == "write":
    call([{"type": "input_text", "text": BRIEF}, img(sys.argv[3])])
else:
    log = pathlib.Path(sys.argv[3]).read_text()[-3000:]
    note = ("I ran your script. The end of the Blender log is below, followed by the preview frames it produced (if any). "
            "Look at the frames critically as an art director: fix any error, anything that looks broken, detached, intersecting, "
            "unlit, or unappealing, and improve the face, the hair, the pose, and the likeness to the approved portrait. "
            "Reply with only the complete revised script.\n\nLOG:\n" + log)
    call([{"type": "input_text", "text": note}] + [img(p) for p in sys.argv[4:]])
