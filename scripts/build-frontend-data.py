#!/usr/bin/env python3
"""Build src/frontend-data/*.json assets from the Python Kuih frontend in
../kuih-tts-js/vendor (yana-2m base + yashini-2m Tamil lexicon).
Usage: python scripts/build-frontend-data.py [vendor-dir]
"""
import json, sys
from pathlib import Path

vendor = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent.parent / "kuih-tts-js" / "vendor"
base = vendor / "yana-2m" / "frontend"
dest = Path(__file__).resolve().parent.parent / "src" / "frontend-data"
dest.mkdir(parents=True, exist_ok=True)

def dump(name, obj):
    p = dest / name
    p.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(name, p.stat().st_size)

# token -> id vocab (final input_ids space)
dump("vocab.json", json.loads((base / "vendor" / "vocab.json").read_text(encoding="utf-8")))
# accent/sponge map: keep only the map itself
accent = json.loads((base / "data" / "accent_map_B.json").read_text(encoding="utf-8"))
dump("accent.json", accent.get("map", accent))
# BM word list + ambiguous set (pronunciations come from the Malay G2P rules)
dump("bm-words.json", [ln.strip() for ln in (base / "data" / "bm_lexicon.txt").read_text(encoding="utf-8").splitlines() if ln.strip()])
dump("bm-ambiguous.json", [ln.strip() for ln in (base / "data" / "bm_ambiguous.txt").read_text(encoding="utf-8").splitlines() if ln.strip()])
# English lexicons shipped with the Python frontend
for src, name in [("lexicon_en.json", "lexicon-en.json"), ("lexicon_e.json", "lexicon-e.json"),
                  ("lexicon_exceptions.json", "lexicon-exceptions.json")]:
    dump(name, json.loads((base / "vendor" / src).read_text(encoding="utf-8")))
# Tamil romanized word list (Yashini/Yogeshan frontends)
tamil = vendor / "yashini-2m" / "frontend" / "data" / "tamil_lexicon.txt"
words = [ln.strip() for ln in tamil.read_text(encoding="utf-8").splitlines() if ln.strip() and not ln.startswith("#")]
dump("tamil-words.json", words)
print("done")
