import assert from 'node:assert/strict';
import fixtures from './hokkien-fixtures.json' with { type: 'json' };
import { createHokkienFrontend } from '../src/g2p/hokkien.js';

const g = createHokkienFrontend();
let okCount = 0, errCount = 0;
for (const f of fixtures) {
  if (f.error) {
    assert.throws(() => g.ids(f.text), /unknown Hokkien/);
    errCount++;
    console.log('OK(throws)', f.text.slice(0, 30));
  } else {
    const ids = g.ids(f.text)[0];
    const eq = JSON.stringify(ids) === JSON.stringify(f.ids);
    if (eq) okCount++;
    console.log(eq ? 'OK  ' : 'DIFF', f.text.slice(0, 30), `ids=${ids.length}/${f.ids.length}`);
    if (!eq) console.log('  js:', ids.join(','), '\n  py:', f.ids.join(','));
  }
}
assert.ok(okCount >= 3, `expected >=3 exact hokkien fixtures, got ${okCount}`);
console.log(`hokkien exact ${okCount}/3, expected-throws ${errCount}/3`);
