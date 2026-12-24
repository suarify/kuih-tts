// Rojak frontend: trilingual EN/MS/ZH (+ Tamil pre-pass) text -> Kokoro v1.1 token ids.
// Port of rojak_g2p.py (Kuih). EN/ZH engines are injected so they can be
// swapped/tested independently; local_layer.localize() is applied afterwards.
import { G2P as MsG2P, stripAccents } from './ms_g2p.js';
import { normalize as msNorm } from './ms_norm.js';
import { enNormalize } from './en_norm.js';
import { romanize, TAMIL_WORDS } from './tamil.js';
import { localize, vocab } from './local_layer.js';
import bmWords from '../frontend-data/bm-words.json' with { type: 'json' };
import bmAmbiguous from '../frontend-data/bm-ambiguous.json' with { type: 'json' };
import accentMap from '../frontend-data/accent.json' with { type: 'json' };
import lexE from '../frontend-data/lexicon-e.json' with { type: 'json' };
import lexEn from '../frontend-data/lexicon-en.json' with { type: 'json' };
import lexX from '../frontend-data/lexicon-exceptions.json' with { type: 'json' };

export const LANG_PAD = 0, LANG_EN = 1, LANG_MS = 2, LANG_ZH = 3;
export const LANG_NAME = { 1: 'EN', 2: 'MS', 3: 'ZH' };
export const UNK = '❓';
const SPACE_ID = vocab[' '];

const PARTICLES = {
  lah:'lˈa', leh:'lˈɛ', lor:'lˈɔ', meh:'mˈe', ah:'ˈa', hor:'hˈɔ', wor:'wˈɔ',
  mah:'mˈa', wah:'wˈa', aiyo:'ˈIjˈɔ', aiyah:'ˈIjˈa', alamak:'ˌalamˈaʔ', dah:'dˈa',
};
const PARTICLE_RE = [
  [/^la+h*$/i, 'lah'], [/^le+h+$/i, 'leh'], [/^lo+r+h*$/i, 'lor'],
  [/^me+h+$/i, 'meh'], [/^a+h+$/i, 'ah'], [/^ho+r+$/i, 'hor'],
  [/^wo+r+$/i, 'wor'], [/^ma+h+$/i, 'mah'], [/^wa+h+$/i, 'wah'],
  [/^aiy(?:o(?:yo)*|a)h?$/i, null], [/^alamak$/i, 'alamak'], [/^dah$/i, 'dah'],
];
const ONE_PARTICLE = 'wˈan';
const ONE_BLOCK_PREV = new Set('this that the a an which no any every each another only just last next first second one which whose my your his her our their its who what'.split());
const CAN_OR_NOT = ['can', 'or', 'not'];
const CAN_OR_NOT_PH = 'kˈæn ɔ nˈɑt';

const LOCAL_EN = {
  sian:'sjˈɛn', shiok:'ʃjˈɔʔ', kiasu:'kjˈasu', kiasi:'kjˈasi', paiseh:'pˈIsˈe', walao:'wˈalˈW',
  sibeh:'sˈibˈe', chope:'ʧˈop', steady:'stˈɛdi', sia:'sˈja',
  ringgit:'ɹˈɪŋɡɪt', sen:'sˈɛn',
  wifi:'wˈIfˌI', sanitiser:'sˈænɪtˌIzəɹ', sanitizer:'sˈænɪtˌIzəɹ', whatsapp:'wˈɑtsˌæp',
  aircond:'ˈɛɹkˌɑnd', ms:'mˈɪz', mr:'mˈɪstəɹ', grab:'ɡɹˈæb',
  tv:'tˌivˈi', shopee:'ʃˈɑpi', foodpanda:'fˈudpˌændə', carpark:'kˈɑɹpˌɑɹk',
  maybank:'mˈAbˌæŋk', lazada:'lɑzˈɑdɑ',
};
const MS_WORD_OVERRIDES = { mee:'mi', bank:'baŋk', klik:'klik', stok:'stok', trak:'trak', plak:'plak', poster:'postər' };
const LETTERS = {
  a:'ˈA',b:'bˈi',c:'sˈi',d:'dˈi',e:'ˈi',f:'ˈɛf',g:'ʤˈi',h:'ˈAʧ',i:'ˈI',j:'ʤˈA',
  k:'kˈA',l:'ˈɛl',m:'ˈɛm',n:'ˈɛn',o:'ˈO',p:'pˈi',q:'kjˈu',r:'ˈɑr',s:'ˈɛs',t:'tˈi',
  u:'jˈu',v:'vˈi',w:'dˈʌbəljˌu',x:'ˈɛks',y:'wˈI',z:'zˈɛd',
};
const ZH_UNIT_CHARS = new Set([...'点分秒个人次年月日号块元岁天周楼倍位只条张本件岁万千百亿度号％%']);
const ZH_LIANG_NEXT = new Set([...'个位张次天只条块点件本']);

const PUNCT_MAP = {
  '。':'.','．':'.','、':',','，':',','；':';','：':':','？':'?','！':'!',
  '「':'“','」':'”','『':'“','』':'”','《':'“','》':'”','【':'“','】':'”','（':'(','）':')',
  '“':'“','”':'”','‘':"'",'’':"'",'—':'—','–':'—','…':'…','⋯':'…','·':',','､':',','｡':'.',
  '.':'.',',':',',';':';',':':':','?':'?','!':'!','"':'"','(':'(',')':')','[':'(',']':')',
};
const VOCAB_PUNCT = new Set([...';:,.!?—…"“”()']);
const SYMBOL_WORDS = {
  '&':['and','dan','和'], '+':['plus','campur','加'], '@':['at','di','在'],
  '=':['equals','sama dengan','等于'], '%':['percent','peratus','百分之'],
};
const IGNORED_SYMBOLS = new Set([...'#*~_|\\<>{}^`']);

