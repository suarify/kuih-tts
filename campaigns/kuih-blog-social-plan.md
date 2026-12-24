# Kuih TTS launch plan: blog, Reddit, Facebook, LinkedIn

Status checked 24 Dec 2026. Drafts only in this plan. The author publishes every post.

## 0. Audit snapshot (what is live today)

| Surface | State | Evidence |
| --- | --- | --- |
| npm `@suarify/kuih-tts` | Live, latest 0.4.9 | Registry latest 0.4.9, exports include `./early`, clean install synth tested (12 voices, 43 combos, Yeeling Fast 2.70 s audio) |
| Python `kuih-tts` (PyPI) | Not published yet | pypi.org returns 404. Source is 0.1.5 in `suarify/kuih-tts-py`, wheel built locally, smoke tests pass |
| GitHub JS repo | Live on `main` | Remote HEAD matches local HEAD after every push |
| GitHub Pages | Not live yet | `suarify.github.io/kuih-tts-js/` returns 404. Root `index.html` is pushed and ready. Needs one manual step: repo Settings, Pages, Deploy from a branch, `main` / (root). Owner action, cannot be done from here while access is SSH-only |
| HF Space `Suarify/kuih-tts` | Live and in sync | Space `index.html` and `src/voices.js`, `src/index.js`, `src/early.mjs`, `src/engine.js` byte-match local source |
| HF Fast models | 12/12 public | Each `kuih-tts-<voice>-<kind>-1mb-fast-0.1` repo is public with a 987,449 byte ONNX |
| JS library tests | Pass | `npm test` green (smoke, frontend, en, zh, hokkien, cantonese exact) |
| Python library | Pass | Smoke test green in `suarify/kuih-tts-py`, snapshot in JS repo `python/` matches canonical file for file |
| Demo in browser | Works | All 12 voices selectable, Mix defaults on the 8 rojak voices, Fast default size, bracket labels for Hokkien/Cantonese |

Two owner actions unlock the rest: publish the built Python wheel to PyPI (needs a PyPI token configured outside chat), and enable GitHub Pages (manual repo setting).

## 1. The one point, and how the content separates

Point a reader can repeat: "Type Malaysian rojak the way you speak it, BM, Mandarin, Tamil, Cantonese, Hokkien and Singlish in one sentence, and hear it back free and privately in your browser from a 0.987 MB voice that runs on CPU."

Separation rule: one point, one reader, one action per asset. The blog carries proof and search. Social posts carry one demo moment each and send readers to act. Nothing is copy-pasted across platforms. Every number names who measured it and when. Vendor bench numbers (Paradee, Kokoro) are labelled as vendor data. Kuih has no UTMOS score yet, so no piece claims one.

Assets already on hand: live demo, `docs/screenshot-kuih.jpg`, showcase WAVs in `docs/audio/`, benchmark figures in the demo info modal (own measurements, Ryzen 7 7730U, Dec 2026).

## 2. Blog: four pieces, kept separate

### Piece 1: Flagship long-form on the Suarify blog (canonical, publish first)

Reader: Malaysian/Singaporean developer or creator who needs voiceover in rojak and pays per character elsewhere.
Action this week: open the demo, type one rojak sentence, run the npm or Python snippet.

Title options (recommend the first):
1. How to make a 1MB voice speak Manglish, Mandarin, Tamil and Singlish in one sentence
2. A free Malaysian text to speech that runs in your browser, no server, no per-character bill
3. We built a tiny Malaysian voice that code-switches mid-sentence

