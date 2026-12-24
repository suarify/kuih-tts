# Outline: flagship Kuih article

## Recommended title
How to make a 1MB voice speak Manglish, Mandarin, Tamil and Singlish in one sentence

Alternatives considered:
- A free Malaysian text to speech that runs in your browser, no server, no per-character bill
- We built a tiny Malaysian voice that code-switches mid-sentence

**The point:** Type Malaysian rojak the way you speak it, BM, Mandarin, Tamil, Cantonese, Hokkien and Singlish in one sentence, and hear it back free and privately in your browser from a 0.987 MB voice that runs on CPU.

**Reader:** Malaysian or Singaporean developer or creator who needs rojak voiceover.
**Action this week:** open the demo, type one rojak sentence, run one tested code snippet.

## Sections (one job each)
1. Opening: the point, the read time, one mixed sentence the reader can try.
2. The gap nobody ships in one voice: per-character billing, one voice per language, no small free option for Manglish/Singlish switching. Author credential line sits here (could not find one, so built Kuih).
3. The whole idea in four steps: type as spoken, frontend routes by language, tiny ONNX on CPU or WASM, audio stays on device.
4. How we got here: Kecil 8M and 1M, Kucing 1M, then Kuih layers. Hokkien-only and Cantonese-only kept separate.
5. Why Malaysian and Singaporean speech needs layers: mid-sentence switching is normal speech here, demo links per layer.
6. What is on offer today: 12 voices, 43 combinations, Fast/1M/2M/9M, public HF repos, 24 kHz mono, Apache-2.0.
7. The money math (arithmetic, not a promise): reader inserts their own per-character price and monthly characters.
8. How to run it this week: tested JavaScript and Python snippets, one action link per paragraph.
9. Keeping it running: download once, cache, offline after load, `earlyStream`/`early_stream` for long text on Yeeling Fast.
10. What breaks: Mandarin tone 2, experimental Tamil script, Hokkien dictionary errors, Cantonese not mixed into rojak, disclose synthetic speech.
11. Start this week: three numbered steps.
12. Close: one short call to action on its own line.

## Numbers and where they sit
- 987,449 bytes per Fast voice: section 6 (HF file sizes, checked Dec 2026).
- 12 voices and 43 combinations: section 6 (own registry count, Dec 2026).
- 168 ms vs 563 ms first audio, 70% shorter: section 3 or 9 (own browser measurement, Dec 2026).
- 34.6x browser and 81.4x native CPU speed: section 6 side note (own measurement, Ryzen 7 7730U, Dec 2026).
- 361 npm installs to 22 Dec 2026: credential line in section 2 (own npm count).
- Competitor bench figures, only if the author wants the benchmark paragraph: vendor data labels in sources.

## Image slots
- Cover: demo screenshot (`docs/screenshot-kuih.jpg`), caption names the demo.
- Mid: one screenshot of a Mix sample playing in the demo, if the blog editor supports it.