// Alternation order is load-bearing (money > time > date > phone > pct > ord > range > num > han > word).
const TOKEN_RE = new RegExp([
  '(?<money>(?:RM|rm|Rm|US\\$|USD|SGD|S\\$|\\$)\\s?\\d[\\d,]*(?:\\.\\d+)?)',
  '(?<time>(?<![\\d:.])\\d{1,2}:\\d{2}(?::\\d{2})?\\s?(?:[AaPp]\\.[Mm]\\.|[AaPp][Mm])?(?![A-Za-z\\d])|(?<![\\d:.])\\d{1,2}\\s?(?:[AaPp]\\.[Mm]\\.|[AaPp][Mm])(?![A-Za-z]))',
  '(?<date>(?<!\\d)\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}(?!\\d)|(?<!\\d)\\d{4}-\\d{2}-\\d{2}(?!\\d))',
  '(?<phone>(?<![\\d.])\\+?\\d{2,4}[- ]\\d{3,4}[- ]\\d{3,5}(?![\\d])|(?<![\\d.])\\+?\\d{2,4}-\\d{6,9}(?![\\d]))',
  '(?<pct>\\d[\\d,]*(?:\\.\\d+)?\\s?%)',
  '(?<ord>\\d+(?:st|nd|rd|th)(?![A-Za-z]))',
  '(?<range>\\d+(?:\\.\\d+)?\\s?[-–]\\s?\\d+(?:\\.\\d+)?(?![\\d]))',
  '(?<num>\\d[\\d,]*(?:\\.\\d+)?(?:km\\/h|km|kg|cm|mm|ml|mg)?)',
  '(?<han>[\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff]+)',
  '(?<word>[A-Za-z\\u00c0-\\u00d6\\u00d8-\\u00f6\\u00f8-\\u00ff]+(?:[\'’][A-Za-z]+)*)',
  '(?<space>\\s+)',
  '(?<other>.)',
].join('|'), 'gu');

const ZH_DIG = '零一二三四五六七八九';

export function zhDigits(s) {
  return [...s].map((c) => (c >= '0' && c <= '9' ? ZH_DIG[+c] : '')).join('');
}
export function zhUnder10000(n, first, liangUnits = true) {
  const d = [Math.floor(n / 1000), Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];
  const units = ['千', '百', '十', ''];
  const out = [];
  let started = false, zero = false;
  for (let i = 0; i < 4; i++) {
    const x = d[i], u = units[i];
    if (x === 0) { if (started) zero = true; continue; }
    if (zero) { out.push('零'); zero = false; }
    if (x === 1 && u === '十' && !started && first) out.push('十');
    else if (x === 2 && (u === '千' || u === '百') && liangUnits) out.push('两' + u);
    else out.push(ZH_DIG[x] + u);
    started = true;
  }
  return out.join('');
}
export function zhInt(nIn, liang = false) {
  let n = Math.trunc(nIn);
  if (n === 0) return '零';
  if (n >= 1e12) return zhDigits(String(n));
  const yi = Math.floor(n / 1e8), wan = Math.floor(n / 1e4) % 1e4, ge = n % 1e4;
  let out = '';
  if (yi) out += (yi === 2 ? '两' : yi < 1e4 ? zhUnder10000(yi % 1e4, true) : zhInt(yi)) + '亿';
  if (wan) {
    if (out && wan < 1e3) out += '零';
    out += (wan === 2 ? '两' : zhUnder10000(wan, !out)) + '万';
  }
  if (ge) {
    if (out && (ge < 1e3 || !wan)) out += '零';
    out += zhUnder10000(ge, !out);
  }
  if (n === 2 && liang) return '两';
  return out;
}
export function zhNumber(s, nxt = '') {
  s = s.replace(/,/g, '');
  if (s.includes('.')) { const i = s.indexOf('.'); return zhInt(parseInt(s.slice(0, i) || '0', 10)) + '点' + zhDigits(s.slice(i + 1)); }
  if ((s.length > 1 && s[0] === '0') || s.length >= 8) return zhDigits(s);
  return zhInt(parseInt(s, 10), ZH_LIANG_NEXT.has([...nxt][0] || ''));
}
function zhMoney(t) {
  const m = t.trim().match(/^(RM|rm|Rm|US\$|USD|SGD|S\$|\$)/);
  const cur = m[1].toUpperCase();
  const amt = t.trim().slice(m[0].length).replace(/[^\d.]/g, '');
  const [unit, sub] = ({ RM:['令吉','仙'], 'US$':['美元','美分'], USD:['美元','美分'],
    SGD:['新币','仙'], 'S$':['新币','仙'], '$':['元','分'] })[cur];
  let w, sen;
  if (amt.includes('.')) { const i = amt.indexOf('.'); w = parseInt(amt.slice(0, i) || '0', 10); sen = parseInt((amt.slice(i + 1) + '00').slice(0, 2), 10); }
  else { w = parseInt(amt || '0', 10); sen = 0; }
  let out = '';
  if (w) out += zhInt(w, true) + unit;
  if (sen) { if (w && sen < 10) out += '零'; out += zhInt(sen) + sub; }
  return out || '零' + unit;
}
function zhTime(t) {
  const m = t.trim().match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s?([AaPp])?\.?[Mm]?\.?/);
  const h = parseInt(m[1], 10), mi = parseInt(m[2] || '0', 10), ap = (m[3] || '').toLowerCase();
  let pre = '';
  if (ap === 'a') pre = (h === 12 || h < 6) ? '凌晨' : '早上';
  else if (ap === 'p') pre = h === 12 ? '中午' : (h < 6 ? '下午' : '晚上');
  let out = pre + zhInt(h, true) + '点';
  if (mi === 30) out += '半';
  else if (mi) out += (mi < 10 ? '零' : '') + zhInt(mi) + '分';
  return out;
}
function zhDate(t) {
  const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  let d, mo, y;
  if (m) [, d, mo, y] = m; else [y, mo, d] = t.split('-');
  if (y.length === 2) y = '20' + y;
  return zhDigits(y) + '年' + zhInt(parseInt(mo, 10)) + '月' + zhInt(parseInt(d, 10)) + '日';
}

