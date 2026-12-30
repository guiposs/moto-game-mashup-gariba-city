// node tests/air.test.mjs: física do salto e, com tudo aberto em todas as ruas do mapa, saltos de tamanho realista
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fly, bumps, climb, thrust, AIR } from '../src/air.js';
import { heightFn } from '../src/geo.js';
import { gradeYard } from '../src/patio.js';
import { gradeRoads } from '../src/grade.js';
import { axis, nivelaRua, tracaRua } from '../src/rua.js';
/** Percorre os pontos p; v fixa ou, sem ela, acelerando tudo desde parada. */
function ride(H, p, dt, fixed) {
  const s = { free: NaN, vy: 0, air: 0, hop: false }, jumps = []; let v = fixed ?? 1, j = null, top = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b] = [p[i], p[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; if (L < .1) continue;
    for (let d = 0; d < L; d += v * dt) {
      const x = a[0] + dx * d, z = a[1] + dz * d; if (!fixed && s.air < .06) v = Math.max(1, v + (thrust(v, 30) - (H(x + dx, z + dz) - H(x - dx, z - dz)) / 2 * AIR.gravity) * dt); if (!fixed && v > 30 && s.air < .06) v += (30 - v) * 2.5 * dt; top = Math.max(top, v);
      const hit = fly(s, { ground: H(x, z), rate: climb(H, x, z, dx, dz, v), dt }); assert.ok(s.y >= H(x, z) - 1e-9, 'nunca abaixo do chão');
      if (s.air) { j ??= { peak: 0, time: 0, kmh: v * 3.6 }; j.peak = Math.max(j.peak, s.air); j.time += dt; } else if (j && !s.hop) { jumps.push({ ...j, hit }); j = null; }
    }
  }
  return { jumps, top: top * 3.6, peak: Math.max(0, ...jumps.map(q => q.peak)) };
}
const line = [[0, 0], [90, 0]], crest = x => x < 40 ? 0 : -(x - 40) * .25;
for (const dt of [1 / 120, 1 / 60, 1 / 30]) {
  assert.ok(ride(crest, line, dt, 25).peak > .2 && ride(crest, line, dt, 2.5).peak < .06, 'crista: só com velocidade');
  assert.equal(ride(x => x * .3, line, dt, 25).peak, 0); assert.equal(ride(x => -x * .3, line, dt, 25).peak, 0, 'ladeira reta não faz voar');
}
{ // contra a parede numa ladeira: sem avançar, o chão não lança a moto, por mais que ela acelere
  const s = { free: NaN, vy: 0, air: 0, hop: false }, H = x => x * .3; for (let i = 0; i < 300; i++) { fly(s, { ground: H(50), rate: climb(H, 50, 0, 1, 0, i ? 0 : 25), dt: 1 / 60 }); } assert.equal(s.air, 0, 'bola na parede');
}
const m = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))), yard = gradeYard(m); tracaRua(m); gradeRoads(m, yard, 'Avenida Independência'); nivelaRua(m, axis(m)); const H = heightFn(m), all = [];
for (const r of m.roads) for (const p of [r.p, [...r.p].reverse()]) { const q = ride(H, p, 1 / 120); for (const j of q.jumps) all.push({ rua: r.n, ...j }); if (r.n === 'Rua General Canabarro') console.log(r.n, p === r.p ? 'descendo' : 'subindo', q.top.toFixed(0) + ' km/h, saltos (m):', q.jumps.filter(j => j.peak > .1).map(j => +j.peak.toFixed(2))); }
all.sort((a, b) => b.peak - a.peak); console.log(`${all.filter(j => j.peak > .1).length} saltos; maiores:`); for (const j of all.slice(0, 5)) console.log(`  ${j.peak.toFixed(2)} m, ${j.time.toFixed(2)} s, a ${j.kmh.toFixed(0)} km/h, ${j.rua ?? 'rua sem nome'}`);
assert.ok(all[0].peak < 1.2 && all[0].peak > .4, 'salto fora da realidade, ou nenhum');
for (let i = 0; i < 4000; i++) assert.ok(Math.abs(bumps(i * .37, i * .91)) < .055);
console.log('ok');
