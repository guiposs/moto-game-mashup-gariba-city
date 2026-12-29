import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { ID } from './surfaces.js';

// Beira das ruas: capim, pedras e flores. DENSITY: moitas por metro de cada lado; WIDE: largura da faixa (m); REACH: até onde aparecem (m da câmera, encolhendo no fim)
const DENSITY = 6, WIDE = 3.2, CELL = 24, MOVE = 6; export const REACH = 62;
const PETALS = ['#ffffff', '#ffd84a', '#ff8fb0', '#c79bff', '#ff7a5c'];

// peça pintada: cor + id da superfície no alfa, como nos prédios (ver noisy, em world.js)
const paint = (g, color, id) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) a.set([c.r * 255, c.g * 255, c.b * 255, id | 15 << 4], i * 4); g.setAttribute('color', new THREE.BufferAttribute(a, 4, true)); return g; };
const blades = (n, tall, wide, color, spread) => { // folhas de capim: um triângulo de cada lado, com a normal para cima, para receber a mesma luz do gramado
  const v = []; for (let i = 0; i < n; i++) { const a = i * 2.4, q = spread * Math.sqrt((i + .5) / n), x = Math.cos(a) * q, z = Math.sin(a) * q, h = tall * (.65 + .35 * Math.sin(i * 5.1) ** 2), s = Math.sin(a + 1.2) * wide, c = Math.cos(a + 1.2) * wide, A = [x - s, -.03, z - c], B = [x + s, -.03, z + c], T = [x * 2.1, h, z * 2.1]; v.push(...A, ...B, ...T, ...B, ...A, ...T); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return paint(g, color, ID.grass);
};
function models() {
  const tuft = blades(12, .5, .05, '#a9de72', .2);
  const rock = new THREE.IcosahedronGeometry(.2, 1), p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + .18 * Math.sin(p.getX(i) * 31 + p.getY(i) * 17 + p.getZ(i) * 23); p.setXYZ(i, p.getX(i) * k * 1.25, p.getY(i) * k * .7 + .05, p.getZ(i) * k); } rock.computeVertexNormals();
  const heads = [[0, .42, 0], [.2, .33, .08], [-.14, .36, .17], [.04, .29, -.2], [-.2, .31, -.08]];
  const flower = heads.flatMap(([x, y, z]) => [paint(new THREE.IcosahedronGeometry(.1, 1).scale(1, .6, 1).translate(x, y, z), '#ffffff', ID.smooth), paint(new THREE.CylinderGeometry(.012, .012, y, 3, 1, true).translate(x, y / 2, z), '#4f8a3a', ID.leaf)]);
  return [tuft, paint(rock, '#a9a49b', ID.stone), mergeGeometries(flower)];
}

