// Cantonese (Hong Kong) frontend for the Yeeling HK / Yiklung HK voices.
// Port of frontend/cantonese_layer.py: Hanzi -> Jyutping (ToJyutping trie,
// greedy longest phrase match) -> IPA + tone tokens in the extended v1.1
// vocab (new tone ids 26/27/28 for tones 3/5/6), then local_layer rules.
// Simplified characters are converted per character with an s2hk map
// generated from OpenCC (the Python reference converts phrases; per-char
// conversion is the documented approximation). Unknown Han characters throw.
import cantoneseData from '../frontend-data/cantonese.json' with { type: 'json' };
import vocabV11 from '../frontend-data/vocab-v11.json' with { type: 'json' };
import { localize, ALL } from './local_layer.js';

export const VOCAB_CANTONESE = { ...vocabV11, '₃': 26, '₅': 27, '₆': 28 };
const TONE_TOK = { '1': '1', '2': '2', '3': '₃', '4': '3', '5': '₅', '6': '₆' };
const INITIALS = ['ng', 'gw', 'kw', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'w', 'z', 'c', 's', 'j'];
const INI = { b: 'p', p: 'pʰ', m: 'm', f: 'f', d: 't', t: 'tʰ', n: 'n', l: 'l', g: 'k', k: 'kʰ',
  ng: 'ŋ', h: 'h', gw: 'kw', kw: 'kʰw', w: 'w', z: 'ʦ', c: 'ʦʰ', s: 's', j: 'j' };
const NUC = [['aa', 'aː'], ['oe', 'œ'], ['eo', 'ø'], ['yu', 'y'], ['a', 'ɐ'], ['e', 'ɛ'], ['i', 'i'], ['o', 'ɔ'], ['u', 'u']];
const SPECIAL = { ing: 'ɪŋ', ik: 'ɪk', ung: 'ʊŋ', uk: 'ʊk', ei: 'ei', ou: 'ou', eoi: 'øy', oi: 'ɔy', ui: 'uy' };
const CODA = { i: 'i', u: 'u', m: 'm', n: 'n', ng: 'ŋ', p: 'p', t: 't', k: 'k', '': '' };
export const PUNCT_MAP_CANTONESE = { '，': ',', '、': ',', '。': '.', '！': '!', '？': '?', '；': ';', '：': ':', '…': '…' };

// Jyutping syllable (e.g. "nei5") -> [ipa_without_tone, tone_tok, syllable] or null.
export function syllable(j) {
  const m = /^([a-z]+)([1-6])$/.exec(String(j).toLowerCase());
  if (!m) return null;
  const [, s, tone] = m;
  const toneTok = TONE_TOK[tone];
  if (s === 'm' || s === 'ng') return [s === 'm' ? 'm' : 'ŋ', toneTok, s];
  const ini = INITIALS.find((i) => s.startsWith(i) && s.length > i.length) || '';
  const fin = s.slice(ini.length);
  let rime;
  if (Object.hasOwn(SPECIAL, fin)) {
    rime = SPECIAL[fin];
  } else {
    const nuc = NUC.find(([k]) => fin.startsWith(k));
    if (!nuc) return null;
    const cod = fin.slice(nuc[0].length);
    if (!Object.hasOwn(CODA, cod)) return null;
    rime = nuc[1] + CODA[cod];
  }
  return [(INI[ini] || '') + rime, toneTok, s];
}

export function createCantoneseFrontend() {
  const wordDict = cantoneseData.words;
  const charDict = cantoneseData.chars;
  const s2hk = cantoneseData.s2hk || {};
  const maxWord = Math.max(1, ...Object.keys(wordDict).map((w) => [...w].length));
  const toTraditional = (text) => [...String(text)].map((c) => s2hk[c] || c).join('');

  function segment(text) {
    const out = [];
    const chars = [...toTraditional(text)];
    let i = 0;
    while (i < chars.length) {
      const ch = chars[i];
      if (/\s/u.test(ch) || /\p{P}/u.test(ch)) { i++; continue; }
      let hit = null;
      const maxL = Math.min(maxWord, chars.length - i);
      for (let L = maxL; L >= 1; L--) {
        const w = chars.slice(i, i + L).join('');
        if (Object.hasOwn(wordDict, w)) { hit = [w, wordDict[w]]; break; }
      }
      if (!hit && Object.hasOwn(charDict, ch)) hit = [ch, charDict[ch]];
      if (!hit && /[A-Za-z0-9]/.test(ch)) {
        // Reference drops non-Han letters entirely (no vocab entry for them).
        let j = i;
        while (j < chars.length && /[A-Za-z0-9]/.test(chars[j])) j++;
        i = j;
        continue;
      }
      if (!hit) return { syllables: null, unk: ch };
      out.push(...hit[1].split(/\s+/).filter(Boolean));
      i += [...hit[0]].length;
    }
    return { syllables: out, unk: null };
  }

  function syllablesJyutping(text) {
    const r = segment(text);
    if (r.syllables) return r.syllables;
    throw new Error(`unknown Cantonese character: ${r.unk}`);
  }

  function units(text) {
    const out = [];
    for (const part of String(text).split(/([，。！？、,.!?；;：:…\s]+)/u)) {
      if (!part) continue;
      if (/^[，。！？、,.!?；;：:…\s]+$/u.test(part)) {
        const p = part.trim();
        out.push([p ? [...p][0] : ' ', null, null, null]);
        continue;
      }
      for (const s of syllablesJyutping(part)) {
        const r = syllable(s);
        if (r === null) throw new Error(`unknown Cantonese syllable: ${s}`);
        out.push([s, r[0], r[1], r[2]]);
      }
    }
    return out;
  }

  function idsForText(text) {
    const V = VOCAB_CANTONESE;
    const ids = [0], lang = [0];
    let prev = '';
    for (const [ch, ipa, tt] of units(text)) {
      if (ipa === null) {
        const p = Object.hasOwn(PUNCT_MAP_CANTONESE, ch) ? PUNCT_MAP_CANTONESE[ch] : (',.!?;:'.includes(ch) ? ch : '');
        if (Object.hasOwn(V, p)) { ids.push(V[p]); lang.push(0); prev = p; }
        continue;
      }
      if (ids.length > 1 && !',.!?;:'.includes(prev)) { ids.push(V['/']); lang.push(0); }
      for (const c of ipa + tt) { ids.push(V[c]); lang.push(3); prev = c; }
    }
    ids.push(0); lang.push(0);
    const [locIds] = localize(ids, lang, ALL);
    return locIds;
  }

  return {
    units,
    ids(text) {
      const parts = String(text || '').split(/(?<=[.!?…。！？])\s+/u).map((s) => s.trim()).filter(Boolean);
      const out = [];
      for (const part of parts.length ? parts : ['']) {
        const ids = idsForText(part);
        if (ids.length > 2) out.push(ids.slice(0, 512));
      }
      return out;
    },
  };
}