const isUpper = (s) => s !== s.toLowerCase() && s === s.toUpperCase();
const isAlpha = (s) => /^\p{L}+$/u.test(s);
const has = (o, k) => Object.hasOwn(o, k);

export class RojakG2P {
  constructor({ accentLayer = 'particles', strictOov = false, zhGe4 = false, msFinalK = 'glottal',
               enEngine, zhEngine, tamil = false } = {}) {
    this.accentLayer = accentLayer;
    this.strictOov = strictOov;
    this.zhGe4 = zhGe4;
    this.msFinalK = msFinalK;
    this.tamil = tamil;
    this.enEngine = enEngine;
    this.zhEngine = zhEngine;
    this.zhVersion = '1.1';
    this.ms = new MsG2P({ vocab, lexE, lexX, lexEn }, { stress: false, r: 'r', diph: 'glide', final_a: 'a' });
    this.bmLexicon = new Set(bmWords);
    if (tamil) for (const w of TAMIL_WORDS) this.bmLexicon.add(w);
    this.bmAmbiguous = new Set(bmAmbiguous);
    this.accentMap = accentMap;
    this._enKnownCache = new Map();
  }

  enKnown(w) {
    if (!this.enEngine) return false;
    const c = this._enKnownCache.get(w);
    if (c !== undefined) return c;
    const G = this.enEngine.lexicon?.golds || {};
    const S = this.enEngine.lexicon?.silvers || {};
    const hit = (x) => has(G, x) || has(S, x);
    const cands = [w];
    const dbl = (x) => (x.length >= 3 && x[x.length - 1] === x[x.length - 2] ? [x.slice(0, -1)] : []);
    if (w.endsWith('s') && w.length > 3) cands.push(...(w.endsWith('es') ? [w.slice(0, -2), w.slice(0, -1)] : [w.slice(0, -1)]));
    if (w.endsWith('ed') && w.length > 4) { const st = w.slice(0, -2); cands.push(st, st + 'e', ...dbl(st)); }
    if (w.endsWith('ing') && w.length > 5) { const st = w.slice(0, -3); cands.push(st, st + 'e', ...dbl(st)); }
    if (w.endsWith('ly') && w.length > 4) cands.push(w.slice(0, -2));
    if (w.endsWith('er') && w.length > 4) { const st = w.slice(0, -2); cands.push(st, st + 'e', ...dbl(st)); }
    if (w.endsWith("'s") || w.endsWith('’s')) cands.push(w.slice(0, -2));
    const r = cands.some((x) => x && hit(x));
    this._enKnownCache.set(w, r);
    return r;
  }

  usVariant(w) {
    for (const [a, b] of [['isation','ization'],['ise','ize'],['iser','izer'],['ised','ized'],
                          ['ising','izing'],['ises','izes'],['our','or'],['ours','ors'],
                          ['tre','ter'],['ogue','og'],['lled','led'],['lling','ling']]) {
      if (w.endsWith(a) && w.length > a.length + 1) {
        const v = w.slice(0, -a.length) + b;
        if (this.enKnown(v)) return v;
      }
    }
    return null;
  }

  particleOf(w) {
    const lw = w.toLowerCase();
    if (has(PARTICLES, lw)) return lw;
    if (lw === 'la') return 'lah';
    for (const [rx, canon] of PARTICLE_RE) {
      if (rx.test(lw)) return canon === null ? (lw.startsWith('aiyo') ? 'aiyo' : 'aiyah') : canon;
    }
    return null;
  }

  msAffixHit(w) {
    for (const suf of ['', 'kan', 'an', 'i', 'nya', 'lah', 'kah']) {
      if (suf && !w.endsWith(suf)) continue;
      const base = w.slice(0, w.length - suf.length);
      for (const pre of ['', 'me', 'mem', 'men', 'meng', 'meny', 'ber', 'di', 'ter',
                         'pe', 'pem', 'pen', 'peng', 'se', 'ke', 'per']) {
        if (pre && !base.startsWith(pre)) continue;
        const root = base.slice(pre.length);
        if (root.length >= 4 && this.bmLexicon.has(root) && (pre || suf)) return root;
        if (pre.startsWith('me') || pre.startsWith('pe')) {
          for (const add of ['k','p','t','s']) {
            const r2 = add + root;
            if (r2.length >= 4 && this.bmLexicon.has(r2) && (pre || suf)) return r2;
          }
        }
      }
    }
    return null;
  }

