import assert from 'node:assert/strict';
import fixtures from './cantonese-fixtures.json' with { type: 'json' };
import { createCantoneseFrontend } from '../src/g2p/cantonese.js';

const g = createCantoneseFrontend();
let okCount = 0, errCount = 0;
for (const f of fixtures) {
  if (f.error) {
    assert.throws(() => g.ids(f.text), /unknown Cantonese/);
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
assert.ok(okCount >= 5, `expected >=5 exact cantonese fixtures, got ${okCount}`);
console.log(`cantonese exact ${okCount}/${fixtures.filter((f) => !f.error).length}, expected-throws ${errCount}`);
