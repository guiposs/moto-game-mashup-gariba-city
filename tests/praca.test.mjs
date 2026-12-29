// node tests/praca.test.mjs: Praça das Rosas: piso só onde é praça, pedras sem se sobrepor, paredão fora da rua
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gradeYard } from '../src/patio.js';
import { gradeRoads } from '../src/grade.js';
import { planCentro, gradePraca, CLUBE } from '../src/centro.js';
import { intrusion } from '../src/lots.js';
import { heightFn, inside, signedArea } from '../src/geo.js';
import { pathToFileURL } from 'node:url';
import { register } from 'node:module';
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, n) => s === 'three' ? { url: '${pathToFileURL(new URL('../vendor/three.module.js', import.meta.url).pathname)}', shortCircuit: true } : n(s, c);`)); // no navegador quem faz isso é o importmap
const { pedras, PAREDAO } = await import('../src/praca.js');
const map = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))), { praca, houses } = planCentro(map), over = intrusion(map), area = p => Math.abs(signedArea(p));
assert.ok(over(praca).v <= .03, 'praça sobre a rua ou a calçada'); assert.ok(over(praca).v > -.1); assert.ok(area(praca) > 1300 && area(praca) < 2400, 'área ' + area(praca));
assert.ok(over(PAREDAO).v < 0, 'paredão na calçada'); for (const h of houses) assert.ok(!PAREDAO.some(q => inside(...q, h.p)), h.casa.id + ' dentro do paredão');
const sq = [[0, 0], [20, 0], [20, 20], [0, 20]], st = pedras(sq, 1, .06, 3), cover = st.reduce((s, q) => s + area(q), 0) / 400; assert.ok(st.every(q => q.every(v => inside(...v, sq)))); assert.ok(cover > .6 && cover < 1, 'cobertura ' + cover); // sobreposição passaria de 1
let twice = 0; for (let x = .5; x < 20; x += .7) for (let z = .5; z < 20; z += .7) twice += st.filter(q => inside(x, z, q)).length > 1; assert.equal(twice, 0);
{ // níveis: praça plana, na altura da Presidente Vargas; clube mais alto; travessa sobe sem entortar
  const m = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))), yard = gradeYard(m); gradeRoads(m, yard, 'Avenida Independência'); const old = heightFn({ ...m, h: [...m.h] }); gradePraca(m); const H = heightFn(m), L = H(-870, -270);
  for (const [x, z] of [[-890, -262], [-866, -285], [-850, -265], [-880, -253], [-848, -253], [-820, -253]]) assert.ok(Math.abs(H(x, z) - L) < .12, `desnível na praça em ${x},${z}: ${(H(x, z) - L).toFixed(2)}`);
  assert.ok(Math.abs(H(-811, -281) - L - CLUBE) < .1, 'clube'); assert.ok(H(-834.3, -280) - L > .6); let tilt = 0, climb = 0;
  for (let z = -385; z < -262; z += 3) { const x = -834 + (z + 262) * .034; tilt = Math.max(tilt, Math.abs(H(x - 3.5, z) - H(x + 3.5, z)) / 7); climb = Math.max(climb, Math.abs(H(x, z) - H(x, z + 3)) / 3); }
  for (let x = -885; x < -745; x += 3) { tilt = Math.max(tilt, Math.abs(H(x, -249.6) - H(x, -256.4)) / 7); climb = Math.max(climb, Math.abs(H(x, -253) - H(x + 3, -253)) / 3); }
  let rua = 0; for (let z = -300; z < -230; z += 4) { const x = z > -253.6 ? -902.3 + (z + 253.6) * .684 : -902.3 + (z + 253.6) * .776; rua = Math.max(rua, Math.abs(H(x, z) - old(x, z))); }
  console.log({ inclinação: tilt.toFixed(3), subida: climb.toFixed(3), buarqueMudou: rua.toFixed(2) }); assert.ok(tilt < .05 && climb < .1 && rua < .35);
}
console.log('ok', area(praca).toFixed(0), 'm²');
