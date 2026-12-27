#!/usr/bin/env python3
"""Slice Kuih character sprite sheets into exact, animation-ready frames.

Each source PNG is a regular grid of poses (see SHEETS). Frames are cut on
equal cell boundaries, trimmed to their alpha bounding box, and pasted
bottom-center onto a common per-sheet canvas (transparent), so a whole
sheet animates without jitter. Outputs per sheet:
  assets/voices/<voice>/<sheet>/frame-NN.webp   (lossless, alpha)
  assets/voices/<voice>/<sheet>-still.webp      (first frame)
  assets/voices/<voice>/<sheet>.webp            (animated loop, 180 ms/frame)
plus assets/voices/manifest.json and assets/contact-sheet.jpg (QA).
Originals in the per-voice folders at repo root are left untouched.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "voices"

# (voice, sheet, source relpath, cols, rows)
SHEETS = [
    ("yeeling", "yeeling1", "yeeling/yeeling1.png", 5, 1),
    ("yeeling", "yeeling2", "yeeling/yeeling2.png", 5, 1),
    ("yeeling", "yeelian1", "yeeling/yeelian1.png", 5, 1),
    ("yeeling", "yeelian2", "yeeling/yeelian2.png", 5, 1),
    ("yiklun", "yiklun", "yiklun/yiklun.png", 5, 2),
    ("yiklun", "yiklung", "yiklun/yiklung.png", 5, 2),
    ("yamini", "yamini", "yamini/yamini.png", 5, 2),
    ("yashini", "yashini", "yamini/yashini.png", 5, 2),
    ("yana", "yana", "yana/yana.png", 5, 2),
    ("yazir", "yazir", "yazir/yazir.png", 5, 2),
    ("yogesh", "yogesh", "yogesh/yogesh.png", 5, 1),
    ("yogesh", "yogesh1", "yogesh/yogesh1.png", 5, 1),
    ("yogeshan", "yogeshan", "yogesh/yogeshan.png", 5, 1),
]

ALPHA_MIN = 16

# Front-facing "hero" frame used as each sheet's still (1-based).
STILL_INDEX = {
    ("yeeling", "yeeling2"): 3,
    ("yeeling", "yeelian1"): 2,
    ("yiklun", "yiklun"): 3,
    ("yiklun", "yiklung"): 3,
    ("yamini", "yamini"): 3,
    ("yashini", "yashini"): 3,
    ("yana", "yana"): 3,
    ("yazir", "yazir"): 3,
    ("yogesh", "yogesh"): 3,
    ("yogesh", "yogesh1"): 3,
    ("yogeshan", "yogeshan"): 3,
}


def trim(arr):
    mask = arr[:, :, 3] >= ALPHA_MIN
    ys, xs = np.where(mask)
    if len(xs) == 0:
        return arr
    return arr[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def main():
    manifest = {}
    thumbs = []  # (label, image) for contact sheet
    for voice, sheet, rel, cols, rows in SHEETS:
        src = Image.open(ROOT / rel).convert("RGBA")
        W, H = src.size
        cells = []
        for r in range(rows):
            for c in range(cols):
                x0 = round(c * W / cols); x1 = round((c + 1) * W / cols)
                y0 = round(r * H / rows); y1 = round((r + 1) * H / rows)
                cell = np.array(src.crop((x0, y0, x1, y1)))
                cell[cell[:, :, 3] < ALPHA_MIN, 3] = 0
                cells.append(Image.fromarray(trim(cell), "RGBA"))
        cw = max(im.width for im in cells)
        ch = max(im.height for im in cells)
        frames = []
        for im in cells:
            canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
            canvas.alpha_composite(im, ((cw - im.width) // 2, ch - im.height))
            frames.append(canvas)
        sdir = OUT / voice / sheet
        sdir.mkdir(parents=True, exist_ok=True)
        names = []
        for i, fr in enumerate(frames, 1):
            name = f"frame-{i:02d}.webp"
            fr.save(sdir / name, lossless=True)
            names.append(name)
            th = fr.copy(); th.thumbnail((150, 190))
            thumbs.append((f"{voice}/{sheet}#{i}", th))
        still_i = STILL_INDEX.get((voice, sheet), 1) - 1
        frames[still_i].save(OUT / voice / f"{sheet}-still.webp", lossless=True)
        # Ping-pong loop (1..n, n-1..2) so expression progressions loop smoothly.
        seq = list(range(len(frames))) + (list(range(len(frames) - 2, 0, -1)) if len(frames) > 2 else [])
        frames[seq[0]].save(OUT / voice / f"{sheet}.webp", save_all=True,
                             append_images=[frames[i] for i in seq[1:]], duration=180, loop=0, lossless=True)
        manifest[f"{voice}/{sheet}"] = {
            "source": rel, "grid": [cols, rows], "frames": len(frames),
            "canvas": [cw, ch], "files": names, "still_frame": still_i + 1,
            "still": f"{sheet}-still.webp", "animated": f"{sheet}.webp",
        }
        print(f"{voice}/{sheet}: {W}x{H} {cols}x{rows} -> {len(frames)} frames @ {cw}x{ch}")

    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")

    # QA contact sheet: every frame, labelled, on white.
    tw = max(t.width for _, t in thumbs)
    th = max(t.height for _, t in thumbs) + 18
    cols_n = 10
    rows_n = (len(thumbs) + cols_n - 1) // cols_n
    sheet = Image.new("RGB", (cols_n * (tw + 8) + 8, rows_n * (th + 8) + 8), (248, 248, 248))
    from PIL import ImageDraw
    d = ImageDraw.Draw(sheet)
    for i, (label, im) in enumerate(thumbs):
        x = 8 + (i % cols_n) * (tw + 8); y = 8 + (i // cols_n) * (th + 8)
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255)); bg.alpha_composite(im)
        sheet.paste(bg.convert("RGB"), (x, y))
        d.text((x + 2, y + im.height + 3), label, fill=(20, 20, 20))
    sheet.save(ROOT / "assets" / "contact-sheet.jpg", quality=82)
    print("contact sheet:", sheet.size, "frames:", len(thumbs))


if __name__ == "__main__":
    main()
