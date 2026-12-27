// Generate one "strength" sample per voice (1MB model) into docs/audio/.
// Each line leans on what that voice does best: its home language mix,
// with pauses and harder sentences (religious greetings, particles, ...).
// Run: node scripts/make-showcase-audio.mjs   (Node 20+)
import { mkdirSync, writeFileSync } from 'node:fs';
import { speak } from '../src/index.js';

const SHOWCASE = {
  yeeling: '明天早上十点，我们在楼下见，可以吗？... 记得带伞哦，今天可能会下雨！然后我们一起去吃好吃的，好不好？',
  yiklun: 'Alhamdulillah, waalaikumsalam warahmatullahi wabarakatuh... Hujan lebat betul hari ini, jalan pun sesak sangat!',
  yamini: 'Aiyah, closing already meh? Can wait lah, shop close soon leh... You want takeaway or not hor? Confirm nice one lor, very cheap mah!',
  yogesh: 'Dei macha... dengar ni, satu megabyte saja, power gila! You want takeaway or not hor? Confirm sedap one lor!',
  yana: 'Wey bro... jom tapau kuih seri muka! Lepas tu lepak mamak, boleh? Confirm best one lah!',
  yazir: 'Alhamdulillah, selamat pagi semua... Hari ini cuaca baik betul, sesuai sangat pekena teh tarik panas-panas!',
  yashini: 'வணக்கம், நீங்க எப்படி இருக்கீங்க? ... இன்னைக்கு மழை ரொம்ப ஜாஸ்தி, ஜாக்கிரதையா வாங்க!',
  yogeshan: 'வணக்கம் machan... நாளைக்கு kita jumpa di stesen, jangan lambat okay? Boleh吗？',
  yeelian: '今仔日早起，我去巴剎買菜。阿婆講魚仔真新鮮，我就買兩尾轉來煮湯，囝仔食甲真歡喜，講明仔載閣欲食！汝今仔日欲去佗位？汝食飽未？',
  yiklung: '汝食飽未？若未食，我煮好食的粿條互汝食！我今仔日真歡喜，因為今仔日天氣真好，明仔載我閣欲去巴剎買菜。',
  yeelinghk: '你今日食咗飯未呀？我哋聽日一齊去飲茶，好唔好？呢間茶餐廳啲奶茶好好飲！',
  yiklunghk: '唔好意思，我遲到咗少少。落雨喇，記得帶遮呀！多謝晒，你真係幫咗我好大忙。',
};
const SIZE_OVERRIDE = { yiklunghk: '9m' };

mkdirSync(new URL('../docs/audio/', import.meta.url), { recursive: true });
for (const [voice, text] of Object.entries(SHOWCASE)) {
  const { audio, sampleRate, wav } = await speak(text, { voice, size: SIZE_OVERRIDE[voice] || '1m' });
  writeFileSync(new URL(`../docs/audio/${voice}-showcase.wav`, import.meta.url), Buffer.from(wav));
  let peak = 0;
  for (const x of audio) peak = Math.max(peak, Math.abs(x));
  console.log(`${voice.padEnd(10)} ${(audio.length / sampleRate).toFixed(2)}s peak=${peak.toFixed(3)}`);
}
console.log('showcase samples written to docs/audio/');
