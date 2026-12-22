// Compare the JS Mandarin G2P against Python misaki ZHFrontend fixtures.
// Run: node test/zh.mjs   (Node 20+, JSON import attributes)
import { readFileSync } from 'node:fs';
import { createZhFrontend, ZH_MAP } from '../src/g2p/zh.js';

const fixtures = JSON.parse(readFileSync(new URL('./zh-fixtures.json', import.meta.url), 'utf8'));
const zh = createZhFrontend();

function lev(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

let exact = 0, exactNoSlash = 0, totalChar = 0, editDist = 0, exactTokens = 0, totalTokens = 0;
const diffs = [];
for (const fx of fixtures) {
  const [result, tokens] = zh.__call__(fx.text);
  if (result === fx.result) exact++;
  if (result.replaceAll('/', '') === fx.result.replaceAll('/', '')) exactNoSlash++;
  const expChars = [...fx.result], gotChars = [...result];
  totalChar += Math.max(expChars.length, gotChars.length);
  editDist += lev(expChars, gotChars);
  for (let i = 0; i < Math.max(tokens.length, fx.tokens.length); i++) {
    const e = fx.tokens[i], g = tokens[i];
    totalTokens++;
    if (e && g && e.text === g.text && e.phonemes === g.phonemes && e.whitespace === g.whitespace) exactTokens++;
  }
  if (result !== fx.result) {
    diffs.push({ text: fx.text, expected: fx.result, got: result,
      expTokens: fx.tokens.map(t => `${t.text}:${t.phonemes}${t.whitespace}`).join(' | '),
      gotTokens: tokens.map(t => `${t.text}:${t.phonemes}${t.whitespace}`).join(' | ') });
  }
}

console.log('ZH_MAP entries:', Object.keys(ZH_MAP).length);
console.log('sentences:', fixtures.length);
console.log('exact result match:', `${exact}/${fixtures.length}`, `(${(100 * exact / fixtures.length).toFixed(1)}%)`);
console.log('exact ignoring "/" word separators:', `${exactNoSlash}/${fixtures.length}`,
  `(${(100 * exactNoSlash / fixtures.length).toFixed(1)}%)`);
console.log('exact token match:', `${exactTokens}/${totalTokens}`, `(${(100 * exactTokens / totalTokens).toFixed(1)}%)`);
console.log('char-level phoneme accuracy (1 - editDistance/maxLen):',
  `${(100 * (1 - editDist / totalChar)).toFixed(2)}%`, `(edits ${editDist}/${totalChar})`);
console.log('');
for (const d of diffs.slice(0, 12)) {
  console.log('TEXT    :', d.text);
  console.log('EXPECTED:', d.expected);
  console.log('GOT     :', d.got);
  console.log('EXP TOK :', d.expTokens);
  console.log('GOT TOK :', d.gotTokens);
  console.log('');
}
if (diffs.length > 12) console.log(`... ${diffs.length - 12} more diffs`);
