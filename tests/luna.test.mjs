// node tests/luna.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inside } from '../src/geo.js';
import { planCentro } from '../src/centro.js';
const map = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))), { houses } = planCentro(map), poi = map.pois.find(p => p.n === 'Café Luna Park');
const [b, ...more] = map.buildings.filter(b => inside(poi.x, poi.z, b.p)); assert.ok(b?.casa.id === 'luna' && !more.length); // o ponto cai dentro do café, e só dele
const [p, q] = b.p, w = Math.hypot(p[0] - q[0], p[1] - q[1]); assert.ok(Math.abs(w - 8.2) < .3, 'frente ' + w); // medida do Gariba City, para a qual lugares.js foi desenhado
