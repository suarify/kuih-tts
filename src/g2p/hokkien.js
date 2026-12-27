// Singapore/Malaysian Hokkien frontend for Yeelian (pure Hokkien, Hanzi input).
// Port of hokkien_layer.py + the vendored paradee_hokkien lookup:
// Hanzi -> Tai-lo syllables (MoE dictionary data, CC BY-SA) -> IPA + tone tokens
// in the extended v1.1 vocab (new tone ids 26/27/28), then local_layer rules.
import hokkienData from '../frontend-data/hokkien.json' with { type: 'json' };
import vocabV11 from '../frontend-data/vocab-v11.json' with { type: 'json' };
import { localize, ALL } from './local_layer.js';

export const VOCAB_HOKKIEN = { ...vocabV11, '₄': 26, '₇': 27, '₈': 28 };
const TONE_TOK = { '1': '1', '2': '4', '3': '3', '5': '2', '4': '₄', '7': '₇', '8': '₈', '9': '2', '6': '2' };
const INITIALS = ['tsh', 'ph', 'th', 'kh', 'ng', 'ts', 'p', 'b', 't', 'k', 'g', 'h', 's', 'j', 'l', 'm', 'n'];
const INI = { p: 'p', ph: 'pʰ', b: 'b', t: 't', th: 'tʰ', k: 'k', kh: 'kʰ', g: 'ɡ', h: 'h',
  s: 's', ts: 'ʦ', tsh: 'ʦʰ', j: 'ʣ', l: 'l', m: 'm', n: 'n', ng: 'ŋ' };
const PAL = { s: 'ɕ', ts: 'ʨ', tsh: 'ʨʰ', j: 'ʥ' };
const MARK_TONE = { '́': '2', '̀': '3', '̂': '5', '̄': '7', '̍': '8', '̌': '6', '̆': '9' };
const VOW = { a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', oo: 'ɔ' };
const NAS = '̃';
export const PUNCT_MAP_HOKKIEN = { '，': ',', '、': ',', '。': '.', '！': '!', '？': '?', '；': ';', '：': ':', '…': '…' };

const isCombining = (c) => c !== '͘' && /[\p{Mn}\p{Me}]/u.test(c);

// Tai-lo/POJ syllable -> [ipa_without_tone, tone_tok, letters] or null.
export function syllable(s) {
  const nfd = String(s).toLowerCase().normalize('NFD');
  let tone = null;
  for (const c of nfd) if (Object.hasOwn(MARK_TONE, c)) tone = MARK_TONE[c];
  let base = [...nfd].filter((c) => !isCombining(c)).join('').normalize('NFC');
  base = base.replaceAll('o͘', 'oo').replaceAll('ch', 'ts').replaceAll('tsh', 'tsh');
  base = base.replace(/[^a-z]/g, '');
  if (!base) return null;
  const letters = base;
  let nas = false;
  if (base.includes('nn') && !base.endsWith('nn') && base.endsWith('nnh')) {
    base = base.replaceAll('nnh', 'h'); nas = true;
  } else if (base.endsWith('nn')) {
    base = base.slice(0, -2); nas = true;
  }
  const ini = INITIALS.find((c) => base.startsWith(c)) || '';
  let rest = base.slice(ini.length);
  if (rest === '' && (ini === 'm' || ini === 'ng')) {
    const ipa = ini === 'm' ? 'm' : 'ŋ';
    if (tone === null) tone = '1';
    return [ipa, TONE_TOK[tone], letters];
  }
  let coda = '';
  for (const cd of ['ng', 'm', 'n', 'p', 't', 'k', 'h']) {
    if (rest.endsWith(cd) && rest.length > cd.length) { rest = rest.slice(0, -cd.length); coda = cd; break; }
  }
  if (rest.endsWith('ng') && !coda) { rest = ''; coda = 'ng'; }
  if (tone === null) tone = ['p', 't', 'k', 'h'].includes(coda) ? '4' : '1';
  rest = rest.replaceAll('ir', 'u').replaceAll('er', 'e');
  if (rest === 'i' && (coda === 'ng' || coda === 'k')) rest = 'e';
  const iniIpa = Object.hasOwn(PAL, ini) && rest.startsWith('i') ? PAL[ini] : (INI[ini] || '');
  const v = [];
  let i = 0;
  while (i < rest.length) {
    if (rest.slice(i, i + 2) === 'oo') { v.push('ɔ'); i += 2; }
    else if (Object.hasOwn(VOW, rest[i])) { v.push(VOW[rest[i]]); i++; }
    else return null;
  }
  let nuc, cod = coda;
  if (!v.length && coda === 'ng') { nuc = 'ŋ'; cod = ''; }
  else if (!v.length && coda === 'm') { nuc = 'm'; cod = ''; }
  else if (!v.length) return null;
  else nuc = v.join('') + (nas ? NAS : '');
  const codIpa = cod === 'ng' ? 'ŋ' : cod === 'h' ? 'ʔ' : cod;
  return [iniIpa + nuc + codIpa, TONE_TOK[tone], letters];
}

export function createHokkienFrontend() {
  const wordDict = hokkienData.words;
  const charDict = hokkienData.chars;
  const maxWord = Math.max(1, ...Object.keys(wordDict).map((w) => [...w].length));

  function segment(text) {
    const out = [];
    const chars = [...text];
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
        let j = i;
        while (j < chars.length && /[A-Za-z0-9]/.test(chars[j])) j++;
        out.push(chars.slice(i, j).join(''));
        i = j;
        continue;
      }
      if (!hit) return { syllables: null, unk: ch };
      out.push(...hit[1].replaceAll('-', ' ').split(/\s+/).filter(Boolean));
      i += [...hit[0]].length;
    }
    return { syllables: out, unk: null };
  }

  function syllablesPoj(text) {
    const r = segment(text);
    if (r.syllables) return r.syllables;
    throw new Error(`unknown Hokkien character: ${r.unk}`);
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
      for (const s of syllablesPoj(part)) {
        const r = syllable(s);
        if (r === null) throw new Error(`unknown Hokkien syllable: ${s}`);
        out.push([s, r[0], r[1], r[2]]);
      }
    }
    return out;
  }

  function idsForText(text) {
    const V = VOCAB_HOKKIEN;
    const ids = [0], lang = [0];
    let prev = '';
    for (const [ch, ipa, tt] of units(text)) {
      if (ipa === null) {
        const p = Object.hasOwn(PUNCT_MAP_HOKKIEN, ch) ? PUNCT_MAP_HOKKIEN[ch] : (',.!?;:'.includes(ch) ? ch : '');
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
