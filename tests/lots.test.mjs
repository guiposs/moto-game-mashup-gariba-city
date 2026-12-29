// node tests/lots.test.mjs: nenhum prédio sobre a calçada ou a rua, sem deformar nem empilhar; e a calçada recortada certo
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gradeYard } from '../src/patio.js';
import { alignLots, aprons, clearMill, intrusion, walk, widenAvenue } from '../src/lots.js';
import { createSidewalk, TOP, ROAD, GROUND } from '../src/sidewalk.js';
import { signedArea, inside, roadFinder } from '../src/geo.js';
const m = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))), yard = gradeYard(m); clearMill(m); widenAvenue(m, 'Avenida Independência');
const over = intrusion(m), bad = () => m.buildings.filter(b => !yard.has(...b.p[0]) && (over(b.p)?.v ?? -9) > (/^Cooperativa Agrícola Cair/.test(b.n) ? .4 : .05)) /* a Cairú tem modelo fixo: uma quina encosta na calçada da rótula */, n0 = bad().length, count = m.buildings.length, area = new Map(m.buildings.map(b => [b, Math.abs(signedArea(b.p))]));
const mid = p => [0, 1].map(k => p.reduce((s, q) => s + q[k], 0) / p.length), stacked = () => m.buildings.reduce((n, b) => n + m.buildings.some(o => o !== b && inside(...mid(b.p), o.p)), 0), s0 = stacked();
const stat = alignLots(m, b => /^Cooperativa Agrícola Cair/.test(b.n) || yard.has(...b.p[0]));
console.log('sobre a calçada:', n0, '→', bad().length, stat); assert.ok(n0 > 150); assert.equal(bad().length, 0);
assert.ok(count === m.buildings.length && stacked() <= s0, 'prédio sumido ou empilhado');
for (const b of m.buildings) assert.ok(Math.abs(signedArea(b.p)) > area.get(b) * .7, `${b.n || b.k} perdeu tamanho demais`);
{ // piso até a parede: prédio reto a 2 m da calçada num canto e encostado no outro
  const road = { w: 7, p: [[-50, 0], [50, 0]] }, p = [[0, 5.5], [20, 7.5], [19, 17], [-1, 15]], c = createSidewalk(roadFinder([road])); for (const q of aprons(intrusion({ roads: [road] }), p)) c.pad(q);
  for (const x of [2, 10, 18]) for (const f of [.1, .5, .95]) { const wall = 5.5 + x * .1; assert.ok(Math.abs(c.height(x, 5.5 + (wall - 5.5) * f) - TOP) < .01, `grama entre a calçada e a parede em ${x}`); }
  assert.ok(!c.padded(10, 16) && !c.padded(25, 8) && !c.padded(-3, 10));
}
// calçada: um cruzamento em cruz, ruas de 7 m com 2 m de calçada
const roads = [{ w: 7, p: [[-50, 0], [50, 0]] }, { w: 7, p: [[0, -50], [0, 50]] }], c = createSidewalk(roadFinder(roads)), rect = (r, w) => r.p[0][1] === 0 ? [[-50, -w], [50, -w], [50, w], [-50, w]] : [[-w, -50], [w, -50], [w, 50], [-w, 50]];
for (const r of roads) { c.strip(rect(r, r.w / 2 + walk(r))); c.cut(rect(r, r.w / 2)); }
const { pieces } = c.build(), at = (x, z) => pieces.some(p => inside(x, z, p));
assert.ok(at(20, 4.5) && at(4.5, 20) && at(4.5, 4.5) && !at(20, 0) && !at(0, 4.5) && !at(4.5, 0) && !at(20, 6));
assert.deepEqual([c.height(20, 0), c.height(20, 4.5), c.height(20, 9), c.height(0, 4.5)], [ROAD, TOP, GROUND, ROAD]);
console.log('ok');
