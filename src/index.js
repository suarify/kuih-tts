// @suarify/kuih-tts — Malaysian rojak text-to-speech for browsers and Node:
//
//   import { speak } from '@suarify/kuih-tts';
//   const { wav } = await speak('Saya ambil awak dekat stesen.', { voice: 'yana', size: '9m' });
//
// Voices run locally from Suarify ONNX graphs (2M compact / 9M full-size):
// nothing is sent to a server. The HF repos are private — pass `hfToken`
// (or set HF_TOKEN in Node), or point `modelUrl` / `modelPath` at the file.
import { createSession, runGraph, eqTableFor } from './engine.js';
import { createFrontend, createFrontendSync, splitSentences } from './frontend.js';
import { encodeWav, concatFloat32 } from './wav.js';
import { runtimeInfo, checkOnnxRuntime } from './runtime.js';
import { VOICES, VOICE_ALIASES, DEFAULT_VOICE, DEFAULT_SIZE, resolveVoice, listVoices } from './voices.js';

export { VOICES, VOICE_ALIASES, DEFAULT_VOICE, DEFAULT_SIZE, resolveVoice, listVoices, splitSentences };
export { encodeWav, concatFloat32 };
export { runtimeInfo, checkOnnxRuntime };
export { createFrontend, createFrontendSync } from './frontend.js';
export { earlyStream, firstBoundary } from './early.mjs';

export const SAMPLE_RATE = 24000;
export const DEFAULT_MODEL = VOICES[DEFAULT_VOICE].sizes[DEFAULT_SIZE].repo;

export class KuihTTS {
  constructor({ ort, session, provider, key, sizeKey, cfg, info, frontend }) {
    this.ort = ort;
    this.session = session;
    this.provider = provider;
    this.voice = key;
    this.size = sizeKey;
    this.cfg = cfg;
    this.info = info;
    this.frontend = frontend;
    this.sampleRate = SAMPLE_RATE;
  }

  static async load(options = {}) {
    const {
      voice = DEFAULT_VOICE, size = DEFAULT_SIZE, model, modelUrl, modelPath,
      hfToken, provider, wasmPaths, progressCallback, frontend, warmup = true,
    } = options;
    const { key, info, sizeKey, cfg } = resolveVoice(voice, size);
    const effCfg = model ? { ...cfg, repo: model, file: options.file || cfg.file } : cfg;
    const { ort, session, provider: used } = await createSession(effCfg, {
      modelUrl, modelPath, hfToken, provider, wasmPaths, progressCallback,
    });
    const rules = frontend || await createFrontend({ tamil: info.tamil, hokkien: !!info.hokkien, cantonese: !!info.cantonese });
    const inst = new KuihTTS({
      ort, session, provider: used, key, sizeKey, cfg: effCfg, info,
      frontend: rules,
    });
    if (warmup !== false) {
      try {
        await inst.synthChunk(inst.phonemize(info.cantonese ? '你今日食咗飯未呀？' : info.hokkien ? '汝食飽未？' : 'Selamat pagi.')[0]); // warm-up surfaces unsupported ops now
      } catch (e) {
        console.warn('KuihTTS: warm-up synthesis failed', e);
      }
    }
    return inst;
  }

  static from_pretrained(model, options = {}) {
    return this.load({ ...options, model });
  }

  // Token-id chunks (one array per sentence) ready for the graph.
  phonemize(text) {
    return this.frontend.ids(text);
  }

  async synthChunk(ids, { speed = 1, pitch = this.cfg.pitch, range = 1, eq = 'match', volume = 1 } = {}) {
    return runGraph(this.ort, this.session, ids, {
      speed, pitch, range, eq, volume,
      eqTable: this.cfg.eq ? eqTableFor(`${this.voice}-${this.size === 'fast' ? '1m' : this.size}`) : null,
    });
  }

