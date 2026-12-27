# Kuih TTS — agent skill

Kuih TTS is Suarify's open-source, on-device Malaysian multilingual text-to-speech
family. Every voice is a single ONNX graph running on CPU with onnxruntime
(WebAssembly in browsers, native in Node.js and Python). No server, no API key,
no GPU, no per-character billing. All Hugging Face model repos are **public** and
auto-download on first use; no HF token is required.

Source: https://github.com/suarify/kuih-tts
HF models: https://huggingface.co/Suarify
Live demo: https://suarify.github.io/kuih-tts/
npm: https://www.npmjs.com/package/@suarify/kuih-tts
PyPI: https://pypi.org/project/kuih-tts/

## Choose voice and size

**Size / model type (every output is 24 kHz mono float32)**

| `size` | Model type | Exact bytes | Best for |
|---|---|---:|---|
| `fast` | 1MB Fast 0.1 | 991,590 B (all Fast v0.2) | Default for browsers and edge. 45.6x realtime on 1 native CPU thread, 81.4x on 4; 17.4x / 34.6x in browser WASM. Warm first audio 168 ms on 1 browser thread, 82 ms on 4 with early playback on Yeeling Fast. |
| `1m` | 1MB v0.1/v0.2 | 984,950 to 985,216 B | Compact default graph; 26.8x native 1 thread, 9.5x browser WASM. |
| `2m` | 2MB v0.1 | 1,998,239 to 1,998,759 B | Slightly richer rojak; only on the 8 rojak voices. |
| `9m` | 9MB v1 | 9,270,946 to 9,271,074 B | Highest quality for voiceover and production; larger download. |

**Voice catalogue and language support**

"Mix" voices code-switch inside one sentence. Language ticks describe what the
voice can pronounce, not separate models per language.

| `voice` | Gender | Languages | Available sizes |
|---|---|---|---|
| `yeeling` | female | English, Bahasa Malaysia, Mandarin, Manglish, Singlish | fast, 1m, 2m, 9m |
| `yiklun` | male | English, Bahasa Malaysia, Mandarin, Manglish, Singlish | fast, 1m, 2m, 9m |
| `yamini` | female | English, Bahasa Malaysia, Mandarin, Manglish, Singlish | fast, 1m, 2m, 9m |
| `yogesh` | male | English, Bahasa Malaysia, Mandarin, Manglish, Singlish | fast, 1m, 2m, 9m |
| `yana` | female | English, Bahasa Malaysia, Mandarin, Manglish, Singlish | fast, 1m, 2m, 9m |
| `yazir` | male | English, Bahasa Malaysia, Mandarin, Manglish, Singlish | fast, 1m, 2m, 9m |
| `yashini` | female | English, Bahasa Malaysia, Mandarin, **Tamil**, Manglish, Singlish | fast, 1m, 2m, 9m |
| `yogeshan` | female | English, Bahasa Malaysia, Mandarin, **Tamil**, Manglish, Singlish | fast, 1m, 2m, 9m |
| `yvonne` | female | English, Bahasa Malaysia, Mandarin, **Singlish** (walao, chop chop, heng, xia, xiaxue, steady bom pi pi) | fast (991,590 B), 1m (984,950 B), 9m (9,270,946 B); no 2m |
| `yvonne-hokkien` | female | **Hokkien only** | fast (991,590 B), 1m (984,950 B), 9m (9,271,042 B); no 2m |
| `yvonne-cantonese` | female | **Cantonese only** | fast (991,590 B), 1m (984,950 B), 9m (9,271,042 B); no 2m |
| `yvonneta` | female | English, Bahasa Malaysia, Mandarin, **Tamil**, **Singlish** | fast (991,590 B), 1m (984,950 B), 9m (9,270,946 B); no 2m |
| `yeelian` | female | **Hokkien only** | fast, 1m, 9m |
| `yiklung` | male | **Hokkien only** | fast, 1m, 9m |
| `yeelinghk` | female | **Cantonese (Hong Kong) only** | fast, 1m, 9m |
| `yiklunghk` | male | **Cantonese (Hong Kong) only** | fast, 1m, 9m |

**Choose by use case**

- Browser voice UI, live preview, low-power device, offline PWA: `size: 'fast'`
  with `yeeling` / `yvonne` / any rojak voice. ~1 MB download, cached after first
  use, fast first audio.
- Malaysian marketing video, audiobook, voiceover: `size: '9m'` for the most
  natural delivery; `2m` is a middle ground on the 8 rojak voices.
- Tamil code-switching: only `yashini` or `yogeshan`.
- Pure Hokkien or Cantonese: `yeelian` / `yiklung` (Hokkien) or `yeelinghk` /
  `yiklunghk` (Cantonese). Keep input text in that language only.
- Singapore Singlish: `yvonne` (English/BM/Mandarin + Singlish slang).

**Quality notes and limits**

- Use 9MB for highest naturalness; 1MB and Fast trade a little smoothness for
  ~9x smaller download and much faster synthesis. Listen to your own sentences
  before shipping.
- Known limits: Mandarin tone 2 may not rise enough; Tamil script is
  experimental; Hokkien/Cantonese characters outside their dictionaries can
  raise errors; some Singlish slang can come out wrong. Per-voice UTMOS is not
  measured yet, so do not publish naturalness scores from this skill.

## Install

```bash
npm i @suarify/kuih-tts
```

Node 20+ for `onnxruntime-node`; browsers need no native runtime
(`onnxruntime-web` WASM loads lazily from jsDelivr, or pass `window.ort`).

```bash
pip install kuih-tts
# For Yvonne before the next PyPI release, install the GitHub version:
pip install git+https://github.com/suarify/kuih-tts-py.git
```

## Parameters — exact how-to

