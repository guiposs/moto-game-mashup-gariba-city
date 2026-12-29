// Terraplenagem (sem Three.js): cada rua mantém as subidas e descidas do relevo, mas fica nivelada de um lado ao outro, com corte e aterro ao lado.
import { closestOnSeg, clamp, heightFn } from './geo.js';

const WALK = 3, CELLS = 1.45, BANK = 17; // m de calçada; folga em células da malha (a diagonal), para todo triângulo sob a rua ficar nivelado; m de talude até o relevo original
const STEP = 4, SMOOTH = 3; // m entre pontos do perfil e quantos vizinhos de cada lado entram na média
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** Muda map.h no lugar. Chamar depois de gradeYard; `yard` fica como está. */
export function gradeRoads(map, yard, avenue) {
  const { x0, z0, cell, nx, nz, h } = map, N = nx * nz, locked = new Float32Array(N), H = heightFn(map); // H lê map.h: já enxerga as ruas prontas
  if (yard) for (let k = 0; k < N; k++) { const x = x0 + k % nx * cell, z = z0 + (k / nx | 0) * cell; locked[k] = yard.has(x, z, 3) ? 1 : yard.has(x, z, 6) ? .5 : 0; }
  // Trechos da mesma rua vão juntos, das mais largas para as mais estreitas: no cruzamento, a menor se ajusta à maior
  const streets = new Map(); map.roads.forEach((r, i) => { if (r.w < 4) return; const k = r.n || i; if (!streets.has(k)) streets.set(k, { w: 0, ways: [], main: r.n === avenue }); const s = streets.get(k); s.w = Math.max(s.w, r.w); s.ways.push(r); });
  const order = [...streets.values()].sort((a, b) => b.main - a.main || b.w - a.w || b.ways.length - a.ways.length); for (const p of map.rails) order.push({ w: 3.4, ways: [{ p, w: 3.4 }] });
  const best = new Float32Array(N), want = new Float32Array(N);
  for (const s of order) {
    best.fill(Infinity);
    const twin = s.ways.filter(r => r.one), level = (r, x, z) => { // pista dupla: a mesma altura nos dois sentidos
      let b; if (r.one) for (const o of twin) if (o !== r) for (let i = 1; i < o.p.length; i++) { const p = o.p[i - 1], q = o.p[i], c = closestOnSeg(x, z, p, q); if (c.d > 4 && c.d < 22 && (!b || c.d < b.d) && opposite(r, x, z, p, q)) b = c; }
      return b ? (H(x, z) + H(b.x, b.z)) / 2 : H(x, z);
    };
    const profiles = s.ways.map(r => { // todos os perfis antes de mexer no chão
      const p = [r.p[0]]; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP)); for (let k = 1; k <= n; k++) p.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
      const raw = p.map(q => level(r, ...q)); // pontas sem média: ali a rua emenda na vizinha
      return { r, p, y: raw.map((_, i) => { const m = Math.min(SMOOTH, i, raw.length - 1 - i); let t = 0; for (let k = -m; k <= m; k++) t += raw[i + k]; return t / (2 * m + 1); }) };
    });
    const core = r => r.w / 2 + WALK + cell * CELLS;
    for (const { r, p, y } of profiles) { const reach = core(r) + BANK; for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], i0 = Math.max(0, Math.ceil((Math.min(a[0], b[0]) - reach - x0) / cell)), i1 = Math.min(nx - 1, Math.floor((Math.max(a[0], b[0]) + reach - x0) / cell)), j0 = Math.max(0, Math.ceil((Math.min(a[1], b[1]) - reach - z0) / cell)), j1 = Math.min(nz - 1, Math.floor((Math.max(a[1], b[1]) + reach - z0) / cell));
      for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) {
        const k = j * nx + q, c = closestOnSeg(x0 + q * cell, z0 + j * cell, a, b), d = c.d - core(r); if (d >= best[k] || d >= BANK) continue;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; best[k] = d; want[k] = y[i - 1] + (y[i] - y[i - 1]) * Math.hypot(c.x - a[0], c.z - a[1]) / l;
      } } }
    for (let k = 0; k < N; k++) if (best[k] < BANK) {
      h[k] += (want[k] - h[k]) * (1 - smooth(best[k] / BANK)) * (1 - locked[k]);
      locked[k] = Math.max(locked[k], 1 - smooth(best[k] / 4));
    }
  }
}
function opposite(r, x, z, a, b) { let g; for (let i = 1; i < r.p.length; i++) { const c = closestOnSeg(x, z, r.p[i - 1], r.p[i]); if (!g || c.d < g.d) g = { d: c.d, u: [r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]] }; } return g.u[0] * (b[0] - a[0]) + g.u[1] * (b[1] - a[1]) < 0; }
