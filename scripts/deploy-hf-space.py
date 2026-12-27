#!/usr/bin/env python3
"""Upload the golden demo to a static Hugging Face Space.

Creates/updates space Suarify/kuih-tts (static HTML) with:
  index.html        root-adjusted demo (paths ./src, ./assets)
  src/**            the npm package source
  assets/voices/**  character stills/animations/frames
  docs/**           README screenshot + sample WAVs (public media URLs for
                    the npm/GitHub READMEs, which cannot use relative paths
                    because this GitHub repo is private)

Token: HF_TOKEN env var, else the stored git credential for huggingface.co,
else `hf auth login`. Usage: python scripts/deploy-hf-space.py [space-name]
"""
import subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPACE = "Suarify/" + (sys.argv[1] if len(sys.argv) > 1 else "kuih-tts")

def get_token():
    import os
    if os.environ.get("HF_TOKEN"):
        return os.environ["HF_TOKEN"]
    try:
        out = subprocess.run(["git", "credential", "fill"], input="protocol=https\nhost=huggingface.co\n\n",
                             capture_output=True, text=True, timeout=30).stdout
        for line in out.splitlines():
            if line.startswith("password="):
                return line.split("=", 1)[1]
    except Exception:
        pass
    return None

def main():
    token = get_token()
    if not token:
        print("No HF token found. Run `hf auth login` or set HF_TOKEN, then retry.")
        return 1
    from huggingface_hub import HfApi
    api = HfApi(token=token)
    try:
        api.create_repo(repo_id=SPACE, repo_type="space", space_sdk="static", private=False, exist_ok=True)
        print("space ready:", SPACE)
    except Exception as e:
        print("create_repo:", e)
    html = (ROOT / "sample" / "browser-demo" / "index.html").read_text(encoding="utf-8").replace("../../", "./")
    (ROOT / "index.html").write_text(html, encoding="utf-8")
    api.upload_file(path_or_fileobj=str(ROOT / "index.html"), path_in_repo="index.html",
                    repo_id=SPACE, repo_type="space",
                    commit_message="deploy golden demo (root-adjusted paths)")
    api.upload_folder(folder_path=str(ROOT / "src"), path_in_repo="src",
                      repo_id=SPACE, repo_type="space", ignore_patterns=["node_modules/*"])
    api.upload_folder(folder_path=str(ROOT / "assets" / "voices"), path_in_repo="assets/voices",
                      repo_id=SPACE, repo_type="space")
    shot = ROOT / "docs" / "screenshot-kuih.jpg"
    if shot.is_file():
        api.upload_file(path_or_fileobj=str(shot), path_in_repo="docs/screenshot-kuih.jpg",
                        repo_id=SPACE, repo_type="space",
                        commit_message="README screenshot (public media)")
    audio_dir = ROOT / "docs" / "audio"
    if audio_dir.is_dir():
        api.upload_folder(folder_path=str(audio_dir), path_in_repo="docs/audio",
                          repo_id=SPACE, repo_type="space")
    print("uploaded. Space:", "https://huggingface.co/spaces/" + SPACE)
    return 0

if __name__ == "__main__":
    sys.exit(main())
