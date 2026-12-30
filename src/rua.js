// Rua Buarque de Macedo do Gariba City, trazida para o mapa daqui (sem Three.js): eixo em curva, larguras, bocas das ruas laterais e perfil de altura.
// Os dois jogos partem do OpenStreetMap: a rua é a mesma, só muda a origem das coordenadas (x - 903,21; z - 277,15).
// s = metros ao longo da rua, a mesma conta do Gariba City: 0 perto da VIPO, 87 na Av. Independência, 335 na Praça das Rosas. t = metros a partir do eixo, positivo a leste.
import { closestOnSeg, clamp, heightFn } from './geo.js';

export const RUA = 'Rua Buarque Macedo', SUL = 'Rua Buarque de Macedo'; // nomes no mapa: ao norte e ao sul da Av. Independência
export const HALF = 4.1, CALCADA = 4.2, RECUO = 8.4; // meia pista, calçada e distância do eixo até as fachadas (m)
export const PEDRA = 101; // daqui para o norte, paralelepípedo; antes, asfalto
export const FIM = 404.6; // onde acabam as fachadas do Gariba City; ao norte seguem as casas de centro.js
const S0 = [-884.75, 63.67], ZERO = [-875.63, 11.02]; // ponta sul do trecho; ponto em que s = 0
// Altitude (m) ao longo da rua, como no Gariba City. O relevo SRTM daqui afunda 2 m no meio da quadra do café
const PERFIL = [[-120, 615], [10, 612.8], [42, 612.3], [90, 611.9], [122, 610.9], [154, 610.2], [202, 609.8], [250, 609.1], [298, 608.2], [346, 607.2], [420, 606]];

const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), same = (a, b) => hyp(a, b) < .1;

/** Catmull-Rom centrípeta que passa por todos os pontos de p, um a cada `step` m; os nós originais continuam na lista. */
export function curva(p, step = 2.5) {
  const n = p.length, ends = [p[0].map((v, k) => 2 * v - p[1][k]), ...p, p[n - 1].map((v, k) => 2 * v - p[n - 2][k])], out = [p[0]];
  for (let i = 1; i < n; i++) {
    const [a, b, c, d] = ends.slice(i - 1, i + 3), t0 = Math.sqrt(hyp(a, b)), t1 = Math.sqrt(hyp(b, c)), t2 = Math.sqrt(hyp(c, d)), m = Math.max(1, Math.round(hyp(b, c) / step));
    const f = [0, 1].map(k => { const u = ((b[k] - a[k]) / t0 - (c[k] - a[k]) / (t0 + t1) + (c[k] - b[k]) / t1) * t1, v = ((c[k] - b[k]) / t1 - (d[k] - b[k]) / (t1 + t2) + (d[k] - c[k]) / t2) * t1; return t => b[k] + u * t + (-3 * b[k] + 3 * c[k] - 2 * u - v) * t * t + (2 * b[k] - 2 * c[k] + u + v) * t * t * t; });
    for (let j = 1; j < m; j++) out.push([f[0](j / m), f[1](j / m)]); out.push(c);
  }
  return out;
}

/** Eixo da rua: { p, s0, s1, P(s, t), dir(s), at([x, z]) → s, side([x, z]) → t, off([x, z]) → distância, cut(a, b) → pontos entre dois s }. */
export function axis(map) {
  const parts = map.roads.filter(r => r.n === RUA || r.n === SUL).map(r => r.p), p = [parts.flat().find(q => same(q, S0))];
  for (let next; next = parts.find(q => q.length > 1 && same(q.find(v => same(v, p.at(-1))) ?? [1e9, 0], p.at(-1)) && !same(q.at(-1), p.at(-1)));) { parts.splice(parts.indexOf(next), 1); const i = next.findIndex(v => same(v, p.at(-1))); p.push(...next.slice(i + 1)); }
  const l = [0]; for (let i = 1; i < p.length; i++) l.push(l[i - 1] + hyp(p[i], p[i - 1])); const zero = l[p.findIndex(q => same(q, ZERO))], s = l.map(v => v - zero);
  const P = (v, t = 0) => { let i = 1; while (i < p.length - 1 && s[i] < v) i++; const a = p[i - 1], b = p[i], k = (v - s[i - 1]) / (s[i] - s[i - 1]), d = t ? dir(v) : [0, 0]; return [a[0] + (b[0] - a[0]) * k - d[1] * t, a[1] + (b[1] - a[1]) * k + d[0] * t]; };
  const dir = v => { const a = P(v - 2.5), b = P(v + 2.5), m = hyp(a, b); return [(b[0] - a[0]) / m, (b[1] - a[1]) / m]; };
  let last, lastQ; // muita gente pergunta o mesmo ponto duas ou três vezes seguidas
  const foot = q => { // procura de 6 em 6 nós e só refina em volta do mais perto
    if (lastQ && lastQ[0] === q[0] && lastQ[1] === q[1]) return last; let k = 0, m = Infinity; for (let i = 0; i < p.length; i += 6) { const d = (p[i][0] - q[0]) ** 2 + (p[i][1] - q[1]) ** 2; if (d < m) { m = d; k = i; } }
    let best; for (let i = Math.max(1, k - 6), e = Math.min(p.length - 1, k + 7); i <= e; i++) { const c = closestOnSeg(q[0], q[1], p[i - 1], p[i]); if (!best || c.d < best.d) best = { d: c.d, s: s[i - 1] + Math.hypot(c.x - p[i - 1][0], c.z - p[i - 1][1]), c, u: [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]] }; }
    lastQ = [q[0], q[1]]; return last = best;
  };
  return { p, s0: s[0], s1: s.at(-1), P, dir, at: q => foot(q).s, off: q => foot(q).d, side: q => { const f = foot(q); return f.d * Math.sign((q[1] - f.c.z) * f.u[0] - (q[0] - f.c.x) * f.u[1] || 1); }, cut: (a, b) => [P(a), ...p.filter((_, i) => s[i] > a + .3 && s[i] < b - .3), P(b)] };
}

