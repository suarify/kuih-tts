#!/usr/bin/env python3
"""Build compact Mandarin G2P data for src/g2p/zh.js.

Run with the Kuih Python venv (has jieba, pypinyin and misaki installed):
  C:\\workspace\\kuih-tts-js\\.venv\\Scripts\\python.exe scripts/build-zh-data.py [TOP_MULTI]

Emits src/frontend-data/zh.json containing:
  s - unique [initial, finals_tone3] syllable pairs (index encoded in base64 pairs)
  c - char -> encoded first reading (pypinyin.pinyin_dict, with 地 -> de,di4)
  p - phrase -> encoded syllables (pypinyin PHRASES_DICT + misaki overrides)
  d - [word, freq, posIndex] from jieba dict.txt (all single chars + top N multi-char words)
  k - POS tag table
  cpos - char -> fallback POS tag index derived from jieba's HMM emission table

pypinyin_dict.phrase_pinyin_data.large_pinyin.load() is monkey-patched to a
no-op to match Kuih's rojak_g2p (which does not load large phrase data).
"""
import importlib.util
import json
import os
import re
import sys
from pathlib import Path

import jieba
from pypinyin import load_phrases_dict, load_single_dict
from pypinyin.core import PHRASES_DICT, PINYIN_DICT
from pypinyin.style._tone_convert import to_finals_tone3
from pypinyin.style._utils import get_initials
from pypinyin_dict.phrase_pinyin_data import large_pinyin

# Kuih's rojak uses a no-op shim for large_pinyin.load().
large_pinyin.load = lambda: None

from misaki.zh_frontend import ZHFrontend  # noqa: E402

TOP_MULTI = int(sys.argv[1]) if len(sys.argv) > 1 else 55000
ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-'


def to_if(py):
    """Exact equivalent of pypinyin INITIALS + FINALS_TONE3 with neutral_tone_with_five."""
    ini = get_initials(py, strict=True)
    fin = to_finals_tone3(py, strict=True, v_to_u=False, neutral_tone_with_five=True)
    if fin and not re.search(r'\d', fin):
        fin += '5'
    return ini, fin


def decode_phrase(code, sylls):
    return [x for j in range(0, len(code), 2)
            for x in sylls[ALPHA.index(code[j]) * 64 + ALPHA.index(code[j + 1])]]


def main():
    # Apply the exact overrides used by misaki's ZHFrontend._init_pypinyin().
    fe = ZHFrontend()
    load_phrases_dict(fe.phrases_dict)
    load_single_dict({ord('地'): 'de,di4'})

    # Syllable pool shared by chars and phrases.
    sylls = []
    sidx = {}

    def enc(ini, fin):
        key = (ini, fin)
        k = sidx.get(key)
        if k is None:
            k = len(sylls)
            sidx[key] = k
            sylls.append([ini, fin])
        if k >= 64 * 64:
            raise RuntimeError('syllable pool exceeds base64^2')
        return ALPHA[k >> 6] + ALPHA[k & 63]

    def enc_py(py):
        return enc(*to_if(py))

    # Phrase dictionary (without large_pinyin).
    phrases = {}
    for phrase, pys in PHRASES_DICT.items():
        if len(phrase) != len(pys):
            continue
        phrases[phrase] = ''.join(enc_py(p[0]) for p in pys)

    # Verify our precomputed conversion against pypinyin's own lazy_pinyin.
    from pypinyin import lazy_pinyin, Style
    import itertools
    for phrase in itertools.islice(PHRASES_DICT, 0, None, 7):
        want_i = lazy_pinyin(phrase, neutral_tone_with_five=True, style=Style.INITIALS)
        want_f = lazy_pinyin(phrase, neutral_tone_with_five=True, style=Style.FINALS_TONE3)
        got = decode_phrase(phrases[phrase], sylls)
        want = [x for pair in zip(want_i, want_f) for x in pair]
        assert got == want, (phrase, got, want)

    # Single-character readings (first reading only, as lazy_pinyin uses heteronym=False).
    # Restrict to CJK Unified Ideographs (0x4E00-0x9FFF) plus chars used in phrases.
    needed = {ch for phrase in PHRASES_DICT for ch in phrase}
    chars = {}
    for cp, readings in PINYIN_DICT.items():
        if not (0x4E00 <= cp <= 0x9FFF or cp in needed):
            continue
        first = readings.split(',')[0].strip()
        if first:
            chars[chr(cp)] = enc_py(first)
    for ch in needed:
        if ch not in chars:
            chars[ch] = enc_py('a1')
    print('pypinyin verification passed')

    # Phrases whose syllables are identical to the per-char readings cannot
    # affect pypinyin's output; drop them (large_pinyin is not loaded either).
    pruned = {}
    for ph, code in phrases.items():
        if len(ph) * 2 != len(code):
            continue
        if all(chars[ch] == code[2 * i:2 * i + 2] for i, ch in enumerate(ph)):
            continue
        pruned[ph] = code
    phrases = pruned

    # jieba dict.txt: [word, freq, pos] for all single chars + top N multi-char words.
    dict_path = os.path.join(os.path.dirname(jieba.__file__), 'dict.txt')
    singles = []
    multis = []
    all_words = {}
    tags = []
    tidx = {}
    def tag_idx(pos):
        if pos not in tidx:
            tidx[pos] = len(tags)
            tags.append(pos)
        return tidx[pos]
    for line in open(dict_path, encoding='utf-8'):
        parts = line.split()
        if len(parts) < 3:
            continue
        word, freq, pos = parts[0], int(parts[1]), parts[2]
        all_words[word] = (freq, pos)
        pi = tag_idx(pos)
        if len(word) == 1:
            singles.append([word, freq, pi])
        else:
            multis.append([freq, word, pi])
    multis.sort(key=lambda x: x[0], reverse=True)
    entries = singles + [[w, freq, pi] for freq, w, pi in multis[:TOP_MULTI]]

    # Also include meaningful pypinyin phrase entries (polyphonic words) in the
    # segmentation dictionary; they are real words even when rare in dict.txt.
    have = {e[0] for e in entries}
    for phrase in phrases:
        if phrase in have or len(phrase) < 2:
            continue
        freq, pos = all_words.get(phrase, (12, 'n'))
        entries.append([phrase, freq, tag_idx(pos)])
        have.add(phrase)

    # Compact fallback char->POS from jieba's HMM emission probabilities.
    d = os.path.join(os.path.dirname(jieba.posseg.__file__), 'prob_emit.py')
    spec = importlib.util.spec_from_file_location('prob_emit_data', d)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    best = {}
    for (state, tag), table in mod.P.items():
        for ch, prob in table.items():
            score = prob + (0.25 if state == 'S' else 0.0)
            if ch not in best or score > best[ch][0]:
                best[ch] = (score, tag)
    cpos = {}
    for ch, (_, tag) in best.items():
        if ch not in chars:
            continue
        if tag not in tidx:
            tidx[tag] = len(tags)
            tags.append(tag)
        cpos[ch] = tidx[tag]

    data = {
        's': sylls,
        'c': chars,
        'p': phrases,
        'd': entries,
        'k': tags,
        'cpos': cpos,
    }
    dest = Path(__file__).resolve().parent.parent / 'src' / 'frontend-data' / 'zh.json'
    dest.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('chars', len(chars), 'phrases', len(phrases), 'syllables', len(sylls),
          'dict', len(entries), 'cpos', len(cpos), 'tags', len(tags),
          'bytes', dest.stat().st_size)


if __name__ == '__main__':
    main()
