import * as THREE from 'three';
import { clone } from '../vendor/SkeletonUtils.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { createFleet, MODELS, paintFor } from './fleet.js';
import { createTraffic, createWalkers } from './traffic.js';
import { footway } from './avenue.js';
import { walker, pose, lit } from './walker.js';
import { LAMPS } from './night.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

// A avenida viva: carros estacionados e andando, motos e pedestres. As regras de quem anda estão em traffic.js; aqui é carregar e desenhar.
const CARS = 22, BIKES = 5, PEOPLE = 44, KINDS = 10, SEE = 120; // carros e motos andando; pedestres, quantos modelos há e até onde aparecem (m)

/** A moto e o piloto do jogo congelados em malhas simples, uma por material, para os motoqueiros da rua. */
function freeze(bike) {
  const groups = new Map(), inv = bike.root.matrixWorld.clone().invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), p = new THREE.Vector3(), q = new THREE.Vector3(), n = new THREE.Vector3();
  bike.root.traverse(o => {
    if (!o.isMesh || o.material.transparent || bike.mirrors.panes.includes(o) || o.material.isMeshBasicMaterial) return; const g = o.geometry, A = g.attributes, c = A.position.count, pos = new Float32Array(c * 3), nor = new Float32Array(c * 3), uv = new Float32Array(c * 2); M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M);
    for (let i = 0; i < c; i++) { p.fromBufferAttribute(A.position, i); n.fromBufferAttribute(A.normal, i); if (o.isSkinnedMesh) { q.copy(p).addScaledVector(n, .001); o.applyBoneTransform(i, p); o.applyBoneTransform(i, q); n.subVectors(q, p); } n.applyMatrix3(N).normalize().toArray(nor, i * 3); p.applyMatrix4(M).toArray(pos, i * 3); if (A.uv) uv.set([A.uv.getX(i), A.uv.getY(i)], i * 2); }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(pos, 3)); f.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); f.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); f.setIndex(g.index ? [...g.index.array] : [...Array(c).keys()]); groups.has(o.material) ? groups.get(o.material).push(f) : groups.set(o.material, [f]);
  });
  return [...groups].map(([m, list]) => { const material = m.clone(), paint = /Pintura|capacete/.test(m.name); material.envMap = null; if (paint) { material.color.set('#fff'); material.map = null; } return { material, paint, geometry: mergeGeometries(list) }; }); // tanque e capacete recebem a cor de cada moto; envMap nulo: vale o céu da cena
}

/** Vale a pena desenhar esta pessoa? Perto da câmera, ou à frente dela. Longe não faz sombra. */
export function aVista(p, camera, longe = SEE, costas = false) {
  const e = camera.matrixWorld.elements, dx = p.x - camera.position.x, dz = p.z - camera.position.z, d = Math.hypot(dx, dz), l = Math.hypot(e[8], e[10]) || 1, ve = d < longe && (d < 8 || costas || (-dx * e[8] - dz * e[10]) / l > d * .42);
  if (ve) { const s = d < 38; if (p.sombra !== s) { p.sombra = s; p.root.traverse(o => { if (o.isMesh) o.castShadow = s; }); } } return ve;
}

