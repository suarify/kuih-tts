// English G2P for Kuih TTS (US / misaki alphabet), stdlib JS only.
//
// Port of the single-word paths of misaki.en.G2P(british=False, fallback=None)
// (Apache-2.0, https://github.com/hexgrad/misaki):
//   - grown gold/silver lexicons from us_gold.json + us_silver.json
//   - Lexicon special cases, POS lookup, stress rules and -s/-ed/-ing stemming
//   - LINK_REGEX bracket overrides: [word](/phonemes/)
//   - rule-based letter-to-sound OOV fallback (no spaCy / num2words / regex pkg)
//
// Usage:
//   import { createEnG2P } from './g2p/en.js';
//   const en = createEnG2P();
//   en.known('running');                        // true
//   en.phonemize('hello');                      // { phonemes: 'həlˈO', tokens: [...] }
//   en.phonemize('[shopee](/ʃˈɑpi/)');         // override
//
// Lexicon asset built by scripts/build-en-lexicon.py.

import lexiconData from './en-lexicon.json' with { type: 'json' };

export const LINK_REGEX = /\[([^\]]+)\]\(([^)]*)\)/g;
export const US_VOCAB = new Set('AIOWYbdfhijklmnpstuvwzæðŋɑɔəɛɜɡɪɹɾʃʊʌʒʤʧˈˌθᵊᵻʔ');

const PRIMARY = 'ˈ';
const SECONDARY = 'ˌ';
const STRESSES = 'ˌˈ';
const VOWELS = new Set('AIOQWYaiuæɑɒɔəɛɜɪʊʌᵻ');
const US_TAUS = new Set('AIOWYiuæɑəɛɪɹʊʌ');
const PUNCTS = new Set(';:,.!?—…"“”');
const SYMBOLS = { '%': 'percent', '&': 'and', '+': 'plus', '@': 'at' };
const ADD_SYMBOLS = { '.': 'dot', '/': 'slash' };
const ASCII_LETTER_RE = /^[A-Za-z]+$/;

