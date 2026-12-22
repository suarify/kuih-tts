#!/usr/bin/env python3
"""Build src/g2p/en-lexicon.json from misaki's US gold/silver lexicons plus
Kuih's vendor English loanword overrides.

Source JSON structures (misaki 0.9.4, US):
  us_gold.json   : { word: "<phonemes>" | {"DEFAULT": "<phonemes>", "<POS>": "<phonemes>"|null, ...} }
  us_silver.json : { word: "<phonemes>" }
Values are already in misaki's US_VOCAB alphabet. Only words and pronunciation
strings are kept (no metadata); None POS values are dropped and single-valued
POS dicts collapse to a plain string. Titlecase/lowercase variant generation
(misaki's Lexicon.grow_dictionary) is done at load time in JS.

Usage:
  python scripts/build-en-lexicon.py [misaki-data-dir] [vendor-lexicon-en.json]
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_MISAKI_DATA = ROOT.parent / "kuih-tts-js" / ".venv" / "Lib" / "site-packages" / "misaki" / "data"
DEFAULT_VENDOR_EN = ROOT / "src" / "frontend-data" / "lexicon-en.json"
DEST = ROOT / "src" / "g2p" / "en-lexicon.json"


def compact_value(v):
    """Drop None POS entries; collapse to a string when all POS agree."""
    if isinstance(v, str):
        return v
    if not isinstance(v, dict):
        raise ValueError(f"unexpected lexicon value: {v!r}")
    nz = {k: x for k, x in v.items() if x is not None}
    if not nz:
        return None
    if "DEFAULT" not in nz:
        raise ValueError(f"missing DEFAULT in POS dict: {v!r}")
    if len(set(nz.values())) == 1:
        return nz["DEFAULT"]
    return nz


def main():
    data_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_MISAKI_DATA
    vendor_en = Path(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_VENDOR_EN

    gold_src = json.loads((data_dir / "us_gold.json").read_text(encoding="utf-8"))
    silver_src = json.loads((data_dir / "us_silver.json").read_text(encoding="utf-8"))

    golds = {}
    for k, v in gold_src.items():
        cv = compact_value(v)
        if cv is not None:
            golds[k] = cv

    silvers = {k: v for k, v in silver_src.items() if isinstance(v, str)}

    # Kuih's 433 curated English loan IPA entries: most already in gold/silver
    # (including case-grown variants). Keep only genuinely absent words so
    # misaki's pronunciations are never altered.
    def grown_keys(d):
        keys = set(d)
        for k in d:
            if len(k) < 2:
                continue
            lower = k.lower()
            if k == lower:
                cap = lower[0].upper() + lower[1:]
                if k != cap:
                    keys.add(cap)
            elif k == lower[0].upper() + lower[1:]:
                keys.add(lower)
        return keys

    known_keys = grown_keys(golds) | grown_keys(silvers)
    locals_map = {}
    if vendor_en.exists():
        vendor = json.loads(vendor_en.read_text(encoding="utf-8"))
        locals_map = {k: v for k, v in vendor.items() if k not in known_keys}

    out = {"golds": golds, "silvers": silvers, "locals": locals_map}
    DEST.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    DEST.write_text(text, encoding="utf-8")
    print(f"golds={len(golds)} silvers={len(silvers)} locals={len(locals_map)} "
          f"bytes={len(text.encode('utf-8'))} -> {DEST}")


if __name__ == "__main__":
    main()
