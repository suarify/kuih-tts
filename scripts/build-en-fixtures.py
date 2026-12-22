#!/usr/bin/env python3
"""Generate test/en-fixtures.json from Python misaki.en.G2P + rojak_g2p.en_known.
Run with C:\\workspace\\kuih-tts-js\\.venv\\Scripts\\python.exe
"""
import json
from pathlib import Path
from misaki import en

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / "test" / "en-fixtures.json"

# 60 common English words / inflections / special cases present in misaki's US lexicon
WORDS = """hello world the a an to in of and is are was were be been being I you we they he she it my your our their
this that these those dog dogs cat cats walked walking runs running played playing play hope hoping hoped make making
made take taken give given computer phone water coffee money time people please thank sorry yes no good morning friend
name what where when why how nation question music family tomorrow today yesterday beautiful important different
exercise information sushi pizza burger biryani""".split()

OVERRIDES = [
    "[shopee](/ʃˈɑpi/)",
    "[foo](/fˈu/)",
    "[I](/aI/)",
    "hello [shopee](/ʃˈɑpi/) world",
    "[I](/aI/) love [you](/ju/)",
    "[blorptastic](/blˈɔɹptˌæstɪk/)",
]

# rojak_g2p.en_known candidate generation (yana-2m/frontend/rojak_g2p.py:311-340)
def make_en_known(golds, silvers):
    cache = {}
    def en_known(w):
        if w in cache:
            return cache[w]
        def hit(x):
            return x in golds or x in silvers
        cands = [w]
        def dbl(x):
            return [x[:-1]] if len(x) >= 3 and x[-1] == x[-2] else []
        if w.endswith("s") and len(w) > 3:
            cands += [w[:-2], w[:-1]] if w.endswith("es") else [w[:-1]]
        if w.endswith("ed") and len(w) > 4:
            st = w[:-2]
            cands += [st, st + "e"] + dbl(st)
        if w.endswith("ing") and len(w) > 5:
            st = w[:-3]
            cands += [st, st + "e"] + dbl(st)
        if w.endswith("ly") and len(w) > 4:
            cands += [w[:-2]]
        if w.endswith("er") and len(w) > 4:
            st = w[:-2]
            cands += [st, st + "e"] + dbl(st)
        if w.endswith("'s") or w.endswith("’s"):
            cands += [w[:-2]]
        r = any(hit(x) for x in cands if x)
        cache[w] = r
        return r
    return en_known

def main():
    g = en.G2P(british=False, fallback=None)
    known = make_en_known(g.lexicon.golds, g.lexicon.silvers)

    def run(src, expect_known=True):
        ps, toks = g(src)
        return {
            "input": src,
            "phonemes": ps,
            "tokens": [{"text": t.text, "phonemes": t.phonemes} for t in toks],
            "known": known(src) if expect_known else None,
        }

    words = [run(w) for w in WORDS]
    overrides = [run(s, False) for s in OVERRIDES]
    known_checks = {w: known(w) for w in [
        "hello", "running", "walked", "dogs", "boxes", "cities", "happily", "teacher",
        "baked", "stopped", "making", "hoped", "cat's", "programming", "quickly",
        "zzzplorp", "blorptastic", "kuihify", "shopee", "lazada", "facebook",
    ]}
    oov = ["blorptastic", "kuihify", "zzzplorp", "florpify", "quuxosphere"]

    out = {
        "source": "misaki.en.G2P(british=False, fallback=None), US gold/silver grown lexicons",
        "words": words,
        "overrides": overrides,
        "known_checks": known_checks,
        "oov": oov,
    }
    DEST.parent.mkdir(parents=True, exist_ok=True)
    DEST.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"words={len(words)} overrides={len(overrides)} known_checks={len(known_checks)} -> {DEST}")

if __name__ == "__main__":
    main()