function isAlpha(c) {
  return typeof c === 'string' && ASCII_LETTER_RE.test(c);
}
function hasLexiconOrds(word) {
  for (let i = 0; i < word.length; i++) {
    const o = word.charCodeAt(i);
    if (o === 39 || o === 45 || (o >= 65 && o <= 90) || (o >= 97 && o <= 122)) continue;
    return false;
  }
  return true;
}
function capOfLower(lower) {
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
function hasStress(ps) {
  return ps.includes(PRIMARY) || ps.includes(SECONDARY);
}
function hasVowel(ps) {
  for (const c of ps) if (VOWELS.has(c)) return true;
  return false;
}
// misaki.en.apply_stress
function restress(ps) {
  const ips = [...ps].map((p, i) => [i, p]);
  const stresses = new Map();
  for (let i = 0; i < ips.length; i++) {
    if (!STRESSES.includes(ips[i][1])) continue;
    for (let j = i; j < ips.length; j++) {
      if (VOWELS.has(ips[j][1])) { stresses.set(i, j - 0.5); break; }
    }
  }
  return ips
    .map(([i, p], k) => (stresses.has(k) ? [stresses.get(k), p] : [i, p]))
    .sort((a, b) => a[0] - b[0])
    .map((x) => x[1])
    .join('');
}

export function applyStress(ps, stress) {
  if (ps == null || stress == null) return ps;
  if (stress < -1) return ps.replaceAll(PRIMARY, '').replaceAll(SECONDARY, '');
  if (stress === -1 || ((stress === 0 || stress === -0.5) && ps.includes(PRIMARY))) {
    return ps.replaceAll(SECONDARY, '').replaceAll(PRIMARY, SECONDARY);
  }
  if ((stress === 0 || stress === 0.5 || stress === 1) && !hasStress(ps)) {
    if (!hasVowel(ps)) return ps;
    return restress(SECONDARY + ps);
  }
  if (stress >= 1 && !ps.includes(PRIMARY) && ps.includes(SECONDARY)) {
    return ps.replaceAll(SECONDARY, PRIMARY);
  }
  if (stress > 1 && !hasStress(ps)) {
    if (!hasVowel(ps)) return ps;
    return restress(PRIMARY + ps);
  }
  return ps;
}

// misaki.en.Lexicon.grow_dictionary: add case variants of dictionary keys
function growDictionary(src) {
  const out = Object.create(null);
  for (const k of Object.keys(src)) {
    if (k.length < 2) continue;
    const lower = k.toLowerCase();
    if (k === lower) {
      const cap = capOfLower(lower);
      if (k !== cap) out[cap] = src[k];
    } else if (k === capOfLower(lower)) {
      out[lower] = src[k];
    }
  }
  return Object.assign(out, src);
}

function parentTag(tag) {
  if (tag == null) return tag;
  if (tag.startsWith('VB')) return 'VERB';
  if (tag.startsWith('NN')) return 'NOUN';
  if (tag.startsWith('ADV') || tag.startsWith('RB')) return 'ADV';
  if (tag.startsWith('ADJ') || tag.startsWith('JJ')) return 'ADJ';
  return tag;
}

const SIBILANT = new Set('szʃʒʧʤ');
const VOICED_END = new Set('bdɡvzðʒʤlmnrɹ');

// ---------------------------------------------------------------------------
// Rule-based OOV letter-to-sound fallback (US_VOCAB alphabet + stress marks)
// ---------------------------------------------------------------------------
const LONG_VOWEL = { a: 'A', e: 'i', i: 'I', o: 'O', u: 'u', y: 'I' };
const SHORT_VOWEL = { a: 'æ', e: 'ɛ', i: 'ɪ', o: 'ɑ', u: 'ʌ', y: 'ɪ' };
const CONS = {
  b: 'b', d: 'd', f: 'f', h: 'h', j: 'ʤ', k: 'k', l: 'l', m: 'm', n: 'n',
  p: 'p', r: 'ɹ', t: 't', v: 'v', w: 'w', z: 'z',
};
const LETTER_NAMES = {
  a: 'ˈA', b: 'bˈi', c: 'sˈi', d: 'dˈi', e: 'ˈi', f: 'ˈɛf', g: 'ʤˈi',
  h: 'ˈAʧ', i: 'ˈI', j: 'ʤˈA', k: 'kˈA', l: 'ˈɛl', m: 'ˈɛm', n: 'ˈɛn',
  o: 'ˈO', p: 'pˈi', q: 'kjˈu', r: 'ˈɑɹ', s: 'ˈɛs', t: 'tˈi', u: 'jˈu',
  v: 'vˈi', w: 'dˈʌbəljˌu', x: 'ˈɛks', y: 'wˈI', z: 'zˈɛd',
};
const TH_VOICED = /^(?:the|this|that|these|those|they|them|their|then|there|thus|though|with|mother|father|brother|other|another|either|neither|weather|together|smooth)$/i;

function charIn(chars, ch) {
  return !!ch && chars.includes(ch);
}
function emit(parts, ph, group, isVowel = false) {
  if (!ph) return;
  parts.push({ ph, g: group, vowel: isVowel });
}
function prevPh(parts) {
  return parts.length ? parts[parts.length - 1].ph : '';
}
function lastChar(s) {
  return s ? s[s.length - 1] : '';
}

function ltsFallback(raw) {
  const w = raw.replace(/[‘’]/g, "'");
  const lower = w.toLowerCase();
  if (!lower) return '';

  // Acronym / single letter: spell out (mirrors misaki's get_NNP letter naming).
  if (lower.length <= 4 && /^[a-z]+$/.test(lower) && w === w.toUpperCase() && lower.length > 1) {
    return [...lower].map((c) => LETTER_NAMES[c].replaceAll(SECONDARY, '')).join('').replace(/(?<=.)ˈ/g, '');
  }
  if (lower.length === 1 && /^[a-z]$/.test(lower)) return LETTER_NAMES[lower].replaceAll(SECONDARY, '');

  // Possessive / contractions.
  if (lower.endsWith("'s")) return ltsFallback(lower.slice(0, -2)) + (afterSibilantOrVoiced(lower.slice(0, -2)) ? 'ᵻz' : 's');
  if (lower.endsWith("'")) return ltsFallback(lower.slice(0, -1));
  if (lower.endsWith("n't")) return ltsFallback(lower.slice(0, -3)) + 'nt';
  if (lower.endsWith("'re")) return ltsFallback(lower.slice(0, -3)) + 'ɹ';
  if (lower.endsWith("'ve")) return ltsFallback(lower.slice(0, -3)) + 'v';
  if (lower.endsWith("'ll")) return ltsFallback(lower.slice(0, -3)) + 'l';
  if (lower.endsWith("'d")) return ltsFallback(lower.slice(0, -2)) + 'd';
  if (lower.endsWith("'m")) return ltsFallback(lower.slice(0, -2)) + 'm';

  // Only keep ASCII letters for the letter-to-sound scan.
  const s = lower.replace(/[^a-z]/g, '');
  if (!s) return lower;

  // Count vowel groups (y counts as a vowel except word-initially).
  const groups = [];
  let g = -1;
  let inVowel = false;
  for (let i = 0; i < s.length; i++) {
    const v = 'aeiou'.includes(s[i]) || (s[i] === 'y' && i > 0);
    if (v && !inVowel) { g++; inVowel = true; }
    if (!v) inVowel = false;
    groups[i] = g;
  }
  const G = g + 1;
  const parts = [];
  let i = 0;
  const silentE = G > 1 && s.endsWith('e') && !/[aeiou]/.test(s[s.length - 2]);

  while (i < s.length) {
    const grp = Math.max(0, groups[i]);
    const rest = s.slice(i);
    const before = i > 0 ? s[i - 1] : '';
    const two = s.slice(i, i + 2);
    const three = s.slice(i, i + 3);
    const four = s.slice(i, i + 4);
    const five = s.slice(i, i + 5);
    const atEnd = i === s.length - 1;

    // Multi-letter suffixes / blends first.
    if (five === 'tious' || five === 'cious') { emit(parts, 'ʃəs', grp); i += 5; continue; }
    if (five === 'sious') { emit(parts, 'ʒəs', grp); i += 5; continue; }
    if (four === 'tion') { emit(parts, 'ʃən', grp); i += 4; continue; }
    if (four === 'sion') { emit(parts, ['s', 't'].includes(lastChar(parts.map((p) => p.ph).join(''))) ? 'ʃən' : 'ʒən', grp); i += 4; continue; }
    if (four === 'eigh') { emit(parts, 'eI', grp, true); i += 4; continue; }
    if (four === 'ough') {
      const ough = { through: 'u', though: 'O', thought: 'ɔ', bought: 'ɔ', brought: 'ɔ', tough: 'ʌ', rough: 'ʌ', enough: 'ʌ', cough: 'ɔf', dough: 'O' }[s];
      if (ough) { emit(parts, ough, grp, true); i += 4; continue; }
      emit(parts, 'ʌf', grp); i += 4; continue;
    }
    if (four === 'augh') { emit(parts, 'ɔ', grp, true); i += 4; continue; }

    if (three === 'tch') { emit(parts, 'ʧ', grp); i += 3; continue; }
    if (three === 'dge') { emit(parts, 'ʤ', grp); i += 3; continue; }
    if (three === 'sch') { emit(parts, 'sk', grp); i += 3; continue; }
    if (three === 'igh') { emit(parts, 'A', grp, true); i += 3; continue; }
    if (three === 'ear' && !/^[bcdfghjklmnpqrstvwxyz]+$/.test(rest)) {
      emit(parts, 'ɪɹ', grp, true); i += 3; continue;
    }
    if (three === 'air' || three === 'are') { emit(parts, 'ɛɹ', grp, true); i += 3; continue; }
    if (three === 'ire') { emit(parts, 'AIəɹ', grp, true); i += 3; continue; }
    if (three === 'ore') { emit(parts, 'ɔɹ', grp, true); i += 3; continue; }
    if (three === 'ure') { emit(parts, i === 0 ? 'jʊɹ' : 'əɹ', grp, true); i += 3; continue; }

    // Consonant digraphs.
    if (two === 'sh') { emit(parts, 'ʃ', grp); i += 2; continue; }
    if (two === 'ch') {
      emit(parts, /^(?:chr|chl|chm|chn|arch|tech|echo|chem|chir|chor)/.test(rest) || (i === 0 && /^ch[ry]/.test(rest)) ? 'k' : 'ʧ', grp);
      i += 2; continue;
    }
    if (two === 'th') {
      const voiced = TH_VOICED.test(s) || (i > 0 && i + 2 < s.length && 'aeiou'.includes(before) && 'aeiou'.includes(s[i + 2]) && !/^(?:math|eth|path|both|moth|cloth|tooth|teenth)/.test(s));
      emit(parts, voiced ? 'ð' : 'θ', grp); i += 2; continue;
    }
    if (two === 'ph') { emit(parts, 'f', grp); i += 2; continue; }
    if (two === 'wh') { emit(parts, /^who/.test(rest) ? 'h' : 'w', grp); i += 2; continue; }
    if (two === 'gh') { emit(parts, i === 0 ? 'ɡ' : '', grp); i += 2; continue; }
    if (two === 'ng') { emit(parts, 'ŋ', grp); i += 2; continue; }
    if (two === 'nk') { emit(parts, 'ŋk', grp); i += 2; continue; }
    if (two === 'qu') { emit(parts, 'kw', grp); i += 2; continue; }
    if (two === 'ck') { emit(parts, 'k', grp); i += 2; continue; }
    if (i === 0 && two === 'kn') { emit(parts, 'n', grp); i += 2; continue; }
    if (i === 0 && two === 'wr') { emit(parts, 'ɹ', grp); i += 2; continue; }
    if (i === 0 && two === 'gn') { emit(parts, 'n', grp); i += 2; continue; }
    if (i === 0 && two === 'ps') { emit(parts, 's', grp); i += 2; continue; }
    if (i === 0 && two === 'pt') { emit(parts, 't', grp); i += 2; continue; }
    if (i === 0 && two === 'rh') { emit(parts, 'ɹ', grp); i += 2; continue; }
    if (two === 'sc' && charIn('eiy', s[i + 2])) { emit(parts, 's', grp); i += 2; continue; }

    const c = s[i];
    // Vowel digraphs.
    if (two === 'ai' || two === 'ay') { emit(parts, 'eI', grp, true); i += 2; continue; }
    if (two === 'ee') { emit(parts, 'i', grp, true); i += 2; continue; }
    if (two === 'ea') {
      const short = /^(?:head|dead|bread|read|lead|meant|dealt|health|wealth|star|start|heart|earth|learn|early|bear|wear|pear)/.test(s);
      emit(parts, short ? 'ɛ' : 'i', grp, true); i += 2; continue;
    }
    if (two === 'ei' || two === 'ey') {
      emit(parts, /^(?:eight|neigh|weigh|grey|prey|they|survey)/.test(s) ? 'eI' : 'i', grp, true); i += 2; continue;
    }
    if (two === 'ie') {
      emit(parts, atEnd || /^(?:pie|tie|die|lie|cried|tried|fried|applied|supplied)/.test(s) ? 'AI' : 'i', grp, true); i += 2; continue;
    }
    if (two === 'oa' || two === 'oe') { emit(parts, 'O', grp, true); i += 2; continue; }
    if (two === 'oo') { emit(parts, charIn('kdt', s[i + 2]) || /^(?:good|wood|foot|book|look|took|hood|stood)/.test(s) ? 'ʊ' : 'u', grp, true); i += 2; continue; }
    if (two === 'oi' || two === 'oy') { emit(parts, 'Y', grp, true); i += 2; continue; }
    if (two === 'ou') {
      const p = /^(?:soup|group|route|through|you|bouquet)/.test(s) ? 'u'
        : /^(?:country|young|touch|rough|enough|double|trouble|cousin|southern|south|mouth|house|about|out|loud|cloud|proud|found|sound|ground|round|count|mount)/.test(s) ? 'W'
        : /^(?:could|would|should)/.test(s) ? 'ʊ' : 'ʌ';
      emit(parts, p, grp, true); i += 2; continue;
    }
    if (two === 'ow') {
      const p = atEnd || /^(?:know|show|grow|slow|low|blow|flow|bowl|own|down|town|brown|crown|how|now|cow|powder|flower|power|tower|shower|window|yellow|follow|shadow|narrow|borrow|sorrow|tomorrow)/.test(s)
        ? (/^(?:know|show|grow|slow|low|blow|flow|bowl|own|window|yellow|follow|shadow|narrow|borrow|sorrow|tomorrow)/.test(s) ? 'O' : 'W')
        : 'W';
      emit(parts, p, grp, true); i += 2; continue;
    }
    if (two === 'au' || two === 'aw') { emit(parts, 'ɔ', grp, true); i += 2; continue; }
    if (two === 'ar') { emit(parts, 'ɑɹ', grp, true); i += 2; continue; }
    if (two === 'er' || two === 'ir' || two === 'ur') {
      emit(parts, (two === 'er' && i + 2 === s.length) ? 'əɹ' : 'ɜɹ', grp, true); i += 2; continue;
    }
    if (two === 'or') { emit(parts, (i + 2 === s.length && charIn('w', before)) ? 'əɹ' : 'ɔɹ', grp, true); i += 2; continue; }

    // Single vowels.
    if ('aeiouy'.includes(c)) {
      if (c === 'e' && silentE && i === s.length - 1) { i++; continue; }
      // Open syllable => long; closed => short, unless silent-e makes it long.
      let long = nextIsOpen(s, i, silentE);
      let ph;
      if (c === 'y' && i === 0) { emit(parts, 'j', grp); i++; continue; }
      if (c === 'y' && i + 1 === s.length && G > 1) { ph = 'i'; }
      else if (c === 'a' && charIn('l', s[i + 1]) && (i + 2 === s.length || charIn('kdt', s[i + 2]))) ph = 'ɔ';
      else if (c === 'a' && before === 'w' && charIn('sht', s[i + 1])) ph = 'ɑ';
      else ph = long ? LONG_VOWEL[c] : SHORT_VOWEL[c];
      emit(parts, ph, grp, true);
      i++;
      continue;
    }

    // Single consonants.
    if (c === 'c') { emit(parts, charIn('eiy', s[i + 1]) ? 's' : 'k', grp); i++; continue; }
    if (c === 'g') {
      emit(parts, charIn('eiy', s[i + 1]) ? 'ʤ' : 'ɡ', grp);
      i++; continue;
    }
    if (c === 'x') { emit(parts, i === 0 ? 'z' : 'ks', grp); i++; continue; }
    if (c === 'q') { emit(parts, 'k', grp); i++; continue; }
    if (c === 's') {
      const next = s[i + 1] || '';
      const z = (!atEnd && i > 0 && 'aeiouy'.includes(before) && 'aeiouy'.includes(next))
        || (atEnd && prevPh(parts) && VOICED_END.has(lastChar(prevPh(parts))) && !SIBILANT.has(lastChar(prevPh(parts))));
      emit(parts, z ? 'z' : 's', grp); i++; continue;
    }
    if (CONS[c]) {
      // Skip doubled consonant second copy.
      if (s[i + 1] === c) { i++; continue; }
      emit(parts, CONS[c], grp); i++;
      continue;
    }
    i++;
  }

  // Stress placement.
  const effG = Math.max(1, G - (silentE ? 1 : 0));
  let primary = 0;
  if (effG === 1) primary = 0;
  else if (/(?:tion|sion|tious|cious|sious|ic|ical|ity|ity|ary|ory|ial|ian|ious|eous|ual|ize|ise|ify|ate)$/.test(s)) primary = Math.max(0, effG - 2);
  else if (/(?:ee|eer|ese|esque|ette|ain|aign|oon)$/.test(s)) primary = Math.max(0, effG - 1);
  else primary = effG >= 3 ? 1 : 0;
  const secondary = primary > 0 && effG >= 3 ? 0 : -1;

  const stressAtGroup = (target, mark) => {
    if (target < 0) return;
    // Prefer inserting before the first vowel phoneme of the target group.
    let idx = parts.findIndex((p) => p.g === target && p.vowel);
    if (idx < 0) idx = parts.findIndex((p) => p.g === target);
    if (idx < 0) return;
    parts[idx].ph = mark + parts[idx].ph;
  };
  stressAtGroup(secondary, SECONDARY);
  stressAtGroup(primary, PRIMARY);
  return parts.map((p) => p.ph).join('');
}

function nextIsOpen(s, i, silentE) {
  const c = s[i];
  const next = s[i + 1] || '';
  const after = s[i + 2] || '';
  if (!next) return false; // word-final vowel (silent e handled separately)
  // Consonant + silent e at end => long vowel.
  if (silentE && i + 3 === s.length && /[bcdfghjklmnpqrstvwxz]/.test(next) && s[i + 2] === 'e') return true;
  if ('aeiouy'.includes(next)) return true;
  if (next === 'r' || next === 'l') return false;
  // Single consonant followed by another vowel group or end of word => closed.
  return false;
}

function afterSibilantOrVoiced(stem) {
  const ch = lastChar(stem.toLowerCase());
  return SIBILANT.has(ch) || VOICED_END.has(ch);
}

// ---------------------------------------------------------------------------
// misaki.en.Lexicon port
// ---------------------------------------------------------------------------
export function createEnG2P() {
  const rawGolds = lexiconData.golds;
  const rawSilvers = lexiconData.silvers;
  const locals = lexiconData.locals || {};
  const golds = growDictionary(rawGolds);
  const silvers = growDictionary(rawSilvers);
  const knownCache = Object.create(null);

  const get = (map, k) => (Object.prototype.hasOwnProperty.call(map, k) ? map[k] : undefined);
  const has = (map, k) => Object.prototype.hasOwnProperty.call(map, k);

  function isKnownDict(word) {
    // misaki.en.Lexicon.is_known (tag=None): lexicon membership + orthographic allowance
    if (has(golds, word) || has(SYMBOLS, word) || has(silvers, word)) return true;
    if (!isAlpha(word) || !hasLexiconOrds(word)) return false;
    if (word.length === 1) return true;
    if (word === word.toUpperCase() && has(golds, word.toLowerCase())) return true;
    return word.slice(1) === word.slice(1).toUpperCase();
  }

  // rojak_g2p.en_known: gold/silver membership + morphological candidates
  function known(w) {
    if (typeof w !== 'string' || !w) return false;
    if (w in knownCache) return knownCache[w];
    const hit = (x) => has(golds, x) || has(silvers, x);
    const cands = [w];
    const dbl = (x) => (x.length >= 3 && x[x.length - 1] === x[x.length - 2] ? [x.slice(0, -1)] : []);
    if (w.endsWith('s') && w.length > 3) {
      if (w.endsWith('es')) cands.push(w.slice(0, -2), w.slice(0, -1));
      else cands.push(w.slice(0, -1));
    }
    if (w.endsWith('ed') && w.length > 4) {
      const st = w.slice(0, -2);
      cands.push(st, st + 'e', ...dbl(st));
    }
    if (w.endsWith('ing') && w.length > 5) {
      const st = w.slice(0, -3);
      cands.push(st, st + 'e', ...dbl(st));
    }
    if (w.endsWith('ly') && w.length > 4) cands.push(w.slice(0, -2));
    if (w.endsWith('er') && w.length > 4) {
      const st = w.slice(0, -2);
      cands.push(st, st + 'e', ...dbl(st));
    }
    if (w.endsWith("'s") || w.endsWith('’s')) cands.push(w.slice(0, -2));
    const r = cands.some((x) => x && hit(x));
    knownCache[w] = r;
    return r;
  }

  function getNNP(word) {
    const ps = [];
    for (const c of word) {
      if (!isAlpha(c)) continue;
      const p = get(golds, c.toUpperCase());
      if (p == null) return [null, null];
      ps.push(typeof p === 'string' ? p : p.DEFAULT);
    }
    let joined = applyStress(ps.join(''), 0);
    const idx = joined.lastIndexOf(SECONDARY);
    if (idx >= 0) joined = joined.slice(0, idx) + PRIMARY + joined.slice(idx + 1);
    return [joined, 3];
  }

  function resolvePos(ps, tag, ctx) {
    let t = tag;
    if (ctx && ctx.futureVowel === undefined && has(ps, 'None')) t = 'None';
    else if (!has(ps, t)) t = parentTag(t);
    return has(ps, t) ? ps[t] : ps.DEFAULT;
  }

  function lookup(word, tag, stress, ctx) {
    let isNNP = false;
    if (word === word.toUpperCase() && !has(golds, word)) {
      word = word.toLowerCase();
      isNNP = tag === 'NNP';
    }
    let ps = get(golds, word);
    let rating = 4;
    if (ps === undefined && !isNNP) {
      ps = get(silvers, word);
      rating = 3;
    }
    if (ps && typeof ps === 'object') ps = resolvePos(ps, tag, ctx);
    if (ps == null || (isNNP && !ps.includes(PRIMARY))) {
      const [nnp, r] = getNNP(word);
      if (nnp != null) return [nnp, r];
    }
    if (ps == null) return [null, rating];
    return [applyStress(ps, stress), rating];
  }

  function getSpecialCase(word, tag, stress, ctx) {
    if (tag === 'ADD' && has(ADD_SYMBOLS, word)) return lookup(ADD_SYMBOLS[word], null, -0.5, ctx);
    if (has(SYMBOLS, word)) return lookup(SYMBOLS[word], null, null, ctx);
    if (word.includes('.') && isAlpha(word.replaceAll('.', '')) &&
        Math.max(...word.split('.').map((x) => x.length)) < 3) {
      return getNNP(word);
    }
    if (word === 'a' || word === 'A') return [tag === 'DT' ? 'ɐ' : 'ˈA', 4];
    if (word === 'am' || word === 'Am' || word === 'AM') {
      if (tag && tag.startsWith('NN')) return getNNP(word);
      const am = get(golds, 'am');
      const amPs = typeof am === 'object' ? am.DEFAULT : am;
      if (ctx.futureVowel === undefined || word !== 'am' || (stress && stress > 0)) return [amPs, 4];
      return ['ɐm', 4];
    }
    if (word === 'an' || word === 'An' || word === 'AN') {
      if (word === 'AN' && tag && tag.startsWith('NN')) return getNNP(word);
      return ['ɐn', 4];
    }
    if (word === 'I' && tag === 'PRP') return [SECONDARY + 'I', 4];
    if ((word === 'by' || word === 'By' || word === 'BY') && parentTag(tag) === 'ADV') return ['bˈI', 4];
    if (word === 'to' || word === 'To' || (word === 'TO' && (tag === 'TO' || tag === 'IN'))) {
      const to = get(golds, 'to');
      const toPs = typeof to === 'object' ? to.DEFAULT : to;
      return [ctx.futureVowel === undefined ? toPs : (ctx.futureVowel ? 'tʊ' : 'tə'), 4];
    }
    if (word === 'in' || word === 'In' || (word === 'IN' && tag !== 'NNP')) {
      return [(ctx.futureVowel === undefined || tag !== 'IN' ? PRIMARY : '') + 'ɪn', 4];
    }
    if (word === 'the' || word === 'The' || (word === 'THE' && tag === 'DT')) {
      return [ctx.futureVowel === true ? 'ði' : 'ðə', 4];
    }
    if (tag === 'IN' && /^vs\.?$/i.test(word)) return lookup('versus', null, null, ctx);
    if (word === 'used' || word === 'Used' || word === 'USED') {
      const u = get(golds, 'used');
      if ((tag === 'VBD' || tag === 'JJ') && ctx.futureTo && typeof u === 'object') return [u.VBD, 4];
      return [typeof u === 'object' ? u.DEFAULT : u, 4];
    }
    return [null, null];
  }

  const sSuffix = (stem) => {
    if (!stem) return null;
    const last = stem[stem.length - 1];
    if ('ptkfθ'.includes(last)) return stem + 's';
    if ('szʃʒʧʤ'.includes(last)) return stem + 'ᵻz';
    return stem + 'z';
  };
  const edSuffix = (stem) => {
    if (!stem) return null;
    const last = stem[stem.length - 1];
    if ('pkfθʃsʧ'.includes(last)) return stem + 't';
    if (last === 'd') return stem + 'ᵻd';
    if (last !== 't') return stem + 'd';
    if (stem.length < 2) return stem + 'ɪd';
    if (US_TAUS.has(stem[stem.length - 2])) return stem.slice(0, -1) + 'ɾᵻd';
    return stem + 'ᵻd';
  };
  const ingSuffix = (stem) => {
    if (!stem) return null;
    if (stem.length > 1 && stem[stem.length - 1] === 't' && US_TAUS.has(stem[stem.length - 2])) {
      return stem.slice(0, -1) + 'ɾɪŋ';
    }
    return stem + 'ɪŋ';
  };

  function stemS(word, tag, stress, ctx) {
    if (word.length < 3 || !word.endsWith('s')) return [null, null];
    let stem;
    if (!word.endsWith('ss') && isKnownDict(word.slice(0, -1))) stem = word.slice(0, -1);
    else if ((word.endsWith("'s") || (word.length > 4 && word.endsWith('es') && !word.endsWith('ies'))) &&
             isKnownDict(word.slice(0, -2))) stem = word.slice(0, -2);
    else if (word.length > 4 && word.endsWith('ies') && isKnownDict(word.slice(0, -3) + 'y')) stem = word.slice(0, -3) + 'y';
    else return [null, null];
    const [ps, rating] = lookup(stem, tag, stress, ctx);
    return [sSuffix(ps), rating];
  }
  function stemEd(word, tag, stress, ctx) {
    if (word.length < 4 || !word.endsWith('d')) return [null, null];
    let stem;
    if (!word.endsWith('dd') && isKnownDict(word.slice(0, -1))) stem = word.slice(0, -1);
    else if (word.length > 4 && word.endsWith('ed') && !word.endsWith('eed') && isKnownDict(word.slice(0, -2))) stem = word.slice(0, -2);
    else return [null, null];
    const [ps, rating] = lookup(stem, tag, stress, ctx);
    return [edSuffix(ps), rating];
  }
  function stemIng(word, tag, stress, ctx) {
    if (word.length < 5 || !word.endsWith('ing')) return [null, null];
    let stem;
    if (word.length > 5 && isKnownDict(word.slice(0, -3))) stem = word.slice(0, -3);
    else if (isKnownDict(word.slice(0, -3) + 'e')) stem = word.slice(0, -3) + 'e';
    else if (word.length > 5 && /([bcdgklmnprstvxz])\1ing$|cking$/.test(word) && isKnownDict(word.slice(0, -4))) stem = word.slice(0, -4);
    else return [null, null];
    const [ps, rating] = lookup(stem, tag, stress, ctx);
    return [ingSuffix(ps), rating];
  }

  function getWord(word, tag, stress, ctx) {
    let [ps, rating] = getSpecialCase(word, tag, stress, ctx);
    if (ps != null) return [ps, rating];
    const wl = word.toLowerCase();
    if (word.length > 1 && word.replaceAll("'", '') && isAlpha(word.replaceAll("'", '')) &&
        word !== wl && (tag !== 'NNP' || word.length > 7) &&
        !has(golds, word) && !has(silvers, word) &&
        (word === word.toUpperCase() || word.slice(1) === word.slice(1).toLowerCase()) &&
        (has(golds, wl) || has(silvers, wl) ||
          [stemS, stemEd, stemIng].some((fn) => fn(wl, tag, stress, ctx)[0] != null))) {
      word = wl;
    }
    if (isKnownDict(word)) return lookup(word, tag, stress, ctx);
    if (word.endsWith("s'") && isKnownDict(word.slice(0, -2) + "'s")) return lookup(word.slice(0, -2) + "'s", tag, stress, ctx);
    if (word.endsWith("'") && isKnownDict(word.slice(0, -1))) return lookup(word.slice(0, -1), tag, stress, ctx);
    let out = stemS(word, tag, stress, ctx);
    if (out[0] != null) return out;
    out = stemEd(word, tag, stress, ctx);
    if (out[0] != null) return out;
    out = stemIng(word, tag, stress, stress == null ? 0.5 : stress, ctx);
    if (out[0] != null) return out;
    return [null, null];
  }

  // Light stand-in for spaCy's POS tag on isolated words.
  function guessTag(word) {
    if (word === 'a' || word === 'A' || word === 'an' || word === 'An' || word === 'the' || word === 'The') return 'DT';
    if (word === 'I') return 'PRP';
    if (word === 'to' || word === 'To') return 'TO';
    if (word === 'in' || word === 'In') return 'IN';
    if (word === 'am' || word === 'Am' || word === 'AM') return 'VBP';
    if (word === 'by' || word === 'By' || word === 'BY') return 'IN';
    return null;
  }

  function convertPs(ps) {
    // misaki.en.G2P.__call__ for version != '2.0' (Kuih uses default version=None)
    return ps ? ps.replaceAll('ɾ', 'T').replaceAll('ʔ', 't') : ps;
  }

  function phonemizeOne(text, ctx) {
    if (has(locals, text.toLowerCase())) return get(locals, text.toLowerCase());
    const stress = text === text.toLowerCase() ? null : (text === text.toUpperCase() ? 2 : 0.5);
    const tag = guessTag(text);
    const [ps] = getWord(text, tag, stress, ctx);
    return ps == null ? ltsFallback(text) : ps; // OOV fallback: never ❓
  }

  function phonemizeWord(word, ctx) {
    const text = word.replace(/[‘’]/g, "'").normalize('NFKC');
    // misaki's subtokenize splits lower->upper camelCase boundaries (iPhone -> i + Phone)
    if (/[a-z][A-Z]/.test(text)) {
      const parts = text.split(/(?<=[a-z])(?=[A-Z])/);
      const pss = parts.map((p) => phonemizeOne(p, ctx));
      if (parts.length === 2 && parts[0].length === 1) pss[1] = applyStress(pss[1], -0.5);
      return convertPs(pss.join(''));
    }
    return convertPs(phonemizeOne(text, ctx));
  }

  // Parse LINK_REGEX features the same way as misaki.en.G2P.preprocess.
  function parseLinks(src) {
    const re = new RegExp(LINK_REGEX.source, 'g');
    const plain = [];
    const overrides = new Map(); // token index -> { ph?, stress?, flags? }
    let text = src.trimStart();
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      const before = text.slice(last, m.index);
      for (const t of before.split(/\s+/)) if (t) plain.push({ text: t });
      const feat = m[2];
      let f = null;
      if (/^-?\d+$/.test(feat) || feat === '0.5' || feat === '+0.5' || feat === '-0.5') f = feat;
      else if (feat.length > 1 && feat[0] === '/' && feat.endsWith('/')) f = '/' + feat.slice(1).replace(/\/+$/, '');
      else if (feat.length > 1 && feat[0] === '#' && feat.endsWith('#')) f = '#' + feat.slice(1).replace(/#+$/, '');
      if (f !== null) {
        const idx = plain.length;
        if (f.startsWith('/')) overrides.set(idx, { ph: f.slice(1) });
        else if (f.startsWith('#')) overrides.set(idx, { flags: f.slice(1) });
        else overrides.set(idx, { stress: f });
      }
      plain.push({ text: m[1] });
      last = m.index + m[0].length;
    }
    if (last < text.length) {
      for (const t of text.slice(last).split(/\s+/)) if (t) plain.push({ text: t });
    }
    return { plain, overrides };
  }

  const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  function numberToPhonemes(digits) {
    const n = Number(digits);
    if (!Number.isFinite(n) || n > 999999) return null;
    const words = [];
    if (n < 20) words.push(NUMBER_WORDS[n]);
    else if (n < 100) { words.push(['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'][Math.floor(n / 10)]); if (n % 10) words.push(NUMBER_WORDS[n % 10]); }
    else {
      words.push(NUMBER_WORDS[Math.floor(n / 100)], 'hundred');
      if (n % 100) words.push(...numberToPhonemes(String(n % 100)));
    }
    return words.map((w) => phonemizeWord(w, { futureVowel: undefined, futureTo: false })).join(' ');
  }

  function phonemize(src) {
    const { plain, overrides } = parseLinks(String(src || ''));
    const tokens = [];
    const ctx = { futureVowel: undefined, futureTo: false };
    for (let i = 0; i < plain.length; i++) {
      const raw = plain[i].text;
      const ov = overrides.get(i);
      let ph;
      if (ov && ov.ph != null) {
        ph = convertPs(ov.ph);
      } else if (/^[0-9]+$/.test(raw)) {
        ph = numberToPhonemes(raw) || ltsFallback(raw);
      } else if (isAlpha(raw) || /^[A-Za-z'’]+$/.test(raw)) {
        ph = phonemizeWord(raw, ctx);
      } else {
        // Punctuation / junk tokens: pass through punctuation like misaki does.
        ph = [...raw].filter((c) => PUNCTS.has(c) || c === '(' || c === ')' || c === '-' || c === '—').join('');
      }
      if (ov && ov.stress != null) ph = applyStress(ph, Number(ov.stress));
      tokens.push({ text: raw, phonemes: ph });
    }
    // Join preserving whitespace roughly as misaki (space between distinct words).
    const phonemes = tokens.map((t) => t.phonemes).filter((p) => p !== '').join(' ');
    return { phonemes, tokens };
  }

  return {
    known,
    phonemize,
    lexicon: { golds, silvers, locals },
    // Lower-level helpers for frontends that need misaki's is_known / lookup.
    isKnown: isKnownDict,
    applyStress,
  };
}
