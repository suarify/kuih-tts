// Tests for src/g2p/en.js against Python misaki.en.G2P(british=False, fallback=None)
// Run: node --test test/en.mjs  (Node >= 20)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEnG2P, US_VOCAB, LINK_REGEX, applyStress } from '../src/g2p/en.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = JSON.parse(fs.readFileSync(path.join(here, 'en-fixtures.json'), 'utf8'));
const en = createEnG2P();
const ALLOWED = new Set([...US_VOCAB, 'ˈ', 'ˌ', 'T', 'ɐ', ' ']); // 'T' = misaki ɾ->T, 'ɐ' = special-case 'a'

test('lexicon data: grown gold/silver maps and local overrides', () => {
  assert.ok(en.lexicon.golds['hello'], 'lowercase gold entry');
  assert.ok(en.lexicon.golds['Hello'], 'grown Titlecase variant of lowercase gold entry');
  assert.ok(en.lexicon.golds['monday'], 'grown lowercase variant of Titlecase gold entry');
  assert.ok(en.lexicon.silvers['aahing'], 'silver entry');
  assert.ok(Object.keys(en.lexicon.golds).length > 170000);
  assert.ok(Object.keys(en.lexicon.silvers).length > 180000);
  assert.ok(en.lexicon.locals['shopee'], 'Kuih local loanword');
});

test('known(): exact match with rojak_g2p.en_known candidate generation', () => {
  let mismatches = 0;
  for (const [word, expected] of Object.entries(fixtures.known_checks)) {
    const got = en.known(word);
    if (got !== expected) {
      mismatches++;
      console.error(`  known(${JSON.stringify(word)}): expected ${expected}, got ${got}`);
    }
  }
  assert.equal(mismatches, 0, 'all known() checks must match Python en_known');
});

test('common English words vs Python misaki (exact-match rate)', () => {
  let exact = 0;
  const mismatches = [];
  for (const item of fixtures.words) {
    const got = en.phonemize(item.input);
    if (got.phonemes === item.phonemes) {
      exact++;
      assert.deepEqual(got.tokens.map((t) => [t.text, t.phonemes]),
        item.tokens.map((t) => [t.text, t.phonemes]), `tokens for ${item.input}`);
    } else {
      mismatches.push({ word: item.input, expected: item.phonemes, got: got.phonemes });
    }
  }
  const rate = (100 * exact) / fixtures.words.length;
  console.log(`  misaki exact match: ${exact}/${fixtures.words.length} = ${rate.toFixed(1)}%`);
  if (mismatches.length) console.log('  mismatches:', mismatches);
  assert.ok(rate >= 95, `exact-match rate ${rate.toFixed(1)}% < 95%`);
});

test('bracket overrides LINK_REGEX and mixed strings', () => {
  assert.equal(LINK_REGEX.source, '\\[([^\\]]+)\\]\\(([^)]*)\\)');
  const m = LINK_REGEX.exec('[shopee](/ʃˈɑpi/)');
  assert.equal(m[1], 'shopee');
  assert.equal(m[2], '/ʃˈɑpi/');
  for (const item of fixtures.overrides) {
    const got = en.phonemize(item.input);
    assert.equal(got.phonemes, item.phonemes, `phonemes for ${item.input}`);
    assert.deepEqual(got.tokens.map((t) => [t.text, t.phonemes]),
      item.tokens.map((t) => [t.text, t.phonemes]), `tokens for ${item.input}`);
  }
  // Stress / flag overrides (misaki's LINK_REGEX features)
  assert.equal(en.phonemize('[hello](-0.5)').phonemes, 'həlˌO');
  assert.equal(en.phonemize('[hello](-2)').phonemes, 'həlO');
  assert.equal(en.phonemize('[hello](#a)').phonemes, 'həlˈO');
});

test('rule-based OOV fallback never returns ❓ and stays in misaki phoneme alphabet', () => {
  const oov = [...new Set([...fixtures.oov, 'postgres', 'nodejs', 'goreng', 'nasi', 'lemak', 'langsat', 'kuih', 'rojak', 'teh'])];
  for (const w of oov) {
    assert.equal(en.known(w), false, `${w} should be OOV`);
    const got = en.phonemize(w);
    assert.equal(got.tokens.length, 1, `one token for ${w}`);
    assert.equal(got.tokens[0].text, w);
    assert.ok(got.phonemes.length > 0, `non-empty fallback for ${w}`);
    assert.ok(!got.phonemes.includes('❓'), `no ❓ for ${w}`);
    for (const c of got.phonemes) {
      assert.ok(ALLOWED.has(c), `unknown phoneme ${JSON.stringify(c)} in ${w} -> ${got.phonemes}`);
    }
    assert.ok(got.phonemes.includes('ˈ') || got.phonemes.includes('ˌ'), `stress in ${w} -> ${got.phonemes}`);
    console.log(`  OOV ${w.padEnd(14)} -> ${got.phonemes}`);
  }
});

test('applyStress matches misaki stress rules', () => {
  assert.equal(applyStress('həlˈO', -0.5), 'həlˌO');
  assert.equal(applyStress('ˈæb', -2), 'æb');
  assert.equal(applyStress('ænd', 0.5), 'ˌænd');
  assert.equal(applyStress('ˌI', null), 'ˌI');
});