All synthesis functions accept the same options object. Defaults shown are the
recommended starting points; tune one at a time.

| Option | Type / range | Default | Effect and when to change it |
|---|---|---|---|
| `voice` | key from table above | `'yeeling'` | Selects speaker, language ticks, EQ curve and pitch baseline. |
| `size` | `'fast' \| '1m' \| '2m' \| '9m'` | `'1m'` (demo defaults to `'fast'`) | Model graph and download size. Call `resolveVoice(voice, size)` or `listVoices()` to check available sizes before requesting. |
| `speed` | number, `0.5` to `1.5` | `1` | Speaking rate. `>1` shorter/faster, `<1` slower. `1.1` for brisk UI prompts; `0.9` for clear narration. |
| `pitch` | semitones, `-4` to `4` | `0` (voices with `eq: true` use their stored baseline, e.g. `1` on Yeeling) | Shifts voice up/down. `+1` brighter, `-1` deeper. Keep near 0 for natural timbre. |
| `range` | number, `0.5` to `1.5` | `1` | Pitch movement / expressiveness. `0.5` flatter, monotone; `1.5` livelier. Use `0.8` for neutral announcements, `1.2` for character voices. |
| `eq` | `'match' \| 'bright' \| 'off'` | `'match'` | `'match'` applies the voice's stored 20-band EQ table; `'bright'` lifts presence; `'off'` bypasses EQ. Ignored on voices whose graph has no EQ table (e.g. Hokkien/Cantonese `fast`). |
| `volume` | linear gain, `0.5` to `1.5` | `1` (demo uses `1.25`) | Output gain before soft limiter. Above `1.25` can clip; prefer Web Audio gain for final system volume. |
| `pause` | seconds between sentences | `0.12` | Silence gap inserted by `stream()` / `earlyStream()` between chunks. `0.08` snappy dialogue, `0.2` calmer readout. |
| `modelUrl` / `modelPath` | string | unset | Pin a specific ONNX file (local static path or direct URL). Overrides the auto HF download. |
| `hfToken` | string | unset | Only needed for private/gated repos; public repos need no token. |
| `warmup` | boolean | `true` | `loadTTS` runs a tiny warm-up synthesis so first real request avoids graph compilation delay. Set `false` if you want the smallest startup cost. |

**JavaScript examples**

```js
import { speak, stream, earlyStream, loadTTS, resolveVoice, listVoices,
         encodeWav, downloadWav } from '@suarify/kuih-tts';

// 1. Inspect what a voice supports before calling it
const all = listVoices();                       // 13 voices with sizes + bytes
const { cfg } = resolveVoice('yvonne', '9m');   // { repo, file, bytes, pitch, eq, ... }

// 2. One-shot synthesis -> Float32Array PCM + WAV ArrayBuffer
const { audio, sampleRate, wav } = await speak(
  'Walao eh, chop chop lah! 我先去买椰浆饭，你要不要一起去？ Hari ini panas gila!',
  { voice: 'yvonne', size: '9m', speed: 1, pitch: 0, range: 1, eq: 'match', volume: 1.25 }
);
// audio.length / sampleRate = duration in seconds; sampleRate is 24000

// 3. Incremental playback: each yielded chunk is one 24 kHz Float32Array
for await (const pcm of stream('Selamat pagi, jom makan!', {
  voice: 'yeeling', size: 'fast', speed: 1.05, pause: 0.1,
})) {
  // queue pcm into an AudioBufferSourceNode at 24000 Hz
}

// 4. Lowest first-audio latency on long text (early sentence split, Yeeling Fast)
const tts = await loadTTS({ voice: 'yeeling', size: 'fast', warmup: false });
for await (const pcm of earlyStream(tts, longMultilingualText, { volume: 1.25 })) {
  // start playback from the opening sentence while the rest is still synthesizing
}

// 5. Save a WAV in the browser
downloadWav(wav, { filename: 'kuih-yvonne.wav', sampleRate });
```

Low-level exports: `createFrontend`, `createFrontendSync`,
`splitSentences`, `encodeWav`, `concatFloat32`, `resolveModel`, `runtimeInfo`,
`checkOnnxRuntime`, `SAMPLE_RATE` (24000).

**Python examples**

```python
from kuih_tts import speak, load_tts, early_stream

audio, sr = speak(
    "Can or not? Can lah, no problem.",
    voice="yvonne", size="9m", speed=1.0, pitch=0.0,
    range=1.0, eq="match", volume=1.25,
)
# audio: float32 samples at sr=24000

tts = load_tts(voice="yeeling", size="fast")
for chunk in early_stream(tts, long_text, pause=0.12):
    pass  # write/play each chunk at 24 kHz
```

First call downloads the public ONNX graph from Hugging Face; afterwards it is
cached and runs offline on CPU via onnxruntime.

## Self-hosting and browser embedding

Serve the repo statically (for example `python -m http.server 8020`) or use
https://suarify.github.io/kuih-tts/. Models use standard
`https://huggingface.co/Suarify/<repo>/resolve/main/<file>.onnx` URLs, so any
static host or CDN works. All synthesis stays on the user's device; text and
audio are never uploaded. Use HTTPS or localhost for browser audio/file access.

## Responsible use

Synthetic speech: disclose it to listeners, do not impersonate real people or
mislead callers, and check each model card's licence before redistribution.
Code is Apache-2.0; pronunciation lexicons derived from Wiktionary are
CC BY-SA 4.0 (see `LICENSE` and `NOTICE`).
All models are provided AS IS, without warranty of any kind; Suarify gives no warranty or liability cover for any use of these models. The Hokkien voices were developed with assistance from MERaLiON, an AI model developed by A*STAR, under the MERaLiON Public Licence (see each Hokkien model card).