  classifyWord(tok) {
    const lw = tok.toLowerCase().replace(/’/g, "'");
    const base = lw.replace(/^'+|'+$/g, '');
    if (has(PARTICLES, stripAccents(base)) || this.particleOf(base)) return ['PART', 'particle'];
    if (has(LOCAL_EN, base) || (base.endsWith('s') && has(LOCAL_EN, base.slice(0, -1)))) return ['LOCAL', 'singlish-lex'];
    if (this.bmAmbiguous.has(base)) return ['AMB', 'ambiguous-ms/en'];
    if (this.bmLexicon.has(base)) return ['MS', 'bm-lexicon'];
    if (this.enKnown(base)) return ['EN', 'en-dict'];
    const us = this.usVariant(base);
    if (us) return ['EN', 'en-dict(us-spelling ' + us + ')'];
    const r = this.msAffixHit(base);
    if (r) return ['MS', 'bm-affix(' + r + ')'];
    return ['UNK', 'unknown'];
  }

  // Inference path: split into sentences, double-pass (spoken_text -> g2p),
  // apply the local phoneme layer, return one token-id array per sentence.
  ids(text) {
    const [sp] = this.spokenText(text);
    const o = this.g2p(sp);
    const [ids] = localize(o.ids, o.lang_ids);
    const out = [];
    // Model context is 512 tokens (including boundary zeros).
    if (ids.length <= 510) return ids.length > 2 ? [ids] : [];
    let start = 1;
    while (start < ids.length - 1) {
      let end = Math.min(start + 500, ids.length - 1);
      if (end < ids.length - 1) {
        for (let k = end; k > start + 100; k--) {
          if (ids[k] === SPACE_ID || ids[k] === vocab[','] || ids[k] === vocab['.']) { end = k + 1; break; }
        }
      }
      const piece = [0, ...ids.slice(start, end), 0];
      if (piece.length > 2) out.push(piece);
      start = end;
    }
    return out;
  }

  g2p(text) {
    const trace = [], errors = [], warnings = [];
    const raw = String(text || '');
    const norm = raw.normalize('NFKC');
    const src = this.tamil ? romanize(norm) : norm;
    if (src !== raw) trace.push({ step: 'nfkc', from: raw, to: src });
    const items = this.tokenize(src, warnings, trace);
    this.resolveLangs(items, trace);
    const segs = this.expandAndSegment(items, trace, errors, warnings);
    const out = this.render(segs, trace, errors, warnings);
    return { text, ...out, trace, errors, warnings };
  }

  // Words actually spoken (numbers/RM/symbols expanded per span language).
  spokenText(text) {
    const trace = [], errors = [], warnings = [];
    const raw = String(text || '');
    const norm = raw.normalize('NFKC');
    const src = this.tamil ? romanize(norm) : norm;
    const items = this.tokenize(src, warnings, trace);
    this.resolveLangs(items, trace);
    this.expandAndSegment(items, trace, errors, warnings);
    const flat = this._lastFlat;
    const out = [];
    let prev = null;
    for (const f of flat) {
      const t = f.t;
      if (t === 'sp') out.push(' ');
      else if (t === 'punct') out.push(f.text);
      else {
        if (prev === 'word' && t === 'word' && out.length && out[out.length - 1] !== ' ') out.push(' ');
        out.push(f.text);
      }
      prev = t;
    }
    let s = out.join('').replace(/ {2,}/g, ' ').trim();
    const full = { ',': '，', '.': '。', '?': '？', '!': '！', ';': '；', ':': '：' };
    s = s.replace(/(?<=[\u4e00-\u9fff]) ?([,.?!;:])/g, (_, p) => full[p]);
    return [s, errors];
  }

