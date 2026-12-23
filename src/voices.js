// Kuih TTS voices: 8 speakers, each in 1M (compact), 2M and 9M (full-size)
// graphs. Standardized local names are kuih-tts-<size>-<voice>-<version>;
// `file` is the published HF filename. RTF/speed are local graph-inference
// measurements (1 thread, median); see README. Models live in private HF
// repos: pass `hfToken` (or set HF_TOKEN in Node) when loading, or point
// `modelUrl` / `modelPath` at the ONNX file.
const R1 = (n) => `Suarify/kuih-tts-1mb-multilingual-singlish-manglish-malay-mandarin-${n}-v0.1`;
const R1T = (n) => `Suarify/kuih-tts-1mb-multilingual-singlish-manglish-tamil-malay-mandarin-${n}-v0.1`;
const R2 = (n) => `Suarify/kuih-tts-2mb-multilingual-singlish-manglish-malay-mandarin-${n}-v0.1`;
const R2T = (n) => `Suarify/kuih-tts-2mb-multilingual-singlish-manglish-tamil-malay-mandarin-${n}-v0.1`;
const R9 = (n) => `Suarify/kuih-tts-9mb-multilingual-singlish-manglish-malay-mandarin-${n}-v0.1`;
const R9T = (n) => `Suarify/kuih-tts-9mb-multilingual-singlish-manglish-tamil-malay-mandarin-${n}-v0.1`;
const R9Y = (v) => `Suarify/kuih-tts-9mb-multilingual-singlish-manglish-malay-mandarin-yeeling-v${v}`;
const card = (repo) => `https://huggingface.co/${repo}/tree/main`;

const size = (repo, file, bytes, pitch, eq, rtf, speedX) =>
  Object.freeze({ repo, file, bytes, pitch, eq, rtf, speedX, card: card(repo) });

