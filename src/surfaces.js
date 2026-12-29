import * as THREE from 'three';

// Mapas de normais gerados por código. Cada superfície é uma função de altura que se repete sem emenda.
// size = metros por repetição, depth = relevo em metros,
// rough = rugosidade [no topo do relevo, nas frestas]: 0 espelha, 1 é fosco. A ordem define o id usado no shader.
const { sin, abs, floor, PI, min, max } = Math;
const fr = v => v - floor(v), sm = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const rnd = (x, y) => fr(sin(x * 127.1 + y * 311.7) * 43758.5453);
const noise = (u, v, n, m = n) => { // ruído de valor que fecha em 0..1
  const x = u * n, y = v * m, i = floor(x), j = floor(y), a = x - i, b = y - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b), r = (p, q) => rnd(((p % n) + n) % n + n, ((q % m) + m) % m);
  return (r(i, j) * (1 - f) + r(i + 1, j) * f) * (1 - g) + (r(i, j + 1) * (1 - f) + r(i + 1, j + 1) * f) * g;
};
// Blocos em fiadas desencontradas, com cantos arredondados; `vary` = diferença de altura entre blocos
const blocks = (u, v, cols, rows, gap, vary) => {
  const j = floor(v * rows), x = u * cols + (j % 2) * .5, i = floor(x) % cols, a = fr(x), b = fr(v * rows);
  return sm(0, gap, min(a, 1 - a) * rows / cols * 1.4) * sm(0, gap, min(b, 1 - b)) * (1 - vary * rnd(i + 3, j + 7));
};

export const SURFACES = {
  plaster: { size: 1.6, depth: .007, rough: [.78, .95], h: (u, v) => noise(u, v, 14) * .6 + noise(u, v, 45) * .4 },
  tile: { size: 2.4, depth: .1, rough: [.5, .95], h: (u, v) => .65 * abs(sin(u * 8 * PI)) ** .6 + .35 * (1 - fr(v * 6)) },
  stone: { size: 2.2, depth: .06, rough: [.62, .98], h: (u, v) => blocks(u, v, 4, 5, .22, .35) * .85 + noise(u, v, 24) * .15 },
  wood: { size: 1.8, depth: .035, rough: [.55, .9], h: (u, v) => sm(.38, .42, abs(fr(u * 8) - .5)) * .8 + noise(u, v, 90, 5) * .2 },
  metal: { size: 2.4, depth: .06, rough: [.3, .5], h: u => .5 + .5 * sin(u * 16 * PI) },
  smooth: { size: 4, depth: 0, rough: [.08, .08], h: () => 1 },
  brick: { size: 1.2, depth: .02, rough: [.75, .98], h: (u, v) => blocks(u, v, 5, 14, .16, .2) * .9 + noise(u, v, 50) * .1 },
  // vidros com interior aceso e luminárias: lisos; a emissão vem de glow.js
  window: { size: 4, depth: 0, rough: [.08, .08], h: () => 1 }, shop: { size: 4, depth: 0, rough: [.08, .08], h: () => 1 }, lamp: { size: 4, depth: 0, rough: [.3, .3], h: () => 1 },
  asphalt: { size: 1.4, depth: .016, rough: [.6, .95], h: (u, v) => noise(u, v, 60) * .7 + noise(u, v, 24) * .3 },
  grass: { size: 2.6, depth: .11, rough: [.93, 1], h: (u, v) => noise(u, v, 70, 28) * .6 + noise(u, v, 18) * .4 },
  slab: { size: 3, depth: .022, rough: [.62, .95], h: (u, v) => { const a = fr(u * 4), b = fr(v * 4); return sm(0, .035, min(a, 1 - a, b, 1 - b)) * .85 + noise(u, v, 60) * .15; } },
  cobble: { size: 2, depth: .05, rough: [.42, .95], h: (u, v) => blocks(u, v, 9, 12, .3, .3) * .9 + noise(u, v, 48) * .1 },
  leaf: { size: 1.7, depth: .14, rough: [.8, 1], h: (u, v) => noise(u, v, 11) * .55 + noise(u, v, 26) * .45 },
  checker: { size: 1.6, depth: .014, rough: [.6, .95], h: (u, v) => { const a = fr(u * 4), b = fr(v * 4); return sm(0, .05, min(a, 1 - a, b, 1 - b)) * .85 + noise(u, v, 60) * .15; } }, // ladrilho xadrez de 40 cm; 16ª e última: o id tem 4 bits
};
export const ID = Object.fromEntries(Object.keys(SURFACES).map((k, i) => [k, i]));
export const FIRST_GROUND = ID.asphalt; // daqui em diante a projeção é vista de cima
const N = 256;

/** RG = normal, B = rugosidade, A = altura (escurece as frestas). Uma camada por superfície. */
export function normalMaps(anisotropy) {
  const list = Object.values(SURFACES), data = new Uint8Array(N * N * 4 * list.length), h = new Float32Array(N * N);
  list.forEach((s, l) => {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = s.h((i + .5) / N, (j + .5) / N);
    const k = s.depth / (2 * s.size / N), at = (i, j) => h[(j & N - 1) * N + (i & N - 1)];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (at(i - 1, j) - at(i + 1, j)) * k, y = (at(i, j - 1) - at(i, j + 1)) * k, q = 127 / Math.hypot(x, y, 1);
      const v = at(i, j);
      data.set([128 + x * q, 128 + y * q, (s.rough[1] + (s.rough[0] - s.rough[1]) * v) * 255, v * 255], (l * N * N + j * N + i) * 4);
    }
  });
  const t = new THREE.DataArrayTexture(data, N, N, list.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = anisotropy; t.needsUpdate = true;
  return t;
}
export const SIZES = Object.values(SURFACES).map(s => 1 / s.size);
