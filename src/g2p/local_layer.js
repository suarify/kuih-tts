// Inference-time Malaysian/Singlish phoneme layer on rojak G2P output ids
// (v1.1 vocab). Fixed rule order, matching local_layer.py exactly.
import vocab from '../frontend-data/vocab-v11.json' with { type: 'json' };

const I = (c) => vocab[c];
export const ZH = 3, EN = 1, MS = 2;
const VOW = new Set([...'aeiouɑɐɒæɔəɛɜɪʊʌᵻAIOQWYᵊɨ'].map(I));
const STRESS = new Set([...'ˈˌː'].map(I));
const EN_SUB = {
  th: { θ: 't', ð: 'd' },
  flap: { T: 't', ɾ: 't' },
  mono: { A: 'e', O: 'o' },
  ae: { æ: 'ɛ' },
  strut: { ʌ: 'a', ɑ: 'a' },
};
const ZH_ENG = { ㄥ: 'ㄣ', 应: '阴' };
export const ALL = ['zh_deretro', 'zh_eng', 'en_nonrhotic', 'en_th', 'en_flap', 'en_mono', 'en_ae', 'en_strut'];

export function localize(idsIn, langIn, rules = ALL) {
  let ids = Array.from(idsIn);
  let lg = Array.from(langIn);
  const sub = (table, lang) => {
    const tab = new Map(Object.entries(table).map(([a, b]) => [I(a), I(b)]));
    for (let i = 0; i < ids.length; i++) if (lg[i] === lang && tab.has(ids[i])) ids[i] = tab.get(ids[i]);
  };
  if (rules.includes('zh_deretro')) {
    const tab = new Map([[I('ㄓ'), I('ㄗ')], [I('ㄔ'), I('ㄘ')], [I('ㄕ'), I('ㄙ')]]);
    const snap = ids.slice();
    for (let i = 0; i < snap.length; i++) {
      if (lg[i] === ZH && tab.has(snap[i])) {
        ids[i] = tab.get(snap[i]);
        if (i + 1 < ids.length && ids[i + 1] === I('十')) ids[i + 1] = I('ㄭ');
      }
    }
  }
  if (rules.includes('zh_eng')) sub(ZH_ENG, ZH);
  for (const k of ['th', 'flap', 'mono', 'ae', 'strut']) {
    if (rules.includes('en_' + k)) sub(EN_SUB[k], EN);
  }
  if (rules.includes('en_nonrhotic')) {
    const o = [], ol = [];
    for (let i = 0; i < ids.length; i++) {
      const t = ids[i];
      if (lg[i] === EN && t === I('ɹ')) {
        let j = o.length - 1;
        while (j >= 0 && STRESS.has(o[j])) j--;
        let k = i + 1;
        while (k < ids.length && STRESS.has(ids[k])) k++;
        if (j >= 0 && VOW.has(o[j]) && !(k < ids.length && VOW.has(ids[k]))) continue;
      }
      o.push(t); ol.push(lg[i]);
    }
    ids = o; lg = ol;
  }
  return [ids, lg];
}

export function tokenToId(ch) {
  return Object.hasOwn(vocab, ch) ? vocab[ch] : undefined;
}
export { vocab };
