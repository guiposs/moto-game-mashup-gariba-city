// node tests/frentistas.test.mjs: as rondas não atravessam nada, ninguém sai do terreno do posto nem fica embaixo da moto
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
const three = new URL('../vendor/three.module.js', import.meta.url).href;
register('data:text/javascript,' + encodeURIComponent(`export const resolve = (s, c, next) => s === 'three' ? { url: '${three}', shortCircuit: true } : next(s, c);`));
// monta o posto de verdade, com um desenho de mentira, para pegar as mesmas paredes do jogo
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : any, set: () => true, apply: () => any, construct: () => any });
globalThis.document = { createElement: () => ({ getContext: () => any }) }; globalThis.Path2D = class { arc() {} };
const { buildPosto } = await import('../src/posto.js'), { createRounds } = await import('../src/frentistas.js'), { alignLots, clearMill, clearPosto, widenAvenue } = await import('../src/lots.js'), { collider, heightFn } = await import('../src/geo.js');
const m = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))); clearMill(m); clearPosto(m); widenAvenue(m, 'Avenida Independência'); const lot = m.buildings[295]; alignLots(m, b => /^Cooperativa Agrícola Cair/.test(b.n));
const solids = [], nop = { quad() {}, tri() {}, box() {} }, site = buildPosto({ B: nop, D: nop, H: heightFn(m), scene: { add() {} }, ribbon() {}, solids, roofs: [], heads: [] }, lot.p), solid = collider(solids);
const [s0, t0] = site.local(...site.P(7, 11)); assert.ok(Math.abs(s0 - 7) < 1e-6 && Math.abs(t0 - 11) < 1e-6);

const calm = createRounds(site, solid); for (const [k, p] of calm.people.entries()) p.at.forEach((a, i) => assert.ok(calm.clear(a, p.at[(i + 1) % p.at.length]), `ronda ${k}, trecho ${i} atravessa alguma coisa`));
const inside = p => { const [s, t] = site.local(p.x, p.z); return s > .9 && s < site.L - .9 && t > .9 && t < site.T - .9; };
const far = { x: -500, z: 0, h: 0, v: 0 }, seen = calm.people.map(() => new Set()); for (let i = 0; i < 60 * 240; i++) { calm.step(1 / 60, far); calm.people.forEach((p, k) => { seen[k].add(p.i); assert.ok(inside(p)); }); }
seen.forEach((s, k) => assert.equal(s.size, calm.people[k].at.length, `frentista ${k} não completa a ronda`));

// moto passando de todo jeito pelo pátio, e parada em cima da ronda
let seed = 3, close = 9, hits = 0, runs = 0; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, chase = createRounds(site, solid);
for (let n = 0; n < 400; n++) {
  const v = 2 + r() * 9, aim = chase.people[n % 3], h = r() * 6.283, bike = { x: aim.x - Math.sin(h) * v * 2, z: aim.z - Math.cos(h) * v * 2, h, v }; runs++; let low = 9;
  for (let i = 0; i < 60 * 5; i++) { bike.x += Math.sin(h) * v / 60; bike.z += Math.cos(h) * v / 60; chase.step(1 / 60, bike); for (const p of chase.people) { assert.ok(inside(p), 'saiu do posto'); assert.ok(!solid({ x: p.x, z: p.z }, .25), 'entrou em algo'); low = Math.min(low, Math.hypot(p.x - bike.x, p.z - bike.z)); } }
  close = Math.min(close, low); hits += low < .7;
}
console.log(`passagens: ${runs}, encostou (a moto para nele): ${hits}, menor distância ${close.toFixed(2)} m`); assert.ok(hits < runs * .1);
const block = createRounds(site, solid), q = block.people[0], [bx, bz] = site.P(5.9, 10); const laps = new Set(); for (let i = 0; i < 60 * 180; i++) { block.step(1 / 60, { x: bx, z: bz, h: 0, v: 0 }); laps.add(q.i); } assert.equal(laps.size, q.at.length, 'moto parada trava a ronda');
console.log('ok');
