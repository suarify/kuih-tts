// Generate one "strength" sample per voice (1MB model) into docs/audio/.
// Each line leans on what that voice does best: its home language mix.
// Run: node scripts/make-showcase-audio.mjs   (Node 20+)
import { mkdirSync, writeFileSync } from 'node:fs';
import { speak } from '../src/index.js';

const SHOWCASE = {
  yeeling: '明天早上十点，我们在楼下见，可以吗？',
  yiklun: 'Kalau hujan nanti, saya ambil awak dekat stesen.',
  yamini: 'Already close meh? Can wait lah.',
  yogesh: 'Dei macha, listen to this, one megabyte only, power ah!',
  yana: 'Wey bro, jom tapau kuih seri muka! Then lepak mamak later, can?',
  yazir: 'Selamat pagi semua! Hari ini cuaca baik, sesuai sangat pekena teh tarik.',
  yashini: 'வணக்கம், நீங்க எப்படி இருக்கீங்க?',
  yogeshan: 'வணக்கம் machan, நாளைக்கு kita jumpa di stesen, boleh吗？',
  yeelian: '汝今仔日欲去佗位？',
  yiklung: '汝食飽未？',
};

mkdirSync(new URL('../docs/audio/', import.meta.url), { recursive: true });
for (const [voice, text] of Object.entries(SHOWCASE)) {
  const { audio, sampleRate, wav } = await speak(text, { voice, size: '1m' });
  writeFileSync(new URL(`../docs/audio/${voice}-showcase.wav`, import.meta.url), Buffer.from(wav));
  let peak = 0;
  for (const x of audio) peak = Math.max(peak, Math.abs(x));
  console.log(`${voice.padEnd(10)} ${(audio.length / sampleRate).toFixed(2)}s peak=${peak.toFixed(3)}`);
}
console.log('showcase samples written to docs/audio/');
