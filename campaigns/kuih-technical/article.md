# How we made a 1MB voice 70% faster to first audio

About 6 minutes to read.

**The point:** Profiling a 1MB Malaysian voice found repeated work in every second of speech, and cutting that work across all 12 voices lifted native generation from 26.8 times realtime to 45.6 times, while early playback of the opening sentence cut the wait for first audio from 563 ms to 168 ms on one browser thread (own measurements, Dec 2026).

This is the technical companion to our flagship post on Kuih TTS. It covers only what we measured, how we measured it, and how to adopt the result in your own project with npm or Python. Every figure below is labelled with who measured it. Competitor figures come from the Paradee Malay bench harness and are vendor data.

[Read the flagship Kuih TTS post](https://blog.suarify.my/kuih-tts-1mb-fast-malaysian-multilingual/?utm_source=blog&utm_medium=organic&utm_content=technical-flagship-link)

## How we measured

First audio was measured warm, on the same browser thread, on a mixed Mandarin and Manglish passage, comparing the previous 1MB graph, the 1MB Fast graph, and Fast plus early playback (own measurement, Dec 2026). Thread-scaling figures use four threads on a Ryzen 7 7730U (own measurement, Dec 2026). Browser threading depends on the host, so your numbers will move.

Competitor speed figures come from Paradee Malay bench/speed.json on Hugging Face, using a 7.17 second clip on ORT CPU with 1 thread (vendor data). File sizes use the Paradee v1.3 INT8 ONNX at 8.46 MB and the official Kokoro weights at 312 MB (vendor files, checked Dec 2026). Speed figures on our side exclude the frontend unless a row says browser, and the voice download excludes runtime and language files.

## Finding 1: the graph itself got faster, not just the playback

Native generation speed on 1 CPU thread, graph only:

| Voice | Speed | RTF |
| --- | --- | --- |
| Kuih 1MB Fast | 45.6x realtime | 0.022 |
| Kokoro (Elena voice) | 31x realtime | 0.032 |
| Kuih 1MB | 26.8x realtime | 0.037 |
| Paradee Malay | 14x realtime | 0.070 |

RTF means seconds of processing per second of speech, so lower is faster, and speed factor is 1 divided by RTF. On the 7.17 second bench clip, Fast at RTF 0.022 needs about 0.16 seconds of compute, the previous Kuih 1MB at 0.037 needs about 0.27 seconds, Kokoro Elena at 0.032 needs about 0.23 seconds, and Paradee Malay at 0.070 needs about 0.50 seconds (arithmetic from the figures above).

The Fast gain came from profiling the work behind each second of speech and cutting repeated calculations, applied across all 12 voices. Same input handling, same 24 kHz mono output, 987,449 bytes per voice on Hugging Face (file sizes checked Dec 2026). One adaptation mattered: some graphs declare fewer inputs than others, so the runtime feeds only the controls each graph declares, and the Fast size reuses the 1M EQ table where a voice publishes one.

## Finding 2: browser speed roughly doubles at both thread counts

Browser generation speed in WebAssembly, Yeeling only:

| Setup | Kuih 1MB | Kuih 1MB Fast |
| --- | --- | --- |
| 1 thread | 9.5x realtime | 17.4x realtime |
| 4 threads | 15.8x realtime | 34.6x realtime |

Native CPU at 4 threads tells the same story, 41.7x rising to 81.4x (own measurements, Dec 2026). Two lessons follow. Fast helps at every thread count, so the win is in the graph, not in thread tuning. And thread scaling is real but diminishing, which is why the demo defaults to Fast and lets the browser choose its thread pool.

## Finding 3: first audio is two separate wins stacked

Warm first audio, Yeeling, mixed passage:

| Setup | Kuih 1MB | Kuih 1MB Fast | Fast plus early playback |
| --- | --- | --- | --- |
| 1 browser thread | 563 ms | 343 ms | 168 ms |
| 4 browser threads | 399 ms | 177 ms | 82 ms |

Read the columns separately. The graph change alone moves 563 ms to 343 ms on one thread. Early playback then plays the opening sentence while the rest is still generating, and the first audio buffer lands at 168 ms. The 70% shorter wait is the stack of both, not the graph alone (own measurement, Dec 2026).

Early playback has strict guards, because cutting at the wrong place sounds worse than waiting. In the shipped helper, text under 50 characters stays whole, links and email-like text stay whole, the opening cut needs a sentence ending within the first 90 characters with at least 12 characters after it, a leading abbreviation such as "Dr." or "Encik" disqualifies the cut, and the early path only engages for Yeeling on the Fast size. Everything else plays exactly as written.

## Finding 4: size barely moved while speed doubled

| Model | File size |
| --- | --- |
| Kuih 1MB | 0.986 MB |
| Kuih 1MB Fast | 0.987 MB |
| Paradee-8M INT8 | 8.46 MB |
| Kokoro-82M weights | 312 MB |

Fast is 1,329 bytes larger than the previous 1MB file (Hugging Face file sizes, checked Dec 2026). For scale, Fast is about one ninth the size of the Paradee INT8 file and about one three-hundredth of the Kokoro weights on these figures. Size was the constraint that made the browser demo possible offline after one download, so we spent speed work inside that budget instead of growing the model.

## Finding 5: speed is not naturalness, and we say so

Published UTMOS naturalness scores, higher is better on a 1 to 5 scale:

| Voice | UTMOS |
| --- | --- |
| Kokoro-82M | 4.52 |
| Paradee v1.1 | 4.39 |
| Kuih 1MB and 1MB Fast | not measured yet |

Those two scores come from separate published evaluations on 200 held-out sentences, not from our bench (vendor published data). Neither Kuih version has a UTMOS score yet, so this post makes no naturalness claim from speed. A faster voice that sounds wrong is still wrong. Listen to the samples in the demo and judge the accent yourself. For Cantonese, the Yeeling (Cantonese) model card reports a held-out CER median of 0.15 (model card figure), which is an accuracy signal, not a naturalness score.

## So what: answer these before you adopt

Speed figures alone do not decide adoption. Run your own project through six questions.

1. **ROI.** Your current bill is your monthly characters multiplied by your per-character price [insert your current price]. Kuih turns that variable cost into a fixed cost of zero after a one-time download (arithmetic, not a promise). Fast changes the wait, not the bill, and costs 1,329 extra bytes against the previous 1MB file (Hugging Face file sizes, checked Dec 2026).
2. **Productivity speed.** Warm first audio fell from 563 ms to 168 ms on one browser thread with early playback (own measurement, Dec 2026), and graph compute on the 7.17 second bench clip fell from about 0.27 seconds to about 0.16 seconds (arithmetic from the RTF figures above). In practice that is the difference between waiting on a preview take and hearing it while you keep typing.
3. **Competitive capability.** Yogeshan and Yashini switch BM, Mandarin, English and Tamil inside one sentence in one voice. The comparison routes above need one voice per language (vendor comparison, Dec 2026). Fast keeps that capability in a 0.987 MB download, with pure Hokkien and pure Cantonese voices kept separate.
4. **Use case.** Try it where mixed speech is the job: previewing rojak lines for a short-form video offline, embedding a browser voiceover with no inference server, or hearing a mixed sentence while learning how the languages actually switch. These are uses to test, not customer claims.
5. **Risk.** Mandarin tone 2 can sound flat, Tamil script support is experimental, Hokkien and Cantonese raise errors on characters outside their dictionaries, Kuih naturalness is unmeasured by UTMOS, and every speed figure moves with your device. Listen to your own sentences, pin package versions, and report the sentence that breaks.
6. **Compliance.** Code is Apache-2.0 and models are public on Hugging Face, so check each model card licence before any commercial redistribution. After the first model download, synthesis is local and your text stays on your device. Disclose synthetic speech to your listeners and follow the disclosure rules in your market. This paragraph is orientation, not legal advice.

## Hear the speed differences

<audio controls preload="none" src="https://suarify-kuih-tts.static.hf.space/docs/audio/yeeling-showcase.wav">Your browser does not support audio playback.</audio>

That showcase is generated speech from the published package, the same audio path the adoption snippets below use.

## Adopt it with npm

Install the JavaScript package. This snippet ran against the published npm package in a clean install (Dec 2026):

```bash
npm i @suarify/kuih-tts
```

```js
import { speak } from '@suarify/kuih-tts';

const { wav, sampleRate } = await speak('Selamat pagi, saya dari Kuala Lumpur.', {
  voice: 'yeeling',
  size: 'fast',
});
console.log(wav.byteLength, sampleRate);
```

For long text in the browser, load once and stream with early playback for Yeeling Fast:

```js
import { loadTTS, earlyStream } from '@suarify/kuih-tts';

const tts = await loadTTS({ voice: 'yeeling', size: 'fast' });
for await (const chunk of earlyStream(tts, longText)) {
  // play or collect each Float32Array chunk at 24 kHz
}
```

The helper is also available as `@suarify/kuih-tts/early`. Models are public on Hugging Face and download automatically on first use, no token needed.

[Get the npm package](https://www.npmjs.com/package/@suarify/kuih-tts?utm_source=blog&utm_medium=organic&utm_content=technical-npm-cta)

## Adopt it with the Python library

Install the Python package. This snippet ran against the published PyPI package in a clean virtual environment (Dec 2026):

```bash
pip install kuih-tts
```

```python
from kuih_tts import speak, load_tts, early_stream

audio, sr = speak(
    '我帮你check一下，kalau boleh, I call you back later lah.',
    voice='yeeling',
    size='fast',
)
print(len(audio), sr)

tts = load_tts(voice='yeeling', size='fast')
for chunk in early_stream(tts, long_text):
    pass  # play or append each float32 chunk at 24 kHz
```

Synthesis runs on CPU through onnxruntime. The first call downloads the public model for that voice and size, then everything runs locally.

[Get the Python package](https://pypi.org/project/kuih-tts/?utm_source=blog&utm_medium=organic&utm_content=technical-pypi-cta)

## Reproduce the RTF arithmetic on your own text

Time one synthesis run, divide compute seconds by audio seconds, and that quotient is your RTF on your device. Speed factor is 1 divided by RTF. Graph-only figures exclude the frontend, so browser numbers with the frontend included will look slower, and that gap is normal. Report the device, thread count, passage and warm or cold start alongside any number you publish, or the number means nothing.

## What breaks

Browser threading depends on the host, so four-thread figures will not reproduce everywhere. Warm first audio is not cold first audio, and the competitor cold figure of 3.6 seconds on onnxruntime-web comes from their bench page under different conditions (vendor data). Mandarin tone 2 may not rise enough, Tamil script support is experimental, and Hokkien or Cantonese characters missing from their dictionaries raise errors. Speed says nothing about naturalness until someone measures Kuih UTMOS properly.

## Start this week

1. Install one package above and synthesize one sentence in each of your languages.
2. Time it, compute your RTF, and compare it with the table instead of trusting our device.
3. Send us the sentence that breaks our accent, we fix those first.

Fast is a feature. Honest numbers are the product.

---

## Sources and assumptions (for the author, not for publishing)

- All Kuih speed, RTF, first-audio and size figures: own measurements and Hugging Face file sizes quoted in the demo info modal, Dec 2026.
- Kokoro Elena and Paradee Malay speed figures: Paradee Malay bench/speed.json on Hugging Face, vendor data, 7.17 second clip, ORT CPU 1 thread.
- File sizes for Paradee-8M INT8 (8.46 MB) and Kokoro weights (312 MB): vendor files checked Dec 2026.
- UTMOS 4.52 (Kokoro-82M) and 4.39 (Paradee v1.1): published evaluations on 200 held-out sentences, vendor published data. Kuih UTMOS not measured yet.
- Cantonese CER median 0.15: Yeeling (Cantonese) model card on Hugging Face.
- Code snippets ran against npm 0.4.9 and PyPI 0.1.6 in clean installs, Dec 2026.

For the author to confirm before publishing: byline, cover image choice, and whether to keep the competitor table or ship a Kuih-only version.
