// Rojak frontend factory (text -> Kokoro v1.1 token ids).
// Loads the ES lexicon lazily on first createFrontend() / loadTTS() call.
import { RojakG2P, idsFromText } from './g2p/rojak.js';

export { RojakG2P, idsFromText };
export function splitSentences(text) {
  return String(text || '').split(/(?<=[.!?…。！？])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
}

let enPromise, zhPromise;
async function getEn() {
  if (!enPromise) enPromise = import('./g2p/en.js').then((m) => m.createEnG2P());
  return enPromise;
}
async function getZh() {
  if (!zhPromise) zhPromise = import('./g2p/zh.js').then((m) => m.createZhFrontend());
  return zhPromise;
}

export async function createFrontend({ tamil = false, enEngine, zhEngine, ...opts } = {}) {
  const [en, zh] = await Promise.all([
    enEngine || getEn(),
    zhEngine || getZh(),
  ]);
  return new RojakG2P({ ...opts, tamil, enEngine: en, zhEngine: zh });
}

export function createFrontendSync({ tamil = false, enEngine, zhEngine, ...opts } = {}) {
  return new RojakG2P({ ...opts, tamil, enEngine, zhEngine });
}
