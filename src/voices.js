// Kuih TTS voices: 8 speakers, compact 2M graphs for all of them and
// full-size 9M graphs where one is published. Standardized local names are
// kuih-tts-<size>-<voice>-<version>; `file` is the published HF filename.
// RTF/speed are local graph-inference measurements (1 thread, median);
// see README. Models live in private HF repos: pass `hfToken` (or set
// HF_TOKEN in Node) when loading, or point `modelUrl` at the ONNX file.
const R2 = (n) => `Suarify/kuih-tts-2mb-multilingual-singlish-manglish-malay-mandarin-${n}-v0.1`;
const R2T = (n) => `Suarify/kuih-tts-2mb-multilingual-singlish-manglish-tamil-malay-mandarin-${n}-v0.1`;
const R9 = (n) => `Suarify/kuih-tts-9mb-multilingual-singlish-manglish-malay-mandarin-${n}-v0.1`;
const R9T = (n) => `Suarify/kuih-tts-9mb-multilingual-singlish-manglish-tamil-malay-mandarin-${n}-v0.1`;
const card = (repo) => `https://huggingface.co/${repo}/tree/main`;

const size = (repo, file, bytes, pitch, eq, rtf, speedX) =>
  Object.freeze({ repo, file, bytes, pitch, eq, rtf, speedX, card: card(repo) });

export const VOICES = Object.freeze({
  yeeling: Object.freeze({
    name: 'Yeeling', gender: 'female', tamil: false,
    sizes: Object.freeze({
      '2m': size(R2('yeeling'), 'kuih-tts-2m-lenglui-0.1.onnx', 1998285, 1, false, 0.039, 25.9),
    }),
  }),
  yiklun: Object.freeze({
    name: 'Yiklun', gender: 'male', tamil: false,
    sizes: Object.freeze({
      '2m': size(R2('yiklun'), 'kuih-tts-2m-lengchai-0.1.onnx', 1998759, 0, false, 0.047, 21.2),
      '9m': size(R2('yiklun'), 'original/yeelun_v1_int8.onnx', 9271074, 0, false, 0.049, 20.4),
    }),
  }),
  yamini: Object.freeze({
    name: 'Yamini', gender: 'female', tamil: false,
    sizes: Object.freeze({
      '2m': size(R2('yamini'), 'kuih-tts-2m-yamini-0.1.onnx', 1998267, 0, true, 0.041, 24.6),
    }),
  }),
  yogesh: Object.freeze({
    name: 'Yogesh', gender: 'male', tamil: false,
    sizes: Object.freeze({
      '2m': size(R2('yogesh'), 'kuih-tts-2m-yogesh-0.1.onnx', 1998395, 0, true, 0.047, 21.3),
    }),
  }),
  yana: Object.freeze({
    name: 'Yana', gender: 'female', tamil: false,
    sizes: Object.freeze({
      '2m': size(R2('yana'), 'kuih-tts-2m-yana-0.1.onnx', 1998239, 0, true, 0.043, 23.2),
      '9m': size(R9('yana'), 'yana_v1_int8.onnx', 9270946, 0, true, 0.043, 23.2),
    }),
  }),
  yazir: Object.freeze({
    name: 'Yazir', gender: 'male', tamil: false,
    sizes: Object.freeze({
      '2m': size(R2('yazir'), 'kuih-tts-2m-yazir-0.1.onnx', 1998413, 0, true, 0.047, 21.4),
      '9m': size(R9('yazir'), 'yazir_v1_int8.onnx', 9271074, 0, true, 0.050, 20.1),
    }),
  }),
  yashini: Object.freeze({
    name: 'Yashini', gender: 'female', tamil: true,
    sizes: Object.freeze({
      '2m': size(R2T('yashini'), 'kuih-tts-2m-yashini-0.1.onnx', 1998267, 0, true, 0.039, 25.8),
      '9m': size(R9T('yashini'), 'yashini_v1_int8.onnx', 9270946, 0, true, 0.042, 24.1),
    }),
  }),
  yogeshan: Object.freeze({
    name: 'Yogeshan', gender: 'female', tamil: true,
    sizes: Object.freeze({
      '2m': size(R2T('yogeshan'), 'kuih-tts-2m-yogeshan-0.1.onnx', 1998395, 0, true, 0.054, 18.6),
      '9m': size(R9T('yogeshan'), 'yogeshan_v1_int8.onnx', 9271074, 0, true, 0.054, 18.6),
    }),
  }),
});

// Legacy demo keys accepted for the 2m graphs.
export const VOICE_ALIASES = Object.freeze({ lenglui: 'yeeling', lengchai: 'yiklun' });

export const DEFAULT_VOICE = 'yeeling';
export const DEFAULT_SIZE = '2m';

export function resolveVoice(voice = DEFAULT_VOICE, sizeName = DEFAULT_SIZE) {
  const key = VOICE_ALIASES[String(voice).toLowerCase()] || String(voice).toLowerCase();
  const info = VOICES[key];
  if (!info) throw new Error(`Unknown voice "${voice}". Choose one of: ${Object.keys(VOICES).join(', ')}`);
  const sizeKey = String(sizeName || DEFAULT_SIZE).toLowerCase();
  const cfg = info.sizes[sizeKey];
  if (!cfg) {
    throw new Error(`Unknown size "${sizeName}" for ${info.name}. Available: ${Object.keys(info.sizes).join(', ')} (9m is not published for this voice)`);
  }
  return { key, info, sizeKey, cfg };
}

export function listVoices() {
  return Object.entries(VOICES).map(([key, info]) => ({
    key,
    name: info.name,
    gender: info.gender,
    tamil: info.tamil,
    sizes: Object.fromEntries(Object.entries(info.sizes).map(([s, c]) => [s, {
      repo: c.repo, file: c.file, bytes: c.bytes, pitch: c.pitch, eq: c.eq,
      rtf: c.rtf, speedX: c.speedX, card: c.card,
    }])),
  }));
}
