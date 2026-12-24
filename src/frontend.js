// Rojak frontend factory (text -> Kokoro v1.1 token ids).
// Loads the ES lexicon lazily on first createFrontend() / loadTTS() call.
import { RojakG2P, idsFromText } from './g2p/rojak.js';

export { RojakG2P, idsFromText };
export function splitSentences(text) {
  return String(text || '').split(/(?<=[.!?…。！？])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
}

let enPromise, zhPromise, hokkienPromise, cantonesePromise;
async function getHokkien() {
  if (!hokkienPromise) hokkienPromise = import('./g2p/hokkien.js').then((m) => m.createHokkienFrontend());
  return hokkienPromise;
}
async function getCantonese() {
  if (!cantonesePromise) cantonesePromise = import('./g2p/cantonese.js').then((m) => m.createCantoneseFrontend());
  return cantonesePromise;
}
async function getEn() {
  if (!enPromise) enPromise = import('./g2p/en.js').then((m) => m.createEnG2P());
  return enPromise;
}
async function getZh() {
  if (!zhPromise) zhPromise = import('./g2p/zh.js').then((m) => m.createZhFrontend());
  return zhPromise;
}

export async function createFrontend({ tamil = false, hokkien = false, cantonese = false, enEngine, zhEngine, ...opts } = {}) {
  if (cantonese) return getCantonese();
  if (hokkien) return getHokkien();
  const [en, zh] = await Promise.all([
    enEngine || getEn(),
    zhEngine || getZh(),
  ]);
  return new RojakG2P({ ...opts, tamil, enEngine: en, zhEngine: zh });
}

export function createFrontendSync({ tamil = false, hokkien = false, cantonese = false, cantoneseFrontend, hokkienFrontend, enEngine, zhEngine, ...opts } = {}) {
  if (cantonese) {
    if (!cantoneseFrontend) throw new Error('createFrontendSync({ cantonese: true }) requires a cantoneseFrontend instance');
    return cantoneseFrontend;
  }
  if (hokkien) {
    if (!hokkienFrontend) throw new Error('createFrontendSync({ hokkien: true }) requires a hokkienFrontend instance');
    return hokkienFrontend;
  }
  return new RojakG2P({ ...opts, tamil, enEngine, zhEngine });
}

export { createHokkienFrontend } from './g2p/hokkien.js';
export { createCantoneseFrontend } from './g2p/cantonese.js';
