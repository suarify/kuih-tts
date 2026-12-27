# @suarify/kuih-tts

Malaysian rojak text-to-speech in the browser or Node.js. Runs Suarify's
Kuih TTS ONNX voices locally (onnxruntime-web WASM in browsers,
onnxruntime-node CPU in Node): Singlish, Bahasa Malaysia, Mandarin, code
switching, plus experimental Tamil on Yashini/Yogeshan, pure-Hokkien
Yeelian/Yiklung and pure-Cantonese (Hong Kong) Yeeling HK/Yiklung HK
voices. No Python server.

![Kuih TTS demo](https://suarify-kuih-tts.static.hf.space/docs/screenshot-kuih.jpg)

Try the main demo at https://suarify.github.io/kuih-tts/ and the pure
in-browser WebGPU voice-bot test tool (custom WebGPU kernels +
Malaysian ASR + Kuih TTS) at
https://suarify.github.io/kuih-tts/webgpu/ (source: [`webgpu/`](webgpu/README.md)).

## Install

```bash
npm i @suarify/kuih-tts
```

Node 20+ for server-side inference; browsers need no native runtime.

## Model access

The Kuih model repositories on Hugging Face are **public**. Models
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

Every voice also comes in a **1MB Fast 0.1** graph at `size: 'fast'`
(987,449 bytes per voice, same pitch/EQ behaviour as its 1M graph; repos are
`Suarify/kuih-tts-<voice>-<kind>-1mb-fast-0.1`). For long text on Yeeling
Fast, `earlyStream(tts, text)` starts playback from the opening sentence
while the rest is still being generated.

Standardized names: `kuih-tts-<size>-<voice>-<version>`.

| Voice | Sizes (standardized) | Graph RTF / speed* (1M · 2M · 9M) |
| --- | --- | --- |
| Yeeling | `kuih-tts-1m-yeeling-0.2`, `kuih-tts-2m-yeeling-0.1`, `kuih-tts-9m-yeeling-0.3` | 0.033 · 30.4× · 0.039 · 25.9× · 0.047 · 21.4× realtime |
| Yeelian (+ Hokkien) | `kuih-tts-1m-yeelian-0.1`, `kuih-tts-9m-yeelian-1.0` | 0.045 · 22.5× · 0.044 · 22.9× realtime |
| Yiklung (+ Hokkien) | `kuih-tts-1m-yiklung-0.1`, `kuih-tts-9m-yiklung-1.0` | 0.056 · 17.8× · 0.076 · 13.2× realtime |
| Yeeling HK (+ Cantonese) | `kuih-tts-1m-yeelinghk-0.1`, `kuih-tts-9m-yeelinghk-1.0` | 0.033 · 30.1× · 0.046 · 21.8× realtime |
| Yiklung HK (+ Cantonese) | `kuih-tts-9m-yiklunghk-1.0` | 0.053 · 18.7× realtime |
| Yiklun | `kuih-tts-1m-yiklun-0.2`, `kuih-tts-2m-yiklun-0.1`, `kuih-tts-9m-yiklun-1.0` | 0.040 · 24.8× · 0.047 · 21.2× · 0.049 · 20.4× |
| Yamini | `kuih-tts-1m-yamini-0.2`, `kuih-tts-2m-yamini-0.1`, `kuih-tts-9m-yamini-1.0` | 0.032 · 31.6× · 0.041 · 24.6× · 0.043 · 23.5× |
| Yogesh | `kuih-tts-1m-yogesh-0.2`, `kuih-tts-2m-yogesh-0.1`, `kuih-tts-9m-yogesh-1.0` | 0.040 · 25.1× · 0.047 · 21.3× · 0.051 · 19.8× |
| Yana | `kuih-tts-1m-yana-0.2`, `kuih-tts-2m-yana-0.1`, `kuih-tts-9m-yana-1.0` | 0.034 · 29.9× · 0.043 · 23.2× · 0.043 · 23.2× |
| Yazir | `kuih-tts-1m-yazir-0.2`, `kuih-tts-2m-yazir-0.1`, `kuih-tts-9m-yazir-1.0` | 0.040 · 24.8× · 0.047 · 21.4× · 0.050 · 20.1× |
| Yashini (+ Tamil) | `kuih-tts-1m-yashini-0.2`, `kuih-tts-2m-yashini-0.1`, `kuih-tts-9m-yashini-1.0` | 0.033 · 30.4× · 0.039 · 25.8× · 0.042 · 24.1× |
| Yogeshan (+ Tamil) | `kuih-tts-1m-yogeshan-0.2`, `kuih-tts-2m-yogeshan-0.1`, `kuih-tts-9m-yogeshan-1.0` | 0.041 · 24.3× · 0.054 · 18.6× · 0.054 · 18.6× |
| Yvonne | `kuih-tts-yvonne-singlish-1mb-v0.2`, `kuih-tts-yvonne-singlish-1mb-fast-0.2`, `kuih-tts-yvonne-singlish-9mb-v0.2` | not measured yet |
| Yvonne (Hokkien) | `kuih-tts-yvonne-hokkien-1mb-v0.1`, `kuih-tts-yvonne-hokkien-1mb-fast-0.1`, `kuih-tts-yvonne-hokkien-9mb-v0.1` | not measured yet |
| Yvonne (Cantonese) | `kuih-tts-yvonne-cantonese-1mb-v0.1`, `kuih-tts-yvonne-cantonese-1mb-fast-0.1`, `kuih-tts-yvonne-cantonese-9mb-v0.1` | not measured yet |
| Yvonetta | `kuih-tts-yvonneta-singlish-1mb-v0.2`, `kuih-tts-yvonneta-singlish-1mb-fast-0.2`, `kuih-tts-yvonneta-singlish-9mb-v0.2` | not measured yet |

\*Local graph inference on 1 CPU thread (median), excluding frontend, EQ
post-filter and startup; see the Python host's MODELS.md for per-model
timing. In-browser WASM measured ~351 ms for 2.83 s audio on the 9M Yana
graph (~8× realtime) and ~270 ms for 2.77 s on the 2M Yana graph.

**Listen:** sample WAVs for every voice (1MB) are in
[docs/audio](https://suarify-kuih-tts.static.hf.space/docs/audio/README.md),
generated by the Node test app in `examples/node-server-test`
(`npm install && npm test` there loads all 43 voice/size combinations).
A plain no-UI browser example that generates all voices with this package
(WASM) is in `examples/browser-npm-test/index.html`.

Hear each voice's strength (its home-language line; 1MB models unless noted). Press play:

- **Yeeling, Mandarin:** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yeeling-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yeeling-showcase.wav)
- **Yiklun, Bahasa Malaysia:** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yiklun-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yiklun-showcase.wav)
- **Yamini, Singlish:** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yamini-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yamini-showcase.wav)
- **Yogesh, Manglish:** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yogesh-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yogesh-showcase.wav)
- **Yana, Manglish rojak:** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yana-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yana-showcase.wav)
- **Yazir, Bahasa Malaysia:** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yazir-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yazir-showcase.wav)
- **Yashini, Tamil:** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yashini-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yashini-showcase.wav)
- **Yogeshan, Tamil mix:** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yogeshan-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yogeshan-showcase.wav)
- **Yeelian, Hokkien:** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yeelian-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yeelian-showcase.wav)
- **Yiklung, Hokkien:** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yiklung-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yiklung-showcase.wav)
- **Yeeling HK, Cantonese (1MB):** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yeelinghk-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yeelinghk-showcase.wav)
- **Yiklung HK, Cantonese (9MB):** <audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yiklunghk-showcase.wav"></audio> [WAV](https://suarify-kuih-tts.static.hf.space/docs/audio/yiklunghk-showcase.wav)

