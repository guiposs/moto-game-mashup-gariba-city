import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

// Monumento a Giuseppe Garibaldi, na rótula do fim da Av. Independência. Modelo próprio, feito olhando fotos de turismo:
// cavalo a trote com a mão esquerda erguida, Giuseppe de poncho e quepe com a espada apontada, bronze esverdeado,
// base de granito, cerca-viva e canteiro de flores. Unidades em metros; o cavalo olha para +z, a esquerda dele é +x.

/** Corpo roliço: passa uma pele suave por anéis [x, y, z, raio lateral, raio no plano do corpo]. fold: dobras ou mechas ao longo dela. */
function loft(rings, seg = 18, sub = 6, fold = 0, waves = 11) {
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), at = i => rings[Math.max(0, Math.min(rings.length - 1, i))];
  const path = []; for (let i = 0; i < rings.length - 1; i++) for (let s = 0; s < sub; s++) path.push(at(i).map((_, k) => cr(at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k], s / sub))); path.push(rings.at(-1));
  const P = path.map(p => new THREE.Vector3(p[0], p[1], p[2])), pos = [], idx = [], X = new THREE.Vector3(1, 0, 0);
  path.forEach((p, i) => {
    const T = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(), N = T.clone().cross(X).normalize(), S = N.clone().cross(T);
    for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, f = 1 + fold * Math.sin(a * waves + i * .12) * Math.min(1, i / sub), c = Math.cos(a) * Math.max(.004, p[3]) * f, s = Math.sin(a) * Math.max(.004, p[4]) * f; pos.push(P[i].x + S.x * c + N.x * s, P[i].y + S.y * c + N.y * s, P[i].z + S.z * c + N.z * s); }
  });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg); }
  const n = path.length * seg; pos.push(...P[0].toArray(), ...P.at(-1).toArray());
  for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; idx.push(n, k, j, n + 1, n - seg + j, n - seg + k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const ball = (x, y, z, a, b = a, c = a) => new THREE.SphereGeometry(1, 16, 12).scale(a, b, c).translate(x, y, z);
const bare = g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; };

