## Last updated
2026-12-23 by /competitive-intel (boring-competitive-intel TEARDOWN). Data: LIVE (5 competitors, ~30 sources; evidence packs in ../campaigns/competitive-intel/)

## Category
Local / open-weight text-to-speech developers embed (browser, edge, self-hosted) — plus the cloud API leader as pricing anchor. Kuih's wedge is Malaysian/Singaporean multilingual speech (EN/BM/Mandarin/Tamil/Manglish/Singlish/Hokkien) in ~1MB ONNX voices running in the browser.

## Positioning map
Saturated:
- "Fast" — Kokoro: "significantly faster and more cost-efficient"; Piper: "A fast and local neural text-to-speech engine"; Kuih currently echoes this ("31x realtime"). Dead territory for differentiation.
- "Local / open / free" — all five open players say it (Apache/MIT/GPL/CC-BY-NC variants). Commodity claim.
- Language/voice counts as proof — MMS "This model supports 1107 languages"; ElevenLabs "Access 17,500+ voices in 90+ languages"; Kokoro releases table "8 & 54" (Langs & Voices); MeloTTS lists 6 languages. Count wars are saturated.
- "Comparable quality to larger models" — Kokoro verbatim; generic.

Contested:
- Multilingual breadth — MMS 1,107 languages vs ElevenLabs 90+ languages vs MeloTTS 6 named languages. Everyone fights on count; nobody fights on mixing.
- Developer-first distribution — "pip install piper-tts" (Piper), "pip install kokoro" (Kokoro), ElevenLabs APIs/SDKs ("build anything with a powerful host of APIs"). Install/API-key is the assumed funnel.

White space:
- Intra-sentence code-switching ("rojak"): no competitor claims or demos a sentence that switches language mid-sentence. MMS is 1,107 separate per-language checkpoints; Kokoro/MeloTTS/Piper voices are one language per voice. Demand evidence: Kuih's own Mix preset ("我帮你check一下，kalau boleh, I call you back later lah.") is the demo's default line because that is how the target users actually talk.
- Browser-tab-native, <1MB, no install: Piper requires pip install + per-voice downloads; Kokoro pip/Colab (Space anonymous calls hit "You have exceeded your ZeroGPU runs limit"); ElevenLabs is cloud API. Nobody leads with "0.986MB in your browser tab, offline after first load."
- Price/privacy as headline: no competitor's H1/subhead says "no per-character bill" or "your text never leaves your device" (Piper says "local" once, in a README subhead). ElevenLabs meters 1 credit per character; MMS forbids commercial use (CC-BY-NC 4.0); Piper's voice licenses are per-voice ("The Piper project grants no license over voice models").

## Pricing landscape
Floor $0 (all open weights), ceiling ElevenLabs Business $990/mo. Pattern: open models monetize through third-party hosting at <$1/M chars (Kokoro via DeepInfra "$0.99 / 1M characters"); the cloud leader meters characters ($0.08 per 1,000 characters API) because COGS scales per character — that meter is margin anxiety made visible, and the opening to position against ("no per-character bill").
| Competitor | Entry | Mid | Top / meter |
|---|---|---|---|
| Kokoro-82M | Free (Apache-2.0) | — | Hosted ~$0.99/1M chars (DeepInfra) |
| Meta MMS-TTS | Free (CC-BY-NC 4.0, no commercial use) | — | No paid tier |
| MeloTTS | Free (MIT) | — | No paid tier for the library |
| Piper | Free engine (GPL-3.0) | — | Voice licenses per-voice, some non-commercial |
| ElevenLabs | Free $0 (10k credits, no commercial license) | Creator $22/mo (121k credits) | Business $990/mo; API $0.08/1k chars |
Kuih: $0, no meter, Apache-2.0 code; model-card license NOT YET SET on HF (checked 2026-12-23: no license tag) — do not claim "commercial-safe models" until cards carry a license.

## Competitor profiles
### Kokoro (hexgrad/Kokoro-82M)
Position: "Kokoro is an open-weight TTS model with 82 million parameters... comparable quality to larger models while being significantly faster" | Pricing: free Apache-2.0; hosted ~$0.99/1M chars | Ads: NOT FOUND (both libraries checked)
Lead magnets: HF Space demo, SAMPLES.md, Colab notebooks, no email gate | Momentum: dormant — last commit 2025-08-06, no launches in 90 days; HF warns fake "kokoro" domains are unaffiliated | AI citations: present in model knowledge; systematic roundup check blocked in-tool (NOT FOUND, flagged)
Weak where: no homepage of its own; English-centric 8 languages (no BM/Manglish/Singlish/Tamil/Hokkien); anonymous Space demo hits ZeroGPU run limits; dormant since Aug 2025.
[Evidence: ../campaigns/competitive-intel/2026-12-23-evidence-kokoro.md]

