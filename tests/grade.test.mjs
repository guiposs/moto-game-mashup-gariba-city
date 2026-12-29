// Ruas niveladas de um lado ao outro, sem mudar as subidas nem criar paredões.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { heightFn, closestOnSeg } from '../src/geo.js';
import { gradeYard } from '../src/patio.js';
import { gradeRoads } from '../src/grade.js';
const read = () => { const m = JSON.parse(readFileSync(new URL('../data/map.json', import.meta.url))); return { m, yard: gradeYard(m) }; };
const a = read(), b = read(), t0 = performance.now(); gradeRoads(b.m, b.yard, 'Avenida Independência'); const ms = performance.now() - t0, old = heightFn(a.m), H = heightFn(b.m);
const big = b.m.roads.filter(r => r.w >= 6), before = [], after = [], moved = [], climb = [];
for (const r of big) for (let i = 1; i < r.p.length; i++) {
  const [p, q] = [r.p[i - 1], r.p[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.floor(l / 6); if (l < 6) continue; const u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], e = r.w / 2;
  for (let k = 0; k <= n; k++) {
    const x = p[0] + u[0] * l * k / n, z = p[1] + u[1] * l * k / n; if (x < a.m.x0 + 8 || x > -a.m.x0 - 8 || z < a.m.z0 + 8 || z > a.m.z0 + (a.m.nz - 1) * a.m.cell - 8) continue; // fora do mapa
    const tilt = f => Math.abs(f(x - u[1] * e, z + u[0] * e) - f(x + u[1] * e, z - u[0] * e)) / r.w;
    moved.push(Math.abs(H(x, z) - old(x, z))); climb.push(Math.abs(H(x + u[0] * 3, z + u[1] * 3) - H(x - u[0] * 3, z - u[1] * 3)) / 6);
    if (big.some(o => o !== r && o.n !== r.n && o.p.some((c, j) => j && closestOnSeg(x, z, o.p[j - 1], c).d < o.w / 2 + 9))) continue; // no cruzamento manda a rua maior
    before.push(tilt(old)); after.push(tilt(H));
  }
}
const at = (v, q) => v.sort((x, y) => x - y)[Math.floor((v.length - 1) * q)]; let bank = 0; for (let k = 0; k < b.m.h.length; k++) if ((k + 1) % b.m.nx) bank = Math.max(bank, Math.abs(b.m.h[k + 1] - b.m.h[k]) / b.m.cell);
console.log({ antes: [.5, .9, 1].map(q => (at(before, q) * 100).toFixed(1) + '%'), depois: [.5, .9, .99, 1].map(q => (at(after, q) * 100).toFixed(1) + '%'), eixoMudou: [.5, .99, 1].map(q => at(moved, q).toFixed(2) + ' m'), subida: at(climb, 1).toFixed(2), talude: bank.toFixed(2), ms: ms | 0 });
assert.ok(at(after, .9) < .02 && at(after, .99) < .08, 'rua torta'); assert.ok(at(moved, .99) < 2.2, 'subida mudou demais'); assert.ok(bank < 1.6, 'paredão');
console.log('ok');
