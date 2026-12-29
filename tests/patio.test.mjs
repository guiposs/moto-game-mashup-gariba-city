// node tests/patio.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heightFn, inside, closestOnSeg } from '../src/geo.js';
import { gradeYard } from '../src/patio.js';
const read = () => JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url)));
const old = heightFn(read()), m = read(), yard = gradeYard(m), H = heightFn(m); assert.ok(yard);
const far = (q, p) => Math.min(...p.slice(1).map((b, i) => closestOnSeg(q[0], q[1], p[i], b).d));
// Gramado, trilhos e pista: planos; antes caíam 16%
let worst = 0, before = 0;
for (let x = -185; x < 15; x += 3) for (let z = -300; z < -165; z += 3) if (yard.has(x, z)) { const g = f => Math.hypot(f(x + 1, z) - f(x - 1, z), f(x, z + 1) - f(x, z - 1)) / 2; worst = Math.max(worst, g(H)); before = Math.max(before, g(old)); }
assert.ok(worst < .03 && before > .12, `inclinação ${worst} (antes ${before})`);
// A pista não invade a rua nem os prédios
const near = m.buildings.filter(b => yard.has(...b.p[0], 2));
for (const q of yard.loop) { assert.ok(far(q, yard.street.p) >= 4.09); for (const b of near) assert.ok(!inside(...q, b.p)); }
assert.equal(near.length, 3);
// Vizinhança intacta e barranco sem paredão
for (const n of ['Avenida Rio Branco', 'Avenida Independência']) for (const r of m.roads.filter(r => r.n === n)) for (const q of r.p) assert.ok(Math.abs(H(...q) - old(...q)) < .6, n + q);
let bank = 0; for (let k = 0; k < m.h.length; k++) if ((k + 1) % m.nx) bank = Math.max(bank, Math.abs(m.h[k + 1] - m.h[k]) / m.cell); assert.ok(bank < 1.1, 'barranco ' + bank);
// Longe dali, a malha mais fina é a mesma superfície
for (let x = -900; x < 900; x += 37) for (let z = -300; z < 350; z += 23) if (!yard.has(x, z, 45)) assert.ok(Math.abs(H(x, z) - old(x, z)) < 1e-6);
console.log('ok', { plano: worst.toFixed(3), antes: before.toFixed(3), barranco: bank.toFixed(2), nivel: H(-68, -230).toFixed(1), rioBranco: H(-71, -149).toFixed(1) });