function bronze() {
  const g = [
    // corpo, pescoço e cabeça erguida
    loft([[0, 1.12, -1.0, .1, .12], [0, 1.13, -.86, .27, .27], [0, 1.12, -.6, .32, .32], [0, 1.1, -.2, .3, .29], [0, 1.09, .2, .31, .31], [0, 1.13, .5, .27, .29], [0, 1.17, .7, .13, .16]], 24),
    loft([[0, 1.12, .32, .22, .34], [0, 1.42, .44, .19, .31], [0, 1.75, .5, .14, .24], [0, 2.05, .53, .115, .19], [0, 2.28, .56, .1, .15], [0, 2.38, .58, .05, .07]]),
    loft([[0, 2.3, .5, .06, .08], [0, 2.3, .6, .115, .165], [0, 2.3, .76, .105, .15], [0, 2.28, .94, .075, .1], [0, 2.26, 1.08, .07, .085], [0, 2.25, 1.17, .045, .05]]),
    loft([[0, 2.16, .72, .06, .06], [0, 2.17, .9, .045, .04], [0, 2.17, 1.06, .045, .035], [0, 2.18, 1.11, .02, .02]]), // queixo
    // crina
    loft([[0, 2.42, .62, .02, .03], [0, 2.44, .5, .035, .05], [0, 2.25, .4, .04, .07], [0, 1.95, .33, .04, .08], [0, 1.62, .2, .04, .07], [0, 1.42, .06, .02, .03]], 30, 6, .2, 6),
    // cauda em arco, com a ponta virada
    loft([[0, 1.28, -.92, .07, .07], [0, 1.4, -1.12, .09, .1], [0, 1.3, -1.34, .11, .14], [0, .98, -1.42, .11, .15], [0, .68, -1.3, .09, .12], [0, .56, -1.08, .06, .07], [0, .6, -.94, .015, .015]], 40, 8, .09, 8),
    // mão esquerda erguida; mão direita estendida; pernas dobradas sob o corpo
    loft([[.17, 1.12, .42, .12, .2], [.18, 1.04, .7, .095, .12], [.18, 1.0, .93, .075, .08], [.18, .88, 1.0, .06, .065], [.18, .62, 1.02, .042, .048], [.18, .42, 1.03, .052, .058], [.18, .32, .97, .045, .05]]),
    loft([[-.17, 1.1, .42, .12, .2], [-.18, .86, .56, .09, .12], [-.18, .64, .7, .07, .075], [-.18, .4, .86, .043, .05], [-.18, .22, .98, .052, .058], [-.18, .12, 1.03, .045, .05]]),
    loft([[.17, 1.14, -.62, .15, .28], [.19, .86, -.5, .13, .2], [.19, .66, -.5, .08, .11], [.19, .52, -.54, .065, .08], [.19, .34, -.34, .046, .052], [.19, .18, -.16, .054, .06], [.19, .12, -.09, .045, .05]]),
    loft([[-.17, 1.14, -.66, .15, .28], [-.19, .86, -.62, .13, .2], [-.19, .64, -.72, .08, .11], [-.19, .52, -.78, .065, .08], [-.19, .32, -.62, .046, .052], [-.19, .17, -.48, .054, .06], [-.19, .12, -.42, .045, .05]]),
    // Giuseppe: tronco, poncho caindo sobre a garupa, cabeça, barba e quepe
    loft([[0, 1.38, -.12, .2, .2], [0, 1.65, -.1, .19, .16], [0, 1.95, -.08, .23, .17], [0, 2.14, -.09, .22, .15], [0, 2.26, -.08, .09, .08], [0, 2.36, -.06, .07, .07]]),
    loft([[0, 2.29, -.1, .1, .09], [0, 2.18, -.13, .26, .17], [0, 1.95, -.19, .31, .2], [0, 1.7, -.28, .33, .22], [0, 1.5, -.4, .34, .22], [0, 1.4, -.5, .3, .16]], 66, 6, .055, 11),
    ball(0, 2.45, -.04, .115, .145, .13), ball(0, 2.37, .045, .08, .085, .07), ball(0, 2.45, .1, .02, .03, .03),
    new THREE.CylinderGeometry(.122, .134, .105, 24).translate(0, 2.575, -.045), new THREE.CylinderGeometry(.138, .138, .03, 24).translate(0, 2.535, -.045), ball(0, 2.522, .085, .09, .012, .07),
  ];
  for (const s of [-1, 1]) {
    g.push(new THREE.ConeGeometry(.04, .17, 8).rotateZ(-s * .12).translate(s * .06, 2.5, .57), ball(s * .1, 2.35, .72, .022, .026, .034), ball(s * .045, 2.28, 1.14, .02));
    g.push(loft([[s * .16, 1.52, -.1, .12, .13], [s * .32, 1.4, .08, .115, .125], [s * .37, 1.26, .13, .09, .1], [s * .37, 1.02, .04, .07, .085], [s * .37, .84, .02, .055, .07]])); // coxa e bota
    g.push(loft([[s * .37, .82, -.07, .045, .04], [s * .37, .81, .06, .055, .05], [s * .37, .82, .21, .03, .03]]), new THREE.TorusGeometry(.09, .012, 6, 16).translate(s * .37, .85, .07));
  }
  g.push(loft([[.22, 2.12, -.08, .08, .09], [.31, 1.86, -.02, .07, .08], [.24, 1.7, .16, .055, .06], [.1, 1.7, .3, .05, .05]]), ball(.09, 1.7, .32, .055)); // mão das rédeas
  g.push(loft([[-.2, 2.13, -.06, .08, .09], [-.32, 2.05, .2, .07, .075], [-.33, 2.05, .5, .055, .06], [-.32, 2.08, .72, .045, .05]]), ball(-.32, 2.08, .78, .055)); // braço da espada
  g.push(new THREE.BoxGeometry(.022, .05, 1.05).translate(-.32, 2.1, 1.36), new THREE.SphereGeometry(.075, 12, 8).scale(1, 1, .3).translate(-.32, 2.09, .86));
  const strap = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 24, r, 6);
  for (const s of [-1, 1]) g.push(strap([[s * .06, 2.24, 1.06], [s * .13, 2.08, .82], [s * .16, 1.88, .62], [s * .1, 1.72, .34]], .014), strap([[s * .1, 1.28, .76], [s * .24, 1.32, .55], [s * .31, 1.3, .15]], .022), strap([[s * .04, 2.43, .66], [s * .115, 2.3, .78], [s * .07, 2.2, 1.02]], .012));
  // manta sob a sela
  g.push(new THREE.CylinderGeometry(.352, .368, .78, 32, 1, false, -Math.PI * .6, Math.PI * 1.2).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(0, 1.11, -.24), loft([[0, 1.43, -.5, .2, .05], [0, 1.45, -.42, .22, .07], [0, 1.43, -.1, .17, .06], [0, 1.47, .14, .1, .07], [0, 1.45, .2, .05, .03]]));
  const hoof = (x, y, z, r = 0) => new THREE.CylinderGeometry(.052, .078, .11, 14).rotateX(r).translate(x, y, z);
  g.push(hoof(.18, .25, .93, .7), hoof(-.18, .055, 1.05), hoof(.19, .055, -.06), hoof(-.19, .055, -.4));

  const geo = mergeGeometries(g.map(bare)), p = geo.attributes.position, n = geo.attributes.normal, col = [], c = new THREE.Color(), dark = new THREE.Color('#4f6a62'), light = new THREE.Color('#a9beb2');
  for (let i = 0; i < p.count; i++) { // pátina: clara onde a chuva bate, escura por baixo, com escorridos
    const run = Math.sin(p.getX(i) * 31 + p.getZ(i) * 23) * .1 + Math.sin(p.getY(i) * 9 + p.getZ(i) * 5) * .08; c.lerpColors(dark, light, Math.min(1, Math.max(0, .55 + n.getY(i) * .35 + run))); col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
}

