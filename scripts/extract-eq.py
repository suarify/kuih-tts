#!/usr/bin/env python3
"""Extract per-voice EQ tables (EQ_HZ/EQ_DB) from downloaded Kuih synth.py files
into src/eq.js. Usage: python scripts/extract-eq.py [vendor-dir]
Default vendor dir: ../kuih-tts-js/vendor (the local Python host checkout).
Regenerate when a voice's synth.py EQ curve changes."""
import json, re, sys
from pathlib import Path

vendor = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent.parent / "kuih-tts-js" / "vendor"

# (voice, size) -> vendor dir holding synth.py
DIRS = {
    ("yamini", "1m"): "yamini-1m", ("yamini", "2m"): "yamini", ("yamini", "9m"): "yamini-9m",
    ("yogesh", "1m"): "yogesh-1m", ("yogesh", "2m"): "yogesh", ("yogesh", "9m"): "yogesh-9m",
    ("yana", "1m"): "yana-1m", ("yana", "2m"): "yana-2m", ("yana", "9m"): "yana-9m",
    ("yazir", "1m"): "yazir-1m", ("yazir", "2m"): "yazir-2m", ("yazir", "9m"): "yazir-9m",
    ("yashini", "1m"): "yashini-1m", ("yashini", "2m"): "yashini-2m", ("yashini", "9m"): "yashini-9m",
    ("yogeshan", "1m"): "yogeshan-1m", ("yogeshan", "2m"): "yogeshan-2m", ("yogeshan", "9m"): "yogeshan-9m",
}

def grab(src, name):
    m = re.search(name + r"\s*=\s*\[([0-9.,\-\s]+)\]", src)
    return [float(x) for x in m.group(1).replace("\n", " ").split(",") if x.strip()] if m else None

out = {}
for (voice, size), d in DIRS.items():
    p = vendor / d / "synth.py"
    src = p.read_text(encoding="utf-8")
    hz, db = grab(src, "EQ_HZ"), grab(src, "EQ_DB")
    assert hz and db and len(hz) == len(db), f"{voice}-{size}: EQ table not found in {p}"
    out[f"{voice}-{size}"] = {"hz": hz, "db": db}
    print(voice, size, len(hz), "bands")

body = json.dumps(out, separators=(",", ":"))
dest = Path(__file__).resolve().parent.parent / "src" / "eq-data.json"
dest.write_text(body, encoding="utf-8")
print("wrote", dest, len(body), "bytes")