export async function createStreet({ scene, world, bike }) {
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, { plan, parked } = world, list = [], up = new THREE.Vector3(), X = new THREE.Vector3(), Z = new THREE.Vector3();
  const [fleet, ...folk] = await Promise.all([createFleet(scene, { night: () => LAMPS.value }), ...Array.from({ length: KINDS }, async (_, i) => {
    const [g, map] = await Promise.all([new GLTFLoader().loadAsync(`./assets/pessoa_${i}.glb`), new THREE.TextureLoader().loadAsync(`./assets/pessoa_${i}.webp`)]); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4;
    const material = lit(new THREE.MeshStandardMaterial({ map, alphaTest: .4, roughness: .85, side: THREE.DoubleSide })); g.scene.traverse(o => { if (o.isMesh) { o.material = material; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); return g.scene; })]);
  for (let i = 0; i < 20; i++) bike.update({ steerAngle: 0, lean: 0, spin: 0, v: 9, gas: false, brake: false, offroad: false, dt: .05, bump: () => 0 }); bike.root.updateMatrixWorld(true); fleet.add('piloto', freeze(bike)); MODELS.piloto = { l: 2.1, wide: .8, h: 1.15, moto: true };

  /** Apoia o veículo no piso: um ponto em cada eixo e um de cada lado. */
  const floor = (x, z) => world.H(x, z) + world.floor(x, z), settle = v => { const fx = Math.sin(v.h), fz = Math.cos(v.h), k = v.l * .3, w = v.wide * .45, f = floor(v.x + fx * k, v.z + fz * k), r = floor(v.x - fx * k, v.z - fz * k), e = v.moves ? 0 : floor(v.x + fz * w, v.z - fx * w) - floor(v.x - fz * w, v.z + fx * w); Z.set(fx * 2 * k, f - r, fz * 2 * k).normalize(); X.set(fz * 2 * w, e, -fx * 2 * w).normalize(); up.crossVectors(Z, X).normalize(); X.crossVectors(up, Z); v.m.makeBasis(X, up, Z).setPosition(v.x, (f + r) / 2, v.z); };
  for (const p of parked) { const v = { ...p, m: new THREE.Matrix4(), tint: new THREE.Color(paintFor(p.model, rnd)), spin: rnd() * 6 }; settle(v); list.push(v); }
  const names = Object.keys(MODELS).filter(k => MODELS[k].w), total = names.reduce((s, k) => s + MODELS[k].w, 0), draw = () => { let q = rnd() * total; return names.find(k => (q -= MODELS[k].w) <= 0) ?? names[0]; }, every = Math.round((CARS + BIKES) / BIKES);
  const traffic = createTraffic(plan, Array.from({ length: CARS + BIKES }, (_, i) => { const name = i % every === 2 ? 'piloto' : draw(); return { name, l: MODELS[name].l, wide: MODELS[name].wide, moto: name === 'piloto' }; }), rnd);
  for (const c of traffic.cars) { Object.assign(c, { moves: true, m: new THREE.Matrix4(), tint: new THREE.Color(c.moto ? ['#d23b2b', '#f1efe8', '#2c5fb0', '#30343a', '#3f8f52'][rnd() * 5 | 0] : paintFor(c.model, rnd)) }); list.push(c); }
  const near = new Map(); for (const t of world.trees) near.set((t.x / 4 | 0) + ',' + (t.z / 4 | 0), [...(near.get((t.x / 4 | 0) + ',' + (t.z / 4 | 0)) ?? []), t]);
  const tree = (x, z) => [-1, 0, 1].some(i => [-1, 0, 1].some(j => near.get(((x / 4 | 0) + i) + ',' + ((z / 4 | 0) + j))?.some(t => Math.hypot(t.x - x, t.z - z) < .75)));
  const walkers = createWalkers(plan, footway(plan, (x, z) => !world.solid({ x, z }, .3) && !tree(x, z)), PEOPLE, rnd);
  walkers.people.forEach((p, i) => { const root = clone(folk[i % KINDS]), k = .95 + rnd() * .08; root.scale.setScalar(k); root.position.y = -100; scene.add(root); Object.assign(p, walker(root, i)); });
  let voice = null;
  const api = { longe: SEE, folk, lista: list, settle, renasce: walkers.renasce, sound(v) { voice = v; }, people: walkers.people, traffic, fleet, plan, clear: s => traffic.clear(s), hit: (s, r) => traffic.hit(s, r),
    update(dt, s, camera, mirrors = false, rain = 0, outros = []) {
      if (dt > 0) { walkers.step(dt, s, traffic.cars); traffic.step(dt, s, outros); voice?.update(traffic.cars, s, camera, rain); }
      for (const c of traffic.cars) if (!c.held) settle(c); fleet.draw(list, camera, mirrors);
      for (const p of walkers.people) { if (p.fora) continue; p.root.visible = aVista(p, camera, api.longe, mirrors); if (!p.root.visible) continue; p.root.position.set(p.x, floor(p.x, p.z), p.z); p.root.rotation.set(0, p.h, 0); pose(p, dt, s); }
    } }; return api;
}