/** leaf: material das árvores, para a cerca-viva. */
export function createStatue(leaf) {
  const root = new THREE.Group(), bed = new THREE.Group(); root.add(bed); // bed acompanha a inclinação da rua; o monumento fica no prumo
  const add = (geo, mat, x = 0, y = 0, z = 0, to = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const std = (color, roughness = .8, more) => new THREE.MeshStandardMaterial({ color, roughness, ...more }), R = 5.1, S = 1.6, top = 1.75;
  const metal = add(bronze(), std('#ffffff', .52, { vertexColors: true, metalness: .25, side: THREE.DoubleSide }), 0, top, 0); metal.scale.setScalar(S);
  // base de granito em tronco de pirâmide, com a placa
  const base = new THREE.CylinderGeometry(.7, 1, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed(); base.computeVertexNormals(); base.scale(1.45, 1, 2.95).translate(0, .5, 0);
  add(base, std('#8b5f4e', .35), 0, top - 1); add(new THREE.BoxGeometry(.62, .42, .03).rotateX(-.55), std('#3d4a48', .4, { metalness: .5 }), 0, top - .42, 1.8);
  // cerca-viva aparada
  const hedge = new RoundedBoxGeometry(3.3, 1.7, 5.4, 5, .28), q = hedge.attributes.position, tint = [];
  for (let i = 0; i < q.count; i++) { const w = Math.sin(q.getX(i) * 9) * Math.sin(q.getY(i) * 8 + 1) * Math.sin(q.getZ(i) * 7) * .05; q.setX(i, q.getX(i) * (1 + w)); q.setZ(i, q.getZ(i) * (1 + w * .5)); }
  const g = new THREE.Color('#4f9a3c'); for (let i = 0; i < q.count; i++) tint.push(g.r, g.g, g.b); hedge.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); hedge.computeVertexNormals(); add(hedge, leaf, 0, .42, 0, bed);
  // canteiro: piso de tijolo, meio-fio caiado e duas meias-luas de flores
  add(new THREE.CylinderGeometry(R - .1, R - .1, .9, 48), std('#9c7a5e', .95), 0, -.25, 0, bed);
  add(new THREE.LatheGeometry([[R + .1, -.6], [R + .06, .28], [R - .02, .36], [R - .24, .36], [R - .3, .3], [R - .3, -.6]].map(p => new THREE.Vector2(...p)), 56), std('#f7f2e8', .85), 0, 0, 0, bed);
  const spots = []; let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { const a = r() * 6.2832, d = 1.9 + Math.sqrt(r()) * (R - 2.35), x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.abs(z) > 1.5 + Math.abs(x) * .18 && !(Math.abs(x) < 1.75 && Math.abs(z) < 2.8)) spots.push([x, z, r()]); }
  const o = new THREE.Object3D(), many = (geo, mat, list, fn) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((s, i) => { fn(s, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.receiveShadow = true; m.computeBoundingSphere(); bed.add(m); return m; };
  many(new THREE.IcosahedronGeometry(.13, 0), std('#4c8a35', .9), spots.filter((_, i) => i % 3 === 0), s => { o.position.set(s[0], .24, s[1]); o.scale.set(1.3, .9, 1.3); });
  const fl = many(new THREE.IcosahedronGeometry(.062, 0), std('#ffffff', .7), spots, s => { o.position.set(s[0], .33 + s[2] * .08, s[1]); o.scale.set(1.2, .7, 1.2); }), tones = ['#ff8a1c', '#ff6a14', '#ffb02e'].map(c => new THREE.Color(c));
  spots.forEach((s, i) => fl.setColorAt(i, tones[i % 3]));
  return { root, bed, radius: R };
}