/** Sorteia os lugares. free(x, z): o ponto está livre? Devolve por bloco de CELL m: três listas (capim, pedra, flor) de matrizes e cores. */
function sow(roads, H, free, random, lush) {
  const cells = new Map(), o = new THREE.Object3D(), c = new THREE.Color(); let total = 0;
  const put = (kind, x, z, s, color, tilt = 0) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); if (!cells.has(k)) cells.set(k, { x: (Math.floor(x / CELL) + .5) * CELL, z: (Math.floor(z / CELL) + .5) * CELL, kinds: [0, 1, 2].map(() => ({ m: [], c: [] })) }); const q = cells.get(k).kinds[kind]; o.position.set(x, H(x, z), z); o.rotation.set(tilt, random() * 6.3, tilt); o.scale.setScalar(s); o.updateMatrix(); q.m.push(...o.matrix.elements); c.set(color); q.c.push(c.r, c.g, c.b); total++; };
  const clump = (x, z) => .5 + .25 * (Math.sin(x * .31 + 2 * Math.sin(z * .13)) + Math.sin(z * .37 + 2 * Math.sin(x * .17))); // 0..1: onde o mato é mais cheio
  for (const r of roads) for (let i = 1; i < r.p.length; i++) {
    const [a, b] = [r.p[i - 1], r.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .5) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], edge = r.w / 2 + (r.w >= 7.5 ? 3 : r.w >= 5 ? 2 : 0) + .12;
    for (const s of [-1, 1]) for (let n = l * DENSITY; n > random(); n--) {
      const t = random() * l, d = edge + WIDE * random() ** 1.7, x = a[0] + u[0] * t - u[1] * s * d, z = a[1] + u[1] * t + u[0] * s * d, full = clump(x, z), kind = random(); if (!free(x, z)) continue;
      if (kind < .04) { const big = random() ** 3; put(1, x, z, .45 + 1.6 * big, ['#ffffff', '#e8e0d2', '#cfd3d6'][random() * 3 | 0], random() * .5); }
      else if (kind < .04 + .11 * full) { const color = PETALS[Math.floor(Math.abs(Math.sin(Math.floor(x / 9) * 12.9 + Math.floor(z / 9) * 78.2)) * 437) % PETALS.length]; put(2, x, z, .8 + .6 * random(), color); put(0, x + .1, z, .6 + .3 * random(), lush(random())); } // a mesma cor por canteiro de 9 m
      else if (random() < .35 + .65 * full) put(0, x, z, (.55 + .75 * random()) * (.7 + .5 * full), lush(random()));
    }
  }
  for (const q of cells.values()) q.kinds = q.kinds.map(k => ({ m: new Float32Array(k.m), c: new Float32Array(k.c), n: k.m.length / 16 }));
  return { cells: [...cells.values()], total };
}

/** Só três desenhos: ao andar, as listas dos blocos próximos são copiadas para eles. material = grama de world.js. */
export function createVerge({ scene, roads, H, free, random, material }) {
  const { cells, total } = sow(roads, H, free, random, r => new THREE.Color(r < .15 ? '#fff3a0' : '#ffffff').lerp(new THREE.Color('#6fae6a'), r)), time = { value: 0 }, near = REACH + MOVE + CELL * .71;
  const base = material.onBeforeCompile; material.customProgramCacheKey = () => 'beira';
  material.onBeforeCompile = sh => { base(sh); sh.uniforms.uWind = time; sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform float uWind;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 at = instanceMatrix[3].xyz; transformed *= 1. - smoothstep(${(REACH * .6).toFixed(1)}, ${REACH.toFixed(1)}, distance(at.xz, cameraPosition.xz));
      int id_ = int(color.a * 255. + .5) & 15; if (id_ != ${ID.stone}) transformed.xz += vec2(.16, .1) * transformed.y * (sin(uWind * 1.9 + at.x * .35 + at.z * .22) + .4 * sin(uWind * 4.3 + at.x * 1.7)); }`); };
  const around = (x, z) => cells.filter(q => Math.hypot(q.x - x, q.z - z) < near), most = [0, 0, 0]; for (const q of cells) { const sum = [0, 0, 0]; for (const w of cells) if (Math.hypot(w.x - q.x, w.z - q.z) < near + CELL) w.kinds.forEach((k, i) => sum[i] += k.n); sum.forEach((n, i) => most[i] = Math.max(most[i], n)); }
  const meshes = models().map((g, i) => { const m = new THREE.InstancedMesh(g, material, most[i]); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most[i] * 3), 3); m.frustumCulled = false; m.receiveShadow = true; m.count = 0; m.name = 'beira'; scene.add(m); return m; });
  let lx = Infinity, lz = 0;
  return { meshes, total, time, update(eye) {
    if (Math.hypot(eye.x - lx, eye.z - lz) < MOVE) return; lx = eye.x; lz = eye.z; const list = around(lx, lz);
    meshes.forEach((m, i) => { let n = 0; for (const { kinds } of list) { const k = kinds[i]; m.instanceMatrix.array.set(k.m, n * 16); m.instanceColor.array.set(k.c, n * 3); n += k.n; } m.count = n; m.visible = n > 0;
      for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; } });
  } };
}
