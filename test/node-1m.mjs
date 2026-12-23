// Node end-to-end check with a local 1M ONNX file (onnxruntime-node).
// Usage: node test/node-1m.mjs <path-to-1mb-onnx> [voice]
import { writeFileSync } from 'node:fs';
import { speak } from '../src/index.js';

const modelPath = process.argv[2];
const voice = process.argv[3] || 'yana';
if (!modelPath) { console.log('usage: node test/node-1m.mjs <onnx-path> [voice]'); process.exit(0); }
const { audio, sampleRate, wav } = await speak('Kalau hujan nanti, saya ambil awak dekat stesen.', {
  voice, size: '1m', modelPath,
});
let peak = 0;
for (const x of audio) peak = Math.max(peak, Math.abs(x));
console.log(`node ${voice}-1m: ${(audio.length / sampleRate).toFixed(2)}s @ ${sampleRate}Hz peak=${peak.toFixed(3)} wavBytes=${wav.byteLength}`);
if (!(audio.length > 24000 && peak > 0.05)) {
  console.error('FAIL: audio too short/silent');
  process.exit(1);
}
writeFileSync('test/node-1m.wav', Buffer.from(wav));
