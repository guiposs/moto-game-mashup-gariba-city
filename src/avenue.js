// Traçado da Avenida Independência para quem anda nela (sem Three.js): caminho dos carros, faixas de segurança, vagas e passeio dos pedestres.
// Posições sobre a avenida são (s, d): s = metros ao longo do caminho, d = metros à direita do eixo da pista. O sentido leste vem primeiro, depois a rótula e o sentido oeste.
import { walk } from './lots.js';

export const HALF = 3.75, LANES = [-2.4, .25], PARK = 1.55, PATH = 5.65; // meia pista; eixo das duas faixas de rolamento; linha das vagas; meio do passeio
const AV = 'Avenida Independência', hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const near = (path, x, z, a, b) => { let best = a, m = Infinity; for (let i = Math.max(0, Math.ceil(a)); i <= Math.min(path.length - 1, b); i++) { const d = (path[i][0] - x) ** 2 + (path[i][1] - z) ** 2; if (d < m) { m = d; best = i; } } return best; };

export function planAvenue(map, nearRoad) {
  const av = map.roads.filter(r => r.n === AV && r.one), chain = (ok, sign) => av.filter(ok).sort((a, b) => sign * (a.p[0][0] - b.p[0][0])).flatMap(r => r.p), east = chain(r => r.p.at(-1)[0] > r.p[0][0], 1), west = chain(r => r.p.at(-1)[0] < r.p[0][0], -1);
  const same = (a, b) => hyp(a, b) < .1, at = (r, q) => r.p.findIndex(p => same(p, q)), ring = map.roads.find(r => r !== av[0] && r.n !== AV && r.p.length > 8 && at(r, east.at(-1)) >= 0 && at(r, west[0]) >= 0);
  const turn = []; if (ring) { const n = ring.p.length - 1, to = at(ring, west[0]) % n; for (let i = (at(ring, east.at(-1)) + 1) % n; i !== to && turn.length < n; i = (i + 1) % n) turn.push(ring.p[i]); } // a rótula, no sentido em que foi desenhada
  const exit = map.roads.find(r => r.one && r.n !== AV && same(r.p[0], west.at(-1))), leave = exit?.p.map((q, i, a) => { const u = [a[Math.min(i + 1, a.length - 1)], a[Math.max(i - 1, 0)]], l = hyp(...u), k = exit.rua ? 1.6 * Math.min(1, i / 9) / l : 0; return [q[0] - (u[0][1] - u[1][1]) * k, q[1] + (u[0][0] - u[1][0]) * k]; }).slice(1) ?? [] /* na Buarque de Macedo, mais à direita: do outro lado há carros parados */, raw = [...east, ...turn, ...west, ...leave].filter((q, i, a) => !i || hyp(q, a[i - 1]) > .05);
  const path = [raw[0]]; let left = 1; for (let i = 1; i < raw.length; i++) { const a = raw[i - 1], b = raw[i], l = hyp(a, b); for (; left <= l; left++) path.push([a[0] + (b[0] - a[0]) * left / l, a[1] + (b[1] - a[1]) * left / l]); left -= l; } // um ponto por metro
  const bend = near(path, ...west.at(-1), near(path, ...west[0], 0, path.length), path.length) - 25; for (let k = 0; k < 90; k++) { const o = path.map(q => [...q]); for (let i = k < 6 ? 1 : bend; i < path.length - 1; i++) for (const c of [0, 1]) path[i][c] = (o[i - 1][c] + o[i][c] * 2 + o[i + 1][c]) / 4; } // esquinas arredondadas; a saída da avenida é de quina e pede uma curva mais aberta
  const dir = s => { const i = Math.min(path.length - 2, Math.max(1, Math.round(s))), a = path[i - 1], b = path[i + 1], l = hyp(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const P = (s, d = 0) => { const i = Math.min(path.length - 2, Math.max(0, Math.floor(s))), f = s - i, a = path[i], b = path[i + 1], u = dir(s); return [a[0] + (b[0] - a[0]) * f - u[1] * d, a[1] + (b[1] - a[1]) * f + u[0] * d]; };
  const e1 = near(path, ...east.at(-1), 0, path.length), w0 = near(path, ...west[0], e1, path.length), w1 = near(path, ...west.at(-1), w0, path.length), sides = [[0, e1], [w0, w1]]; // trechos com calçada: sul e norte
  const side = o => o.n !== AV, W = map.x0 + (map.nx - 1) * map.cell, inMap = (x, z) => x > map.x0 + 8 && x < W - 8 && z > map.z0 + 8 && z < map.z0 + (map.nz - 1) * map.cell - 8;

  // esquinas: ruas que chegam pela direita de cada pista
  const corners = []; sides.forEach(([a, b], c) => { for (const r of map.roads) if (side(r) && r.w >= 5 && r !== ring && r !== exit) r.p.forEach((q, i) => { const s = near(path, ...q, a, b); if (hyp(path[s], q) > 1.5) return; for (const j of [i - 1, i + 1]) if (r.p[j]) { const u = dir(s), l = hyp(q, r.p[j]), d = [(r.p[j][0] - q[0]) / l, (r.p[j][1] - q[1]) / l], out = d[1] * u[0] - d[0] * u[1]; if (out > .35) corners.push({ c, s, q, d, out, w: r.w, n: r.n }); } }); });
  // travessias da avenida: uma por esquina, reta de calçada a calçada, no lado em que nenhuma rua atrapalha
  const crossings = []; for (const k of corners) {
    const s0 = k.c ? near(path, ...P(k.s), ...sides[0]) : k.s;
    for (const o of [5, 6.5, 8, 10, 12.5, 15].flatMap(q => [-q - k.w / 2, q + k.w / 2])) {
      const a = s0 + o, b = near(path, ...P(a), ...sides[1]); if (a < 12 || a > e1 - 14 || b < w0 + 14 || b > w1 - 12 || hyp(P(a), P(b)) > 24) continue; if (crossings.some(q => Math.abs(q.s[0] - a) < 45)) break;
      const A = P(a, PATH), B = P(b, PATH), l = hyp(A, B); if (Math.abs((B[0] - A[0]) * dir(a)[0] + (B[1] - A[1]) * dir(a)[1]) > 1.5 || ![A, B].every(q => inMap(...q))) continue;
      let ok = true; for (let t = 0; ok && t <= l; t++) ok = !(nearRoad(A[0] + (B[0] - A[0]) * t / l, A[1] + (B[1] - A[1]) * t / l, 6, side)?.d < 2.2); if (!ok) continue;
      crossings.push({ s: [a, b], A, B, l, road: [[PATH - HALF, PATH + HALF], [l - PATH - HALF, l - PATH + HALF]], claims: [0, 0] }); break; // road: onde se pisa em cada pista; claims: pedestres nela ou esperando por ela
    }
  }
  return { path, P, dir, sides, corners, crossings, len: path.length - 1, inMap, near: (x, z, c) => near(path, x, z, ...sides[c]) };
}

/** Vagas: carros junto ao meio-fio e grupos de motos, longe de esquina, faixa e entrada de veículos. open(x, z): a calçada foi rebaixada ali? */
export function parkCars(plan, { nearRoad, open, free = () => true, random, models }) {
  const out = [], total = models.reduce((s, m) => s + m.w, 0), draw = () => { let q = random() * total; return models.find(m => (q -= m.w) <= 0) ?? models[0]; }, motos = models.filter(m => m.moto);
  plan.sides.forEach(([a, b], c) => { for (let s = a + 8; s < b - 14; s += 6.1) {
    if (random() > .66 || plan.crossings.some(k => Math.abs(k.s[c] - s) < 8.5)) continue;
    let ok = true; for (let o = -5.6; ok && o <= 5.6; o += 1.4) { const q = plan.P(s + o, HALF + 1), e = plan.P(s + o, 2.6); ok = plan.inMap(...q) && !(Math.abs(o) < 4 && open(...q)) && !(nearRoad(...q, 5, r => r.n !== AV)?.d < .6) && !(nearRoad(...e, 5, r => r.n !== AV)?.d < .6) && free(...e); } if (!ok) continue;
    const put = (m, s, d, turn = 0) => { const [x, z] = plan.P(s, d), u = plan.dir(s); out.push({ model: m.name, x, z, h: Math.atan2(u[0], u[1]) + turn, l: m.l, wide: m.wide, c, s }); };
    if (random() < .11) for (let i = 0, n = 2 + (random() * 3 | 0); i < n; i++) put(motos[random() * motos.length | 0], s - 1.6 + i * 1.15 + random() * .15, 2.68, 2.25 + random() * .14); // de ré para o meio-fio, inclinadas
    else { const m = draw(); put(m, s + (random() - .5) * (5.5 - m.l) * .6, HALF - .24 - m.wide / 2 - random() * .1, (random() - .5) * .03); }
  } });
  return out;
}
/** Contorno de um veículo no chão. */
export const outline = ({ x, z, h, l, wide }, grow = 0) => { const fx = Math.sin(h), fz = Math.cos(h), a = l / 2 + grow, b = wide / 2 + grow; return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [x + fx * a * i + fz * b * j, z + fz * a * i - fx * b * j]); };

/** Trechos livres do passeio: para cada metro de cada lado, [de, até] em metros a partir do eixo, ou null onde não dá para passar. */
export function footway(plan, free) {
  return plan.sides.map(([a, b]) => Array.from({ length: b - a }, (_, i) => { let best = null, from = null; for (let d = 4.5; d <= 6.61; d += .3) { const ok = free(...plan.P(a + i, d)); if (ok) { from ??= d; if (!best || d - from > best[1] - best[0]) best = [from, d]; } else from = null; } return best && best[1] - best[0] > .25 && plan.inMap(...plan.P(a + i, best[0])) ? best : null; }));
}
