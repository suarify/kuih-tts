# Sources and assumptions (not for publishing)

## Numbers used in the draft
- Fast voice file size 987,449 bytes per voice, all 12 voices. Source: Hugging Face model API file sizes for the Suarify fast repos, checked Dec 2026. URL pattern: https://huggingface.co/Suarify/kuih-tts-yeeling-rojak-1mb-fast-0.1 (one of twelve, same size each).
- 12 voices, 43 voice and size combinations. Source: own package registries, counted Dec 2026 (`listVoices()` in npm 0.4.9 and `list_voices()` in Python 0.1.6).
- First audio 168 ms, down from 563 ms, 70% shorter wait. Source: own browser measurement quoted in the demo info modal, Dec 2026, mixed Mandarin and Manglish passage, same browser thread. Sample and method as stated on the demo page.
- Browser speed 34.6x (four threads) and native CPU speed 81.4x. Source: own measurements quoted in the demo info modal, Ryzen 7 7730U, Dec 2026. Threading depends on the host.
- 361 npm installs in the month to 22 Dec 2026. Source: own npm count, as printed in the demo info modal.
- Cantonese held-out CER median 0.15 (Yeeling HK). Source: Yeeling HK model card on Hugging Face. Used only as a labelled card figure if mentioned.
- Competitor speed figures are not used in the article body. If added later: Paradee Malay bench/speed.json on Hugging Face (vendor data, ORT CPU 1 thread, 7.17 second clip).

## Assumptions
- The author publishes personally. This draft is ready to paste, nothing posts itself.
- Code snippets were run once against the published packages: JavaScript via npm 0.4.9 clean install, Python via PyPI 0.1.6 clean venv, Dec 2026.
- No UTMOS score is claimed for Kuih because none has been measured.

## For the author to confirm before publishing
- [confirm] Byline name and short bio line for the blog.
- [confirm] Any cloud per-character price used in the money math worked example. The draft leaves a bracketed placeholder for the reader's own price instead.
- [confirm] Cover image choice and alt text.
- [confirm] Whether to add the competitor benchmark paragraph (vendor data labels are ready in this file).
