# Kuih WebGPU voice bot (GitHub Pages test tool)

Live at **https://suarify.github.io/kuih-tts/webgpu/** — a pure in-browser
voice-bot test tool served as a subpath of the main demo site. No server,
no install, no backend: the LLM, Scicom ASR, and Kuih TTS all run on your
device.

- **LLM engine (Settings gear):** LFM2 custom WebGPU kernels
  (`webml-community/lfm2-webgpu-kernels`, LFM2.5-230M Q4_0 GGUF, fast on
  old GPUs) or WebLLM (Qwen3/Gemma/Qwen2.5 variants). A sanity probe
  automatically falls back to WebLLM on GPUs where the kernels produce
  blank output; a streaming warmup + watchdog prevents silent hangs.
- **ASR (Settings):** Scicom Transducer (default) or Scicom CTC — the
  same Malaysian sherpa-onnx graphs as the server tester, run via
  onnxruntime-web with a hand-rolled kaldi fbank frontend and greedy
  decoding; both engines load so the non-selected one can rescue short
  clips; Whisper-small/base are optional fallbacks.
- **TTS:** Kuih 1MB Fast voices via `@suarify/kuih-tts` (WASM provider,
  since ORT's WebGPU EP fails `[Mul]` ops on some iGPUs).
- **Live loop:** continuous mic capture, live interim transcript in the
  conversation bubble, talk-over-the-bot interruption with echo guard,
  speech heard while the LLM is thinking queued as the next turn.
- **Sticky kuih:** fixed centre-screen avatar, draggable anywhere, click
  to smile + start the conversation.

## Subpath hosting notes

The page has **no relative local assets** (fonts, libraries, kernel
bundle, and model weights are absolute CDN/Hugging Face URLs), so it
works unchanged at any subpath, including
`https://suarify.github.io/kuih-tts/webgpu/`. It only needs a secure
context (HTTPS on Pages, `localhost` locally) for WebGPU and the
microphone. Models download once and are cached in the browser, then
run offline.

To serve locally for development:

```powershell
cd C:\workspace\kuih-tts-js-suarify
python -m http.server 8020
# open http://localhost:8020/webgpu/
```

For reliable, higher-quality conversational replies, also see the
self-hosted server tester in `integrations/pipecat-local/` in the
`suarify/kuih-tts-py` repo (Docker Compose bundle, Qwen2.5-1.5B).