## API

- `speak(text, options)` → `{ audio, sampleRate, wav }`
- `speakPCM(text, options)` → `{ audio, sampleRate }`
- `stream(text, options)` → async generator of `Float32Array` per sentence
- `loadTTS(options)` → cached `KuihTTS` instance with `.speak()`, `.stream()`, `.synthChunk()`, `.phonemize()`
- `earlyStream(tts, text, options)` → like `tts.stream()`, but on Yeeling Fast starts with the opening sentence for early playback (`firstBoundary(text)` exposes the split; also `@suarify/kuih-tts/early`)
- `listVoices()` / `resolveVoice()` / `resolveModel()`
- `encodeWav(samples, sampleRate)` / `concatFloat32(chunks)` / `downloadWav()`
- `runtimeInfo()` / `checkOnnxRuntime()`

Options: `voice` (default `yeeling`), `size` (`fast` / `1m` default / `2m` / `9m`),
`speed` (0.5–1.5), `pitch` (−4…+4 semitones; default +1 for Yeeling, 0
otherwise), `range` (0.5–1.5), `volume` (gain multiplier, peak-safe,
default 1), `eq` (`match`, `bright`, `off`; applied
only where the voice publishes an EQ curve), `pause` between streamed
sentences, `modelUrl`, `modelPath`, `hfToken`, `provider`, `wasmPaths`,
`progressCallback`, `frontend`.