Outline (each H2 does one job):
- The point and read time. Point above, about 12 minutes.
- The gap: cloud TTS bills per character and ships one voice per language. Manglish and Singlish switching has no small free option. (Author story: could not find one, so built Kuih. Own account, no invented market numbers.)
- The whole idea in four steps: type rojak as spoken; the frontend routes each word to BM, Mandarin, Tamil, Hokkien or Cantonese; a 0.987 MB ONNX voice runs on CPU or browser WASM; audio plays locally and never leaves the device.
- How we got here: Kecil 8M and 1M, Kucing 1M, then Kuih layers. Hokkien-only and Cantonese-only voices are separate layers, not mixed into rojak.
- Why this audience: Malaysians and Singaporeans code-switch mid-sentence every day. Demo links per language layer.
- What is on offer: 12 voices, 43 size combinations, Fast/1M/2M/9M table, public HF repos, Apache-2.0. (Own counts, verified Dec 2026.)
- The money math, labelled "arithmetic, not a promise": worked example with the reader's own sentence count and a placeholder for their current per-character price [confirm before publishing any price claim].
- How to do it: copyable JavaScript and Python blocks, both run once before publishing. One link on its own line per action, each with its own `utm_content`.
- Keeping it working: models download once and cache, offline after load, `earlyStream` for long text on Yeeling Fast.
- What breaks: Mandarin tone 2 may not rise enough. Tamil script is experimental. Hokkien raises on characters missing from the dictionary. Cantonese is its own voices, not mixed into rojak. Synthetic speech should be disclosed.
- Start this week: three numbered steps, demo first, then code.
- Close: one short CTA line.

### Piece 2: Developer piece, separate angle (dev.to or Hashnode, then linked from the blog)

Reader: frontend or ML developer. Point: "Yeeling Fast starts audio in 168 ms on one browser thread, down from 563 ms, because profiling cut repeated work and the opening sentence now plays while the rest generates."
Contents: method (device, thread counts, passage used), the first-boundary rule in `earlyStream`, feeding only the inputs each graph declares, honest caveats (browser threading depends on the host, voice download excludes runtime and language files). Numbers are own measurements, Dec 2026, labelled as such.

### Pieces 3 and 4: Language-layer guides, short and searchable

One short guide per layer, each standing alone and linking up to the flagship:
- Manglish and hard Bahasa words (waalaikumsalam warahmatullahi wabarakatuh, terima kasih banyak-banyak) with the Yana/Yazir/Yiklun demo samples.
- Tamil inside rojak with Yashini and Yogeshan samples, experimental label kept.
- Hokkien-only Yeelian (Hokkien) and Yiklung (Hokkien), dictionary limits stated.
- Cantonese-only Yeeling (Cantonese) and Yiklung (Cantonese), held-out CER median 0.15 from the Yeeling HK model card, no UTMOS claim.

Publish order: flagship first, guides as internal links land the same week if time allows, developer piece second. Each guide is short. Padding is what makes people bounce.

## 3. Reddit: awareness through participation, one subreddit at a time

Rules that shape the plan: self-promotion rules vary by subreddit, new accounts get filtered, and the same text posted everywhere reads as spam. So each subreddit gets its own post, written for that community, posted on different days, with real replies in the first hours. The author posts from their own account and discloses authorship in the first line. Account age and karma limits [confirm per subreddit before posting].

Candidate communities [confirm rules and activity before any post]: r/malaysia, r/singapore, a Malaysian tech or programming community, r/languagelearning for the language-layer angle, and a local-LLM or text-to-speech community for the Fast benchmark angle. Do not post the benchmark piece and the language piece to the same subreddit on the same day.

Post shapes that fit Reddit:
- Live demo post: one rojak sentence in the title example, demo link, and a direct question that invites correction ("roast my Manglish pronunciation"). The save value is the demo itself.
- Benchmark post for technical communities: the 168 ms versus 563 ms result, method in the comments, code link. Numbers labelled own measurements.
- Language post: ask how locals actually mix Tamil/BM/Mandarin mid-sentence, with the Yashini/Yogeshan sample as evidence, not the pitch.

Week 1: one post only (r/malaysia live demo), reply to every comment, note the exact words people use. Week 2: one more community, using week 1's real questions. Stop and reassess before any further posts.