### Meta MMS-TTS (facebook/mms-tts)
Position: "Massively Multilingual Speech (MMS)" / "support for over 1000 languages" / "This model supports 1107 languages" | Pricing: free weights, CC-BY-NC 4.0 — "You may not use the material for commercial purposes" | Ads: NOT FOUND (libraries unreachable in-tool, UNVERIFIED)
Lead magnets: MMS Space, Colab tutorial, Transformers integration | Momentum: dead — latest official ship 2023-05-22, fairseq repo archived 2026-03-20, zero launches in 90 days | AI citations: 2/7 roundups checked
Weak where: NC license excludes the commercial buyer entirely; 1,107 separate per-language checkpoints (breadth without mixing, heavy to operate); research-community tone, no developer product surface.
[Evidence: ../campaigns/competitive-intel/2026-12-23-evidence-mms.md]

### MeloTTS (myshell-ai/MeloTTS)
Position: "High-quality multi-lingual text-to-speech library by MyShell.ai. Support English, Spanish, French, Chinese, Japanese and Korean." | Pricing: MIT, free commercial+non-commercial | Ads: NOT FOUND
Lead magnets: live demo, HF Space, per-language example WAVs, no gating | Momentum: dormant since 2024-12-24 (last commit/release), nothing in 90 days | AI citations: 3/4 roundups checked; HF downloads last month 125,409
Weak where: project buried under parent homepage ("Your AI Portrait Studio" H1, MeloTTS not above fold); only 6 languages; abandoned since Dec 2024.
[Evidence: ../campaigns/competitive-intel/2026-12-23-evidence-melotts.md]

### Piper (OHF-Voice/piper1-gpl)
Position: "A fast and local neural text-to-speech engine that embeds espeak-ng for phonemization." | Pricing: free GPL-3.0 engine; voice rights per-voice — "The Piper project grants no license over voice models" | Ads: NOT FOUND
Lead magnets: samples page ("generated from the first paragraph of the Wikipedia entry for rainbow"), web demo, free voice downloads | Momentum: alive — 3 releases Dec 3–15, 2026 (maintenance-scale: memory leak, package rename) | AI citations: model-knowledge only (roundup search blocked in-tool)
Weak where: commercial-use fear (GPL engine + per-voice license maze, lessac-derived voices restricted); install + per-language voice downloads required; demo depth is one classic paragraph.
[Evidence: ../campaigns/competitive-intel/2026-12-23-evidence-piper.md]

### ElevenLabs (elevenlabs.io)
Position: H1 "Bringing technology to life"; "Powering the best enterprises, creators, and developers"; "Access 17,500+ voices in 90+ languages" | Pricing: Free $0 (10k credits, no commercial license) → Starter $6 → Creator $22 → Pro $99 (44.1kHz gated) → Scale $299 → Business $990 → Enterprise custom; API $0.08/1k chars, 1 credit/character | Ads: YES, thousands active (counts conflict across mirrors — UNVERIFIED); longest hooks 400+ days: "The Interface of the Future Is Voice", "5 Minutes = Your Own AI Voice Agent"
Lead magnets: Voice Library "25,000+ studio quality voices", free TTS demo ("Trusted by 1M+ users · Free to start"), Startup Grants | Momentum: scaling hard — multiple launches/week through Dec 2026 (Eleven v4, "35 more languages", dubbing/lipsync) | AI citations: 19/20 roundups checked
Weak where: structural, not fixable cheaply — per-character meter + license gate at Starter (COGS), cloud-only (text leaves the device), enterprise creep ("Contact sales" everywhere). Ads prove "voice agent in 5 minutes" converts; the meter behind it is the anxiety to flank, not the quality to attack.
[Evidence: ../campaigns/competitive-intel/2026-12-23-evidence-elevenlabs.md]

