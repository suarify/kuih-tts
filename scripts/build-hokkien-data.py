#!/usr/bin/env python3
"""Build src/frontend-data/hokkien.json from the vendored MoE Minnan
dictionaries in the Yeelian Python frontend (vendor/yeelian-9m/frontend).
Mirrors hokkien_g2p.load_lexicon selection (vernacular preference order,
first reading wins, SG exceptions) without OpenCC alias expansion
(the Python venv also runs without OpenCC). Run with the Kuih venv python:
  ../kuih-tts-js/.venv/Scripts/python.exe scripts/build-hokkien-data.py
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR = ROOT.parent / "kuih-tts-js" / "vendor" / "yeelian-9m" / "frontend"
sys.path.insert(0, str(VENDOR))
sys.path.insert(0, str(VENDOR / "vendor" / "paradee_hokkien"))
import hokkien_g2p as PH  # noqa: E402
import hokkien_layer as HL  # noqa: E402

word_dict, char_dict = {}, {}
_pref = {"白": 0, "": 1, "俗": 2, "替": 3, "文": 4}
for name in ["dict-twblg.json", "dict-twblg-ext.json"]:
    entries = json.loads((VENDOR / "data" / "hokkien" / name).read_text(encoding="utf-8"))
    for e in entries:
        title = e.get("title", "")
        if not title:
            continue
        for het in sorted(e.get("heteronyms", []), key=lambda h: _pref.get(h.get("reading") or "", 1)):
            trs = het.get("trs", "")
            if not trs:
                continue
            trs = " ".join(part.split("/")[0] for part in trs.split())
            target = char_dict if len(title) == 1 else word_dict
            target.setdefault(title, trs)
            break

for w, poj in PH.SG_EXCEPTIONS.items():
    if len(w) == 1:
        char_dict[w] = poj
    else:
        word_dict[w] = poj
char_dict["真"] = "tsin"
for k, v in HL.SG_EXTRA.items():
    (char_dict if len(k) == 1 else word_dict)[k] = v

dest = ROOT / "src" / "frontend-data" / "hokkien.json"
dest.write_text(json.dumps({"chars": char_dict, "words": word_dict}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("chars", len(char_dict), "words", len(word_dict), "bytes", dest.stat().st_size)
