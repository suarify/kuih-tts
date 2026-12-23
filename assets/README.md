# Kuih character assets

Generated from the uploaded sprite sheets at the repo root
(`yeeling/`, `yiklun/`, `yamini/`, `yana/`, `yazir/`, `yogesh/`) by
`../scripts/crop-sheets.py` — regenerate with:

```bash
python scripts/crop-sheets.py
```

Layout per voice/sheet:

- `voices/<voice>/<sheet>/frame-NN.webp` — exact equal-cell crops,
  alpha-trimmed and bottom-center aligned on a common per-sheet canvas
  (transparent), so frames animate without jitter
- `voices/<voice>/<sheet>-still.webp` — hero frame for the idle avatar
- `voices/<voice>/<sheet>.webp` — animated ping-pong loop (180 ms/frame)
- `voices/manifest.json` — grids, canvas sizes and file lists
- `contact-sheet.jpg` — QA sheet with every frame

Sheets: yeeling1/2 + yeelian1/2 (5 frames each), yiklun + yiklung
(10 each), yamini, yashini, yana, yazir (10 each), yogesh, yogesh1,
yogeshan (5 each) — 95 frames total.
