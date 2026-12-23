# @suarify/kuih-tts

Malaysian rojak text-to-speech in the browser or Node.js. Runs Suarify's
Kuih TTS ONNX voices locally (onnxruntime-web WASM in browsers,
onnxruntime-node CPU in Node): Singlish, Bahasa Malaysia, Mandarin, code
switching, plus experimental Tamil on Yashini/Yogeshan and a pure-Hokkien
Yeelian voice. No Python server.

## Install

```bash
npm i @suarify/kuih-tts
```

Node 20+ for server-side inference; browsers need no native runtime.

## Model access

The Kuih model repositories on Hugging Face are **public** — models
download automatically on first use, no account needed. You can also
point `modelUrl`/`modelPath` at an ONNX file you already have, or pass
an HF token (`HF_TOKEN` env var in Node, or the `hfToken` option) if
you ever self-host gated copies:

```js
import { speak, listVoices } from '@suarify/kuih-tts';

console.log(listVoices().map(v => [v.key, Object.keys(v.sizes)]));

const { audio, sampleRate, wav } = await speak(
  '我帮你check一下，kalau boleh, I call you back later lah.',
  { voice: 'yana', size: '9m', hfToken: process.env.HF_TOKEN }
);
// audio: Float32Array mono @ 24000 Hz; wav: ArrayBuffer (16-bit PCM)
```

Browser (streaming chunk-by-chunk via Web Audio):

```js
import { loadTTS } from '@suarify/kuih-tts';
const tts = await loadTTS({ voice: 'yashini', size: '2m', modelUrl: '/models/kuih-tts-2m-yashini-0.1.onnx' });
for await (const chunk of tts.stream('வணக்கம், நீங்க எப்படி இருக்கீங்க?')) {
  // chunk: Float32Array mono @ 24 kHz, ready to queue into an AudioBufferSourceNode
}
```

## Voices and sizes

Standardized names: `kuih-tts-<size>-<voice>-<version>`.

| Voice | Sizes (standardized) | Graph RTF / speed* (1M · 2M · 9M) |
| --- | --- | --- |
| Yeeling | `kuih-tts-1m-yeeling-0.1`, `kuih-tts-2m-yeeling-0.1`, `kuih-tts-9m-yeeling-0.3` | 0.033 · 30.4× · 0.039 · 25.9× · 0.043 · 23.3× realtime |
| Yeelian (+ Hokkien) | `kuih-tts-1m-yeelian-0.1`, `kuih-tts-9m-yeelian-1.0` | 0.045 · 22.5× · 0.044 · 22.9× realtime |
| Yiklung (+ Hokkien) | `kuih-tts-1m-yiklung-0.1`, `kuih-tts-9m-yiklung-1.0` | 0.056 · 17.8× · 0.076 · 13.2× realtime |
| Yiklun | `kuih-tts-1m-yiklun-0.1`, `kuih-tts-2m-yiklun-0.1`, `kuih-tts-9m-yiklun-1.0` | 0.040 · 24.8× · 0.047 · 21.2× · 0.049 · 20.4× |
| Yamini | `kuih-tts-1m-yamini-0.1`, `kuih-tts-2m-yamini-0.1`, `kuih-tts-9m-yamini-1.0` | 0.032 · 31.6× · 0.041 · 24.6× · 0.043 · 23.5× |
| Yogesh | `kuih-tts-1m-yogesh-0.1`, `kuih-tts-2m-yogesh-0.1`, `kuih-tts-9m-yogesh-1.0` | 0.040 · 25.1× · 0.047 · 21.3× · 0.051 · 19.8× |
| Yana | `kuih-tts-1m-yana-0.1`, `kuih-tts-2m-yana-0.1`, `kuih-tts-9m-yana-1.0` | 0.034 · 29.9× · 0.043 · 23.2× · 0.043 · 23.2× |
| Yazir | `kuih-tts-1m-yazir-0.1`, `kuih-tts-2m-yazir-0.1`, `kuih-tts-9m-yazir-1.0` | 0.040 · 24.8× · 0.047 · 21.4× · 0.050 · 20.1× |
| Yashini (+ Tamil) | `kuih-tts-1m-yashini-0.1`, `kuih-tts-2m-yashini-0.1`, `kuih-tts-9m-yashini-1.0` | 0.033 · 30.4× · 0.039 · 25.8× · 0.042 · 24.1× |
| Yogeshan (+ Tamil) | `kuih-tts-1m-yogeshan-0.1`, `kuih-tts-2m-yogeshan-0.1`, `kuih-tts-9m-yogeshan-1.0` | 0.041 · 24.3× · 0.054 · 18.6× · 0.054 · 18.6× |

\*Local graph inference on 1 CPU thread (median), excluding frontend, EQ
post-filter and startup; see the Python host's MODELS.md for per-model
timing. In-browser WASM measured ~351 ms for 2.83 s audio on the 9M Yana
graph (~8× realtime) and ~270 ms for 2.77 s on the 2M Yana graph.

## API

- `speak(text, options)` → `{ audio, sampleRate, wav }`
- `speakPCM(text, options)` → `{ audio, sampleRate }`
- `stream(text, options)` → async generator of `Float32Array` per sentence
- `loadTTS(options)` → cached `KuihTTS` instance with `.speak()`, `.stream()`, `.synthChunk()`, `.phonemize()`
- `listVoices()` / `resolveVoice()` / `resolveModel()`
- `encodeWav(samples, sampleRate)` / `concatFloat32(chunks)` / `downloadWav()`
- `runtimeInfo()` / `checkOnnxRuntime()`

Options: `voice` (default `yeeling`), `size` (`1m` default / `2m` / `9m`),
`speed` (0.5–1.5), `pitch` (−4…+4 semitones; default +1 for Yeeling, 0
otherwise), `range` (0.5–1.5), `eq` (`match`, `bright`, `off`; applied
only where the voice publishes an EQ curve), `pause` between streamed
sentences, `modelUrl`, `modelPath`, `hfToken`, `provider`, `wasmPaths`,
`progressCallback`, `frontend`.

## Frontend pipeline

`src/g2p/` ports the Python rojak frontend: NFKC + Tamil romanization,
regex tokenizer (money/time/date/phone/percent/ordinal/range/number/Han/word),
language routing with Malay lexicon + affix rules and English dictionary
candidates, per-language number/date/time expansion into spoken words,
Kokoro v1.1 vocab mapping, and the inference-time `local_layer` rules
(retroflex de-retroflexion, English th/flap/monophthong/æ/strut/non-rhotic).

## Known limits

- Mandarin tone 2 may not rise enough; check numbers, negation and language switches by ear.
- Tamil script support on Yashini/Yogeshan is experimental (script romanized into Malay letter rules).
- Yeelian takes Hokkien in Hanzi; simplified-only characters not in the
  dictionary are reported as errors (same as the Python frontend without OpenCC).
- No acted emotion or style control; `pitch`/`range` scale pitch inside the graph and do not fix tones.
- Synthetic speech should be disclosed to listeners.

See [SKILL.md](SKILL.md) and [NOTICE](NOTICE).
