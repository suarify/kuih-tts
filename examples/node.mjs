// Node 20+ example: synthesize a rojak sentence to WAV from a local ONNX file.
//   node examples/node.mjs /path/to/kuih-tts-2m-yana-0.1.onnx
import { writeFileSync } from 'node:fs';
import { speak, listVoices } from '../src/index.js';

const modelPath = process.argv[2];
if (!modelPath) {
  console.log('voices:', listVoices().map((v) => `${v.key}(${Object.keys(v.sizes).join('/')})`).join(', '));
  console.log('usage: node examples/node.mjs <path-to-onnx>');
  process.exit(0);
}
const text = process.argv[3] || 'Kalau hujan nanti, saya ambil awak dekat stesen.';
const { wav, audio, sampleRate } = await speak(text, { voice: 'yana', size: '2m', modelPath });
writeFileSync('kuih-out.wav', Buffer.from(wav));
console.log(`wrote kuih-out.wav · ${(audio.length / sampleRate).toFixed(2)} s @ ${sampleRate} Hz`);
