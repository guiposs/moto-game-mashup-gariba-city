import * as THREE from 'three';

// Bandos: urubus planando alto em círculos e pombos em grupo, mais baixos. span = envergadura (m, um pouco maior que a real para se ver da moto), r = raio da volta, h = altura sobre o chão, flap = batida (rad), beat = batidas (rad/s), pack = quanto o bando fica junto (rad)
const FLOCKS = [
  { n: 7, colors: ['#1d1b1c', '#29262a'], span: 2.2, r: [22, 48], h: [30, 50], speed: 9, flap: .1, beat: 2, pack: 6.28 },
  { n: 14, colors: ['#8d97a5', '#c9ced6', '#e9e9e6', '#6d7686'], span: 1.05, r: [26, 34], h: [17, 23], speed: 12, flap: .75, beat: 24, pack: .55 },
  { n: 11, colors: ['#8d97a5', '#c9ced6', '#7b8494'], span: 1.05, r: [18, 25], h: [20, 26], speed: 11, flap: .75, beat: 22, pack: .7 },
];
const AHEAD = 150, FAR = 230; // m: um bando que ficou para trás reaparece adiante

/** Todos os pássaros num só desenho; as asas batem no shader. */
export function createBirds(scene, H) {
  // de cima: bico em +z, asas de -1 a 1 em x (dobram no meio), cauda em -z
  const v = [], T = (...p) => v.push(...p.flat());
  for (const s of [-1, 1]) { const a = [0, .03, .2], b = [0, .03, -.16], c = [s * .5, .03, .24], d = [s * .5, .03, -.1], e = [s, .03, -.08]; T(a, b, c, c, b, d, c, d, e); T([0, 0, .5], [s * .1, 0, .08], [0, .1, .1], [s * .1, 0, .08], [0, .02, -.4], [0, .1, .1], [0, 0, .5], [s * .1, 0, .08], [0, -.09, .05], [s * .1, 0, .08], [0, .02, -.4], [0, -.09, .05]); T([0, .02, -.3], [0, .02, -.56], [s * .14, .02, -.6]); }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
  const birds = [], R = (a, b) => a + Math.random() * (b - a);
  const groups = FLOCKS.map((f, k) => { const g = { ...f, x: Infinity, z: 0, dir: k % 2 ? 1 : -1 }; for (let i = 0; i < f.n; i++) birds.push({ g, r: R(...f.r), h: R(...f.h), a: R(0, f.pack), bob: R(0, 6.28), size: f.span / 2 * R(.88, 1.12), color: f.colors[i % f.colors.length] }); return g; });
  geo.setAttribute('wing', new THREE.InstancedBufferAttribute(new Float32Array(birds.flatMap(b => [b.g.flap, b.g.beat * R(.9, 1.1), b.bob])), 3));
  const time = { value: 0 }, mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => { sh.uniforms.uTime = time; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wing; uniform float uTime;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      float w_ = abs(position.x), beat_ = sin(uTime * wing.y + wing.z), late_ = sin(uTime * wing.y + wing.z - .9); // a ponta da asa vem atrasada
      transformed.y += min(w_, .5) * (beat_ * wing.x + .16) + max(0., w_ - .5) * late_ * wing.x * 1.5; transformed.x *= 1. - .18 * wing.x * abs(beat_);`); };
  const mesh = new THREE.InstancedMesh(geo, mat, birds.length), o = new THREE.Object3D(), c = new THREE.Color(); mesh.frustumCulled = false; o.rotation.order = 'YXZ'; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  birds.forEach((b, i) => mesh.setColorAt(i, c.set(b.color))); scene.add(mesh);
  return {
    mesh, groups,
    /** at = moto (x, z), heading = rumo dela */
    update(dt, at, heading) {
      time.value += dt;
      for (const g of groups) if (!(Math.hypot(g.x - at.x, g.z - at.z) < FAR)) { const first = g.x === Infinity, a = heading + R(-.7, .7), d = first ? R(60, 110) : AHEAD; g.x = at.x + Math.sin(a) * d; g.z = at.z + Math.cos(a) * d; g.y = H(g.x, g.z); }
      birds.forEach((b, i) => {
        const g = b.g; b.a += g.dir * g.speed / ((g.r[0] + g.r[1]) / 2) * dt; const sway = Math.sin(time.value * .7 + b.bob), r = b.r + sway * 1.5;
        const x = g.x + Math.cos(b.a) * r, z = g.z + Math.sin(b.a) * r; o.position.set(x, Math.max(g.y + b.h, H(x, z) + 14) + sway, z);
        o.rotation.set(0, Math.atan2(-Math.sin(b.a) * g.dir, Math.cos(b.a) * g.dir), g.dir * .35); o.scale.setScalar(b.size); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
