// Kuih TTS voices: 8 rojak speakers (1M/2M/9M), 2 pure-Hokkien voices
// (1M/9M) and 2 pure-Cantonese (HK) voices. Repositories are public under
// Suarify on Hugging Face, named
// kuih-tts-<voice>-<rojak|rojak-tamil|hokkien|cantonese>-<1mb|2mb|9mb>-v0.1.
// Standardized local names are kuih-tts-<size>-<voice>-<version>;
// `file` is the published HF filename. RTF/speed are local graph-inference
// measurements (1 thread, median); see README.
const R = (n, kind, size, ver = '0.1') => `Suarify/kuih-tts-${n}-${kind}-${size}-v${ver}`;
const card = (repo) => `https://huggingface.co/${repo}/tree/main`;

const size = (repo, file, bytes, pitch, eq, rtf, speedX) =>
  Object.freeze({ repo, file, bytes, pitch, eq, rtf, speedX, card: card(repo) });

const rojak = (n, kind, f2, f9, p1, r1, p2, r2, p9, r9, eq, pitch = 0, repo9) => Object.freeze({
  '1m': size(R(n, kind, '1mb'), `kuih-tts-1mb-${n}-v0.1.onnx`,
    (n === 'yiklun' || n === 'yogesh' || n === 'yazir' || n === 'yogeshan') ? 986248 : 986120, pitch, eq, p1, r1),
  '2m': size(R(n, kind, '2mb'), f2, ({ yeeling: 1998285, yiklun: 1998759, yamini: 1998267, yogesh: 1998395, yana: 1998239, yazir: 1998413, yashini: 1998267, yogeshan: 1998395 })[n], pitch, eq, p2, r2),
  '9m': size(repo9 || R(n, kind, '9mb'), f9,
    (n === 'yiklun' || n === 'yogesh' || n === 'yazir' || n === 'yogeshan') ? 9271074
      : n === 'yeeling' ? 9271151 : 9270946, pitch, eq, p9, r9),
});

const baseVoices = Object.freeze({
  yeeling: Object.freeze({
    name: 'Yeeling', gender: 'female', tamil: false,
    sizes: rojak('yeeling', 'rojak', 'kuih-tts-2m-lenglui-0.1.onnx', 'yeeling_v0.2_int8.onnx',
      0.033, 30.4, 0.039, 25.9, 0.047, 21.4, false, 1, R('yeeling', 'rojak', '9mb', '0.2')),
  }),
  yiklun: Object.freeze({
    name: 'Yiklun', gender: 'male', tamil: false,
    sizes: rojak('yiklun', 'rojak', 'kuih-tts-2m-lengchai-0.1.onnx', 'yeelun_v1_int8.onnx',
      0.040, 24.8, 0.047, 21.2, 0.049, 20.4, false),
  }),
  yamini: Object.freeze({
    name: 'Yamini', gender: 'female', tamil: false,
    sizes: rojak('yamini', 'rojak', 'kuih-tts-2m-yamini-0.1.onnx', 'yamini_v1_int8.onnx',
      0.032, 31.6, 0.041, 24.6, 0.043, 23.5, true),
  }),
  yogesh: Object.freeze({
    name: 'Yogesh', gender: 'male', tamil: false,
    sizes: rojak('yogesh', 'rojak', 'kuih-tts-2m-yogesh-0.1.onnx', 'yogesh_v1_int8.onnx',
      0.040, 25.1, 0.047, 21.3, 0.051, 19.8, true),
  }),
  yana: Object.freeze({
    name: 'Yana', gender: 'female', tamil: false,
    sizes: rojak('yana', 'rojak', 'kuih-tts-2m-yana-0.1.onnx', 'yana_v1_int8.onnx',
      0.034, 29.9, 0.043, 23.2, 0.043, 23.2, true),
  }),
  yazir: Object.freeze({
    name: 'Yazir', gender: 'male', tamil: false,
    sizes: rojak('yazir', 'rojak', 'kuih-tts-2m-yazir-0.1.onnx', 'yazir_v1_int8.onnx',
      0.040, 24.8, 0.047, 21.4, 0.050, 20.1, true),
  }),
  yashini: Object.freeze({
    name: 'Yashini', gender: 'female', tamil: true,
    sizes: rojak('yashini', 'rojak-tamil', 'kuih-tts-2m-yashini-0.1.onnx', 'yashini_v1_int8.onnx',
      0.033, 30.4, 0.039, 25.8, 0.042, 24.1, true),
  }),
  yogeshan: Object.freeze({
    name: 'Yogeshan', gender: 'female', tamil: true,
    sizes: rojak('yogeshan', 'rojak-tamil', 'kuih-tts-2m-yogeshan-0.1.onnx', 'yogeshan_v1_int8.onnx',
      0.041, 24.3, 0.054, 18.6, 0.054, 18.6, true),
  }),
  yeelian: Object.freeze({
    name: 'Yeelian', gender: 'female', tamil: false, hokkien: true,
    sizes: Object.freeze({
      '1m': size(R('yeelian', 'hokkien', '1mb'), 'kuih-tts-1mb-hokkien-yeelian-v0.1.onnx', 986120, 0, false, 0.045, 22.5),
      '9m': size(R('yeelian', 'hokkien', '9mb'), 'yeelian_v1_int8.onnx', 9270946, 0, false, 0.044, 22.9),
    }),
  }),
  yiklung: Object.freeze({
    name: 'Yiklung', gender: 'male', tamil: false, hokkien: true,
    sizes: Object.freeze({
      '1m': size(R('yiklung', 'hokkien', '1mb'), 'kuih-tts-1mb-hokkien-yiklung-v0.1.onnx', 986248, 0, false, 0.056, 17.8),
      '9m': size(R('yiklung', 'hokkien', '9mb'), 'yiklung_v1_int8.onnx', 9271074, 0, false, 0.076, 13.2),
    }),
  }),
  yeelinghk: Object.freeze({
    name: 'Yeeling HK', gender: 'female', tamil: false, cantonese: true,
    sizes: Object.freeze({
      '1m': size(R('yeeling', 'cantonese', '1mb'), 'kuih-tts-yeeling-cantonese-1mb-v0.1.onnx', 986120, 0, false, 0.033, 30.1),
      '9m': size(R('yeeling', 'cantonese', '9mb'), 'yeeling-hk_v1_int8.onnx', 9270946, 0, false, 0.046, 21.8),
    }),
  }),
  yiklunghk: Object.freeze({
    name: 'Yiklung HK', gender: 'male', tamil: false, cantonese: true,
    sizes: Object.freeze({
      '9m': size(R('yiklung', 'cantonese', '9mb'), 'yiklung-hk_v1_int8.onnx', 9271074, 0, false, 0.053, 18.7),
    }),
  }),
});

