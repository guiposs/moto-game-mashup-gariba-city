// Pátio da estação (sem Three.js): patamar plano do gramado e dos trilhos, rua e pista de caminhada nos lugares certos.
import { closestOnSeg, inside, clamp, heightFn } from './geo.js';

const FLAT = 7, BANK = 26, LIFT = 1.2; // m além da pista: até onde é plano (a diagonal da malha de 5 m) e onde o barranco encontra o relevo original; LIFT: sobe o patamar, para o corte atrás da rua não ficar íngreme demais
const LANE = 6, WALK = 4.1, NUDGE = 1.6; // largura da rua, distância do eixo dela à pista na calçada, recuo da rua para caber a calçada atrás do prédio

const onLine = (x, z, p) => { let b; for (let i = 1; i < p.length; i++) { const c = closestOnSeg(x, z, p[i - 1], p[i]); if (!b || c.d < b.d) b = { ...c, a: p[i - 1], b: p[i] }; } return b; };

/** Ajusta o mapa no lugar. Devolve { loop, has(x, z, folga), street } ou null se o trecho não existir. */
export function gradeYard(map) {
  const roof = map.buildings.find(b => b.k === 'roof' && b.n === 'Garibaldi'), street = map.roads.find(r => r.n === 'Rua Florgentino Palhano Ribeiro');
  const walk = roof && map.roads.find(r => r.k === 'footway' && r.p.length > 20 && inside(...roof.p[0], r.p)); if (!walk || !street) return null;
  // Malha duas vezes mais fina, mesma superfície: em 10 m não cabem duas ruas vizinhas em níveis diferentes
  const H0 = heightFn({ ...map }), cell = map.cell / 2, nx = map.nx * 2 - 1, nz = map.nz * 2 - 1;
  Object.assign(map, { h: Array.from({ length: nx * nz }, (_, k) => H0(map.x0 + k % nx * cell, map.z0 + (k / nx | 0) * cell)), cell, nx, nz });
  const mid = [0, 1].map(k => walk.p.reduce((s, q) => s + q[k], 0) / walk.p.length);

  // Rua: o OpenStreetMap a deixa colada no prédio; as fotos mostram calçada entre os dois
  street.w = LANE;
  street.p = street.p.map((q, i, p) => { if (Math.hypot(q[0] - roof.p[1][0], q[1] - roof.p[1][1]) > 45) return q; const a = p[i - 1], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], s = n[0] * (mid[0] - q[0]) + n[1] * (mid[1] - q[1]) > 0 ? -NUDGE : NUDGE; return [q[0] + n[0] * s, q[1] + n[1] * s]; });
  // Pista: atrás da estação ela é a calçada da rua, sem invadir o calçamento
  const fine = []; walk.p.forEach((b, i) => { const a = walk.p[i - 1]; if (a) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let k = 1; k < n; k++) fine.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } fine.push(b); });
  walk.p = fine.map(q => {
    const c = onLine(...q, street.p), l = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), n = [-(c.b[1] - c.a[1]) / l, (c.b[0] - c.a[0]) / l], s = n[0] * (mid[0] - c.x) + n[1] * (mid[1] - c.z) > 0 ? 1 : -1;
    const t = ((q[0] - c.x) * n[0] + (q[1] - c.z) * n[1]) * s; return t < WALK ? [c.x + n[0] * s * WALK, c.z + n[1] * s * WALK] : q;
  });

  // Patamar: plano que melhor acompanha o relevo ao longo dos trilhos, nivelado de um lado a outro (corte e aterro se compensam)
  const loop = walk.p, out = (x, z) => inside(x, z, loop) ? 0 : onLine(x, z, loop).d, e = roof.p, L = Math.hypot(e[2][0] - e[1][0], e[2][1] - e[1][1]), u = [(e[2][0] - e[1][0]) / L, (e[2][1] - e[1][1]) / L];
  const wide = (x, z) => { const d = out(x, z); return d && d < BANK + 11 ? Math.min(d, Math.max(onLine(x, z, street.p).d - 5, d - 11)) : d; }; // a rua e as duas calçadas dela também ficam no plano
  const nodes = map.h.map((h, k) => { const x = map.x0 + k % map.nx * map.cell, z = map.z0 + (k / map.nx | 0) * map.cell; return { k, h, s: x * u[0] + z * u[1], in: out(x, z) === 0, d: wide(x, z) }; }), core = nodes.filter(n => n.in);
  const S = core.reduce((a, n) => a + n.s, 0) / core.length, Y = core.reduce((a, n) => a + n.h, 0) / core.length, g = core.reduce((a, n) => a + (n.s - S) * (n.h - Y), 0) / core.reduce((a, n) => a + (n.s - S) ** 2, 0);
  const others = map.roads.filter(r => r.w >= 6 && r !== street), CLEAR = 6; // debaixo das outras ruas o relevo não dobra, senão a grama atravessa o calçamento
  for (const n of nodes) if (n.d < BANK) {
    const x = map.x0 + n.k % map.nx * map.cell, z = map.z0 + (n.k / map.nx | 0) * map.cell, road = n.d > FLAT ? Math.min(...others.map(r => onLine(x, z, r.p).d - r.w / 2)) : 99;
    const t = Math.max(clamp((n.d - FLAT) / (BANK - FLAT), 0, 1), clamp((CLEAR + 4 - road) / 4, 0, 1)); map.h[n.k] = (Y + LIFT + g * (n.s - S)) * (1 - t) + n.h * t; }
  const X = loop.map(q => q[0]), Z = loop.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z);
  return { loop, street, has: (x, z, m = 0) => x >= x0 - m && x <= x1 + m && z >= z0 - m && z <= z1 + m && out(x, z) <= m }; // fora da caixa nem procura: é chamada milhares de vezes
}
