# How to make a 1MB voice speak Manglish, Mandarin, Tamil and Singlish in one sentence

About 6 minutes to read.

**The point:** Type Malaysian rojak the way you speak it, BM, Mandarin, Tamil, Cantonese, Hokkien and Singlish in one sentence, and hear it back free and privately in your browser from a 0.987 MB voice that runs on CPU. The 0.987 MB size is per Fast voice (Hugging Face file sizes, checked Dec 2026).

Try this sentence in the demo before you read on: "我帮你check一下，kalau boleh, I call you back later lah." Mandarin, Malay and English in one breath, with a Singlish particle at the end. One voice says the whole thing. Nothing is sent to a server.

[Try the live demo](https://suarify-kuih-tts.static.hf.space/?utm_source=blog&utm_medium=organic&utm_content=flagship-demo)

## The gap nobody ships in one voice

Most text to speech sells you one voice for one language, then bills you per character for every sentence. That model breaks the way Malaysians and Singaporeans actually talk. We switch languages mid-sentence, sometimes mid-word, and we finish thoughts with particles like lah, lor, mah and leh. A separate model per language means stitching audio together yourself, and it still does not sound like one person talking.

I could not find a simple, small and free text to speech for Malaysian and Singlish speech that supports switching between languages mid-sentence and speaks the way Malaysians actually speak. So I built Kuih TTS, tiny voices that run on CPU in your browser or on your server, free and open source. The npm package had 361 installs in the month to 22 Dec 2026 (own npm count).

## The whole idea in four steps

First, you type the sentence as you would say it. Mixed script is fine. Hanzi, Tamil script, Latin words and particles can sit in the same line.

Second, the frontend routes each piece to its language. Malay words go through Malay rules, Mandarin through Mandarin rules, Tamil script is romanised, and English words use an English lexicon. Numbers, dates, money and times are expanded into the spoken form of the language around them.

Third, a small ONNX voice runs the routed tokens. The Fast voices are 987,449 bytes per voice on Hugging Face (file sizes checked Dec 2026). They run on CPU with onnxruntime, in the browser through WASM or in Node and Python locally.

Fourth, audio plays on your device at 24 kHz mono. After the one-time model download, synthesis is offline and private. No account, no server, no per-character bill.

## How we got here

Kuih did not start at 1MB. The earlier Kecil models proved Malaysian voices could run small, at 8M and then 1M parameters, and Kucing took the same idea to a 1M character voice. Each step cut size while keeping the rojak frontend. Kuih is the layer cake built on that work: rojak voices for everyday mixing, plus pure Hokkien voices and pure Cantonese voices kept separate, because those languages deserve their own fronts instead of being folded into the mix.

The current Fast release came from profiling where time actually went. On a mixed Mandarin and Manglish passage, Yeeling Fast delivered first audio in 168 ms, down from 563 ms on the previous 1MB graph in the same browser test, a 70% shorter wait (own measurement, Dec 2026). For long text, Yeeling can also start playing the opening sentence while the rest is still generating.

## Why Malaysian and Singaporean speech needs layers

Like kuih, our languages come in layers. English, Bahasa Malaysia, Mandarin, Cantonese, Tamil, Manglish, Singlish and Hokkien appear in a single conversation, often in a single sentence. A mamak order, a family WhatsApp voice note and a work meeting all switch without announcing it.

Eight rojak voices cover that mixing, including Tamil-aware Yashini and Yogeshan. Yeelian and Yiklung speak Hokkien only. Yeeling (Cantonese) and Yiklung (Cantonese) speak Cantonese only, and Cantonese is deliberately not mixed into the rojak voices. Pick the layer that matches the sentence in front of you.

Every voice exists in up to four sizes: Fast (1MB Fast 0.1), 1M, 2M and 9M, for 43 voice and size combinations in total (own registry count, Dec 2026). Start with Fast in the browser. Reach for 9M on a server when you want the largest graph.

## What is on offer today

The demo runs entirely in your browser. Pick a character, pick a model size, type, and listen. Language pills load a sample in that language and generate immediately on click, so you can hear each layer without writing anything yourself.

Download the JavaScript package for browsers and Node.

[Get the npm package](https://www.npmjs.com/package/@suarify/kuih-tts?utm_source=blog&utm_medium=organic&utm_content=flagship-npm)

Download the Python package for servers and scripts.

[Get the Python package](https://pypi.org/project/kuih-tts/?utm_source=blog&utm_medium=organic&utm_content=flagship-pypi)

Both packages use the same public models on Hugging Face, download automatically on first use, and need no account. The code is Apache-2.0 and the models are public. Speed figures quoted on the demo use four threads on a Ryzen 7 7730U (own measurement, Dec 2026), and your device will differ. The voice download excludes the runtime and language files.

## The money math (arithmetic, not a promise)

This section uses your numbers, not mine. Take the characters you plan to speak each month, multiply by the per-character price you pay today [insert your current price], and that product is your current monthly bill for the same text. Kuih replaces that variable cost with a fixed cost of zero after a one-time download, plus electricity you were already spending on a phone or laptop.

If the arithmetic is small for you, the saving is small too. The case for Kuih is strongest for long running jobs, offline tools, apps that must not phone home, and creators who generate hundreds of takes. Run your own characters through the formula before believing anyone, including me.

## How to run it this week

Install the JavaScript package, then speak one sentence. This exact call ran against the published npm package in a clean install (Dec 2026):

```js
import { speak } from '@suarify/kuih-tts';

const { wav, sampleRate } = await speak('Selamat pagi, saya dari Kuala Lumpur.', {
  voice: 'yeeling',
  size: 'fast',
});
console.log(wav.byteLength, sampleRate);
```

Install the Python package, then speak one mixed sentence. This exact call ran against the published PyPI package in a clean virtual environment (Dec 2026):

```python
from kuih_tts import speak

audio, sr = speak(
    '我帮你check一下，kalau boleh, I call you back later lah.',
    voice='yeeling',
    size='fast',
)
print(len(audio), sr)
```

Both return audio you can play or save. In the browser, use `stream()` or `earlyStream()` to play sentence by sentence as soon as each piece is ready, instead of waiting for a whole paragraph.

## Keeping it running

Models download once on first use and then come from cache, so switching characters is quick and later sessions work offline. If you self-host the ONNX files, point `modelUrl` or `modelPath` at your copies and the same code runs unchanged.

Updates arrive as new package versions on npm and PyPI. The model repos are versioned, so an older cached voice keeps working while you upgrade the library. If a voice sounds wrong after an upgrade, pin the previous package version and report the sentence.

## What breaks

Mandarin tone 2 may not rise enough. Check numbers, negation and language switches by ear on your own sentences before shipping them.

Tamil script support on Yashini and Yogeshan is experimental. Script is romanised into Malay letter rules, so listen critically to names and long Tamil phrases.

Yeelian and Yiklung take Hokkien in Hanzi, and characters missing from the dictionary raise an error instead of guessing. Cantonese voices take Cantonese in Hanzi and also raise on unknown characters. Cantonese stays out of the rojak voices by design.

Synthetic speech should be disclosed to listeners. A tiny free model is still a voice that sounds like a person.

## Start this week

1. Open the demo and play one sample in your strongest language.
2. Type the messiest rojak sentence you sent a friend this week, and listen for the switches.
3. Run one snippet above in your own project and save the audio file.

One tiny voice, every layer you actually speak.

---

## Sources and assumptions (for the author, not for publishing)

- Fast voice size 987,449 bytes per voice: Hugging Face model file sizes, checked Dec 2026.
- 12 voices and 43 combinations: own package registries counted Dec 2026.
- First audio 168 ms vs 563 ms and four-thread speed figures: own measurements quoted in the demo info modal, Dec 2026.
- 361 npm installs to 22 Dec 2026: own npm count.
- Cantonese CER is deliberately not claimed in the body. If added, cite the Yeeling HK model card on Hugging Face.

For the author to confirm before publishing: byline and bio, any cloud price used in a personalised version of the money math, cover image and alt text, and whether to add a competitor benchmark paragraph with vendor data labels.
