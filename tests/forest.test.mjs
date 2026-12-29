// Troca de nível das árvores: distâncias certas e sem ficar oscilando na divisa.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/forest.js', import.meta.url), 'utf8').replace(/^import .*$/m, '');
const { pickLevel, NEAR, FAR } = await import('data:text/javascript,' + encodeURIComponent(src));
assert.deepEqual([10, 80, 300].map(d => pickLevel(d)), [0, 1, 2]);
assert.equal(pickLevel(NEAR + 2, 0), 0); assert.equal(pickLevel(NEAR + 8, 0), 1); assert.equal(pickLevel(NEAR - 2, 1), 1); assert.equal(pickLevel(NEAR - 8, 1), 0);
assert.equal(pickLevel(FAR + 2, 1), 1); assert.equal(pickLevel(FAR + 8, 1), 2); assert.equal(pickLevel(FAR - 2, 2), 2); assert.equal(pickLevel(FAR - 8, 2), 1);
assert.equal(pickLevel(300, 0), 2); assert.equal(pickLevel(5, 2), 0); // salto (tecla R)
console.log('ok');
