// ONNX loading + inference for Kuih graphs (onnxruntime-web in browsers,
// onnxruntime-node in Node), plus the per-voice EQ post-filter (FFT),
// matching the Python synth scripts' spectral shaping.
import eqData from './eq-data.json' with { type: 'json' };

let ortPromise;
export const ORT_BROWSER_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.js';

export async function loadOrt() {
  if (!ortPromise) {
    ortPromise = (async () => {
      const inNode = typeof process !== 'undefined' && process.versions?.node && typeof window === 'undefined';
      if (inNode) return import('onnxruntime-node');
      if (typeof window !== 'undefined' && window.ort) return window.ort;
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = ORT_BROWSER_URL;
        s.onload = resolve;
        s.onerror = () => reject(new Error('Failed to load onnxruntime-web from ' + ORT_BROWSER_URL));
        document.head.appendChild(s);
      });
      return window.ort;
    })();
  }
  return ortPromise;
}

function hfTokenFromEnv() {
  try {
    if (typeof process !== 'undefined' && process.env?.HF_TOKEN) return process.env.HF_TOKEN;
  } catch { /* browser */ }
  return undefined;
}

async function fetchBytes(url, { token, progressCallback } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Failed to fetch model (${res.status}) from ${url}` +
    (res.status === 401 || res.status === 403 ? ' — this repo may be private: pass hfToken or a direct modelUrl' : ''));
  const total = Number(res.headers.get('content-length') || 0);
  if (progressCallback && res.body?.getReader) {
    const reader = res.body.getReader();
    const chunks = [];
    let loaded = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.length;
      progressCallback(loaded, total);
    }
    const out = new Uint8Array(loaded);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.length; }
    return out;
  }
  return new Uint8Array(await res.arrayBuffer());
}

async function readLocalFile(path) {
  const fs = await import('node:fs/promises');
  return new Uint8Array(await fs.readFile(path));
}

// Resolve model bytes: explicit URL/path first, then the published HF repo.
export async function fetchModelBytes(cfg, { modelUrl, modelPath, hfToken, progressCallback } = {}) {
  if (modelPath) return readLocalFile(modelPath);
  if (modelUrl) return fetchBytes(modelUrl, { progressCallback });
  const url = `https://huggingface.co/${cfg.repo}/resolve/main/${cfg.file}`;
  return fetchBytes(url, { token: hfToken || hfTokenFromEnv(), progressCallback });
}

export async function createSession(cfg, options = {}) {
  const ort = await loadOrt();
  const inBrowser = typeof window !== 'undefined';
  if (inBrowser && ort.env?.wasm) {
    ort.env.wasm.wasmPaths = options.wasmPaths || 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
    // Embedded frames are not cross-origin isolated: threaded WASM needs
    // SharedArrayBuffer, so fall back to one thread there.
    if (typeof self !== 'undefined' && !self.crossOriginIsolated) ort.env.wasm.numThreads = 1;
  }
  const bytes = await fetchModelBytes(cfg, options);
  const provider = options.provider || 'auto';
  const tries = provider === 'auto'
    ? (inBrowser ? ['wasm'] : ['cpu'])
    : provider === 'webgpu'
      ? (inBrowser ? ['webgpu', 'wasm'] : ['cpu'])
      : [provider];
  let lastErr;
  for (const p of tries) {
    try {
      const session = await ort.InferenceSession.create(bytes, { executionProviders: [p] });
      return { ort, session, provider: p };
    } catch (e) {
      lastErr = e;
      console.warn(`KuihTTS: provider ${p} failed`, e);
    }
  }
  throw lastErr;
}

// --- EQ post-filter (same curves as the Python synth scripts) ---

