// Full frontend parity suite (EN, ZH, MS, Tamil, rojak IDs) against Python fixtures.
import assert from 'node:assert/strict';
import { createFrontendSync } from '../src/frontend.js';
import { createEnG2P } from '../src/g2p/en.js';
import { createZhFrontend } from '../src/g2p/zh.js';
import idFixtures from './id-fixtures.json' with { type: 'json' };
import tamilFixtures from './tamil-fixtures.json' with { type: 'json' };

const en = createEnG2P();
const zh = createZhFrontend();
const g = createFrontendSync({ enEngine: en, zhEngine: zh });
let spokenOk = 0, idsExact = 0;
for (const f of idFixtures) {
  const [sp] = g.spokenText(f.text);
  if (sp === f.spoken) spokenOk++;
  const ids = g.ids(f.text).flatMap((a) => a.slice(1, -1));
  ids.unshift(0); ids.push(0);
  let same = 0;
  for (let i = 0; i < Math.min(ids.length, f.ids.length); i++) if (ids[i] === f.ids[i]) same++;
  const pct = 100 * same / Math.max(1, f.ids.length);
  if (JSON.stringify(ids) === JSON.stringify(f.ids)) idsExact++;
  console.log((pct === 100 ? 'OK  ' : pct > 90 ? 'NEAR' : 'DIFF'), f.text.slice(0, 46).padEnd(48), pct.toFixed(1) + '%');
}
console.log(`spoken ${spokenOk}/${idFixtures.length} exact ids ${idsExact}/${idFixtures.length}`);

let taExact = 0;
for (const f of tamilFixtures) {
  const gt = createFrontendSync({ enEngine: en, zhEngine: zh, tamil: true });
  const [sp] = gt.spokenText(f.text);
  const ids = gt.ids(f.text).flatMap((a) => a.slice(1, -1));
  ids.unshift(0); ids.push(0);
  if (sp === f.spoken && JSON.stringify(ids) === JSON.stringify(f.ids)) taExact++;
  else console.log('TAMIL DIFF', f.text, '->', sp, 'ids', ids.length, '/', f.ids.length);
}
console.log(`tamil ${taExact}/${tamilFixtures.length} exact`);
assert.equal(spokenOk, idFixtures.length, 'all spoken_text should match Python exactly');
assert.ok(idsExact >= 13, `expected >=13/14 exact ids, got ${idsExact}`);
assert.equal(taExact, tamilFixtures.length, 'all Tamil cases should match Python exactly');
