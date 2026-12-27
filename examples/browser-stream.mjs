// Browser example: load a local .onnx file and stream each sentence into Web Audio.
import { loadTTS } from '../src/index.js';

export async function streamToSpeakers({ url, text, voice = 'yana', size = '2m', eq = 'match', pitch = 0 }) {
  const tts = await loadTTS({ voice, size, modelUrl: url });
  const ctx = new AudioContext();
  if (ctx.state === 'suspended') await ctx.resume();
  for await (const pcm of tts.stream(text, { eq, pitch })) {
    const buf = ctx.createBuffer(1, pcm.length, 24000);
    buf.copyToChannel(pcm, 0);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    await new Promise((resolve) => { src.onended = resolve; src.start(); });
  }
}