const fastNames = {
  "yamini": "kuih-tts-yamini-rojak-1mb-fast-0.1",
  "yana": "kuih-tts-yana-rojak-1mb-fast-0.1",
  "yashini": "kuih-tts-yashini-rojak-tamil-1mb-fast-0.1",
  "yazir": "kuih-tts-yazir-rojak-1mb-fast-0.1",
  "yeelian": "kuih-tts-yeelian-hokkien-1mb-fast-0.1",
  "yeelinghk": "kuih-tts-yeeling-cantonese-1mb-fast-0.1",
  "yeeling": "kuih-tts-yeeling-rojak-1mb-fast-0.1",
  "yiklun": "kuih-tts-yiklun-rojak-1mb-fast-0.1",
  "yiklunghk": "kuih-tts-yiklung-cantonese-1mb-fast-0.1",
  "yiklung": "kuih-tts-yiklung-hokkien-1mb-fast-0.1",
  "yogesh": "kuih-tts-yogesh-rojak-1mb-fast-0.1",
  "yogeshan": "kuih-tts-yogeshan-rojak-tamil-1mb-fast-0.1"
};
export const VOICES = Object.freeze(Object.fromEntries(Object.entries(baseVoices).map(([key, info]) => {
  const name = fastNames[key];
  if (!name) return [key, info];
  const source = info.sizes['1m'] || info.sizes['9m'];
  const fast = size('Suarify/' + name, name + '.onnx', 987449, source.pitch, source.eq, null, null);
  return [key, Object.freeze({...info, sizes: Object.freeze({fast, ...info.sizes})})];
})));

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
  if (!cfg && sizeName === undefined) {
    // Default size unavailable for this voice (e.g. yiklunghk has no 1m):
    // fall back to 9m, matching the pre-Fast default, else the first size.
    sizeKey = info.sizes['9m'] ? '9m' : Object.keys(info.sizes)[0];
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
    cantonese: !!info.cantonese,
    sizes: Object.fromEntries(Object.entries(info.sizes).map(([s, c]) => [s, {
      repo: c.repo, file: c.file, bytes: c.bytes, pitch: c.pitch, eq: c.eq,
      rtf: c.rtf, speedX: c.speedX, card: c.card,
    }])),
  }));
}
