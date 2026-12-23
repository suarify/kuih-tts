---
type: landing-page (hero section only)
campaign: kuih-copy
awareness_level: 3-4 (solution/product-aware: arrived from npm/HF/search for local TTS)
traffic_source: organic demo visit / npm + HF Space links (no ad promise to match yet)
variant: recommended (A)
word_count: 412
date: 2026-12-23
---

# Kuih hero copy — recommended rewrite (claim-gated)

Evidence base: brand/competitors.md (2026-12-23 teardown of Kokoro, MMS,
MeloTTS, Piper, ElevenLabs) + verified fact sheet in brief.md.
Every line below traces to a verified fact. Scores live in brief.md only.

## QUICK PICK

★ "Type a sentence that switches languages mid-way. Hear it back — in one tiny voice, right in your browser."
  → Best for: demo/HF visitors who speak rojak and have only ever been offered
    one-language-at-a-time TTS.
  → Why: it leads with the mechanism nobody else claims (intra-sentence
    code-switching), and the demo proves it in the first click.
See all 10 headline variants below.

## Headline variants

1. ★ Mechanism: "Type a sentence that switches languages mid-way. Hear it back — in one tiny voice, right in your browser."
2. Specific/outcome: "0.986MB. No install, no API key. Type Bahasa Malaysia, Mandarin and English in one sentence — hear all three back."
3. Question: "Your sentence mixes three languages. Why does your TTS make you pick one?"
4. Contrarian (competitors verified 2026-12-23): "1,107 languages, spoken one at a time. Ours switches mid-sentence, the way Malaysians actually talk."
5. Demo-led proof: "Press play: 我帮你check一下，kalau boleh, I call you back later lah. That was one 1MB voice, in your browser."
6. Privacy/cost: "Your text never leaves this tab. No server, no per-character bill — just a 0.986MB voice."
7. Speed (qualified): "Graph measured at up to 31× realtime on one CPU thread. In this browser tab, generation finishes before playback does."
8. Transformation: "From 'pick a language first' to typing the way you actually talk — BM, Mandarin, English, Tamil, Manglish, Singlish, Hokkien."
9. Customer-language (from the demo's own default line): "Kalau boleh, I call you back later lah — said in one voice, not three."
10. Plain/specific: "Malaysian multilingual text-to-speech that runs privately in your browser. Free and open source."

## Subhead variants

A (recommended, control — straight mechanism):
"Singaporean and Malaysian speech switches languages mid-sentence. Kuih's
voices do the same: English, Bahasa Malaysia, Mandarin, Tamil, Manglish,
Singlish and Hokkien — one sentence, one voice, generated locally in your
browser. 0.986MB models (938K stored weights), 24 kHz audio, no server and
no GPU. Free and open source."

B (contrarian lead — for skeptical, product-aware readers):
"Most TTS makes you choose a language before it will speak. Kuih doesn't.
Type the sentence the way you'd say it — campur BM, Mandarin satu, English
second — and hear it back in one voice, without your text leaving this tab."

C (proof-led — for developers arriving from npm/HF):
"An Apache-2.0 ONNX voice family at 0.986MB per model, measured at up to
31× realtime graph speed on one CPU thread (browser end-to-end is slower;
numbers and method in the README). Runs in browsers and Node — public
models on Hugging Face, offline after first load."

## CTA (one wording everywhere)

Primary: "Taste the voice"
Under-CTA friction reducer: "Free in your browser — your text never leaves
this device."
(Replace the player's "Generate TTS" label with the same primary wording;
keep "Generate TTS" only as the in-progress state text.)

## To make this true

- "Free for commercial use" (models): code is Apache-2.0, but Kuih model
  cards on HF carry no license tag (checked 2026-12-23). Unlocks the line
  "Free for commercial use. No license maze, no per-character bill." Needs:
  set license (e.g. apache-2.0) on the 30 HF model repos + NOTICE review.
- "31× realtime in your browser": needs a published browser benchmark
  (today: graph-only Python bench 24–31×; browser WASM graph ~8×; demo
  synth-done ~2.5s for 9s audio on the test machine). Until then keep the
  qualified wording in variant 7 / subhead C.
- Testimonials / user counts: none exist yet. Proof dimension stays capped
  until real quotes with names/roles/dates are collected — do not invent.
- "Used by" logos: none exist. Do not add a proof wall.

## Evidence note

Claims rest on: HF repo/file sizes fetched live 2026-12-23 (986,120 /
986,248 B); ONNX initializer counts (938,322 / 938,386); local graph
benchmarks (Python ORT, 1 thread, median) and in-browser timings measured
2026-12-23; competitor quotes in brand/competitors.md. Verify before
spending: model-card licenses (above), and re-run the browser benchmark on
a documented device if variant 7 ships.
