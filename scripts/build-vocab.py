#!/usr/bin/env python3
"""Extract the v11 vocab char->id map used by Kuih final input_ids."""
import json
from pathlib import Path

src = Path(__file__).resolve().parent.parent.parent / "kuih-tts-js" / "vendor" / "yana-2m" / "frontend" / "vocab_v11.json"
dest = Path(__file__).resolve().parent.parent / "src" / "frontend-data" / "vocab-v11.json"
cfg = json.loads(src.read_text(encoding="utf-8"))
v = cfg["vocab"]
dest.write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("vocab-v11", len(v), "entries,", dest.stat().st_size, "bytes; SPACE_ID =", v[" "])