### Mesmer.tools Heart / Paradee lineage (mesmer.tools/free-tools/tts-generator)
Added 2026-12-23 at owner request (page fetched live same day; no separate evidence pack).
Position: "TTS Generator that runs on your device" / "Heart now runs on the new pdn v3 WebAssembly engine — down to 0.58MB raw (0.74MB total cold app compressed) and up to 73× faster than Paradee v1.1 in the browser" | Proof claims: "1326× realtime on one desktop CPU core (Heart v4, pdn v3)", first sound 1.3ms, 10 voices (Heart 930kB v3 / 578kB v4; nine Phonon students 4.8MB, 80×) | Runtime: custom pdn WASM engine 56kB brotli (vs onnxruntime-web 21.6MB), background worker, slice streaming; their Paradee v1.1 baseline on ORT-web: 15× realtime, 3.6s cold first sound | Quality table: Heart v4 UTMOS 4.417, WER 5.39% vs Kokoro-82M 4.520 / 5.67% on 200 held-out sentences | Momentum: actively iterated (15-step speed ladder v1.1→v4 documented on page)
Weak where (for Kuih's flank): English-only voices (US/UK), single-language per voice, no BM/Mandarin/Tamil/Manglish/Singlish/Hokkien code-switching; speed bought with English-only compact phonemizer + distilled/pruned English models. Kuih's counter is language coverage in one sentence, not raw English RTF.
[Source: https://mesmer.tools/free-tools/tts-generator fetched 2026-12-23]

## The 3 exploitable gaps
1. **Rojak in one sentence.** Evidence: MMS ships 1,107 separate per-language checkpoints; Kokoro/Piper/MeloTTS voices are one language each; no competitor demos or claims mid-sentence switching — while Kuih's demo default line already does it ("我帮你check一下，kalau boleh, I call you back later lah."). Why they can't close it: their architectures are monoglot-per-voice; a unified rojak frontend is new model work, and two of the four open rivals are dormant/archived. The move: make the mixed sentence the hero proof (headline + demo default), not a footnote feature. Next: /positioning-angles, then /landing-page hero.
2. **In the browser tab, under 1MB, no install.** Evidence: Piper funnel starts "pip install piper-tts" plus per-voice downloads; Kokoro funnel is pip/Colab and its anonymous Space demo rate-limits ("You have exceeded your ZeroGPU runs limit"); ElevenLabs is a metered cloud API. Why they can't close it: install/hosting/metering *is* their distribution and margin model. The move: hero proof line "0.986MB in your browser tab — no install, no API key, works offline after first load" (verified: model downloads once from public HF, then fully local). Next: /landing-page (hero + first-screen proof).
3. **No meter, no license maze — flank the anxiety, don't claim it yet.** Evidence: ElevenLabs "Text to Speech uses 1 credit per character" ($0.08/1k chars) with commercial license gated at $6/mo; MMS CC-BY-NC "You may not use the material for commercial purposes"; Piper "grants no license over voice models". Why they can't close it: the meter is ElevenLabs' COGS; NC/GPL choices are baked into released weights. The move (after the license fix below): "Free. No per-character bill." — code is already Apache-2.0; model cards must carry a license first. Next: set HF model licenses, then /positioning-angles + /paid-ads counter-angle.

## Watch baseline
- Kokoro: H1 "Kokoro-82M"; Apache-2.0 free; hosted ~$0.99/1M chars; last commit 2025-08-06; ads NOT FOUND; HF downloads/mo 13,692,678 (2026-12-23 fetch)
- Meta MMS-TTS: H1 "Massively Multilingual Speech (MMS)"; CC-BY-NC 4.0; no paid tier; last ship 2023-05-22, repo archived 2026-03-20; ads NOT FOUND
- MeloTTS: H1 "MeloTTS" (GitHub); MIT free; last commit 2024-12-24; ads NOT FOUND; HF downloads/mo 125,409
- Piper: H1 "Piper"; GPL-3.0 engine, per-voice licenses; last releases 2026-12-03..15; ads NOT FOUND
- ElevenLabs: H1 "Bringing technology to life"; Free $0 → Business $990/mo, API $0.08/1k chars; ads active (thousands, UNVERIFIED count), longest hooks 400d+; launches weekly (Dec 2026: Eleven v4 languages, dubbing, SDKs)
- Mesmer Heart: H1 "TTS Generator that runs on your device"; 10 US/UK voices; Heart v4 claimed 0.74MB total app, 1326× realtime 1 core, 1.3ms first sound; Paradee v1.1 baseline 15× / 3.6s cold (fetched 2026-12-23)
