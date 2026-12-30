// Geometria pura do mapa (sem Three.js): relevo, ruas e colisão. x = leste, z = sul, metros.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function heightFn({ x0, z0, cell, nx, nz, h }) {
  // Mesma divisão em triângulos da malha do terreno, para nada flutuar nem afundar.
  return (x, z) => {
    const u = clamp((x - x0) / cell, 0, nx - 1.0001), v = clamp((z - z0) / cell, 0, nz - 1.0001);
    const i = u | 0, j = v | 0, fx = u - i, fz = v - j, k = j * nx + i;
    const a = h[k], b = h[k + 1], c = h[k + nx], d = h[k + nx + 1];
    return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  };
}

export function closestOnSeg(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  const px = a[0] + dx * t, pz = a[1] + dz * t;
  return { x: px, z: pz, d: Math.hypot(x - px, z - pz) };
}

export function inside(x, z, p) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
}

export function signedArea(p) {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return s / 2;
}

const NADA = [];
export class Grid {
  constructor(size) { this.size = size; this.m = new Map(); }
  add(item, x1, z1, x2, z2) {
    const s = this.size;
    for (let i = Math.floor(Math.min(x1, x2) / s); i <= Math.floor(Math.max(x1, x2) / s); i++)
      for (let j = Math.floor(Math.min(z1, z2) / s); j <= Math.floor(Math.max(z1, z2) / s); j++) {
        const k = i * 65536 + j, l = this.m.get(k); // número, não texto: near é o caminho mais usado do jogo
        l ? l.push(item) : this.m.set(k, [item]);
      }
  }
  near(x, z, r) {
    const s = this.size, i0 = Math.floor((x - r) / s), i1 = Math.floor((x + r) / s), j0 = Math.floor((z - r) / s), j1 = Math.floor((z + r) / s);
    if (i0 === i1 && j0 === j1) return this.m.get(i0 * 65536 + j0) ?? NADA; // um quadrado só: sem repetidos
    const out = new Set(); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = this.m.get(i * 65536 + j); if (l) for (const it of l) out.add(it); }
    return out;
  }
}

export function roadFinder(roads) {
  const g = new Grid(30), half = Math.max(0, ...roads.map(r => r.w / 2)); // half: a grade guarda eixos, mas `max` conta da borda
  for (const road of roads) for (let i = 1; i < road.p.length; i++) {
    const a = road.p[i - 1], b = road.p[i];
    g.add({ road, a, b }, a[0], a[1], b[0], b[1]);
  }
  // d = distância até a borda da pista (negativa dentro dela)
  return (x, z, max = 40, ok = () => true) => {
    let best = null, bx = 0, bz = 0, bd = max;
    for (const s of g.near(x, z, max + half)) {
      const { a, b, road } = s, dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz) - road.w / 2;
      if (d < bd && ok(road)) { best = s; bx = px; bz = pz; bd = d; }
    }
    return best && { ...best, x: bx, z: bz, d: bd };
  };
}

export function collider(polys) {
  const g = new Grid(30);
  for (const p of polys) {
    const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    g.add(p, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
  }
  // Empurra um círculo para fora dos polígonos; devolve a normal do impacto ou null.
  return (pos, r) => {
    let hit = null;
    for (const p of g.near(pos.x, pos.z, r)) {
      let best = null;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const c = closestOnSeg(pos.x, pos.z, p[j], p[i]);
        if (!best || c.d < best.d) best = c;
      }
      const inn = inside(pos.x, pos.z, p);
      if (!inn && best.d >= r) continue;
      const s = (inn ? -1 : 1) / (best.d || 1e-6);
      const nx = (pos.x - best.x) * s, nz = (pos.z - best.z) * s;
      pos.x = best.x + nx * r; pos.z = best.z + nz * r;
      hit = { nx, nz };
    }
    return hit;
  };
}
