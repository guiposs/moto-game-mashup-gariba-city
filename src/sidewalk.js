// Calçada elevada (sem Three.js): faixa da rua mais larga, menos tudo que é pista, entrada ou trilho. A mesma conta serve ao desenho e à moto.
import { inside, signedArea, clamp, Grid } from './geo.js';
import { clip, walk, WALKS } from './lots.js';

export const TOP = .3, ROAD = .16, GROUND = .03; // altura sobre o relevo (m): calçada, rua, grama
const RAMP = .3; // m em que a roda sobe o meio-fio

export function createSidewalk(nearRoad) {
  const cuts = new Grid(12), pads = new Grid(12), strips = [];
  const box = p => [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))];
  const ccw = p => signedArea(p) < 0 ? [...p].reverse() : p;
  return {
    strip(p) { if (Math.abs(signedArea(p)) > .01) strips.push(ccw(p)); },
    /** Piso extra, da calçada até uma parede. */
    pad(p) { if (Math.abs(signedArea(p)) > .01) { p = ccw(p); strips.push(p); pads.add(p, ...box(p)); } },
    padded: (x, z) => [...pads.near(x, z, 0)].some(p => inside(x, z, p)),
    /** Polígono convexo que não é calçada. */
    cut(p) { if (Math.abs(signedArea(p)) > .01) { p = ccw(p); cuts.add(p, ...box(p)); } },
    /** Pedaços convexos de calçada que sobram e as arestas à mostra: { pieces, edges: [a, b] }, com o lado de fora à direita de a→b. */
    build() {
      const pieces = [], edges = new Map();
      for (const s of strips) {
        let rest = [s]; const b = box(s);
        for (const c of cuts.near((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.max(b[2] - b[0], b[3] - b[1]) / 2)) {
          const k = box(c); if (k[0] > b[2] || k[2] < b[0] || k[1] > b[3] || k[3] < b[1]) continue;
          rest = rest.flatMap(p => { const out = []; for (let i = 0; i < c.length && p.length > 2; i++) { // cada aresta de c tira o que está do lado de fora dela
            const a = c[i], e = c[(i + 1) % c.length], n = [-(e[1] - a[1]), e[0] - a[0]], o = clip(p, a, [-n[0], -n[1]]); if (o.length > 2 && Math.abs(signedArea(o)) > 1e-3) out.push(o); p = clip(p, a, n); if (Math.abs(signedArea(p)) < 1e-3) p = []; }
            return out; });
        }
        pieces.push(...rest);
      }
      const key = q => Math.round(q[0] * 50) + ',' + Math.round(q[1] * 50);
      for (const p of pieces) p.forEach((a, i) => { const c = p[(i + 1) % p.length], k = key(a), j = key(c); if (k === j) return; edges.delete(j + '|' + k) || edges.set(k + '|' + j, [a, c]); }); // aresta entre dois pedaços vizinhos não aparece
      return { pieces, edges: [...edges.values()] };
    },
    /** É pista, entrada ou trilho? */
    open: (x, z) => [...cuts.near(x, z, 0)].some(p => inside(x, z, p)),
    table: null, // (x, z) → altura (m) onde a pista é elevada, ou 0
    /** Altura do piso sobre o relevo em (x, z). */
    height(x, z) {
      const up = this.table?.(x, z); if (up) return up;
      if (this.open(x, z)) return ROAD;
      let h = GROUND; const any = nearRoad(x, z, .5); if (any && any.d < 0) return ROAD; if (this.padded(x, z)) return TOP;
      for (const w of WALKS) { const d = nearRoad(x, z, w, r => walk(r) === w)?.d; if (d !== undefined) h = Math.max(h, ROAD + (TOP - ROAD) * clamp(d / RAMP, 0, 1) - (TOP - GROUND) * clamp(1 - (w - d) / RAMP, 0, 1)); }
      return h;
    },
  };
}
