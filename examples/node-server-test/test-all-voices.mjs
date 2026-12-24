// Node server smoke test for @suarify/kuih-tts.
//
// Loads EVERY voice and size from the published npm package (models are
// public on Hugging Face, downloaded on first use), synthesizes one short
// line per combination, and verifies the audio is finite and non-silent.
// The 1MB rendering of each voice is saved to ../../docs/audio/ as a
// downloadable sample for the GitHub repository.
//
// Run:  npm install && npm test        (or: node test-all-voices.mjs)
import { mkdirSync, writeFileSync } from 'node:fs';
import { speak, listVoices } from '@suarify/kuih-tts';

const ROJAK = '我帮你check一下，kalau boleh, I call you back later lah.';
const HOKKIEN = '汝今仔日欲去佗位？';
const CANTONESE = '你今日食咗飯未呀？我哋聽日一齊去飲茶，好唔好？';

mkdirSync(new URL('../../docs/audio/', import.meta.url), { recursive: true });

let pass = 0, fail = 0;
for (const v of listVoices()) {
  const text = v.cantonese ? CANTONESE : v.hokkien ? HOKKIEN : ROJAK;
  for (const size of Object.keys(v.sizes)) {
    const label = `${v.key}-${size}`;
    const t0 = Date.now();
    try {
      const { audio, sampleRate, wav } = await speak(text, { voice: v.key, size });
      let peak = 0;
      for (const x of audio) peak = Math.max(peak, Math.abs(x));
      const secs = audio.length / sampleRate;
      const ok = Number.isFinite(peak) && peak > 0.05 && secs > 0.8;
      if (size === '1m') writeFileSync(new URL(`../../docs/audio/${v.key}-1m.wav`, import.meta.url), Buffer.from(wav));
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(16)} ${secs.toFixed(2)}s peak=${peak.toFixed(3)} ${Date.now() - t0}ms`);
      if (ok) pass++; else fail++;
    } catch (e) {
      fail++;
      console.log(`FAIL  ${label.padEnd(16)} ${e?.message || e}`);
    }
  }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
