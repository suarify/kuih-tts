// Tamil script -> Malaysian-chat romanization (rides LANG_MS).
// Port of tamil_layer.py (Yashini/Yogeshan frontends).
import tamilWords from '../frontend-data/tamil-words.json' with { type: 'json' };

const V = { 'அ':'a','ஆ':'a','இ':'i','ஈ':'i','உ':'u','ஊ':'u','எ':'e','ஏ':'e','ஐ':'ai','ஒ':'o','ஓ':'o','ஔ':'au' };
const S = { 'ா':'a','ி':'i','ீ':'i','ு':'u','ூ':'u','ெ':'e','ே':'e','ை':'ai','ொ':'o','ோ':'o','ௌ':'au' };
const VIRAMA = '்';
const C = {
  'க':['k','g'],'ங':['ng','ng'],'ச':['s','s'],'ஞ':['ny','ny'],'ட':['t','d'],'ண':['n','n'],
  'த':['t','d'],'ந':['n','n'],'ப':['p','b'],'ம':['m','m'],'ய':['y','y'],'ர':['r','r'],
  'ல':['l','l'],'வ':['v','v'],'ழ':['l','l'],'ள':['l','l'],'ற':['r','r'],'ன':['n','n'],
  'ஜ':['j','j'],'ஷ':['sh','sh'],'ஸ':['s','s'],'ஹ':['h','h'],
};
const NASAL = new Set(['ங','ஞ','ண','ந','ம','ன']);

function syllables(w) {
  const out = [];
  let i = 0;
  while (i < w.length) {
    const ch = w[i];
    if (Object.hasOwn(V, ch)) { out.push([null, V[ch]]); i++; continue; }
    if (ch === 'ஃ') { out.push(['h_', '']); i++; continue; }
    if (Object.hasOwn(C, ch)) {
      const nxt = i + 1 < w.length ? w[i + 1] : '';
      if (nxt === VIRAMA) { out.push([ch, '']); i += 2; }
      else if (Object.hasOwn(S, nxt)) { out.push([ch, S[nxt]]); i += 2; }
      else { out.push([ch, 'a']); i++; }
      continue;
    }
    i++;
  }
  return out;
}

export function romanizeWord(w) {
  const syl = syllables(w);
  const res = [];
  for (let j = 0; j < syl.length; j++) {
    const [c, v] = syl[j];
    if (c === null) { res.push(v); continue; }
    if (c === 'h_') { res.push('h'); continue; }
    const prev = j ? syl[j - 1] : null;
    const [prevC, prevV] = prev || [null, null];
    const geminate = prev !== null && prevC === c && prevV === '';
    if (c === 'ற' && geminate) { res[res.length - 1] = 't'; res.push('r' + v); continue; }
    if (c === 'ச' && geminate) { res[res.length - 1] = ''; res.push('ch' + v); continue; }
    if (c === 'ச' && prevC === 'ஞ' && prevV === '') { res[res.length - 1] = 'n'; res.push('j' + v); continue; }
    if (geminate) { res.push(C[c][0] + v); continue; }
    const nxt = j + 1 < syl.length ? syl[j + 1] : [null, null];
    if (v === '' && nxt[0] === c) { res.push(C[c][0]); continue; }
    const soft = prev !== null && (prevV !== '' || NASAL.has(prevC));
    res.push(C[c][soft ? 1 : 0] + v);
  }
  return res.join('');
}

export function romanize(text) {
  return String(text).replace(/[\u0B80-\u0BFF]+/g, (m) => romanizeWord(m));
}

export const TAMIL_WORDS = new Set(tamilWords);
