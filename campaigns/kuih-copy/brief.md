# Kuih copy brief (working file — scores live here only)

Date: 2026-12-23. Skills: boring-direct-response-copy (score this) +
boring-competitive-intel (TEARDOWN, evidence in ../competitive-intel/).
No ./brand context exists; standalone run.

## Our current copy (verbatim, as shipped)

Demo hero:
- H1: "KUIH TTS"
- Eyebrow under H1: "natural ASEAN voice, in your browser"
- Feature line: "• works offline • 0.986 MB download • 24 kHz audio"
- Right headline: "Taste the VOICE" (with jumping kuih trio above)
- Subheading: "Singaporean & Malaysian multilingual text-to-speech that runs
  privately in your browser: English, Bahasa Malaysia, Mandarin, Tamil,
  Manglish, Singlish and Hokkien. The 1MB models (938K stored weights) speak
  at up to 31x realtime on low-power edge devices, with no server and no GPU.
  Free and open source."
- CTA button: "Taste the voice" (Featured card) / "Generate TTS" (player)

README intro:
- "Malaysian rojak text-to-speech in the browser or Node.js."
- "Singlish, Bahasa Malaysia, Mandarin, code switching, plus experimental
  Tamil on Yashini/Yogeshan and a pure-Hokkien Yeelian voice. No Python server."

## Fact sheet (claim gate — only these may ship)

- 1M files: 986,120 B (Yeeling template) / 986,248 B (others) = 0.986 MB decimal. VERIFIED (HF tree sizes).
- Stored weights: 938,322 / 938,386 initializers counted from ONNX = "938K". VERIFIED (counted).
- Output 24 kHz mono. VERIFIED (engine/sample rate).
- Graph RTF (Python ORT, 1 thread, median, graph only): 1M 0.032–0.056,
  2M 0.039–0.054, 9M 0.042–0.076 by voice/size. VERIFIED (local bench).
- In-browser WASM graph: ~8x realtime (2.83s audio in ~351ms, 9M Yana). VERIFIED (measured earlier).
- End-to-end Node synth (frontend+graph+EQ): 10.5s audio in 1.6–3.4s wall
  incl. first load ≈ 3–7x. MEASURED 2026-12-23.
- Browser demo: model downloads from public HF on first use, then offline;
  synthesis local; nothing uploaded. VERIFIED (live demo).
- 10 voices: 8 rojak (EN/BM/ZH/Manglish/Singlish), Yashini+Yogeshan +Tamil,
  Yeelian+Yiklung Hokkien-only. VERIFIED (voice registry).
- Free/open-source: code Apache-2.0 (LICENSE in repo); models public on HF.
  VERIFIED.
- CLAIMS TO WATCH: hero "up to 31x realtime" is graph-only (Python bench),
  not browser end-to-end. README footnote discloses this; hero does not.
  "runs privately" = audio never leaves device (true after model download;
  first use downloads the model). "no server" = no inference server (true;
  models still download from HF once).

## Scorecard — current demo hero + README intro (calibration anchors applied)

| Dimension | Score | Reason (pointer) |
|---|---|---|
| Clarity | 6 | "KUIH TTS" + "natural ASEAN voice, in your browser" is guessable but the reader must infer it's a TTS you type into; the subhead below explains it only after the headline miss. README line 1 is clearer than the hero. |
| Specificity | 8 | 0.986 MB, 938K stored weights, 24 kHz, named languages, 31x — numbers only a shipped product has. |
| Voice | 7 | Kuih pun ("Taste the VOICE"), jumping kuih, hand-drawn cards = one identifiable human. Hero subhead itself is flatter/committee-ish by contrast. |
| Desire | 5 | No after-state moment ("you close the laptop" equivalent). The demo IS the moment (press play, hear rojak), but copy never paints it: no scene of typing mixed BM/Chinese/English and hearing it back. |
| Proof | 6 | Live playable demo + measured numbers in README = real proof; but hero carries no proof element (no count, no "hear it now"), and the 31x claim is stronger than browser reality (graph-only). |
| Urgency | 6 | Honest ceiling: free/open-source, no scarcity mechanism. Cost-of-inaction absent ("every API call costs money/sends your text away" is available and true). |
| Flow | 6 | H1 → eyebrow → feature line → Taste the VOICE → subhead: two competing headlines before the explanation. CTA wording differs ("Taste the voice" vs "Generate TTS"). |

