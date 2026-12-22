#!/usr/bin/env python3
"""Extract compact Mandarin data for the JS frontend from the Python
environment's pypinyin (char + word pronunciations, tone3) and jieba
(word list by frequency). Output: src/frontend-data/zh.json
Run with the Kuih venv python (has jieba + pypinyin installed)."""
import json, os, re, sys
from pathlib import Path

import jieba
from pypinyin import lazy_pinyin
from pypinyin.pinyin_dict import pinyin_dict

chars = {}
for ch, readings in pinyin_dict.items():
    vals = readings.split(",") if isinstance(readings, str) else list(readings)
    vals = [v.strip() for v in vals if v.strip()]
    if vals:
        chars[ch] = vals

dict_path = os.path.join(os.path.dirname(jieba.__file__), "dict.txt")
words = []
for line in open(dict_path, encoding="utf-8"):
    parts = line.split()
    if len(parts) >= 2 and len(parts[0]) >= 2:
        try:
            freq = int(parts[1])
        except ValueError:
            continue
        words.append((freq, parts[0]))
words.sort(reverse=True)
top = [w for _, w in words[:40000]]

word_map = {}
for w in top:
    syl = lazy_pinyin(w)
    if len(syl) == len(w) and all(re.fullmatch(r"[a-zv:]+[1-5]", s) for s in syl):
        word_map[w] = " ".join(syl)

dest = Path(__file__).resolve().parent.parent / "src" / "frontend-data" / "zh.json"
dest.write_text(json.dumps({"chars": chars, "words": word_map}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("chars", len(chars), "words", len(word_map), "bytes", dest.stat().st_size)