function fft(re, im, invert) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (invert ? 2 : -2) * Math.PI / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cwr = 1, cwi = 0;
      for (let j = 0; j < len / 2; j++) {
        const ur = re[i + j], ui = im[i + j];
        const vr = re[i + j + len / 2] * cwr - im[i + j + len / 2] * cwi;
        const vi = re[i + j + len / 2] * cwi + im[i + j + len / 2] * cwr;
        re[i + j] = ur + vr; im[i + j] = ui + vi;
        re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi;
        const nwr = cwr * wr - cwi * wi;
        cwi = cwr * wi + cwi * wr;
        cwr = nwr;
      }
    }
  }
  if (invert) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

export function applyEq(samples, mode, table) {
  if (mode === 'off' || !table) return Float32Array.from(samples);
  const n0 = samples.length;
  let n = 1;
  while (n < n0) n <<= 1;
  const re = new Float64Array(n), im = new Float64Array(n);
  re.set(samples);
  fft(re, im, false);
  const { hz, db } = table;
  const logHz = hz.map((f) => Math.log2(f));
  const bright = mode === 'bright';
  for (let k = 0; k <= n / 2; k++) {
    const freq = k * 24000 / n;
    const lf = Math.log2(Math.max(freq, 1));
    let gainDb;
    if (lf <= logHz[0]) gainDb = db[0];
    else if (lf >= logHz[logHz.length - 1]) gainDb = db[db.length - 1];
    else {
      let i = 0;
      while (logHz[i + 1] < lf) i++;
      const t = (lf - logHz[i]) / (logHz[i + 1] - logHz[i]);
      gainDb = db[i] + t * (db[i + 1] - db[i]);
    }
    if (bright) gainDb += 3.0 * Math.exp(-0.5 * (((lf - Math.log2(3200)) / 0.55) ** 2));
    const g = 10 ** (gainDb / 20);
    re[k] *= g; im[k] *= g;
    if (k > 0 && k < n / 2) { re[n - k] *= g; im[n - k] *= g; }
  }
  fft(re, im, true);
  const out = new Float32Array(n0);
  let pk = 0;
  for (let i = 0; i < n0; i++) { out[i] = re[i]; pk = Math.max(pk, Math.abs(re[i])); }
  if (pk > 0.97) { const s = 0.97 / pk; for (let i = 0; i < n0; i++) out[i] *= s; }
  return out;
}

export function eqTableFor(key) {
  return eqData[key] || null;
}

// Run the graph once for one token-id chunk. Returns mono float32 samples.
export async function runGraph(ort, session, ids, { speed = 1, pitch = 0, range = 1, eq = 'match', eqTable = null, volume = 1 } = {}) {
  const input = new ort.Tensor('int64', BigInt64Array.from(ids, (v) => BigInt(v)), [1, ids.length]);
  const f = (v) => new ort.Tensor('float32', Float32Array.of(v), [1]);
  // Some graphs declare fewer inputs (e.g. Yeeling 9M v0.2 has no pitch/range);
  // only feed the controls the session actually declares.
  const names = session.inputNames || [];
  const feeds = { input_ids: input, speed: f(speed) };
  if (!names.length || names.includes('pitch')) feeds.pitch = f(pitch);
  if (!names.length || names.includes('range')) feeds.range = f(range);
  const out = await session.run(feeds);
  const wave = out.waveform.data;
  let peak = 0;
  for (const x of wave) peak = Math.max(peak, Math.abs(x));
  if (!wave.length || !Number.isFinite(peak)) throw new Error('Invalid waveform from model');
  const audio = applyEq(wave, eq, eqTable);
  const v = Number.isFinite(Number(volume)) ? Math.max(0, Number(volume)) : 1;
  if (v === 1) return audio;
  const scaled = new Float32Array(audio.length);
  let pk = 0;
  for (let i = 0; i < audio.length; i++) { scaled[i] = audio[i] * v; pk = Math.max(pk, Math.abs(scaled[i])); }
  if (pk > 0.99) { const s = 0.99 / pk; for (let i = 0; i < scaled.length; i++) scaled[i] *= s; }
  return scaled;
}
