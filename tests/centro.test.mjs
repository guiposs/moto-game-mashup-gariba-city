// node tests/centro.test.mjs: casario da Rua Buarque de Macedo: fora da rua e da calçada, sem empilhar, na ordem certa
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planCentro, CASAS } from '../src/centro.js';
import { FACHADAS } from '../src/fachadas.js';
import { intrusion, alignLots } from '../src/lots.js';
import { inside, signedArea } from '../src/geo.js';
const map = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))), first = map.buildings.length, { C, houses, cross, pacomio, escola } = planCentro(map), over = intrusion(map), mid = p => [0, 1].map(k => p.reduce((s, q) => s + q[k], 0) / p.length);
alignLots(map, b => b.casa); // os vizinhos do mapa não podem ser empurrados para dentro das casas
for (const h of houses) {
  assert.ok(over(h.p).v <= .03, `${h.casa.id} sobre a calçada`); assert.ok(Math.abs(signedArea(h.p)) > (h.casa.id === 'o227' ? .2 : 30), `${h.casa.id} pequena demais`);
  // as do Gariba City são retângulos: na curva, os fundos de duas vizinhas se cruzam, escondidos. A frente, nunca
  const l = h.casa.lote, m = mid(h.p), inner = l ? [.12, .3, .5, .7, .88].map(k => l.pt(l.w * k, -.3)) : h.p.map(q => [q[0] + (m[0] - q[0]) * .08, q[1] + (m[1] - q[1]) * .08]); for (const o of map.buildings) if (o !== h) assert.ok(!inner.some(q => inside(...q, o.p)), `${h.casa.id} entra em ${o.casa?.id ?? o.n}`);
  assert.ok(![pacomio, escola].some(p => inside(...m, p)), h.casa.id + ' na Praça do Pacômio ou na escola');
}
assert.equal(houses.filter(h => h.casa.fachada).length, FACHADAS.length);
const order = (side, ids) => { const s = ids.map(id => houses.find(h => h.casa.id === id && h.casa.side === side)?.casa.s); assert.ok(s.every((v, i) => v > (s[i - 1] ?? -99)), `ordem errada: ${ids}`); };
order(-1, ['vipo', 'luna', 'oli', 'venez', 'deconto', 'koff', 'foto', 'antonio', 'pasto', 'sciessere', 'mottin']); order(1, ['sicredi', 'rosa', 'creme', 'forh', 'banco', 'deco', 'chuvisco', 'casa40', 'bellini', 'zamboni', 'chesini', 'talisma', 'loterica', 'rosado']);
for (const c of Object.values(CASAS)) { assert.ok(c.f.length === 1 || c.u, 'andar sem vãos'); assert.match(c.g + (c.u ?? ''), /^[wzdabsvgx]+$/); assert.ok(c.top || c.eave || c.roof); }
const idx = map.buildings.map(b => b.i); assert.ok(new Set(idx).size === idx.length && houses.every(h => h.i >= first)); // índice = semente da aparência
assert.ok(map.roads.filter(r => r.n === 'Rua Buarque Macedo' && r.rua).every(r => r.s === 'cobblestone')); assert.ok(cross.length > 8 && cross.length < 40);
{ const area = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))).areas.find(a => a.p[0][0] === -892.85).p; for (const h of houses) assert.ok(!h.p.some(q => inside(q[0] + (mid(h.p)[0] - q[0]) * .1, q[1] + (mid(h.p)[1] - q[1]) * .1, area)), h.casa.id + ' entra na praça'); }
console.log('ok', houses.length, 'casas,', cross.length, 'faixas,', C.s0.toFixed(0), 'a', C.s1.toFixed(0), 'm');