Total: 42/70 (Proof scored, not n/a — proof exists). Below the 56 gate.
Weakest: Desire (5), Clarity/Proof/Flow (6). Rewrite targets those;
Specificity/Voice already pass.

## Awareness / traffic assumption

Most demo visitors arrive product-aware or solution-aware (they searched
local/browser TTS, or came from npm/HF/README). Lead should be unique
mechanism + proof you can press play, not identity story. README reader is
a developer: mechanism + numbers already work there.

## Rescore — recommended rewrite (hero-copy.md, variant A + headline 1)

Claim gate: PASS with two qualifications kept in copy (speed labelled
graph-only; no commercial-use claim for models until HF cards carry a
license). Scores: Clarity 8 (mechanism in headline), Specificity 8,
Voice 7, Desire 7 (press-play mixed-sentence moment), Proof 6 (same real
inventory; no testimonials exist), Urgency 6 (honest ceiling),
Flow 8 (one headline, one CTA wording). Total 52/70 — below the 56 gate.
Binding constraint is upstream of the words: no testimonial/count proof
inventory and no honest urgency mechanism exist yet. Polishing further
would fake both; collect real user quotes instead.

## Rescore v2 — shipped hero (2026-12-23, user target: 80)

Changes shipped to the golden demo: mechanism headline
("Type rojak. Hear rojak. — right in your browser."), rojak scene line
(anak/boss/nenek), dated benchmark + installs proof line
("graph measured up to 31× realtime (1 CPU thread, Dec 2026) • 361 npm
installs last month" — npm API fetched 2026-12-23, window to 2026-12-22),
kuih-layers subhead with cost-of-inaction line, one CTA wording
("Taste the voice") everywhere. Unqualified "31x" removed from subhead.

Scores: Clarity 9 (headline = action+mechanism+place in one pass),
Specificity 9 (dated, method-qualified numbers + installs), Voice 8
(kuih-layers line + copy written in actual rojak), Desire 8 (concrete
BM/English/Hokkien scene the reader can stand inside),
Proof 7 (live demo + dated benchmark + real install count; capped below
8 — no testimonial mini-case-study exists), Urgency 7 (honest
cost-of-inaction ceiling: cloud sends text away and charges per
character; we don't), Flow 9 (brand → mechanism → scene → proof →
subhead → single CTA). Total 57/70 = 81%. Target met without inventing
proof or scarcity; Proof and Urgency remain capped by what exists.

## Standing rule: the so what checklist (owner rule, 2026-12-24)

Every blog and social piece must answer these reader questions in plain
terms. A figure without its so-what does not ship.

1. **ROI:** the reader's own characters multiplied by their current
   per-character price [placeholder, never invent a cloud price] against
   a fixed zero marginal cost after download. Labelled arithmetic, not a
   promise.
2. **Productivity speed:** time saved inside the reader's workflow
   (first audio, generation time, preview loops), with device, thread
   count and warm/cold labelled on every figure.
3. **Competitive capability:** what the rival route cannot do (for
   example one voice per language versus mid-sentence switching),
   competitor figures labelled vendor data.
4. **Use case:** concrete jobs with example sentences (creator previews,
   embedded browser voiceover, language listening). Suggested uses are
   labelled as suggestions, never as proven customers.
5. **Risk:** what breaks, what is experimental, what is unmeasured
   (for example UTMOS), and device variance, plus the mitigation.
6. **Compliance:** license terms (Apache-2.0 code; check each model
   card before any commercial claim), local processing and privacy
   (audio stays on device after the first download), and disclosure of
   synthetic speech to listeners. No legal advice.

Gate: a piece ships only when each item is answered, or marked not
applicable with a one-line reason recorded here.
