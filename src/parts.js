import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

export const FONT = 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold","Trebuchet MS",sans-serif';

/** Letreiro aceso: a própria imagem serve de mapa de emissão, então letras claras brilham mais que o fundo. */
export const glowing = (map, o = {}, power = .5) => new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: power, ...o });

/** Ferramentas de parede dos pontos da cidade. e = aresta { a, l, u, n }: s = metros ao longo dela, y = altura, off = distância da parede. */
export function wallKit({ B, scene }) {
  const at = (e, s, y, off = 0) => [e.a[0] + e.u[0] * s + e.n[0] * off, y, e.a[1] + e.u[1] * s + e.n[1] * off];
  const sheet = (e, s0, s1, y0, y1, off, color, batch = B) => batch.quad(at(e, s0, y0, off), at(e, s1, y0, off), at(e, s1, y1, off), at(e, s0, y1, off), color, [e.n[0], 0, e.n[1]]);
  const bar = (e, s, y, w, h, d, color, off = 0, batch = B) => { const p = at(e, s, y, off + d / 2); batch.box(p[0], y, p[2], e.u, w, h, d, color); };
  const edge = (p, q, n) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { a: p, c: q, l, u: [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n }; };
  const text = (w, h, px, draw) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const plate = (e, s, y, off, w, h, map, solid = 3) => { for (let i = 0; i < solid; i++) { const last = i === solid - 1, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), last && solid > 1 ? glowing(map, { alphaTest: .5 }) : new THREE.MeshLambertMaterial({ map, alphaTest: .5, color: last ? '#ffffff' : '#8d9296' })), p = at(e, s, y, off + i * .05); m.position.set(...p); m.rotation.y = Math.atan2(e.n[0], e.n[1]); scene.add(m); } };
  return { at, sheet, bar, edge, text, plate };
}

/** Carro de rua simples, no conjunto `kit` de vehicles(). m: matriz (z = frente, y = 0 no chão). */
export function car(kit, color, m) {
  const { box } = kit, T = (g, c, x, y, z) => kit.add(g.translate(x, y, z), c, m);
  T(box(1.72, .62, 3.9, .2), color, 0, .62, 0); T(box(1.5, .58, 2.1, .2), '#4f7f95', 0, 1.12, -.15); T(box(1.4, .1, 1.6, .05), color, 0, 1.41, -.15);
  for (const s of [-1, 1]) { for (const q of [-1.2, 1.2]) { T(new THREE.CylinderGeometry(.32, .32, .22, 16).rotateZ(Math.PI / 2), '#24272b', s * .78, .32, q); T(new THREE.CylinderGeometry(.17, .17, .24, 10).rotateZ(Math.PI / 2), '#c9ced2', s * .78, .32, q); } T(box(.34, .16, .1, .04), '#fff6d0', s * .6, .7, 1.93); T(box(.34, .16, .1, .04), '#d8322a', s * .6, .74, -1.93); }
}

/** Junta peças pintadas (carros, ônibus) numa malha só: add(geometria, cor, matriz, aceso?), depois done(). */
export function vehicles(scene) {
  const geos = [], lit = [];
  return {
    box: (w, h, l, r) => new RoundedBoxGeometry(w, h, l, 3, r),
    add(g, color, m, on) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.applyMatrix4(m); const q = new THREE.Color(color); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count * 3 }, (_, i) => [q.r, q.g, q.b][i % 3]), 3)); (on ? lit : geos).push(g); },
    done() { const m = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 })); m.castShadow = m.receiveShadow = true; scene.add(m); if (lit.length) { const l = new THREE.Mesh(mergeGeometries(lit), new THREE.MeshBasicMaterial({ vertexColors: true })); l.material.color.setScalar(2.2); scene.add(l); } }, // acima de 1: ganha halo
  };
}
