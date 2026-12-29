// node tests/geo.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heightFn, inside, roadFinder, collider } from '../src/geo.js';
const m = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url)));
const H = heightFn(m);
for (const [i, j] of [[0, 0], [50, 30], [m.nx - 2, m.nz - 2]])
  assert.ok(Math.abs(H(m.x0 + i * m.cell, m.z0 + j * m.cell) - m.h[j * m.nx + i]) < 1e-6);
assert.ok(Number.isFinite(H(-1e5, 1e5)), 'fora do mapa não quebra');
const near = roadFinder(m.roads), sq = [[0, 0], [10, 0], [10, 10], [0, 10]];
const push = collider([sq]);
for (const p of [{ x: 9, z: 5 }, { x: 10.2, z: 5 }]) { assert.ok(push(p, .5)); assert.ok(Math.abs(p.x - 10.5) < 1e-6); }
assert.equal(push({ x: 12, z: 5 }, .5), null);
// Nenhum prédio pode bloquear a avenida.
let blocked = 0;
for (const r of m.roads.filter(r => r.n === 'Avenida Independência')) for (let i = 1; i < r.p.length; i++)
  for (let t = 0; t < 1; t += .05) {
    const x = r.p[i-1][0] + (r.p[i][0] - r.p[i-1][0]) * t, z = r.p[i-1][1] + (r.p[i][1] - r.p[i-1][1]) * t;
    assert.ok(near(x, z).d < 0);
    if (m.buildings.some(b => b.k !== 'roof' && inside(x, z, b.p))) blocked++;
  }
assert.equal(blocked, 0);
{ const f = roadFinder([{ w: 8, p: [[0, 28], [60, 28]] }]); assert.equal(f(10, 34, 3)?.d, 2, 'rua perdida na divisa da grade'); } // eixo numa célula, ponto na outra
console.log('ok');
