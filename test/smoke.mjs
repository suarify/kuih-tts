import assert from 'node:assert/strict';
import {
  VOICES, DEFAULT_VOICE, DEFAULT_SIZE, listVoices, resolveVoice, resolveModel,
  encodeWav, concatFloat32, runtimeInfo, checkOnnxRuntime,
} from '../src/index.js';
import { localize, ALL } from '../src/g2p/local_layer.js';
import { enNormalize } from '../src/g2p/en_norm.js';
import { normalize as msNorm } from '../src/g2p/ms_norm.js';
import { romanize } from '../src/g2p/tamil.js';
import eqData from '../src/eq-data.json' with { type: 'json' };
import { runGraph } from '../src/engine.js';
import { earlyStream, firstBoundary } from '../src/early.mjs';
import idFixtures from './id-fixtures.json' with { type: 'json' };
import tamilFixtures from './tamil-fixtures.json' with { type: 'json' };

assert.equal(Object.keys(VOICES).length, 12);
assert.deepEqual(Object.keys(VOICES.yeelian.sizes), ['fast', '1m', '9m']);
assert.deepEqual(Object.keys(VOICES.yiklung.sizes), ['fast', '1m', '9m']);
assert.equal(resolveVoice('yeelian').sizeKey, '1m');
assert.equal(resolveVoice('yiklung').sizeKey, '1m');
assert.equal(resolveVoice('yeelian', '9m').sizeKey, '9m');
assert.deepEqual(Object.keys(VOICES.yashini.sizes), ['fast', '1m', '2m', '9m']);
assert.deepEqual(Object.keys(VOICES.yeeling.sizes), ['fast', '1m', '2m', '9m']);
assert.equal(listVoices().length, 12);
assert.deepEqual(Object.keys(VOICES.yeelinghk.sizes), ['fast', '1m', '9m']);
assert.deepEqual(Object.keys(VOICES.yiklunghk.sizes), ['fast', '9m']);
assert.equal(resolveVoice('yiklunghk').sizeKey, '9m');
assert.equal(resolveVoice('yeeling', 'fast').cfg.file, 'kuih-tts-yeeling-rojak-1mb-fast-0.1.onnx');
assert.equal(resolveVoice('yeeling', 'fast').cfg.bytes, 987449);
assert.equal(resolveVoice('yiklunghk', 'fast').cfg.repo, 'Suarify/kuih-tts-yiklung-cantonese-1mb-fast-0.1');
assert.equal(resolveVoice('yeelinghk', '9m').cfg.file, 'yeeling-hk_v1_int8.onnx');
assert.equal(listVoices().find((v) => v.key === 'yeelinghk').cantonese, true);
assert.equal(resolveVoice('lenglui').key, 'yeeling');
assert.equal(resolveVoice('lengchai', '9m').sizeKey, '9m');
assert.equal(resolveVoice('yeeling', '9m').cfg.file, 'yeeling_v0.2_int8.onnx');
assert.equal(resolveVoice('yeeling', '9m').cfg.repo, 'Suarify/kuih-tts-yeeling-rojak-9mb-v0.2');
assert.equal(resolveVoice('yeeling').sizeKey, '1m');
assert.equal(resolveVoice('lenglui').sizeKey, '2m');
assert.equal(resolveModel('yana', { size: '9m' }).file, 'yana_v1_int8.onnx');
assert.equal(eqData['yana-2m'].hz.length, 20);

// Early playback split (src/early.mjs): long text splits at the first safe
// sentence boundary; short text stays intact.
{
  const long = '我帮你check一下，kalau boleh, I call you back later lah. ' + 'Tambah satu lagi ayat untuk ujian. '.repeat(3);
  const parts = firstBoundary(long);
  assert.equal(parts.length, 2);
  assert.ok(parts[0].endsWith('lah.') && parts[1].trim().length > 0, 'firstBoundary opens with first sentence');
  assert.deepEqual(firstBoundary('Pendek.'), ['Pendek.']);
  const fake = {
    voice: 'yeeling', size: 'fast', sampleRate: 24000,
    async *stream(text) { yield new Float32Array([0.1, 0.2]); },
  };
  const chunks = [];
  for await (const c of earlyStream(fake, long)) chunks.push(c);
  assert.ok(chunks.length >= 2, 'earlyStream yields opening then rest');
}

// Volume boost: scales samples, peak-safe (never above 0.99)
{
  const stubOrt = { Tensor: class { constructor(type, data, shape) { this.type = type; this.data = data; this.shape = shape; } } };
  const stubSession = {
    inputNames: ['input_ids', 'speed', 'pitch', 'range'],
    run: async () => ({ waveform: { data: Float32Array.of(0.1, -0.2, 0.05) } }),
  };
  const boosted = await runGraph(stubOrt, stubSession, [0, 1, 0], { eq: 'off', eqTable: null, volume: 1.2 });
  assert.ok(Math.abs(boosted[0] - 0.12) < 1e-6 && Math.abs(boosted[1] + 0.24) < 1e-6, 'volume 1.2 scales samples');
  const clamped = await runGraph(stubOrt, stubSession, [0, 1, 0], { eq: 'off', eqTable: null, volume: 10 });
  const pk = Math.max(...[...clamped].map(Math.abs));
  assert.ok(pk <= 0.9901 && Math.abs(pk - 0.99) < 1e-4, 'volume peak-clamped to 0.99');
}

// WAV encoder: 44-byte header + 2 bytes/sample
const wav = new Uint8Array(encodeWav(new Float32Array([0, 0.5, -0.5, 1]), 24000));
assert.equal(wav.length, 44 + 8);
assert.equal(String.fromCharCode(...wav.slice(0, 4)), 'RIFF');
const merged = concatFloat32([Float32Array.of(1, 2), Float32Array.of(3)]);
assert.deepEqual([...merged], [1, 2, 3]);

// local_layer: EN th/substitutions and nonrhotic
const [ids, lgs] = localize([101, 102], [1, 1], ALL); // placeholder check only for API shape
assert.equal(ids.length, lgs.length);

// normalizers
assert.equal(msNorm('RM12.50'), 'dua belas ringgit lima puluh sen');
assert.equal(enNormalize('RM12.50'), 'twelve ringgit and fifty sen');
assert.equal(romanize('என்ன மச்சான்'), 'enna machan');
assert.equal(idFixtures.length, 14);
assert.equal(tamilFixtures.length, 3);

const info = runtimeInfo();
assert.equal(typeof info.backend, 'string');
const chk = await checkOnnxRuntime();
assert.equal(typeof chk.ok, 'boolean');
console.log('smoke OK · 12 voices ·', chk.ok ? 'native ONNX available' : 'browser-only runtime');