## OpenAI-compatible server and tester frontend

Serve these voices behind the OpenAI speech API with the Docker image
in [`python/docker/`](python/docker/README.md) (canonical Python repo
`kuih-tts-py`, folder `docker/`):

```bash
docker build -f docker/Dockerfile -t kuih-tts-server .
docker run -p 8000:8000 kuih-tts-server
```

That exposes `POST /v1/audio/speech`, `GET /v1/models` and
`GET /v1/models/{id}` in the OpenAI shape, with explicit curl examples
for every parameter in [`python/docker/README.md`](python/docker/README.md).

Two tester frontends are included:

- `http://localhost:8000/ui` on your deployed server: loads all 43
  models live, generates and plays speech, records playback through
  MediaRecorder, and can record the microphone for comparison takes.
- [`sample/openai-tester/index.html`](sample/openai-tester/index.html)
  in this repo (also on GitHub Pages): the same single-file tester for
  pointing at any deployed endpoint. Set the **API base URL** field to
  your server (for example `http://localhost:8000`), optionally fill
  the API key field, then generate and play.

## Frontend pipeline

`src/g2p/` ports the Python rojak frontend: NFKC + Tamil romanization,
regex tokenizer (money/time/date/phone/percent/ordinal/range/number/Han/word),
language routing with Malay lexicon + affix rules and English dictionary
candidates, per-language number/date/time expansion into spoken words,
v1.1 vocab mapping, and the inference-time `local_layer` rules
(retroflex de-retroflexion, English th/flap/monophthong/æ/strut/non-rhotic).

## Known limits

- Mandarin tone 2 may not rise enough; check numbers, negation and language switches by ear.
- Tamil script support on Yashini/Yogeshan is experimental (script romanized into Malay letter rules).
- Yeelian takes Hokkien in Hanzi; simplified-only characters not in the
  dictionary are reported as errors (same as the Python frontend without OpenCC).
- Yeeling HK/Yiklung HK take Cantonese in Hanzi (traditional or simplified;
  JS converts simplified to traditional per character, Python uses OpenCC
  phrase conversion). Unknown Han characters are reported as errors.
  Cantonese is not mixed into the rojak voices.
- No acted emotion or style control; `pitch`/`range` scale pitch inside the graph and do not fix tones.
- Synthetic speech should be disclosed to listeners.

See [SKILL.md](SKILL.md) and [NOTICE](NOTICE).

## Licence

Code is Apache-2.0 (see `LICENSE`). No warranty: all models and outputs in this repository are provided AS IS, without warranty of any kind, express or implied. Suarify gives no warranty or liability cover for any use of these models. 