/** Põe a rua em curva, com as larguras do Gariba City, e leva a boca das laterais para onde não atravessam as casas de esquina. Chamar antes de gradeRoads; a segunda chamada não faz nada. */
export function tracaRua(map) {
  if (map.tracada || !map.roads.some(r => r.n === RUA)) return; map.tracada = true;
  // a rua comprida do sul vira duas: só o trecho a partir de S0 ganha a calçada larga
  const long = map.roads.find(r => r.n === SUL && r.p.some(q => same(q, S0)) && r.p.some(q => same(q, ZERO))), i = long.p.findIndex(q => same(q, S0)); map.roads.push({ ...long, p: long.p.slice(i) }); long.p = long.p.slice(0, i + 1);
  const C = axis(map), nodes = C.p, fine = curva(nodes), own = map.roads.filter(r => r.p.length > 1 && r.p.every(q => nodes.some(n => same(n, q)))), k = q => fine.findIndex(v => same(v, q));
  for (const r of own) { r.p = fine.slice(k(r.p[0]), k(r.p.at(-1)) + 1); r.w = HALF * 2; r.walk = CALCADA; r.rua = true; }
  const E = axis(map), boca = E.P(FIM);
  const mouth = (n, q, f) => { const r = map.roads.find(r => r.n === n && [r.p[0], r.p.at(-1)].some(v => hyp(v, q) < 1)); if (r) f(r); };
  const borges = [-871.44, -209.44];
  mouth('Rua Borges de Medeiros', borges, r => r.p.splice(-1, 0, [-903.21, -205.15]));
  mouth('Rua Borges de Medeiros', [-876.82, -216.3], r => r.p.splice(0, 1, borges, [-889.21, -205.95], [-903.21, -205.15], [-933.21, -210.65]));
  mouth('Rua Júlio de Castilhos', [-946.03, -309.86], r => r.p.splice(-1, 1, [-978.21, -315.65], [-961.21, -320.15], boca));
  mouth('Rua Júlio de Castilhos', [-950.79, -316.16], r => r.p.splice(0, 1, boca, [-961.21, -320.65], [-978.21, -317.15]));
  mouth('Avenida Rio Branco', [-843.85, -177.12], r => { const a = [[-835.21, -176.65], [-825.21, -184.65], [-814.21, -186.65], [-806.21, -179.95], [-778.21, -176.65]]; same(r.p[0], [-843.85, -177.12]) ? r.p.splice(1, 0, ...a) : r.p.splice(-1, 0, ...a.reverse()); });
  mouth('Rua Arduino Darrigo', [-857.32, -191.44], r => { r.w = 6; r.p.splice(1, r.p.length - 1, [-873.81, -173.05], [-870.31, -178.25], [-867.21, -180.75], E.P(E.at([-856.01, -189.75]))); }); // passa rente ao sobrado das venezianas e abre espaço para a Praça do Pacômio
}

const suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const altura = (map, s) => { let i = 1; while (i < PERFIL.length - 1 && PERFIL[i][0] < s) i++; const [a, b] = [PERFIL[i - 1], PERFIL[i]]; return a[1] + (b[1] - a[1]) * clamp((s - a[0]) / (b[0] - a[0]), 0, 1) - map.base; };
/** Leva o relevo ao perfil do Gariba City perto da rua; a diferença some a 45 m dela e nas pontas do trecho. Chamar depois de gradeRoads. */
export function nivelaRua(map, C) {
  const H = heightFn({ ...map, h: [...map.h] }), diff = [], step = 4, from = C.s0, n = Math.floor((C.s1 - from) / step); for (let i = 0; i <= n; i++) { const s = from + i * step; diff.push((altura(map, s) - H(...C.P(s))) * suave((s + 45) / 40) * suave((372 - s) / 40)); }
  map.h = map.h.map((h, k) => { const q = [map.x0 + k % map.nx * map.cell, map.z0 + (k / map.nx | 0) * map.cell]; if (q[0] > -700) return h; const d = C.off(q); if (d > 60) return h; const i = clamp((C.at(q) - from) / step, 0, n - .001), j = i | 0; return h + (diff[j] + (diff[j + 1] - diff[j]) * (i - j)) * suave((60 - d) / 40); });
}