## 4. Facebook: demo video first, link second

Surfaces: Suarify page, plus Malaysian/Singaporean creator and developer groups. Join groups and comment helpfully for a few days before posting anything promotional [confirm each group's rules].

Post shapes:
- Video post (the primary format): 30 to 45 second screen recording. Type one mixed sentence live, press play, keep the avatar and waveform visible. Caption in the mix: short English opener, one BM/Singlish line, then what it is. Link in the first comment, pinned. Reply to every comment the same day.
- Link post on a different day: screenshot of the demo, two sentences on the per-character bill problem, blog link. Do not post both formats back to back.

Cadence: one video post in week 1, one link post in week 2, only if week 1 comments are answered well.

## 5. LinkedIn: builder story plus a saveable carousel

Reader: Malaysian tech builders, creators, and language-tech followers.
Format: carousel, because the idea has three separable points. First two lines are the whole hook before "see more".

Carousel outline:
1. Cover: "I built a 1MB Malaysian voice that switches language mid-sentence." Screenshot of the demo.
2. The problem: cloud TTS bills per character and cannot mix BM, Mandarin, Tamil and Singlish in one voice.
3. The layers: 12 voices, 43 combinations, Fast/1M/2M/9M, Hokkien-only and Cantonese-only kept separate.
4. The numbers, labelled own measurements: 0.987 MB per Fast voice, 168 ms first audio on one browser thread, 34.6x browser speed on four threads (Ryzen 7 7730U).
5. Try it: the three-line JavaScript snippet, run once before posting.
6. Ask: "What would you make it say first?" plus demo link on its own line.

Comment plan for the first hour: repost the demo link as the first comment, answer every reply fast, and DM only people who ask how to run it, delivering exactly the snippet they asked for. One follow-up text post a week later answering the best question from the comments.

## 6. Fourteen day sequence

| Day | Asset | Platform | Job |
| --- | --- | --- | --- |
| 1 | Flagship blog | Suarify blog | Canonical proof and search base |
| 2 | Screen recording (45 s) | Assets folder | Raw material for FB and LinkedIn |
| 3 | Carousel | LinkedIn | Builder story, saveable numbers and snippet |
| 4 | Live demo post | r/malaysia | Feedback and pronunciation corrections |
| 5 | Developer piece | dev.to | Benchmark method for technical readers |
| 6 to 7 | Reply duty | Reddit, LinkedIn | Answer everything, log exact user words |
| 8 | Demo video post | Facebook page | Reach through sight and sound |
| 9 | Manglish/Bahasa guide | Blog | Search layer, linked from flagship |
| 10 | Second community post | Reddit (different sub, different angle) | Only if day 4 went well |
| 11 | Tamil-in-rojak guide | Blog | Search layer |
| 12 | Group post | Facebook group (joined earlier, rules checked) | Video format, link in first comment |
| 13 | Follow-up post | LinkedIn | Answer the best question from day 3 |
| 14 | Review | All | Count demo sessions, npm installs, comments; pick the next piece from real questions |

## 7. Links, measurement, and gates

- UTM convention: `utm_source` is the platform, `utm_medium` is social or blog, `utm_content` names the exact placement (for example `reddit-malaysia-demo`, `linkedin-carousel-numbers`, `fb-video-pin`). One pattern everywhere so the day-14 review reads cleanly.
- Measure: demo sessions by source, npm installs (own count, the info modal already quotes 361 installs in the month to 22 Dec 2026), Python downloads once PyPI is live, and comments answered. After two weeks, run a performance review and let real numbers merge the piece list down to what earned replies.
- Gates before anything ships: every code block run once, every number sourced and dated, vendor numbers labelled vendor data, no UTMOS claim for Kuih, no em dashes in copy, author publishes personally. Nothing in this plan posts itself.
- Owner actions that block parts: PyPI token for the Python launch, one manual GitHub Pages setting, and per-community rule checks on Reddit and Facebook.
