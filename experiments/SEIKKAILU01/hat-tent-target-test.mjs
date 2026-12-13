import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('dist/liitutaulu/hat-interaction-d09.js', 'utf8');
assert.match(source, /function tentCenter\(scene\)/);
assert.match(source, /target=tentCenter\(hit\.scene\)/);
assert.match(source, /b=\[target\[0\],y,target\[2\]\]/);
assert.match(source, /source:'hat-touch-to-tent'/);
assert.doesNotMatch(source, /function campfire\(\)/);
console.log('SEIKKAILU01_HAT_TENT_TARGET: PASS');
