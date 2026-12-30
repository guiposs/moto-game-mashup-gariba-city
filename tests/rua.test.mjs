// node tests/rua.test.mjs: a Buarque de Macedo do Gariba City no mapa daqui: mesma metragem, curva que não sai do mapa, bocas das laterais e perfil de altura
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { axis, tracaRua, nivelaRua, altura, curva, HALF, CALCADA, FIM } from '../src/rua.js';
import { heightFn } from '../src/geo.js';
import { gradeYard } from '../src/patio.js';
import { gradeRoads } from '../src/grade.js';
import { clearMill, clearPosto, walk, widenAvenue } from '../src/lots.js';
const read = () => JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))), m = read(), raw = read(), yard = gradeYard(m); clearMill(m); clearPosto(m); widenAvenue(m, 'Avenida Independência');
tracaRua(m); const n = m.roads.length, before = JSON.stringify(m.roads); tracaRua(m); assert.ok(m.roads.length === n && JSON.stringify(m.roads) === before, 'a segunda chamada mudou a rua');
const C = axis(m), near = (a, b, t, msg) => assert.ok(Math.abs(a - b) < t, `${msg}: ${a} e ${b}`);
for (const [s, q] of [[0, [-875.63, 11.02]], [86.9, [-817.38, -52.99]], [224.5, [-843.85, -177.12]], [244.3, [-857.32, -191.44]], [321, [-902.33, -253.57]]]) { near(C.at(q), s, .4, 'metragem do Gariba City'); assert.ok(C.off(q) < .05, 'a curva passa pelos nós do mapa'); } // s medidos no Gariba City
for (const r of raw.roads.filter(r => r.n === 'Rua Buarque Macedo')) for (const q of r.p) assert.ok(C.off(q) < .05);
for (let s = -50; s < 500; s += 7) for (const t of [-8.4, 0, 8.4]) { const q = C.P(s, t); near(C.off(q), Math.abs(t), .35, 'distância em ' + s); if (t) near(C.side(q), t, .35, 'lado em ' + s); }
{ const p = curva([[0, 0], [10, 0], [20, 5], [20, 20]], 2); assert.ok(p.length > 15 && p.slice(1).every((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]) < 2.6)); }
const own = m.roads.filter(r => r.rua); assert.ok(own.length >= 6 && own.every(r => r.w === HALF * 2 && walk(r) === CALCADA)); assert.ok(m.roads.filter(r => r.n === 'Rua Buarque de Macedo' && !r.rua).every(r => r.w === 7.5), 'o resto da rua não muda');
for (const r of ['Rua Borges de Medeiros', 'Rua Júlio de Castilhos', 'Avenida Rio Branco', 'Rua Arduino Darrigo']) assert.ok(m.roads.some(o => o.n === r && [o.p[0], o.p.at(-1)].some(q => C.off(q) < .2)), r + ' não chega na Buarque'); near(C.at(m.roads.find(o => o.n === 'Rua Júlio de Castilhos' && C.off(o.p[0]) < .2).p[0]), FIM, .1, 'boca da Júlio');
gradeRoads(m, yard, 'Avenida Independência'); const old = heightFn({ ...m, h: [...m.h] }); nivelaRua(m, C); const H = heightFn(m); let climb = 0, tilt = 0, far = 0;
for (let s = -10; s < 330; s += 3) { climb = Math.max(climb, Math.abs(H(...C.P(s)) - H(...C.P(s + 3))) / 3); if (s < 65 || s > 108) tilt = Math.max(tilt, Math.abs(H(...C.P(s, -8)) - H(...C.P(s, 8))) / 16); if (s > 0) near(H(...C.P(s)), altura(m, s), .3, 'perfil em ' + s); }
for (let k = 0; k < m.h.length; k++) { const x = m.x0 + k % m.nx * m.cell, z = m.z0 + (k / m.nx | 0) * m.cell; if (C.off([x, z]) > 62) far = Math.max(far, Math.abs(H(x, z) - old(x, z))); }
console.log({ rampa: climb.toFixed(3), inclinação: tilt.toFixed(3), longe: far.toFixed(3) }); assert.ok(climb < .05, "rampa"); assert.ok(tilt < .01, "torta fora da boca da Independência, que chega de lado"); assert.ok(far < .06, "longe da rua o relevo não muda");
console.log('ok');