  // Yields one Float32Array per sentence as soon as it is ready, with a
  // short pause between pieces. The consumer hears the first piece before
  // the rest is synthesised.
  async *stream(text, { speed = 1, pitch = this.cfg.pitch, range = 1, eq = 'match', volume = 1, pause = 0.12 } = {}) {
    const gap = new Float32Array(Math.round(pause * SAMPLE_RATE));
    let emitted = false;
    for (const ids of this.phonemize(text)) {
      if (!ids.length) continue;
      if (emitted) yield gap.slice();
      yield await this.synthChunk(ids, { speed, pitch, range, eq, volume });
      emitted = true;
    }
  }

  async speak(text, opts = {}) {
    const parts = [];
    let total = 0;
    for await (const y of this.stream(text, opts)) { parts.push(y); total += y.length; }
    return { audio: concatFloat32(parts), sampleRate: SAMPLE_RATE };
  }

  async release() {
    try { await this.session.release(); } catch { /* already released */ }
  }
}

const instances = new Map();

export async function loadTTS(options = {}) {
  const {
    voice = DEFAULT_VOICE, size = DEFAULT_SIZE, model, modelUrl, modelPath,
    provider, wasmPaths, frontend,
  } = options;
  const key = JSON.stringify([voice, size, model || null, modelUrl || null, modelPath || null, provider || null, !!frontend]);
  let pending = instances.get(key);
  if (!pending) {
    pending = KuihTTS.load(options);
    instances.set(key, pending);
    pending.catch(() => instances.delete(key));
  }
  return pending;
}

// Describe the model a voice/size selection resolves to (repo, file, card).
export function resolveModel(voice = DEFAULT_VOICE, { size = DEFAULT_SIZE, model, file } = {}) {
  const r = resolveVoice(voice, size);
  return {
    voice: r.key,
    size: r.sizeKey,
    repo: model || r.cfg.repo,
    file: file || r.cfg.file,
    card: r.cfg.card,
    standard: r.key === 'yeeling' && r.sizeKey === '9m'
      ? 'kuih-tts-9m-yeeling-0.2'
      : `kuih-tts-${r.sizeKey}-${r.key}-${r.sizeKey === '9m' ? '1.0' : '0.1'}`,
  };
}

function splitOptions(options) {
  const {
    voice, size, model, modelUrl, modelPath, hfToken, provider, wasmPaths,
    progressCallback, frontend, warmup,
    speed = 1, pitch, range = 1, eq = 'match', volume = 1, pause = 0.12,
  } = options;
  return {
    load: { voice, size, model, modelUrl, modelPath, hfToken, provider, wasmPaths, progressCallback, frontend, warmup },
    synth: { speed, pitch, range, eq, volume, pause },
  };
}

// One-shot synthesis. Returns float32 PCM plus a ready-to-use WAV ArrayBuffer.
export async function speak(text, options = {}) {
  const { load, synth } = splitOptions(options);
  const tts = await loadTTS(load);
  const { audio, sampleRate } = await tts.speak(text, synth);
  return { audio, sampleRate, wav: encodeWav(audio, sampleRate) };
}

// Incremental synthesis: yields one Float32Array per sentence as soon as ready.
export async function* stream(text, options = {}) {
  const { load, synth } = splitOptions(options);
  const tts = await loadTTS(load);
  yield* tts.stream(text, synth);
}

// Collect a stream into a single Float32Array.
export async function speakPCM(text, options = {}) {
  const chunks = [];
  for await (const chunk of stream(text, options)) chunks.push(chunk);
  return { audio: concatFloat32(chunks), sampleRate: SAMPLE_RATE };
}

// Browser helper: save PCM or a WAV ArrayBuffer as a downloaded .wav file.
export function downloadWav(wavOrAudio, options = {}) {
  if (typeof document === 'undefined') throw new Error('downloadWav() only works in a browser. In Node use writeFileSync(path, Buffer.from(wav)).');
  const { filename = 'kuih-tts.wav', sampleRate = SAMPLE_RATE } = options;
  const buffer = wavOrAudio instanceof ArrayBuffer ? wavOrAudio : encodeWav(wavOrAudio, sampleRate);
  const url = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
