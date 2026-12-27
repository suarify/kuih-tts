// Compare JS rojak frontend token ids against Python reference fixtures.
import fixtures from './id-fixtures.json' with { type: 'json' };
import { RojakG2P, idsFromText } from '../src/g2p/rojak.js';

import { createEnG2P } from '../src/g2p/en.js';
const enStub = createEnG2P();
const zhStub = () => ['', []];
const g = new RojakG2P({ enEngine: enStub, zhEngine: zhStub });
let exact = 0, spokenExact = 0;
for (const f of fixtures) {
  const [sp] = g.spokenText(f.text);
  const ids = g.ids(f.text).flatMap((a) => a.slice(1, -1));
  ids.unshift(0); ids.push(0);
  const eq = JSON.stringify(ids) === JSON.stringify(f.ids);
  if (eq) exact++;
  if (sp === f.spoken) spokenExact++;
  const matchLen = Math.min(ids.length, f.ids.length);
  let same = 0;
  for (let i = 0; i < matchLen; i++) if (ids[i] === f.ids[i]) same++;
  console.log(eq ? 'OK  ' : 'DIFF', f.text.slice(0, 46).padEnd(48),
    `spoken=${sp === f.spoken}`, `ids=${ids.length}/${f.ids.length}`, `posMatch=${(100 * same / Math.max(1, f.ids.length)).toFixed(1)}%`);
  if (!eq) console.log('  js :', g.g2p(sp).phonemes.slice(0, 160));
}
console.log(`exact ids ${exact}/${fixtures.length}, exact spoken ${spokenExact}/${fixtures.length}`);
