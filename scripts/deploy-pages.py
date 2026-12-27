#!/usr/bin/env python3
"""Generate the deployable demo copies from the golden frontend.

Golden copy: sample/browser-demo/index.html (paths use ../../src, ../../assets).

Outputs:
  index.html          repo-root copy for GitHub Pages ("Deploy from a branch",
                      root) — paths rewritten ../../ -> ./

For Hugging Face Spaces, run scripts/deploy-hf-space.py, which uploads the
same root-adjusted index.html plus src/ and assets/voices/ to a static Space.

Usage: python scripts/deploy-pages.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
src = ROOT / "sample" / "browser-demo" / "index.html"
html = src.read_text(encoding="utf-8")
out = html.replace("../../", "./")
dest = ROOT / "index.html"
dest.write_text(out, encoding="utf-8")
print("wrote", dest, len(out), "bytes (GitHub Pages: Settings > Pages > Deploy from a branch > main / (root))")
