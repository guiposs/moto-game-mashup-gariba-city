// node tests/pontos.test.mjs: lugares conhecidos dentro do mapa, de frente para a rua, sem cair em rua nem em outro prédio, sem mudar as cores da cidade e fora das missões
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gradeYard } from '../src/patio.js';
import { gradeRoads } from '../src/grade.js';
import { alignLots, clearMill, clearPosto, intrusion, widenAvenue } from '../src/lots.js';
import { gradePraca, planCentro } from '../src/centro.js';
import { axis, nivelaRua, tracaRua } from '../src/rua.js';
import { heightFn, inside, signedArea } from '../src/geo.js';
import { PONTE, PONTOS, avisos, plantaPontos, quadro, quadros } from '../src/pontos.js';
import { MISSOES } from '../src/missoes.js';
const AV = 'Avenida Independência', m = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))), yard = gradeYard(m); clearMill(m); clearPosto(m); widenAvenue(m, AV); tracaRua(m); gradeRoads(m, yard, AV); if (m.tracada) nivelaRua(m, axis(m)); gradePraca(m); planCentro(m);
const cores = new Map(m.buildings.map(b => [b, b.i])), antes = m.buildings.length; plantaPontos(m); alignLots(m, b => b.casa || b.fixo || /^Cooperativa Agrícola Cair/.test(b.n) || yard.has(...b.p[0])); const q = quadros(m), over = intrusion(m), X1 = m.x0 + (m.nx - 1) * m.cell, Z1 = m.z0 + (m.nz - 1) * m.cell;
for (const [b, i] of cores) assert.equal(b.i, i, 'a cor sorteada de um prédio mudou'); assert.equal(m.buildings.length, antes - 1 + 7, 'prédios acrescentados'); assert.equal(new Set(m.buildings.filter(b => b.i >= 9000).map(b => b.i)).size, 7);
const dentro = ([x, z]) => x > m.x0 + 6 && x < X1 - 6 && z > m.z0 + 6 && z < Z1 - 6, meio = p => [0, 1].map(k => p.reduce((s, v) => s + v[k], 0) / p.length);
for (const [id, p] of Object.entries(PONTOS)) { assert.ok(dentro(p.em) !== !!p.fora, `${id}: fora do mapa sem avisar`); if (p.fora) assert.ok(p.nota, `${id}: falta dizer onde fica de verdade`); assert.ok(q[id] || p.aviso, `${id}: sem quadro`); }
for (const [id, k] of Object.entries(q)) { // a frente encara uma rua: andando para fora a partir do meio da fachada, chega nela
  assert.ok(Math.abs(Math.hypot(...k.u) - 1) < 1e-9 && k.W > 5, id); const [s, t] = k.em(k.P(3, 7)); assert.ok(Math.abs(s - 3) < 1e-6 && Math.abs(t - 7) < 1e-6, 'ida e volta do quadro');
  if (id === 'adega' || id === 'peterlongo') continue; assert.ok(Array.from({ length: 24 }, (_, i) => k.P(k.W / 2, -i)).some(c => m.roads.some(r => r.w >= 6 && r.p.some((v, i) => i && Math.min(...[0, .25, .5, .75, 1].map(f => Math.hypot(r.p[i - 1][0] + (v[0] - r.p[i - 1][0]) * f - c[0], r.p[i - 1][1] + (v[1] - r.p[i - 1][1]) * f - c[1]))) < 14))), `${id}: não encara rua nenhuma`);
}
const marcos = m.buildings.filter(b => b.marco); for (const b of marcos) { assert.ok((over(b.p)?.v ?? -9) < .06, `${b.marco} invade a calçada: ${over(b.p)?.v}`); const c = meio(b.p); assert.ok(dentro(c) && (!b.fixo || b.p.every(dentro)), `${b.marco} passa da borda`); for (const o of m.buildings) if (o !== b) assert.ok(!inside(...c, o.p) && !(b.fixo && o.marco !== b.marco && o.p.some(v => inside(...v, b.p))), `${b.marco} em cima de outro prédio`); assert.ok(Math.abs(signedArea(b.p)) > 40); }
// longe do lugar de verdade só quem avisa
for (const [id, p] of Object.entries(PONTOS)) if (q[id] && !p.fora) { const d = Math.min(...marcos.filter(b => b.marco === id).flatMap(b => b.p.map(v => Math.hypot(v[0] - p.em[0], v[1] - p.em[1]))), Math.hypot(q[id].O[0] - p.em[0], q[id].O[1] - p.em[1])); assert.ok(d < 45, `${id} a ${d.toFixed(0)} m do lugar`); }
// são só cenário: nenhuma missão começa em cima deles, e a ponte fica acima da água sem degrau
const av = avisos(q); assert.equal(av.length, Object.keys(PONTOS).length); for (const d of MISSOES) if (d.onde.x !== undefined) for (const b of marcos) assert.ok(!inside(d.onde.x, d.onde.z, b.p), `missão ${d.id} dentro de ${b.marco}`);
const H = heightFn(m); for (let z = PONTE.z0 - 10; z < PONTE.z1 + 10; z++) assert.ok(Math.abs(H(759, z + 1) - H(759, z)) < .3, `degrau na ponte em z ${z}`); for (let z = 216; z < 254; z++) assert.ok(H(759, z) > 27 && H(763, z) > 27);
{ const k = quadro([0, 0], [1, 0], 10, 5); assert.deepEqual([k.P(2, 3), k.v], [[2, -3], [0, -1]].map(v => v.map(c => c + 0))); }
console.log('ok', marcos.length, 'prédios,', av.length, 'lugares');