export const VOICES = Object.freeze({
  yeeling: Object.freeze({
    name: 'Yeeling', gender: 'female', tamil: false,
    sizes: Object.freeze({
      '1m': size(R1('yeeling'), 'kuih-tts-1mb-yeeling-v0.1.onnx', 986120, 1, false, 0.033, 30.4),
      '2m': size(R2('yeeling'), 'kuih-tts-2m-lenglui-0.1.onnx', 1998285, 1, false, 0.039, 25.9),
      '9m': size(R9Y('0.3'), 'yeeling_v0.3_int8.onnx', 9270946, 1, false, 0.043, 23.3),
    }),
  }),
  yeelian: Object.freeze({
    name: 'Yeelian', gender: 'female', tamil: false, hokkien: true,
    sizes: Object.freeze({
      '9m': size('Suarify/kuih-tts-9mb-hokkien-yeelian-v0.1', 'yeelian_v1_int8.onnx', 9270946, 0, false, 0.044, 22.9),
    }),
  }),
  yiklun: Object.freeze({
    name: 'Yiklun', gender: 'male', tamil: false,
    sizes: Object.freeze({
      '1m': size(R1('yiklun'), 'kuih-tts-1mb-yiklun-v0.1.onnx', 986248, 0, false, 0.040, 24.8),
      '2m': size(R2('yiklun'), 'kuih-tts-2m-lengchai-0.1.onnx', 1998759, 0, false, 0.047, 21.2),
      '9m': size(R2('yiklun'), 'original/yeelun_v1_int8.onnx', 9271074, 0, false, 0.049, 20.4),
    }),
  }),
  yamini: Object.freeze({
    name: 'Yamini', gender: 'female', tamil: false,
    sizes: Object.freeze({
      '1m': size(R1('yamini'), 'kuih-tts-1mb-yamini-v0.1.onnx', 986120, 0, true, 0.032, 31.6),
      '2m': size(R2('yamini'), 'kuih-tts-2m-yamini-0.1.onnx', 1998267, 0, true, 0.041, 24.6),
      '9m': size(R9('yamini'), 'yamini_v1_int8.onnx', 9270946, 0, true, 0.043, 23.5),
    }),
  }),
  yogesh: Object.freeze({
    name: 'Yogesh', gender: 'male', tamil: false,
    sizes: Object.freeze({
      '1m': size(R1('yogesh'), 'kuih-tts-1mb-yogesh-v0.1.onnx', 986248, 0, true, 0.040, 25.1),
      '2m': size(R2('yogesh'), 'kuih-tts-2m-yogesh-0.1.onnx', 1998395, 0, true, 0.047, 21.3),
      '9m': size(R9('yogesh'), 'yogesh_v1_int8.onnx', 9271074, 0, true, 0.051, 19.8),
    }),
  }),
  yana: Object.freeze({
    name: 'Yana', gender: 'female', tamil: false,
    sizes: Object.freeze({
      '1m': size(R1('yana'), 'kuih-tts-1mb-yana-v0.1.onnx', 986120, 0, true, 0.034, 29.9),
      '2m': size(R2('yana'), 'kuih-tts-2m-yana-0.1.onnx', 1998239, 0, true, 0.043, 23.2),
      '9m': size(R9('yana'), 'yana_v1_int8.onnx', 9270946, 0, true, 0.043, 23.2),
    }),
  }),
  yazir: Object.freeze({
    name: 'Yazir', gender: 'male', tamil: false,
    sizes: Object.freeze({
      '1m': size(R1('yazir'), 'kuih-tts-1mb-yazir-v0.1.onnx', 986248, 0, true, 0.040, 24.8),
      '2m': size(R2('yazir'), 'kuih-tts-2m-yazir-0.1.onnx', 1998413, 0, true, 0.047, 21.4),
      '9m': size(R9('yazir'), 'yazir_v1_int8.onnx', 9271074, 0, true, 0.050, 20.1),
    }),
  }),
  yashini: Object.freeze({
    name: 'Yashini', gender: 'female', tamil: true,
    sizes: Object.freeze({
      '1m': size(R1T('yashini'), 'kuih-tts-1mb-yashini-v0.1.onnx', 986120, 0, true, 0.033, 30.4),
      '2m': size(R2T('yashini'), 'kuih-tts-2m-yashini-0.1.onnx', 1998267, 0, true, 0.039, 25.8),
      '9m': size(R9T('yashini'), 'yashini_v1_int8.onnx', 9270946, 0, true, 0.042, 24.1),
    }),
  }),
  yogeshan: Object.freeze({
    name: 'Yogeshan', gender: 'female', tamil: true,
    sizes: Object.freeze({
      '1m': size(R1T('yogeshan'), 'kuih-tts-1mb-yogeshan-v0.1.onnx', 986248, 0, true, 0.041, 24.3),
      '2m': size(R2T('yogeshan'), 'kuih-tts-2m-yogeshan-0.1.onnx', 1998395, 0, true, 0.054, 18.6),
      '9m': size(R9T('yogeshan'), 'yogeshan_v1_int8.onnx', 9271074, 0, true, 0.054, 18.6),
    }),
  }),
});

// Legacy demo keys accepted for the 2m graphs.
export const VOICE_ALIASES = Object.freeze({ lenglui: 'yeeling', lengchai: 'yiklun' });

export const DEFAULT_VOICE = 'yeeling';
export const DEFAULT_SIZE = '1m';

export function resolveVoice(voice = DEFAULT_VOICE, sizeName) {
  const keyRaw = String(voice).toLowerCase();
  const aliased = VOICE_ALIASES[keyRaw];
  const key = aliased || keyRaw;
  let sizeKey = aliased && sizeName === undefined ? '2m' : String(sizeName || DEFAULT_SIZE).toLowerCase();
  const info = VOICES[key];
  if (!info) throw new Error(`Unknown voice "${voice}". Choose one of: ${Object.keys(VOICES).join(', ')}`);
  let cfg = info.sizes[sizeKey];
  if (!cfg && Object.keys(info.sizes).length === 1) {
    sizeKey = Object.keys(info.sizes)[0];
    cfg = info.sizes[sizeKey];
  }
  if (!cfg) {
    throw new Error(`Unknown size "${sizeName}" for ${info.name}. Available: ${Object.keys(info.sizes).join(', ')}`);
  }
  return { key, info, sizeKey, cfg };
}

export function listVoices() {
  return Object.entries(VOICES).map(([key, info]) => ({
    key,
    name: info.name,
    gender: info.gender,
    tamil: info.tamil,
    hokkien: !!info.hokkien,
    sizes: Object.fromEntries(Object.entries(info.sizes).map(([s, c]) => [s, {
      repo: c.repo, file: c.file, bytes: c.bytes, pitch: c.pitch, eq: c.eq,
      rtf: c.rtf, speedX: c.speedX, card: c.card,
    }])),
  }));
}
