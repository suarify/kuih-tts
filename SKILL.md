# Kuih TTS JS/WASM skill

Install: `npm i @suarify/kuih-tts` (Node 20+ for `onnxruntime-node`; browsers
use `onnxruntime-web` WASM, loaded lazily from jsDelivr unless `window.ort`
is already present).

Quick start:

```js
import { speak, stream, listVoices } from '@suarify/kuih-tts';
const { wav, audio, sampleRate } = await speak('Selamat pagi.', {
  voice: 'yana', size: '1m', modelUrl: '/models/kuih-tts-1mb-yana-v0.1.onnx',
});
```

Private HF repos: pass `hfToken` (or set `HF_TOKEN` in Node) to download
from Hugging Face, or supply `modelUrl` / `modelPath`.

Voices: yeeling, yiklun, yamini, yogesh, yana, yazir, yashini, yogeshan, yeelian, yiklung, yeelinghk, yiklunghk.
Sizes: `fast` (1MB Fast 0.1, every voice), `1m` (default), `2m` and `9m` for the eight rojak voices; Yeelian/Yiklung are Hokkien (`fast`, `1m`, `9m`); Yeeling HK is Cantonese (`fast`, `1m`, `9m`), Yiklung HK is Cantonese (`fast`, `9m`). HF repos are public. For early playback on Yeeling Fast, use `earlyStream(tts, text)` from the main entry or `@suarify/kuih-tts/early`.

Use `stream(text, options)` for incremental playback: each yielded
`Float32Array` is one sentence at 24 kHz mono, so the browser can queue
it into Web Audio before the rest is synthesized.

Compare with the Python host (`../kuih-tts-js`): same ONNX graphs and EQ
curves, no subprocess startup (~5 s in Python vs ~0.3–0.5 s per sentence
after model load here; first load 0.15–0.6 s for the graph plus download).

Tests: `npm test` (voice/API/metadata smoke) and `npm run test:frontend`
(token-id parity against Python fixtures). Synthetic speech; disclose it.
