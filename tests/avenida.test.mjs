// node tests/avenida.test.mjs: vagas fora de esquina, faixa e entrada; carros não batem nem na moto parada; pedestres só na calçada e na faixa, e ninguém é atropelado
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planAvenue, parkCars, footway, outline, HALF } from '../src/avenue.js';
import { createTraffic, createWalkers } from '../src/traffic.js';
import { alignLots, clearMill, clearPosto, widenAvenue } from '../src/lots.js';
import { roadFinder, collider, inside } from '../src/geo.js';
import { tracaRua } from '../src/rua.js';

const map = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))); clearMill(map); clearPosto(map); widenAvenue(map, 'Avenida Independência'); tracaRua(map); alignLots(map);
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, nearRoad = roadFinder(map.roads), plan = planAvenue(map, nearRoad), other = r => r.n !== 'Avenida Independência';
const step = Math.max(...plan.path.slice(1).map((q, i) => Math.hypot(q[0] - plan.path[i][0], q[1] - plan.path[i][1]))); assert.ok(step < 1.3, 'caminho com salto de ' + step);
console.log(`caminho ${plan.len} m; lados ${plan.sides}; ${plan.corners.length} esquinas; faixas em x = ${plan.crossings.map(k => k.A[0] | 0).sort((a, b) => a - b)}`);
assert.ok(plan.crossings.length >= 8);

const models = [{ name: 'carro', l: 4.3, wide: 1.75, w: 5 }, { name: 'moto', l: 2, wide: .6, w: 0, moto: true }], parked = parkCars(plan, { nearRoad, open: () => false, random: rnd, models }), poly = parked.map(p => outline(p));
for (const [i, p] of parked.entries()) { for (const q of poly[i]) { assert.ok(!(nearRoad(...q, 2, other)?.d < 0), 'vaga na esquina'); assert.ok(!poly.some((o, j) => j !== i && inside(...q, o)), 'vagas sobrepostas'); } assert.ok(plan.crossings.every(k => Math.abs(k.s[p.c] - p.s) > 5), 'vaga na faixa'); }
console.log(`${parked.length} veículos estacionados`);

const solid = collider(map.buildings.map(b => b.p)), fleet = Array.from({ length: 24 }, (_, i) => ({ ...models[i % 6 === 0 ? 1 : 0] }));
const overlap = (a, b) => outline(a, -.03).some(q => inside(...q, outline(b, -.03)));
/** Roda `t` segundos; ride(i): estado da moto. */
function run(t, ride, n = 44) {
  const city = createTraffic(plan, fleet, rnd), folk = createWalkers(plan, footway(plan, (x, z) => !solid({ x, z }, .3)), n, rnd), r = { crossed: 0, hits: 0, honks: 0, v: 0, touched: 0, people: folk.people.length }; let bike = ride(0); city.clear(bike, 20);
  for (let i = 0; i < t * 30; i++) {
    bike = ride(i / 30, bike); folk.step(1 / 30, bike, city.cars); city.step(1 / 30, bike); const on = city.cars.filter(c => !c.held); r.honks += on.filter(c => c.honk).length; r.v += on.reduce((s, c) => s + c.v, 0) / on.length / (t * 30);
    if (i % 5 === 0) for (const a of on) { for (const b of on) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 6) assert.ok(!overlap(a, b), `dois carros se atravessam em ${a.x | 0}, ${a.z | 0}: s ${a.s.toFixed(1)}/${b.s.toFixed(1)} faixa ${a.lane}/${b.lane} v ${a.v.toFixed(1)}/${b.v.toFixed(1)}`); if (a.near < 5 && inside(bike.x, bike.z, outline(a, .25))) r.hits++; for (const [j, p] of poly.entries()) if (Math.hypot(parked[j].x - a.x, parked[j].z - a.z) < 5) assert.ok(!overlap(a, parked[j]), 'carro raspa em estacionado'); }
    for (const p of folk.people) {
      if (p.x3) { r.crossed += !p.was; p.was = 1; } else { p.was = 0; assert.ok(Math.abs(p.b) > HALF, 'pedestre na pista'); }
      for (const c of on) if (Math.hypot(c.x - p.x, c.z - p.z) < 4 && c.v > .5 && inside(p.x, p.z, outline(c, .1))) r.touched++;
    }
  } return r;
}
const show = (n, r) => { console.log(n, JSON.stringify(r)); assert.equal(r.touched, 0, 'pedestre atropelado por carro'); }, park = (s, d) => { const [x, z] = plan.P(s, d); return () => ({ x, z, h: Math.PI / 2, v: 0 }); };
const free = run(240, park(300, 60)); show('livre', free); assert.ok(free.v > 6 && free.crossed > 5); assert.equal(free.honks, 0, 'buzina sem motivo');
for (const d of [0, -2.4, 1.2]) { const r = run(120, park(1000, d)); show(`moto parada a ${d} m do eixo`, r); assert.equal(r.hits, 0); assert.ok(r.v > 4, 'a fila não anda'); if (d > -1) assert.ok(r.honks > 0 && r.honks < 60, 'trancou a rua: ' + r.honks); }
{ let s = 200; const r = run(120, () => { s += 8 / 30; const [x, z] = plan.P(s, 0), u = plan.dir(s); return { x, z, h: Math.atan2(u[0], u[1]), v: 8 }; }); show('moto a 29 km/h no meio da pista', r); assert.equal(r.hits, 0); }
console.log('ok');