  tokenize(s, warnings, trace) {
    const items = [];
    for (const m of s.matchAll(TOKEN_RE)) {
      const k = Object.keys(m.groups).find((g) => m.groups[g] !== undefined) || 'other';
      const t = m[0];
      if (k === 'space') items.push({ kind: 'space', text: ' ' });
      else if (k === 'han') items.push({ kind: 'han', text: t, lang: LANG_ZH });
      else if (k === 'word') items.push({ kind: 'word', text: t });
      else if (['money','time','date','phone','pct','ord','range','num'].includes(k)) items.push({ kind: 'num', sub: k, text: t });
      else {
        const ch = t;
        if (has(PUNCT_MAP, ch)) {
          const p = PUNCT_MAP[ch];
          if (!VOCAB_PUNCT.has(ch) && ch !== p) trace.push({ step: 'punct_map', from: ch, to: p });
          if (p === "'") { warnings.push({ type: 'apostrophe_ignored', text: ch }); continue; }
          items.push({ kind: 'punct', text: p });
        } else if (ch === '-' || ch === '/') items.push({ kind: 'space', text: ' ' });
        else if (has(SYMBOL_WORDS, ch)) items.push({ kind: 'symbol', text: ch });
        else {
          const cat = /\p{C}|\p{S}/u.test(ch) ? 'S' : (/\p{P}/u.test(ch) ? 'P' : 'L');
          const type = (IGNORED_SYMBOLS.has(ch) || cat === 'S' || cat === 'C') ? 'ignored_symbol'
            : cat === 'P' ? 'ignored_punct' : 'ignored_char';
          warnings.push({ type, text: ch, codepoint: 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') });
        }
      }
    }
    const out = [];
    for (const it of items) {
      if (it.kind === 'punct' && out.length && out[out.length - 1].kind === 'punct') {
        const a = out[out.length - 1].text, b = it.text;
        if (a === b && '.!?,'.includes(a)) { out[out.length - 1].run = (out[out.length - 1].run || 1) + 1; continue; }
        if (a === '…' && b === '.') continue;
      }
      out.push(it);
    }
    for (const it of out) if (it.kind === 'punct' && (it.run || 1) >= 3 && it.text === '.') it.text = '…';
    return out;
  }

  static prevNonspace(items, i) { let j = i - 1; while (j >= 0 && items[j].kind === 'space') j--; return j; }
  static nextNonspace(items, i) { let j = i + 1; while (j < items.length && items[j].kind === 'space') j++; return j; }
  itemLang(it) {
    if (it.kind === 'han') return LANG_ZH;
    if (it.kind === 'word') {
      const lab = it.label;
      if (lab === 'MS') return LANG_MS;
      return lab === 'OOV' ? LANG_MS : LANG_EN;
    }
    return null;
  }
  ctxLang(items, i) {
    const n = items.length, prv = i > 0 ? items[i - 1] : null, nxt = i + 1 < n ? items[i + 1] : null;
    if (nxt && nxt.kind === 'han' && ZH_UNIT_CHARS.has([...nxt.text][0])) return [LANG_ZH, 'followed-by-zh-unit'];
    if (prv && prv.kind === 'han') return [LANG_ZH, 'adjacent-to-han'];
    for (const step of [-1, 1]) {
      let j = i + step;
      while (j >= 0 && j < n) {
        if (items[j].kind === 'punct' && '.!?;,:…'.includes(items[j].text)) break;
        const lg = this.itemLang(items[j]);
        if (lg !== null) return [lg, 'nearest-' + (step < 0 ? 'prev' : 'next')];
        j += step;
      }
    }
    return [LANG_EN, 'default-en'];
  }

  resolveLangs(items, trace) {
    const n = items.length;
    const words = items.map((it, i) => it.kind === 'word' ? i : -1).filter((i) => i >= 0);
    for (const i of words) {
      const it = items[i], tok = it.text, lw = tok.toLowerCase();
      if (lw === 'rm') { it.label = 'RM'; it.why = 'ringgit-abbrev'; }
      else if (tok.length >= 2 && isUpper(tok) && isAlpha(tok) && !this.particleOf(tok) &&
               !this.bmLexicon.has(lw) && !this.enKnown(lw) && !has(LOCAL_EN, lw)) {
        it.label = 'ACR'; it.why = 'acronym-letters';
      } else if (tok.length === 1 && lw !== 'a' && lw !== 'i' && isAlpha(tok)) {
        it.label = 'ACR'; it.why = 'single-letter';
      } else [it.label, it.why] = this.classifyWord(tok);
    }
    for (let idx = 0; idx < words.length; idx++) {
      const i = words[idx], it = items[i];
      if (it.text.toLowerCase() === 'one' && it.label !== 'PART') {
        let j = i + 1;
        while (j < n && items[j].kind === 'space') j++;
        const final = j >= n || items[j].kind === 'punct';
        const prev = idx > 0 ? items[words[idx - 1]].text.toLowerCase() : '';
        if (final && prev && !ONE_BLOCK_PREV.has(prev) && !/^\d$/.test(prev) && words[idx - 1] === RojakG2P.prevNonspace(items, i)) {
          it.label = 'PART'; it.why = 'sentence-final-one'; it.particle_key = 'one';
        }
      }
    }
    for (let idx = 0; idx < words.length - 2; idx++) {
      const a = items[words[idx]], b = items[words[idx + 1]], c = items[words[idx + 2]];
      if ([a.text.toLowerCase(), b.text.toLowerCase(), c.text.toLowerCase()].join('|') === CAN_OR_NOT.join('|') &&
          words[idx + 1] === RojakG2P.nextNonspace(items, words[idx]) &&
          words[idx + 2] === RojakG2P.nextNonspace(items, words[idx + 1])) {
        a.label = 'PHRASE'; a.why = 'can-or-not'; a.phrase = 3;
        b.label = 'SKIP'; b.skip = true;
        c.label = 'SKIP'; c.skip = true;
      }
    }
    for (const i of words) {
      const it = items[i];
      if (it.label !== 'AMB' && it.label !== 'UNK') continue;
      const nb = [];
      for (const step of [-1, 1]) {
        let j = i + step;
        while (j >= 0 && j < n && ['space','num','symbol'].includes(items[j].kind)) j += step;
        nb.push(j >= 0 && j < n && items[j].kind === 'word' ? items[j].label : null);
      }
      if (nb.includes('MS')) { it.label = 'MS'; it.why += '->ms(context ' + nb + ')'; }
      else if (it.label === 'AMB') { it.label = 'EN'; it.why += '->en(context ' + nb + ')'; }
      else { it.label = 'OOV'; it.why = 'unknown-word(context ' + nb + ')'; }
    }
    for (const i of words) {
      const it = items[i];
      if (!it.skip) trace.push({ step: 'classify', word: it.text, label: it.label, why: it.why });
    }
    for (let i = 0; i < n; i++) {
      const it = items[i];
      if (it.kind !== 'num' && it.kind !== 'symbol') continue;
      const [lg, why] = this.ctxLang(items, i);
      it.lang = lg;
      trace.push({ step: 'number_lang', text: it.text, lang: LANG_NAME[lg], why });
    }
  }

  expandNum(it, nxtText, lang) {
    const t = it.text, sub = it.sub;
    if (lang === LANG_ZH) {
      if (sub === 'money') return zhMoney(t);
      if (sub === 'time') return zhTime(t);
      if (sub === 'date') return zhDate(t);
      if (sub === 'phone') return zhDigits(t.replace(/\D/g, ''));
      if (sub === 'pct') return '百分之' + zhNumber(t.replace(/%\s*$/, '').trim());
      if (sub === 'ord') return '第' + zhNumber(t.replace(/\D/g, ''));
      if (sub === 'range') { const [a, b] = t.split(/\s?[-–]\s?/); return zhNumber(a) + '到' + zhNumber(b); }
      const m = t.match(/^([\d,]*\.?\d+)(km\/h|km|kg|cm|mm|ml|mg)?$/);
      const val = m ? m[1] : t, unit = m ? m[2] : null;
      const units = { km:'公里', kg:'公斤', cm:'厘米', mm:'毫米', ml:'毫升', mg:'毫克', 'km/h':'公里每小时' };
      if (/^\d{4}$/.test(val) && [...nxtText][0] === '年') return zhDigits(val);
      return zhNumber(val, nxtText) + (units[unit || ''] || '');
    }
    let s = t;
    if (sub === 'time' && !s.includes(':')) s = s.replace(/^(\d{1,2})/, '$1:00');
    if (sub === 'phone' || (sub === 'num' && /^(0\d+|\d{8,})$/.test(s.replace(/,/g, '')))) {
      const names = lang === LANG_MS
        ? ['kosong','satu','dua','tiga','empat','lima','enam','tujuh','lapan','sembilan']
        : ['zero','one','two','three','four','five','six','seven','eight','nine'];
      return [...s.replace(/\D/g, '')].map((c) => names[+c]).join(' ');
    }
    if (sub === 'range') {
      const [a, b] = s.split(/\s?[-–]\s?/);
      return this.normText(a, lang) + (lang === LANG_MS ? ' hingga ' : ' to ') + this.normText(b, lang);
    }
    return this.normText(s, lang);
  }
  normText(t, lang) { return lang === LANG_MS ? msNorm(t) : enNormalize(t); }

  expandAndSegment(items, trace, errors, warnings) {
    const n = items.length, flat = [];
    for (let i = 0; i < n; i++) {
      const it = items[i], k = it.kind;
      if (k === 'space') flat.push({ t: 'sp' });
      else if (k === 'punct') flat.push({ t: 'punct', text: it.text });
      else if (k === 'han') flat.push({ t: 'han', text: it.text });
      else if (k === 'num' || k === 'symbol') {
        const lang = it.lang;
        const nxtText = i + 1 < n && items[i + 1].kind === 'han' ? items[i + 1].text : '';
        let txt;
        if (k === 'symbol') txt = SYMBOL_WORDS[it.text][lang - 1];
        else {
          try { txt = this.expandNum(it, nxtText, lang); }
          catch (e) { errors.push({ type: 'number_parse', text: it.text, detail: String(e) }); continue; }
        }
        trace.push({ step: 'number_expand', text: it.text, lang: LANG_NAME[lang], to: txt });
        if (lang === LANG_ZH) flat.push({ t: 'han', text: txt });
        else {
          for (const w of txt.match(/[A-Za-z\u00c0-\u00ff]+(?:['’][A-Za-z]+)?/g) || []) {
            flat.push({ t: 'word', text: w,
              label: lang === LANG_MS ? 'MS' : (has(LOCAL_EN, w.toLowerCase()) ? 'LOCAL' : 'EN'),
              why: 'number-expansion', forced: true });
          }
        }
      } else if (k === 'word') {
        if (it.skip) continue;
        flat.push({ t: 'word', text: it.text, label: it.label, why: it.why,
          particle_key: it.particle_key, phrase: it.phrase });
      }
    }
    for (let j = 0; j < flat.length; j++) {
      const f = flat[j];
      if (f.t !== 'word' || f.label !== 'RM') continue;
      let lg = LANG_EN;
      for (const step of [-1, 1]) {
        let q = j + step, found = null;
        while (q >= 0 && q < flat.length) {
          const ff = flat[q];
          if (ff.t === 'punct') break;
          if (ff.t === 'han') { found = LANG_ZH; break; }
          if (ff.t === 'word' && ff.label !== 'RM') { found = ff.label === 'MS' ? LANG_MS : LANG_EN; break; }
          q += step;
        }
        if (found) { lg = found; break; }
      }
      flat[j] = lg === LANG_ZH ? { t: 'han', text: '令吉' }
        : { t: 'word', text: 'ringgit', label: 'LOCAL', why: 'RM', forced: true };
    }
    const segs = [];
    let cur = null;
    this._lastFlat = flat;
    const close = () => { if (cur !== null) { segs.push(cur); cur = null; } };
    for (const f of flat) {
      const t = f.t;
      if (t === 'sp') { if (cur && cur.type === 'span' && cur.lang !== LANG_ZH) cur.gap = true; continue; }
      if (t === 'punct') { close(); segs.push({ type: 'punct', text: f.text }); continue; }
      if (t === 'han') {
        if (cur && cur.type === 'span' && cur.lang === LANG_ZH) { cur.text += f.text; continue; }
        close(); cur = { type: 'span', lang: LANG_ZH, text: f.text }; continue;
      }
      const lab = f.label;
      if (lab === 'PART' || lab === 'PHRASE') {
        close(); segs.push({ type: 'span', lang: LANG_EN, particle: true, words: [f] }); continue;
      }
      const lang = (lab === 'MS' || lab === 'OOV') ? LANG_MS : LANG_EN;
      if (lab === 'OOV' && this.strictOov) errors.push({ type: 'oov_word', text: f.text, detail: 'unknown Latin word (strict_oov)' });
      if (cur && cur.type === 'span' && cur.lang === lang && !cur.particle) cur.words.push(f);
      else { close(); cur = { type: 'span', lang, words: [f] }; }
    }
    close();
    return segs;
  }

  render(segs, trace, errors, warnings) {
    const spans = [], pieces = [];
    let openQ = false;
    for (const s of segs) {
      if (s.type === 'punct') {
        const p = s.text;
        let kind = 'punct';
        if (p === '"') { kind = openQ ? 'close' : 'open'; openQ = !openQ; }
        else if (p === '“' || p === '(') kind = 'open';
        else if (p === '”' || p === ')') kind = 'close';
        pieces.push([p, LANG_PAD, kind]);
        continue;
      }
      let ph, rec;
      if (s.lang === LANG_ZH) {
        const [p, extra] = this.phonZh(s.text, trace, errors);
        ph = p; rec = { lang: 'ZH', text: s.text, phonemes: ph, ...extra };
      } else if (s.particle) {
        const w = s.words[0];
        ph = this.phonParticle(w, trace);
        rec = { lang: 'EN', text: w.text, phonemes: ph, particle: true };
      } else if (s.lang === LANG_MS) {
        const [p, words] = this.phonMs(s.words, trace, errors, warnings);
        ph = p; rec = { lang: 'MS', text: s.words.map((w) => w.text).join(' '), phonemes: ph, words };
      } else {
        const [p, words] = this.phonEn(s.words, trace, errors);
        ph = p; rec = { lang: 'EN', text: s.words.map((w) => w.text).join(' '), phonemes: ph, words };
      }
      const ids = [];
      for (const c of ph) {
        if (has(vocab, c)) ids.push(vocab[c]);
        else if (c === ' ') ids.push(SPACE_ID);
        else if (c === UNK) continue;
        else errors.push({ type: 'unmapped_symbol', symbol: c, span: rec.text, lang: rec.lang });
      }
      rec.ids = ids;
      spans.push(rec);
      pieces.push([ph, { EN: LANG_EN, MS: LANG_MS, ZH: LANG_ZH }[rec.lang], 'span']);
    }
    const allIds = [0], langIds = [0], buf = [];
    let prevKind = null;
    for (const [text, lg, kind] of pieces) {
      const needSpace = prevKind !== null && (kind === 'span' || kind === 'open') && prevKind !== 'open';
      if (needSpace) { buf.push(' '); allIds.push(SPACE_ID); langIds.push(0); }
      if (kind === 'span') {
        buf.push(text);
        for (const c of text) if (has(vocab, c)) { allIds.push(vocab[c]); langIds.push(lg); }
      } else {
        buf.push(text);
        if (has(vocab, text)) { allIds.push(vocab[text]); langIds.push(0); }
        else errors.push({ type: 'unmapped_symbol', symbol: text, span: text, lang: 'PUNCT' });
      }
      prevKind = kind;
    }
    allIds.push(0); langIds.push(0);
    if (allIds.length > 512) warnings.push({ type: 'too_long', n_ids: allIds.length });
    return { ids: allIds, lang_ids: langIds, phonemes: buf.join(''), spans };
  }

  phonParticle(w, trace) {
    if (w.label === 'PHRASE') { trace.push({ step: 'particle', text: 'can or not', phonemes: CAN_OR_NOT_PH }); return CAN_OR_NOT_PH; }
    const key = w.particle_key || this.particleOf(w.text);
    const ph = key === 'one' ? ONE_PARTICLE : PARTICLES[key];
    trace.push({ step: 'particle', text: w.text, key, phonemes: ph });
    return ph;
  }

  phonZh(text, trace, errors) {
    if (!this.zhEngine) { errors.push({ type: 'zh_frontend_exception', text, detail: 'ZH engine not loaded' }); return ['', { tones: [] }]; }
    let result, tokens;
    try { [result, tokens] = this.zhEngine.__call__ ? this.zhEngine.__call__(text) : this.zhEngine(text); }
    catch (e) { errors.push({ type: 'zh_frontend_exception', text, detail: String(e) }); return ['', { tones: [] }]; }
    const syl = [];
    if (tokens.map((tk) => tk.text).join('') !== text) errors.push({ type: 'zh_not_covered', text });
    for (const tk of tokens) {
      let ph = tk.phonemes;
      if (ph == null || ph.includes(UNK)) {
        errors.push({ type: 'zh_unk', text: tk.text, phonemes: ph });
        trace.push({ step: 'zh_word', text: tk.text, phonemes: ph, error: true });
        continue;
      }
      const tones = [...ph].filter((c) => '12345'.includes(c)).map(Number);
      const nhan = [...tk.text].length;
      const expect = nhan - ('R'.includes(ph) && tk.text.endsWith('儿') ? 1 : 0);
      if (!ph || tones.length !== expect) errors.push({ type: 'zh_syllable_mismatch', text: tk.text, phonemes: ph, tones });
      if (this.zhGe4 && tk.text.endsWith('个') && tones.length && tones[tones.length - 1] === 5) {
        ph = ph.endsWith('5') ? ph.slice(0, -1) + '4' : ph;
        tones[tones.length - 1] = 4;
        tk.phonemes = ph;
        trace.push({ step: 'zh_ge4', text: tk.text });
      }
      syl.push({ word: tk.text, phonemes: ph, tones });
      trace.push({ step: 'zh_word', text: tk.text, phonemes: ph, tones });
    }
    const out = tokens.map((tk) => (tk.phonemes || UNK) + (tk.whitespace || '')).join('').replace(/\0/g, '');
    return [out, { tones: syl.flatMap((w) => w.tones), zh_words: syl }];
  }

  phonEn(words, trace, errors) {
    if (!this.enEngine) { errors.push({ type: 'en_exception', text: words.map((w) => w.text).join(' '), detail: 'EN engine not loaded' }); return ['', []]; }
    const parts = [], plain = [], applied = {};
    for (const w of words) {
      const tx = w.text, lw = tx.toLowerCase().replace(/’/g, "'");
      let ph = null, why = null;
      if (w.label === 'ACR') { ph = [...lw].filter((c) => has(LETTERS, c)).map((c) => LETTERS[c]).join(' '); why = 'letters'; }
      else if (has(LOCAL_EN, lw)) { ph = LOCAL_EN[lw]; why = 'singlish-lex'; }
      else if (lw.endsWith('s') && has(LOCAL_EN, lw.slice(0, -1))) { ph = LOCAL_EN[lw.slice(0, -1)] + 'z'; why = 'singlish-lex(plural)'; }
      else if (this.accentLayer === 'all' && has(this.accentMap, lw) && !has(PARTICLES, lw)) { ph = this.accentMap[lw]; why = 'accent_B'; }
      if (ph !== null) { applied[tx] = [ph, why]; parts.push(`[${tx}](/${ph}/)`); }
      else {
        const us = !this.enKnown(lw) ? this.usVariant(lw) : null;
        if (us) { applied[tx] = [null, 'us-spelling:' + us]; parts.push(us); }
        else parts.push(tx);
      }
      plain.push(tx);
    }
    let ps, toks;
    try {
      const res = this.enEngine.phonemize ? this.enEngine.phonemize(parts.join(' ')) : this.enEngine(parts.join(' '));
      [ps, toks] = Array.isArray(res) ? res : [res.phonemes, res.tokens];
    }
    catch (e) { errors.push({ type: 'en_exception', text: plain.join(' '), detail: String(e) }); return ['', []]; }
    const wl = [];
    for (const tk of toks) {
      if (tk.phonemes == null || tk.phonemes.includes(UNK)) errors.push({ type: 'en_unk', text: tk.text });
      wl.push({ w: tk.text, ph: tk.phonemes });
    }
    trace.push({ step: 'en_span', text: plain.join(' '), phonemes: ps, overrides: Object.fromEntries(Object.entries(applied).map(([k, v]) => [k, v[1]])) });
    return [String(ps || '').trim(), wl];
  }

  phonMs(words, trace, errors, warnings) {
    const out = [], wl = [];
    words.forEach((w, idx) => {
      const tx = w.text;
      const lw = tx.toLowerCase().replace(/’/g, "'").replace(/^'+|'+$/g, '');
      let why = 'kecil-ms-g2p', ph;
      if (w.label === 'ACR') { ph = [...lw].filter((c) => has(LETTERS, c)).map((c) => LETTERS[c]).join(' '); why = 'letters'; }
      else if (this.accentLayer === 'all' && has(this.accentMap, lw) && !has(PARTICLES, lw)) { ph = this.accentMap[lw]; why = 'accent_B'; }
      else if (has(MS_WORD_OVERRIDES, lw)) { ph = MS_WORD_OVERRIDES[lw]; why = 'ms-override(keeps k)'; }
      else {
        try { ph = this.ms.word(stripAccents(tx).toLowerCase(), idx === 0); }
        catch (e) { errors.push({ type: 'ms_exception', text: tx, detail: String(e) }); ph = ''; }
        if (this.msFinalK === 'k') ph = ph.replace(/ʔ/g, 'k');
      }
      if (w.label === 'OOV') warnings.push({ type: 'oov_to_ms', text: tx });
      if (!ph) errors.push({ type: 'ms_empty', text: tx });
      out.push(ph);
      wl.push({ w: tx, ph, why: why + (w.label === 'OOV' ? '(oov)' : '') });
    });
    const ps = out.filter(Boolean).join(' ');
    trace.push({ step: 'ms_span', text: words.map((w) => w.text).join(' '), phonemes: ps });
    return [ps, wl];
  }
}

// Full inference path: g2p -> local_layer.localize -> token ids.
export function idsFromText(text, { enEngine, zhEngine, tamil = false, rules, g2pOut } = {}) {
  const engine = new RojakG2P({ enEngine, zhEngine, tamil });
  const o = g2pOut || engine.g2p(text);
  const [ids, langIds] = localize(o.ids, o.lang_ids, rules);
  return { ids, langIds, g2p: o };
}
